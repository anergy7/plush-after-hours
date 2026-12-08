// Offline shell. Network-first so a new deploy is picked up on the next load,
// with the cache as a fallback when the player is offline.
const CACHE='claw-together-v18';
const CORE=['./','./index.html','./admin.html','./arcade-config.json','./style.css','./app.js','./audio.js','./i18n.js','./analytics.js','./machine.js','./plush.js','./cabinet-art.js','./catalog.js','./rules.js','./storage.js','./challenge.js','./software.js','./growth.js','./config.js','./ugc.js','./icons/apple-touch-icon.png','./volume.js','./shapes.js','./vendor/three.module.min.js','./vendor/three.core.min.js','./vendor/cannon-es.js','./manifest.webmanifest','./icons/icon-192.png',...Array.from({length:72},(_,i)=>'./art/'+i+'.webp')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
 e.respondWith(fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res})
  .catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
});
