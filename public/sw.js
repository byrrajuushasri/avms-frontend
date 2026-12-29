/*
 * Aarya Vysya Mahasabha – service worker.
 *
 * Kept deliberately small and safe:
 * - Pages (HTML) always come from the network, so users always see the
 *   latest website. If the phone is offline, a small offline page is shown.
 * - Only versioned build files (/_next/static/, which never change once
 *   deployed) and the website's own images/icons are cached.
 * - Nothing else is cached: no API calls (they go to a different server),
 *   no logins, no profiles, no admin pages, no form submissions.
 * - Push: shows phone notifications sent by the backend (new request,
 *   request accepted) and opens the right page when one is tapped.
 *
 * Bump VERSION when this file changes; old caches are removed on activate.
 */
const VERSION = "avms-v2";
const STATIC_CACHE = `${VERSION}-static`;
const OFFLINE_URL = "/offline.html";
const MAX_STATIC_ENTRIES = 200;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, "/icons/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/** Build files are content-hashed; images are the site's own public files. */
function isCacheableAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    (url.pathname.startsWith("/images/") && /\.(png|jpe?g|webp|svg|gif|avif)$/i.test(url.pathname))
  );
}

async function trimCache(cache) {
  const keys = await cache.keys();
  for (let index = 0; index < keys.length - MAX_STATIC_ENTRIES; index += 1) {
    await cache.delete(keys[index]);
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // APIs, S3 photos, fonts: untouched.

  // Pages: network only; offline page if there is no connection.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(OFFLINE_URL).then((response) => response || Response.error()),
      ),
    );
    return;
  }

  if (isCacheableAsset(url)) {
    const immutable = url.pathname.startsWith("/_next/static/");
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchAndStore = () =>
          fetch(request).then((response) => {
            if (response.ok && response.type === "basic") {
              cache.put(request, response.clone()).then(() => trimCache(cache));
            }
            return response;
          });
        if (!cached) return fetchAndStore();
        // Build files never change: cache only. Images may be replaced under
        // the same name: show the cached copy and refresh it for next time.
        if (!immutable) event.waitUntil(fetchAndStore().catch(() => undefined));
        return cached;
      }),
    );
  }
  // Everything else: the browser handles it normally (no caching here).
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Aarya Vysya Matrimony";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.tag || undefined,
      data: { url: typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/notifications" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/notifications", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin && "focus" in client) {
          return client.navigate(target).then((page) => (page || client).focus());
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
