
const CACHE_NAME = "money-manager-v1.14";

const FILES = [
    "/",
    "/index.html",
    "/app.js",
    "/db.js",
    "/constants.js",
    "/app.css",
    "/manifest.json"
];

// const FILES = [
//     "/",
//     "/manifest.json"
// ];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES))
            .then(() => self.skipWaiting())
    );
});

// self.addEventListener("activate", event => {
//     event.waitUntil(self.clients.claim());
// });

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

// self.addEventListener("fetch", event => {
//     event.respondWith(
//         caches.match(event.request)
//             .then(response => response || fetch(event.request))
//     );
// });

// self.addEventListener("fetch", event => {

//     if (event.request.method !== "GET") {
//         return;
//     }

//     // HTML navigation requests
//     if (event.request.mode === "navigate") {

//         event.respondWith(
//             fetch(event.request)
//                 .then(response => {

//                     const copy = response.clone();

//                     caches.open(CACHE_NAME).then(cache => {
//                         cache.put(event.request, copy);
//                     });

//                     return response;
//                 })
//                 .catch(() => caches.match(event.request))
//         );

//         return;
//     }

//     // Static assets (JS/CSS/etc.)
//     event.respondWith(
//         fetch(event.request)
//             .then(response => {

//                 const copy = response.clone();

//                 caches.open(CACHE_NAME).then(cache => {
//                     cache.put(event.request, copy);
//                 });

//                 return response;
//             })
//             .catch(() => caches.match(event.request))
//     );
// });

// self.addEventListener("fetch", event => {

//     const url = new URL(event.request.url);

//     // Only handle your own app files
//     if (url.origin !== self.location.origin) {
//         return;
//     }

//     if (event.request.method !== "GET") {
//         return;
//     }

//     event.respondWith(
//         fetch(event.request)
//             .then(response => {

//                 const copy = response.clone();

//                 caches.open(CACHE_NAME).then(cache => {
//                     cache.put(event.request, copy);
//                 });

//                 return response;
//             })
//             .catch(() => caches.match(event.request))
//     );
// });


self.addEventListener("fetch", event => {

    if (event.request.method !== "GET") {
        return;
    }

    const url = new URL(event.request.url);

    if (url.origin !== self.location.origin) {
        return;
    }

    event.respondWith(
        caches.match(event.request).then(cached => {
            return cached || fetch(event.request);
        })
    );

});