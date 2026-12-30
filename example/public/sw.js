/*
 * Service worker for web push (Firebase Cloud Messaging).
 * The server sends DATA-ONLY messages ({title, body, url, tag}); this worker turns them into a
 * visible notification and opens the right page when tapped. No Firebase SDK is needed here.
 */
/* Shown if a message arrives without a title. This file can't read src/brand/config.ts, so set the name here too. */
const NAME = "Corner Kitchen";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  // FCM nests our data under `data`; tolerate flat payloads too.
  const d = Object.assign(
    {},
    payload,
    payload.notification || {},
    payload.data || {},
  );
  event.waitUntil(
    self.registration.showNotification(d.title || NAME, {
      body: d.body || "",
      tag: d.tag || "order",
      renotify: true,
      vibrate: [200, 100, 200],
      data: { url: d.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    (event.notification.data && event.notification.data.url) || "/",
    self.location.origin,
  ).href;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((wins) => {
        for (const w of wins) {
          if (w.url === target && "focus" in w) return w.focus();
        }
        for (const w of wins) {
          if ("navigate" in w && "focus" in w)
            return w.navigate(target).then((c) => c && c.focus());
        }
        return self.clients.openWindow(target);
      }),
  );
});
