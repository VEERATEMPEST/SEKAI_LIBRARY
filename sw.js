const CACHE_NAME = "sekai-library-v2";
const APP_SHELL = [
  "./index.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./css/dashboard.css",
  "./css/library.css",
  "./css/responsive.css",
  "./js/app.js",
  "./js/dashboard.js",
  "./js/database.js",
  "./js/filters.js",
  "./js/library.js",
  "./js/settings.js",
  "./js/statistics.js",
  "./js/storage.js",
  "./assets/default-cover.svg",
  "./assets/icons/sekai-mark.svg",
  "./assets/icons/sekai-touch-icon.png",
  "./assets/icons/sekai-192.png",
  "./assets/icons/sekai-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith("sekai-library-") && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => cachedResponse || fetch(request))
  );
});
