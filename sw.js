/* Arara Passport Index v2.0 — Strictly Isolated Cache Namespace (`arara-passport-*` only!)
 * NEVER deletes or interferes with caches from sibling sites (e.g., portuguese-250).
 * Network-first for HTML/JS/CSS/JSON + Cache-first for versioned static HD PNGs.
 * No forced page reload on activate.
 */
const CACHE_PREFIX = 'arara-passport-';
const CACHE_NAME = 'arara-passport-v2.0.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest?v=2.0.0',
  './src/styles/arara-passport.css?v=2.0.0',
  './src/app.js?v=2.0.0',
  './src/engine/scoring.js',
  './src/services/fx.js',
  './src/services/storage.js',
  './src/data/world_map_shapes.js',
  './src/components/PassportBook.js',
  './src/components/RadarChart.js',
  './src/components/WorldMap.js',
  './src/components/VisaStepBar.js',
  './src/components/FxTopBar.js',
  './src/components/Motion.js',
  './src/components/PosterCanvas.js',
  './src/pages/WallPage.js',
  './src/pages/CountryDetailPage.js',
  './src/pages/ComparePage.js',
  './src/pages/ComboPage.js',
  './src/pages/WelcomingPage.js',
  './src/pages/PassPage.js',
  './src/data/countries.json?v=2.0.0',
  './src/data/visa_matrix.json?v=2.0.0',
  './src/data/scores_meta.json?v=2.0.0',
  './src/data/fx_fallback.json?v=2.0.0',
  './src/assets/arara/arara_logo_hd.png?v=2.0.0',
  './src/assets/arara/arara_navigator_hd.png?v=2.0.0',
  './src/assets/arara/arara_compare_hd.png?v=2.0.0',
  './src/assets/arara/arara_world_hd.png?v=2.0.0',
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
