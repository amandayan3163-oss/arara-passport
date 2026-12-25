/* Arara Passport Index — Network-First Code/Data + Offline Fallback Service Worker */
const CACHE_NAME = 'arara-passport-v1.0.1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/styles/arara-passport.css',
  './src/app.js',
  './src/engine/scoring.js',
  './src/services/fx.js',
  './src/services/storage.js',
  './src/components/PassportBook.js',
  './src/components/RadarChart.js',
  './src/components/WorldMap.js',
  './src/components/PosterCanvas.js',
  './src/pages/WallPage.js',
  './src/pages/CountryDetailPage.js',
  './src/pages/ComparePage.js',
  './src/pages/ComboPage.js',
  './src/pages/WelcomingPage.js',
  './src/pages/PassPage.js',
  './src/data/countries.json',
  './src/data/visa_matrix.json',
  './src/data/scores_meta.json',
  './src/data/fx_fallback.json',
  './src/assets/arara/arara_logo_head.png',
  './src/assets/arara/parrot_s3_travel.png',
  './src/assets/arara/parrot_scale.png',
  './src/assets/arara/parrot_cash.png',
  './src/assets/arara/parrot_trophy.png',
  './src/assets/arara/parrot_diamond.png',
  './src/assets/arara/parrot_wand.png',
  './src/assets/arara/parrot_champ_leap.png',
  './src/assets/arara/parrot_point.png',
  './src/assets/arara/parrot_s1_daily.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // Let live FX API bypass SW so fx.js handles 12h TTL & fallback cleanly
  if (url.origin !== self.location.origin) return;

  const isStaticMedia = /\.(png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname);

  if (isStaticMedia) {
    // Cache-first for static Arara mascot images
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

  // Network-first with offline cache fallback for HTML, JS, CSS, JSON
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
