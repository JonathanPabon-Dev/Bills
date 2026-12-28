import PushService from "../api/PushService";

// Stage 6: browser-side Web Push subscription. The server side (Edge
// Function + pg_cron) sends the reminders; the local notification stays as
// the fallback while the service worker is alive.

const VAPID_PUBLIC_KEY = () =>
  (import.meta.env?.VITE_VAPID_PUBLIC_KEY || "").trim();

export const pushSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

// Chrome's applicationServerKey wants the raw key bytes (Uint8Array), not the
// base64url string used in env vars and on the server.
const urlBase64ToUint8Array = (base64url) => {
  const padding = "=".repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
};

const serviceWorkerRegistration = async () => navigator.serviceWorker.ready;

export const subscribeToPush = async ({ lang } = {}) => {
  const vapidKey = VAPID_PUBLIC_KEY();
  if (!pushSupported() || !vapidKey) return "unsupported";
  if (window.Notification.permission !== "granted") return "denied";
  try {
    const registration = await serviceWorkerRegistration();
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      }));
    const json = subscription.toJSON();
    const timezone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    await PushService.saveSubscription({
      endpoint: json.endpoint,
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
      timezone,
      lang: lang || "es",
      userAgent: navigator.userAgent,
    });
    return "subscribed";
  } catch (error) {
    console.error("Error subscribing to push:", error);
    return "error";
  }
};

export const unsubscribeFromPush = async () => {
  if (!pushSupported()) return "unsupported";
  try {
    const registration = await serviceWorkerRegistration();
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe();
      // The local unsubscribe already succeeded; a server-side failure is
      // logged but must not surface as an error to the user.
      try {
        await PushService.deleteSubscription(endpoint);
      } catch (error) {
        console.error("Error deleting push subscription:", error);
      }
    }
    return "unsubscribed";
  } catch (error) {
    console.error("Error unsubscribing from push:", error);
    return "error";
  }
};
