// Service Worker for offline PWA
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open("vas-sticker-v1")
      .then((cache) => cache.addAll(["/", "/main.html"])),
  );
});

self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then((response) => response || fetch(e.request)),
  );
});
