// Only the public offline notice is cached. Never cache API, game state, GPS,
// authentication, camera data, HTML app shell, or model downloads here.
const CACHE='faceshooter-install-v23';
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.add('/offline.html')).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('faceshooter-install-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/')||r.mode!=='navigate')return;event.respondWith(fetch(r).catch(async()=>await caches.match('/offline.html')||new Response('FaceShooter: internet required',{status:503,headers:{'Content-Type':'text/plain'}})));});
