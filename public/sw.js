/* AniCOMS service worker — installable PWA + offline/bad-network support.
   Navigations network-first with cached shell fallback, static assets and
   poster artwork cache-first, partner API GETs stale-while-revalidate so
   slow or bad internet still shows the last good data instantly while a
   fresh copy loads behind it. AniList POSTs are handled by the app cache. */
const CACHE = 'anicoms-v4';
const API_CACHE = 'anicoms-api-v1';
const CORE = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg'];
const API_HOSTS = ['api.tvmaze.com', 'itunes.apple.com', 'api.themoviedb.org', 'api.rss2json.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key !== API_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Partner APIs: serve last good copy instantly, refresh behind it.
  if (API_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || network;
      }),
    );
    return;
  }

  // Poster/artwork images from any host: cache-first.
  if (request.destination === 'image') {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok || response.type === 'opaque') {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }).catch(() => new Response('', { status: 504, statusText: 'Offline image' })),
      ),
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(async () => (await caches.match('/index.html')) || new Response('AniCOMS is offline. Reconnect and refresh.', { status: 503, headers: { 'Content-Type': 'text/html' } })),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }).catch(() => new Response('', { status: 504, statusText: 'Offline' })),
    ),
  );
});
