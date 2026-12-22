/* OUTLAST TRIALS PWA updater — build 2.0.0 */
const CACHE_NAME = 'outlast-trials-v2-0-0';
const CACHE_PREFIX = 'outlast-trials-';
const APP_FILES = [
  './',
  './index.html',
  './styles.css',
  './game.js',
  './update-manager.js',
  './manifest.json',
  './version.json',
  './icon-192.png',
  './icon-512.png',
  './easterman-broadcast.jpg',
  './easterman-line-01.mp3',
  './easterman-line-02.mp3',
  './easterman-line-03.mp3',
  './easterman-line-04.mp3',
  './easterman-line-05.mp3'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const scopeUrl = new URL(self.registration.scope);
  if (url.origin !== scopeUrl.origin || !url.pathname.startsWith(scopeUrl.pathname)) return;

  // Version metadata must always come from GitHub Pages, never a stale app cache.
  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(request, { cache: 'no-store' })
      .catch(() => caches.open(CACHE_NAME).then(cache => cache.match('./version.json'))));
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        const fallback = await cache.match('./index.html');
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
