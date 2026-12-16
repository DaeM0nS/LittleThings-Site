self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }

  event.waitUntil(
    (async () => {
      if (await getSilentMode()) return;

      await self.registration.showNotification(
        payload.title || "Notification",
        {
          body: payload.body || "",
          data: { url: payload.url || "/" },
        },
      );
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = event.notification.data?.url || "/calculator";
  const target = new URL(url, self.registration.scope).href;

  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      const existing = clients[0];

      if (existing) {
        await existing.focus();
        existing.navigate(target);
        return;
      }

      await self.clients.openWindow(target);
    })(),
  );
});

const SETTINGS_CACHE = "littlethings-settings";
const SILENT_KEY = "/__lt-silent-mode";

async function setSilentMode(enabled) {
  const cache = await caches.open(SETTINGS_CACHE);
  await cache.put(
    SILENT_KEY,
    new Response(enabled ? "1" : "0"),
  );
}

async function getSilentMode() {
  const cache = await caches.open(SETTINGS_CACHE);
  const response = await cache.match(SILENT_KEY);
  return (await response?.text()) === "1";
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "PUSH_SILENT_MODE") {
    event.waitUntil(setSilentMode(event.data.silent === true));
  }
});