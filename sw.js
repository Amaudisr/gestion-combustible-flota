const CACHE = 'flota-rd-v24';
const ASSETS = ['./', './index.html', './styles.css', './bottom-nav.css', './advanced.css', './app.js', './roles.js', './dashboard.css', './dashboard.js', './manifest.webmanifest'];

self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith(fetch(request, { cache: 'no-store' }).then(response => {
    if (response.ok && request.mode !== 'navigate') caches.open(CACHE).then(cache => cache.put(request, response.clone()));
    return response;
  }).catch(async () => await caches.match(request) || Response.error()));
});
