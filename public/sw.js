// Service worker (#60): opens the planner offline and shows reminders.
// The app is served from /semester-planner/ on GitHub Pages, so every path is
// relative to this file's scope.

const CACHE = "semester-planner-v1";
const SCOPE = self.registration.scope;

/** The page and the built files it links to, so the planner opens offline. */
async function precache() {
  const cache = await caches.open(CACHE);
  const response = await fetch(SCOPE, { cache: "no-cache" });
  const html = await response.clone().text();
  await cache.put(SCOPE, response);
  const files = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((match) => new URL(match[1], SCOPE))
    .filter((url) => url.origin === self.location.origin)
    .map((url) => url.href);
  await cache.addAll([...new Set(files)]);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Only the app itself: Supabase and other sites always go to the network
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    // The page: fresh when online, the last copy when offline
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(SCOPE, copy));
          return response;
        })
        .catch(() => caches.match(SCOPE, { ignoreVary: true })),
    );
    return;
  }

  // Built files have a hash in their name, so a cached copy is never stale
  event.respondWith(
    caches.match(request, { ignoreVary: true }).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});

// A reminder sent by the server while the planner is closed
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Semester Planner";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      tag: data.tag,
      icon: `${SCOPE}icon-192.png`,
      badge: `${SCOPE}icon-192.png`,
      data: { url: SCOPE },
    }),
  );
});

// Tapping a reminder opens the planner, or brings it to the front
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) => {
        const open = windows.find((w) => w.url.startsWith(SCOPE));
        return open ? open.focus() : self.clients.openWindow(SCOPE);
      }),
  );
});
