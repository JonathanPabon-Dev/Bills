const STATIC_CACHE = "bills-static-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("bills-") && key !== STATIC_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Only Vite's content-hashed build assets are cached. HTML and API data
  // stay network-only so a new deploy is picked up on the next load.
  const assetsPath = new URL(`${self.registration.scope}assets/`).pathname;
  if (!url.pathname.startsWith(assetsPath)) return;

  event.respondWith(
    caches.open(STATIC_CACHE).then((cache) =>
      cache.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) cache.put(request, response.clone());
          return response;
        });
      }),
    ),
  );
});

// Stage 6: server-side due-reminder pushes (Edge Function + pg_cron) wake the
// service worker even when the app is closed and surface the notification.
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  event.waitUntil(
    self.registration.showNotification(payload.title || "Bills", {
      body: payload.body || "",
      tag: "bills-due-reminders",
      data: { url: payload.url || "dashboard/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const relative =
    (event.notification.data && event.notification.data.url) || "dashboard/";
  const target = new URL(
    relative.replace(/\/+$/, "") || "dashboard/",
    self.registration.scope,
  ).href;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(self.registration.scope) && client.focus) {
            return client.focus();
          }
        }
        return self.clients.openWindow(target);
      }),
  );
});
