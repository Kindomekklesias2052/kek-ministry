const CACHE_NAME = 'kek-portal-v41';
const CORE_ASSETS = [
  './',
  './index.html',
  './about/',
  './book-session/',
  './aaron-and-hur/',
  './giving/',
  './resources/',
  './watches/',
  './testimonies/',
  './newsletters.html',
  './data/newsletters.json',
  './data/academy-curriculum.json',
  './portal.html',
  './verify/',
  './privacy.html',
  './assets/kek-theme.css',
  './assets/kek-shell.js',
  './assets/kek-academy.js',
  './assets/kek-video-facade.js',
  './assets/kek-ai-config.js',
  './assets/img/kek-emblem.webp',
  './manifest.json',
  './kek-icon-192.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  // Never intercept cross-origin requests (Archive.org audio streams, Firebase, VDO.Ninja, Apps Script)
  // or HTTP byte-range / media streaming requests so 206 Partial Content seeking works natively on Android & iOS.
  if (reqUrl.origin !== self.location.origin) return;
  if (event.request.headers.has('range')) return;
  const dest = event.request.destination || '';
  if (dest === 'audio' || dest === 'video') return;
  if (/\.apk$/i.test(reqUrl.pathname)) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
