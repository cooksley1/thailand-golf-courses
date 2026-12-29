const V='thai-golf-v13';const CORE=['/','/index.html','/styles.css','/app.js','/legal.html','/manifest.webmanifest','/icon.svg','/data/index.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE).then(()=>fetch('/data/index.json').then(r=>r.json()).then(m=>c.addAll(Array.from({length:m.chunks},(_,i)=>'/data/courses-'+i+'.json'))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==V+'-img').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET')return;
 if(u.pathname.startsWith('/api/'))return; // network only, app queues offline writes
 if(u.origin===location.origin){
  // App shell: network first so fixes land at once, cache fallback offline.
  // Course data: cache first, refreshed in background.
  const isData=u.pathname.startsWith('/data/');
  e.respondWith(caches.open(V).then(async c=>{
   const hit=await c.match(e.request,{ignoreSearch:true});
   const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);
   return isData?(hit||net):(await net)||hit;
  }));return;}
 // photos etc: cache first
 e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();caches.open(V+'-img').then(cc=>cc.put(e.request,c))}return r}).catch(()=>hit)));
});
