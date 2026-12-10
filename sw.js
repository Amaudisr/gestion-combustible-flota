const CACHE = 'flota-rd-v23';
const ASSETS = ['./', './index.html', './styles.css', './bottom-nav.css', './advanced.css', './app.js', './roles.js', './dashboard.css', './dashboard.js', './manifest.webmanifest'];
const PAGE_VISIBILITY_FIX = '<style id="dashboard-page-visibility-fix">#inicio.dashboard-home.page:not(.active){display:none!important}#inicio.dashboard-home.page.active{display:block!important}</style>';

self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));

function enhanceHtml(html) {
  if (!html.includes('dashboard.js')) html = html.replace('</head>', '<link rel="stylesheet" href="./dashboard.css?v=1.5.2"><script src="./dashboard.js?v=1.5.2" defer></script></head>');
  if (!html.includes('dashboard-page-visibility-fix')) html = html.replace('</head>', `${PAGE_VISIBILITY_FIX}</head>`);
  return html;
}
function responseWithHtml(response, html) {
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
        const enhanced = responseWithHtml(response, enhanceHtml(await response.clone().text()));
        caches.open(CACHE).then(cache => cache.put(request, enhanced.clone()));
        return enhanced;
      } catch {
        const cached = await caches.match(request) || await caches.match('./index.html');
        if (!cached) return Response.error();
        return responseWithHtml(cached, enhanceHtml(await cached.text()));
      }
    })());
    return;
  }

  event.respondWith(fetch(request, { cache: 'no-store' }).then(response => {
    if (response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
    return response;
  }).catch(async () => await caches.match(request) || Response.error()));
});
