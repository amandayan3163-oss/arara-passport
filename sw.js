/**
 * Arara Passport v4.3.4 — Scoped Service Worker
 * STRICT ISOLATION: Only manages caches starting with `arara-passport-` (never touches `portuguese-250`).
 */

const CACHE_PREFIX = 'arara-passport-';
const CACHE_NAME = 'arara-passport-v4.3.4';
const PRECACHE_URLS = [
  './',
  './index.html',
  './src/styles/arara-passport.css?v=4.3.4',
  './src/app.js?v=4.3.4',
  './src/assets/arara/arara_logo_hd.png?v=4.3.4',
  './src/assets/arara/banner_arara_1to1.png?v=4.3.4',
  './src/assets/arara/banner_arara_compact.png?v=4.3.4',
  './src/assets/arara/banner_plan_arara.png?v=4.3.4',
  './src/assets/arara/banner_compare_arara.png?v=4.3.4',
  './src/assets/arara/banner_my_arara.png?v=4.3.4',
  './src/assets/arara/banner_earth_1to1.png?v=4.3.4',
  './src/assets/arara/bento_map.png?v=4.3.4',
  './src/assets/arara/bento_residency.png?v=4.3.4',
  './src/assets/arara/bento_tax.png?v=4.3.4',
  './src/assets/arara/bento_lifestyle.png?v=4.3.4',
  './src/assets/arara/bento_business.png?v=4.3.4',
  './src/assets/arara/bento_risk.png?v=4.3.4',
  './src/assets/arara/bento_combo.png?v=4.3.4',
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

  const isCodeOrData =
    req.mode === 'navigate' ||
    /\.(js|css|html|json|webmanifest)$/i.test(url.pathname);

  event.respondWith(
    fetch(req, isCodeOrData ? { cache: 'no-cache' } : undefined)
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
