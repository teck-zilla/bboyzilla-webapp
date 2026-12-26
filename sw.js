const APP_CACHE = 'bboyzilla-app-v11';
const FONT_CACHE = 'bboyzilla-fonts-v1';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './favicon.ico',
  './manifest.webmanifest',
  './css/tailwind.css',
  './css/styles.css',
  './js/config.js',
  './js/i18n.js',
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
  './assets/icons/favicon-16x16.png',
  './assets/icons/favicon-32x32.png',
  './assets/icons/favicon-48x48.png',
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

function isMediaAsset(pathname) {
  return /\.(mp3|wav|ogg|m4a|webp|jpg|jpeg|png|svg|ico)$/i.test(pathname);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Let browser handle HTTP Range requests (e.g. HTML5 <audio> streaming) directly
  if (request.headers.has('range')) return;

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
            if (res && (res.status === 200 || res.type === 'opaque')) {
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

  if (url.origin !== self.location.origin) return;

  // Media assets (audio loops, images, icons): cache-first with offline support
  if (isMediaAsset(url.pathname)) {
    event.respondWith(
      caches.open(APP_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;

        const networkRes = await fetch(request).catch(() => null);
        if (networkRes && networkRes.status === 200) {
          cache.put(request, networkRes.clone());
        }
        return networkRes || Response.error();
      })
    );
    return;
  }

  // App code (HTML, JS, CSS, manifest): network-first so updates go live immediately,
  // falling back cleanly to cache when offline.
  event.respondWith(
    caches.open(APP_CACHE).then(async (cache) => {
      try {
        const networkRes = await fetch(request);
        if (networkRes && networkRes.status === 200) {
          cache.put(request, networkRes.clone());
        }
        return networkRes;
      } catch (_) {
        const cached = await cache.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return cache.match('./index.html');
        }
        return Response.error();
      }
    })
  );
});
