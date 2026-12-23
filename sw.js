const APP_CACHE = 'bboyzilla-app-v4';
const FONT_CACHE = 'bboyzilla-fonts-v1';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tailwind.css',
  './css/styles.css',
  './js/config.js',
  './js/state.js',
  './js/audio.js',
  './js/timer.js',
  './js/ui.js',
  './js/pwa.js',
  './js/app.js',
  './assets/images/bboyzilla1.webp',
  './assets/images/bboyzilla2.webp',
  './assets/images/bboyzilla3.webp',
  './assets/images/bboyzilla1.jpg',
  './assets/images/bboyzilla2.jpg',
  './assets/images/bboyzilla3.jpg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/audio/zilla1-break.mp3',
  './assets/audio/zilla2-break.mp3',
  './assets/audio/zilla3-break.mp3',
  './assets/audio/zilla4-break.mp3',
  './assets/audio/zilla5-break.mp3',
  './assets/audio/zilla6-break.mp3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const allowed = new Set([APP_CACHE, FONT_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !allowed.has(key)).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept Bandcamp audio/embed traffic
  if (url.hostname.endsWith('bandcamp.com') || url.hostname.endsWith('bcbits.com')) {
    return;
  }

  // Cache Google Fonts with stale-while-revalidate for offline typography
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              cache.put(request, res.clone());
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // Same-origin app shell: cache-first with background refresh + offline index fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(APP_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkFetch = fetch(request)
          .then((res) => {
            if (res && res.ok) {
              cache.put(request, res.clone());
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkFetch);
          return cached;
        }

        const networkRes = await networkFetch;
        if (networkRes) return networkRes;

        if (request.mode === 'navigate') {
          return cache.match('./index.html');
        }
        return Response.error();
      })
    );
  }
});
