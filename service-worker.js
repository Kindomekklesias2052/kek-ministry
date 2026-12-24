const CACHE_NAME = 'kek-portal-v38';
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
  './portal.html',
  './privacy.html',
  './assets/kek-theme.css',
  './assets/kek-shell.js',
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
