/* Страница берётся из сети, а без интернета из кеша. Записи тренировок здесь не хранятся. */
const V='gym-6feef826',FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','inter-tight-cyrillic-wght-normal.woff2','inter-tight-latin-wght-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gym-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.mode==='navigate')e.respondWith(fetch(r).then(x=>{if(x.ok){const c=x.clone();e.waitUntil(caches.open(V).then(k=>k.put('./',c)))}return x}).catch(()=>caches.match('./')));
 else e.respondWith(caches.match(r).then(x=>x||fetch(r)))});
