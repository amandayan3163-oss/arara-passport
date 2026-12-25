/**
 * Arara Passport v4.0.0 — Scoped Service Worker
 * STRICT ISOLATION: Only manages caches starting with `arara-passport-` (never touches `portuguese-250`).
 */

const CACHE_PREFIX = 'arara-passport-';
const CACHE_NAME = 'arara-passport-v4.0.0';
const PRECACHE_URLS = [
  './',
  './index.html',
  './src/styles/arara-passport.css?v=4.0.0',
  './src/app.js?v=4.0.0',
  './src/assets/arara/arara_logo_hd.png?v=4.0.0',
  './src/assets/arara/arara_navigator_hd.png?v=4.0.0',
  './src/assets/arara/arara_compare_hd.png?v=4.0.0',
  './src/assets/arara/arara_world_hd.png?v=4.0.0',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
