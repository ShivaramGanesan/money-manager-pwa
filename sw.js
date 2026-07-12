// const CACHE_NAME = "money-manager-v1";

// const FILES = [
//     "./",
//     "./index.html",
//     "./app.js",
//     "./db.js",
//     "./constants.js",
//     "./app.css",
//     "./manifest.json"
// ];

// self.addEventListener("install", event => {
//     event.waitUntil(
//         caches.open(CACHE_NAME).then(cache => cache.addAll(FILES))
//     );
// });

// self.addEventListener("fetch", event => {
//     event.respondWith(
//         caches.match(event.request).then(response => {
//             return response || fetch(event.request);
//         })
//     );
// });

const CACHE_NAME = "money-manager-v1.2";

const FILES = [
    "/",
    "/index.html",
    "/app.js",
    "/db.js",
    "/constants.js",
    "/app.css",
    "/manifest.json"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => response || fetch(event.request))
    );
});