/* ARARA GLOBAL 2.0 — Strictly Isolated Service Worker (`arara-passport-*` namespace ONLY) */
const CACHE_PREFIX = 'arara-passport-';
const CACHE_NAME = 'arara-passport-v3.0.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest?v=3.0.0',
  './src/styles/arara-passport.css?v=3.0.0',
  './src/app.js?v=3.0.0',
  './data/countries/index.json?v=3.0.0',
  './data/countries/profiles.json?v=3.0.0',
  './data/visas/matrix_core50.json?v=3.0.0',
  './data/scores/meta.json?v=3.0.0',
  './data/fx_fallback.json?v=3.0.0',
  './data/citizenship/rules.json?v=3.0.0',
  './src/assets/arara/arara_logo_hd.png?v=3.0.0',
  './src/assets/arara/arara_navigator_hd.png?v=3.0.0',
  './src/assets/arara/arara_compare_hd.png?v=3.0.0',
  './src/assets/arara/arara_world_hd.png?v=3.0.0',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isStaticMedia = /\.(png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname);
  if (isStaticMedia) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first with offline cache fallback for HTML/JS/CSS/JSON shards
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
