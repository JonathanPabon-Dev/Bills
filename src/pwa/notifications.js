import { isoToday } from "../utils/utils";

const PREF_KEY = "bills-notifications";
const SENT_PREFIX = "bills-reminders-sent-";
const SW_READY_TIMEOUT_MS = 1000;

const readStorage = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: reminders still work for this session */
  }
};

const readSentKeys = (todayISO) => {
  const raw = readStorage(`${SENT_PREFIX}${todayISO}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const showNotification = async (title, body) => {
  const ready =
    typeof navigator !== "undefined" ? navigator.serviceWorker?.ready : null;
  if (ready) {
    let timeoutId;
    try {
      const timeout = new Promise((resolve) => {
        timeoutId = setTimeout(() => resolve(null), SW_READY_TIMEOUT_MS);
      });
      const registration = await Promise.race([ready, timeout]);
      if (registration?.showNotification) {
        await registration.showNotification(title, { body });
        return true;
      }
    } catch {
      /* fall back to window.Notification below */
    } finally {
      clearTimeout(timeoutId);
    }
  }
  if (
    typeof window !== "undefined" &&
    typeof window.Notification === "function"
  ) {
    new window.Notification(title, { body });
    return true;
  }
  return false;
};

export const notificationsSupported = () =>
  typeof window !== "undefined" && "Notification" in window;

export const notificationsEnabled = () =>
  notificationsSupported() &&
  window.Notification.permission === "granted" &&
  readStorage(PREF_KEY) === "on";

export const setNotificationsPreference = (enabled) => {
  writeStorage(PREF_KEY, enabled ? "on" : "off");
};

export const requestNotificationPermission = async () => {
  if (!notificationsSupported()) return "unsupported";
  const permission = await window.Notification.requestPermission();
  if (permission === "granted") setNotificationsPreference(true);
  return permission;
};

export const showDueReminderNotifications = async (
  buckets = [],
  t,
  todayISO = isoToday(),
) => {
  if (!notificationsEnabled()) return [];
  const sentKey = `${SENT_PREFIX}${todayISO}`;
  const sent = new Set(readSentKeys(todayISO));
  const shown = [];
  for (const bucket of buckets) {
    if (!bucket || !Array.isArray(bucket.bills) || bucket.bills.length === 0) {
      continue;
    }
    for (const bill of bucket.bills) {
      const key = `${bucket.id}:${bill.id}`;
      if (sent.has(key)) continue;
      const name = bill.billName === "Otro" ? bill.description : bill.billName;
      const title = t(`reminders.${bucket.id}`);
      const body = t("reminders.notificationBody", {
        bill: name,
        date: bill.paymentDeadline,
      });
      try {
        const delivered = await showNotification(title, body);
        if (!delivered) continue;
      } catch (error) {
        console.error("Error showing reminder notification:", error);
        continue;
      }
      sent.add(key);
      shown.push(key);
      writeStorage(sentKey, JSON.stringify([...sent]));
    }
  }
  return shown;
};
