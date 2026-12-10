const CACHE = 'flota-rd-v25';
const ASSETS = ['./', './index.html', './styles.css', './bottom-nav.css', './advanced.css', './app.js', './roles.js', './dashboard.css', './dashboard.js', './fuel-ui.css', './manifest.webmanifest'];
const FUEL_STYLES = '<link id="fuel-ui-styles" rel="stylesheet" href="./fuel-ui.css?v=1.0.0">';

self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));

function injectStyles(html) {
  if (html.includes('fuel-ui-styles')) return html;
  return html.includes('</head>') ? html.replace('</head>', `${FUEL_STYLES}</head>`) : `${FUEL_STYLES}${html}`;
}
function htmlResponse(response, html) {
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-store' });
        if (!response.ok) return response;
        const enhanced = htmlResponse(response, injectStyles(await response.clone().text()));
        caches.open(CACHE).then(cache => cache.put(request, enhanced.clone()));
        return enhanced;
      } catch {
        const cached = await caches.match(request) || await caches.match('./index.html');
        if (!cached) return Response.error();
        return htmlResponse(cached, injectStyles(await cached.text()));
      }
    })());
    return;
  }

  event.respondWith(fetch(request, { cache: 'no-store' }).then(response => {
    if (response.ok && request.destination !== 'document') caches.open(CACHE).then(cache => cache.put(request, response.clone()));
    return response;
  }).catch(async () => await caches.match(request) || Response.error()));
});
