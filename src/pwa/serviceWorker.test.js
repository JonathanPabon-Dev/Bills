import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const publicDir = path.resolve("public");

function pngSize(file) {
  const bytes = readFileSync(`${publicDir}/${file}`);
  expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  };
}

function loadServiceWorker() {
  const listeners = {};
  const stores = new Map();
  const showNotification = vi.fn().mockResolvedValue(undefined);
  const claim = vi.fn().mockResolvedValue(undefined);
  const focus = vi.fn().mockResolvedValue(undefined);
  const openWindow = vi.fn().mockResolvedValue(undefined);
  let matchAllResult = [];
  const matchAll = vi.fn().mockImplementation(async () => matchAllResult);
  const caches = {
    open: async (name) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        match: async (request) => store.get(request.url),
        put: async (request, response) => {
          store.set(request.url, response);
        },
      };
    },
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
  };
  const fetch = vi.fn();
  const self = {
    location: { origin: "https://example.test" },
    registration: { scope: "https://example.test/Bills/", showNotification },
    clients: { claim, matchAll, openWindow },
    skipWaiting: vi.fn(),
    addEventListener: (type, handler) => {
      listeners[type] = handler;
    },
  };
  const context = vm.createContext({
    self,
    caches,
    URL,
    JSON,
    fetch,
    Promise,
    Set,
  });
  vm.runInContext(readFileSync(`${publicDir}/sw.js`, "utf8"), context);
  return {
    listeners,
    fetch,
    stores,
    context,
    showNotification,
    claim,
    focus,
    openWindow,
    setClients: (clients) => {
      matchAllResult = clients;
      matchAll.mockResolvedValue(clients);
    },
  };
}

function fetchEvent(url, method = "GET") {
  let responded;
  const event = {
    request: { url, method },
    respondWith: (promise) => {
      responded = promise;
    },
  };
  return {
    event,
    respondWith: () => responded,
  };
}

describe("PWA install assets", () => {
  it("ships a manifest with the installability fields and icon sizes", () => {
    const manifest = JSON.parse(
      readFileSync(`${publicDir}/manifest.webmanifest`, "utf8"),
    );

    expect(manifest.name).toBe("Bills");
    expect(manifest.short_name).toBe("Bills");
    expect(manifest.start_url).toBe("./dashboard");
    expect(manifest.scope).toBe("./");
    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toBeTruthy();
    expect(manifest.background_color).toBeTruthy();

    const sizes = Object.fromEntries(
      manifest.icons.map((icon) => [
        `${icon.purpose}:${icon.sizes}`,
        icon.src,
      ]),
    );
    expect(sizes["any:192x192"]).toBe("icons/icon-192.png");
    expect(sizes["any:512x512"]).toBe("icons/icon-512.png");
    expect(sizes["maskable:192x192"]).toBe("icons/icon-maskable-192.png");
    expect(sizes["maskable:512x512"]).toBe("icons/icon-maskable-512.png");

    for (const [key, src] of Object.entries(sizes)) {
      const [size] = key.split(":").pop().split("x");
      expect(pngSize(src)).toEqual({
        width: Number(size),
        height: Number(size),
      });
    }
    expect(pngSize("icons/apple-touch-icon.png")).toEqual({
      width: 180,
      height: 180,
    });
  });

  it("registers install, activate and fetch handlers", () => {
    const { listeners } = loadServiceWorker();

    expect(typeof listeners.install).toBe("function");
    expect(typeof listeners.activate).toBe("function");
    expect(typeof listeners.fetch).toBe("function");
  });

  it("serves hashed app assets cache-first and leaves other requests to the network", async () => {
    const { listeners, fetch } = loadServiceWorker();
    const assetUrl = "https://example.test/Bills/assets/index-abc123.js";
    const response = { ok: true, clone() { return this; } };
    fetch.mockResolvedValue(response);

    for (const [url, method] of [
      [assetUrl, "POST"],
      ["https://other.test/Bills/assets/index-abc123.js", "GET"],
      ["https://example.test/Bills/api/bills", "GET"],
    ]) {
      const { event, respondWith } = fetchEvent(url, method);
      listeners.fetch(event);
      expect(respondWith()).toBeUndefined();
    }

    const first = fetchEvent(assetUrl);
    listeners.fetch(first.event);
    await expect(first.respondWith()).resolves.toBe(response);
    expect(fetch).toHaveBeenCalledTimes(1);

    const second = fetchEvent(assetUrl);
    listeners.fetch(second.event);
    await expect(second.respondWith()).resolves.toBe(response);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("drops stale bills caches on activation", async () => {
    const { listeners, stores, context } = loadServiceWorker();
    stores.set("bills-static-v0", new Map());
    stores.set("other-app-cache", new Map());

    let activation;
    listeners.activate({
      waitUntil: (promise) => {
        activation = promise;
      },
    });
    await activation;

    expect([...stores.keys()]).toEqual(["other-app-cache"]);
    expect(context.self.clients.claim).toHaveBeenCalled();
  });
});

describe("PWA push handlers", () => {
  function pushEvent(payload) {
    let waited;
    const event = {
      data: payload === undefined ? null : { json: () => payload },
      waitUntil: (promise) => {
        waited = promise;
      },
    };
    return { event, done: () => Promise.resolve(waited) };
  }

  it("muestra la notificación del push con el payload del servidor", async () => {
    const { listeners, showNotification } = loadServiceWorker();
    const { event, done } = pushEvent({
      title: "Recordatorio de vencimientos",
      body: "Luz — hoy\nAgua — mañana",
      url: "dashboard/",
    });

    listeners.push(event);
    await done();

    expect(showNotification).toHaveBeenCalledWith(
      "Recordatorio de vencimientos",
      {
        body: "Luz — hoy\nAgua — mañana",
        tag: "bills-due-reminders",
        data: { url: "dashboard/" },
      },
    );
  });

  it("usa valores por defecto si el payload del push es inválido o vacío", async () => {
    const { listeners, showNotification } = loadServiceWorker();
    const broken = { event: { data: { json: () => { throw new Error("bad json"); } }, waitUntil: () => {} } };
    listeners.push(broken.event);
    const { event, done } = pushEvent(undefined);
    listeners.push(event);
    await done();

    expect(showNotification).toHaveBeenCalledWith("Bills", {
      body: "",
      tag: "bills-due-reminders",
      data: { url: "dashboard/" },
    });
  });

  it("notificationclick enfoca una ventana abierta de la app", async () => {
    const { listeners, focus, openWindow, setClients } = loadServiceWorker();
    setClients([{ url: "https://example.test/Bills/dashboard", focus }]);

    let clicked;
    listeners.notificationclick({
      notification: { close: vi.fn(), data: { url: "dashboard/" } },
      waitUntil: (promise) => {
        clicked = promise;
      },
    });
    await clicked;

    expect(focus).toHaveBeenCalled();
    expect(openWindow).not.toHaveBeenCalled();
  });

  it("notificationclick abre /dashboard si no hay ventana de la app", async () => {
    const { listeners, focus, openWindow, setClients } = loadServiceWorker();
    setClients([{ url: "https://other.test/page", focus }]);

    let clicked;
    listeners.notificationclick({
      notification: { close: vi.fn(), data: undefined },
      waitUntil: (promise) => {
        clicked = promise;
      },
    });
    await clicked;

    expect(openWindow).toHaveBeenCalledWith("https://example.test/Bills/dashboard");
    expect(focus).not.toHaveBeenCalled();
  });
});
