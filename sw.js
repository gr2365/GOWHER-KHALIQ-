const CACHE_NAME = "gk-space-v8";
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/app.css",
  "/app.js",
  "/manifest.webmanifest",
  "/icons/app-icon.svg",
  "/icons/app-icon-192.png",
  "/icons/app-icon-512.png",
  "/offline.html",
  "/explore.html",
  "/saved.html",
  "/account.html",
  "/geology-notes.html",
  "/physical-geography-notes.html",
  "/universe-origin-notes.html",
  "/solar-system-game.html",
  "/space-game.html"
];
const CACHEABLE_PAGES = new Set([
  "/",
  "/index.html",
  "/explore.html",
  "/saved.html",
  "/account.html",
  "/geology-notes.html",
  "/physical-geography-notes.html",
  "/universe-origin-notes.html",
  "/solar-system-game.html",
  "/space-game.html"
]);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_URLS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith("gk-space-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok && CACHEABLE_PAGES.has(url.pathname)) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(url.pathname, response.clone());
        }
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        const cachedPage = CACHEABLE_PAGES.has(url.pathname) ? await cache.match(url.pathname) : null;
        return cachedPage || await cache.match("/offline.html");
      }
    })());
    return;
  }

  if (/\.(?:css|js|svg|png|jpe?g|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedAsset = await cache.match(request);
      if (cachedAsset) return cachedAsset;

      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});
