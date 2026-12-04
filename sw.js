// Bump CACHE_NAME whenever you change files, so old copies are replaced.
const CACHE_NAME = 'nexora-v11';
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/storage.js',
  './js/config.js',
  './js/sync.js',
  './js/ui.js',
  './js/registry.js',
  './js/backup.js',
  './js/gate.js',
  './js/shell.js',
  './apps/dashboard/app.js',
  './apps/focus-timer/app.js',
  './apps/portfolio/app.js',
  './apps/habit-tracker/app.js',
  './apps/timetable/app.js',
  './apps/maths-log/app.js',
  './apps/sales-log/app.js',
  './apps/idea-inbox/app.js',
  './apps/lead-tracker/app.js',
  './apps/money/app.js',
  './apps/settings/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first: use the internet when online (so updates arrive),
// fall back to the saved copy when offline.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Never cache anything from the sync server (it is private to each account).
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || caches.match('./index.html')))
  );
});
