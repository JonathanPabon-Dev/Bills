import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../api/PushService", () => ({
  default: {
    saveSubscription: vi.fn().mockResolvedValue({ error: null }),
    deleteSubscription: vi.fn().mockResolvedValue({ status: 204 }),
  },
}));

const { subscribeToPush, unsubscribeFromPush, pushSupported } = await import(
  "./push"
);
const { default: PushService } = await import("../api/PushService");

const VAPID_KEY = "BNbxGCMkTZbKBGQaqZGLM-9L0NHb0WMLDXHHXtHUHXKoP67TncmswGECFSvCp3SBqzQNKBTiH0EjBHwYWuI9Zk";

const setupBrowser = ({ permission = "granted", existing = null } = {}) => {
  const subscribe = vi.fn().mockResolvedValue({
    endpoint: "https://push.example/ep-1",
    toJSON: () => ({
      endpoint: "https://push.example/ep-1",
      keys: { p256dh: "key-p256dh", auth: "key-auth" },
    }),
  });
  const pushManager = {
    getSubscription: vi.fn().mockResolvedValue(existing),
    subscribe,
  };
  const serviceWorker = {
    ready: Promise.resolve({ pushManager }),
  };
  vi.stubGlobal("navigator", {
    serviceWorker,
    userAgent: "test-agent",
  });
  vi.stubGlobal("Notification", { permission });
  vi.stubGlobal("PushManager", function PushManagerStub() {});
  return { pushManager, subscribe };
};

describe("pwa/push", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv("VITE_VAPID_PUBLIC_KEY", VAPID_KEY);
    vi.stubEnv("VITE_VAPID_PUBLIC_KEY", VAPID_KEY);
  });

  it("pushSupported exige SW, PushManager y Notification", () => {
    setupBrowser();
    expect(pushSupported()).toBe(true);

    Reflect.deleteProperty(window, "PushManager");
    expect(pushSupported()).toBe(false);
  });

  it("subscribeToPush crea la suscripción y la guarda con tz, idioma y agente", async () => {
    setupBrowser();

    const result = await subscribeToPush({ lang: "es" });

    expect(result).toBe("subscribed");
    expect(PushService.saveSubscription).toHaveBeenCalledWith({
      endpoint: "https://push.example/ep-1",
      p256dh: "key-p256dh",
      auth: "key-auth",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      lang: "es",
      userAgent: "test-agent",
    });
  });

  it("subscribeToPush reutiliza la suscripción existente sin re-suscribir", async () => {
    const { pushManager } = setupBrowser({
      existing: {
        endpoint: "https://push.example/old",
        toJSON: () => ({
          endpoint: "https://push.example/old",
          keys: { p256dh: "k", auth: "a" },
        }),
      },
    });

    await subscribeToPush({ lang: "en" });

    expect(pushManager.subscribe).not.toHaveBeenCalled();
    expect(PushService.saveSubscription).toHaveBeenCalledWith(
      expect.objectContaining({ endpoint: "https://push.example/old" }),
    );
  });

  it("subscribeToPush convierte la clave VAPID base64url a Uint8Array", async () => {
    const { subscribe } = setupBrowser();

    await subscribeToPush({ lang: "es" });

    const key = subscribe.mock.calls[0][0].applicationServerKey;
    expect(key).toBeInstanceOf(Uint8Array);
    // base64url sin padding -> mismos bytes que el base64 estándar
    expect(new Uint8Array(key).length).toBeGreaterThan(0);
  });

  it("subscribeToPush devuelve denied sin permiso y unsupported sin clave VAPID", async () => {
    setupBrowser({ permission: "denied" });
    await expect(subscribeToPush()).resolves.toBe("denied");

    vi.stubEnv("VITE_VAPID_PUBLIC_KEY", "");
    setupBrowser();
    await expect(subscribeToPush()).resolves.toBe("unsupported");
  });

  it("subscribeToPush devuelve error si fallar la suscripción y no lanza", async () => {
    const { subscribe } = setupBrowser();
    subscribe.mockRejectedValueOnce(new Error("invalid key"));

    await expect(subscribeToPush()).resolves.toBe("error");
    expect(PushService.saveSubscription).not.toHaveBeenCalled();
  });

  it("unsubscribeFromPush desuscribe y borra el endpoint del servidor", async () => {
    const unsubscribe = vi.fn().mockResolvedValue(true);
    setupBrowser({
      existing: {
        endpoint: "https://push.example/ep-1",
        unsubscribe,
        toJSON: () => ({
          endpoint: "https://push.example/ep-1",
          keys: { p256dh: "k", auth: "a" },
        }),
      },
    });

    const result = await unsubscribeFromPush();

    expect(result).toBe("unsubscribed");
    expect(unsubscribe).toHaveBeenCalled();
    expect(PushService.deleteSubscription).toHaveBeenCalledWith(
      "https://push.example/ep-1",
    );
  });

  it("unsubscribeFromPush no falla si el borrado en el servidor falla", async () => {
    PushService.deleteSubscription.mockRejectedValueOnce(
      new Error("Connection error!"),
    );
    const unsubscribe = vi.fn().mockResolvedValue(true);
    setupBrowser({
      existing: {
        endpoint: "https://push.example/ep-2",
        unsubscribe,
        toJSON: () => ({
          endpoint: "https://push.example/ep-2",
          keys: { p256dh: "k", auth: "a" },
        }),
      },
    });

    await expect(unsubscribeFromPush()).resolves.toBe("unsubscribed");
    expect(unsubscribe).toHaveBeenCalled();
  });
});
