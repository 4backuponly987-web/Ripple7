const CACHE='ripple-v2-restored-offline';
const SCOPE=self.registration.scope;
const INDEX=new URL('index.html',SCOPE).href;
const ROOT=new URL('',SCOPE).href;
const ASSETS=[
  INDEX,
  ROOT,
  new URL('manifest.webmanifest',SCOPE).href,
  new URL('icon-192.png',SCOPE).href,
  new URL('icon-512.png',SCOPE).href
];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    for(const url of ASSETS){
      try{
        const r=await fetch(url,{cache:'reload'});
        if(r&&r.ok)await cache.put(url,r.clone());
      }catch(_){}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;

  if(event.request.mode==='navigate'){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const r=await fetch(event.request);
        if(r&&r.ok){await cache.put(INDEX,r.clone());return r}
      }catch(_){}
      return (await cache.match(INDEX)) || (await cache.match(ROOT)) || Response.error();
    })());
    return;
  }

  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=await cache.match(event.request,{ignoreSearch:true});
    if(hit)return hit;
    try{
      const r=await fetch(event.request);
      if(r&&r.ok)await cache.put(event.request,r.clone());
      return r;
    }catch(_){return Response.error()}
  })());
});