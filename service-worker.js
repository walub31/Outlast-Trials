const CACHE_NAME='murkoff-arm-wrestling-v0-13-12';
const APP_SHELL=[
 './index.html',
 './styles.css',
 './game.js',
 './update-manager.js',
 './manifest.json',
 './icon.svg',
 './version.json',
 './assets/reagent-male-portrait.webp',
 './assets/reagent-female-portrait.webp',
 './assets/cell-solo-table.webp',
 './assets/cell-multiplayer-table.webp',
 './assets/cellblock-arena.svg',
 './assets/dr-easterman-crt.webp'
];
const NETWORK_FIRST_PATHS=['/index.html','/styles.css','/game.js','/update-manager.js','/manifest.json'];

self.addEventListener('install',event=>{
 event.waitUntil(
  caches.open(CACHE_NAME)
   .then(cache=>cache.addAll(APP_SHELL))
   .then(()=>self.skipWaiting())
 );
});

self.addEventListener('activate',event=>{
 event.waitUntil(
  caches.keys()
   .then(keys=>Promise.all(
    keys.filter(key=>key.startsWith('murkoff-arm-wrestling-')&&key!==CACHE_NAME)
     .map(key=>caches.delete(key))
   ))
   .then(()=>self.clients.claim())
 );
});

self.addEventListener('message',event=>{
 if(event.data?.type==='SKIP_WAITING')self.skipWaiting();
});

self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 if(url.origin!==self.location.origin)return;

 // The version endpoint must always be checked against the live deployment.
 if(url.pathname.endsWith('/version.json')){
  event.respondWith(
   fetch(event.request,{cache:'no-store'})
    .then(response=>response)
    .catch(()=>caches.match(event.request).then(cached=>cached||caches.match('./version.json')))
  );
  return;
 }

 // Always prefer the deployed app shell. Cached files are an offline fallback,
 // not the first choice, so an installed PWA cannot remain stuck on old JS/CSS.
 const isAppShell=event.request.mode==='navigate'||
  NETWORK_FIRST_PATHS.some(path=>url.pathname.endsWith(path));
 if(isAppShell){
  event.respondWith(
   fetch(event.request,{cache:'no-store'})
    .then(response=>{
     if(response&&response.ok){
      const copy=response.clone();
      caches.open(CACHE_NAME).then(cache=>cache.put(event.request,copy)).catch(()=>{});
     }
     return response;
    })
    .catch(()=>caches.match(event.request).then(cached=>cached||caches.match('./index.html')))
  );
  return;
 }

 // Images and other static assets remain cache-first for fast repeat launches.
 event.respondWith(
  caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
   if(response&&response.ok){
    const copy=response.clone();
    caches.open(CACHE_NAME).then(cache=>cache.put(event.request,copy)).catch(()=>{});
   }
   return response;
  }).catch(()=>caches.match('./index.html')))
 );
});
