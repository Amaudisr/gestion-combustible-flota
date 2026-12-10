const CACHE='flota-rd-v21';
const ASSETS=['./','./index.html','./styles.css','./bottom-nav.css','./advanced.css','./app.js','./roles.js','./dashboard.css','./dashboard.js','./manifest.webmanifest'];

self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));

async function addDashboard(html){
  if(!html.includes('dashboard.js')){
    const additions='<link rel="stylesheet" href="./dashboard.css?v=1.5.0"><script src="./dashboard.js?v=1.5.0" defer></script>';
    html=html.includes('</head>')?html.replace('</head>',`${additions}</head>`):`${additions}${html}`;
  }
  return html;
}
function htmlResponse(response,html){
  const headers=new Headers(response.headers);
  headers.delete('content-length');headers.delete('content-encoding');
  headers.set('Cache-Control','no-cache');
  return new Response(html,{status:response.status,statusText:response.statusText,headers});
}

self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request);
        if(response.ok){const html=await addDashboard(await response.clone().text());const enhanced=htmlResponse(response,html);const copy=enhanced.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));return enhanced;}
        return response;
      }catch(error){
        const cached=await caches.match(request)||await caches.match('./index.html');
        if(!cached)return Response.error();
        const html=await addDashboard(await cached.text());return htmlResponse(cached,html);
      }
    })());
    return;
  }
  event.respondWith(fetch(request).then(response=>{
    if(response&&response.ok)caches.open(CACHE).then(cache=>cache.put(request,response.clone()));
    return response;
  }).catch(async()=>await caches.match(request)||Response.error()));
});
