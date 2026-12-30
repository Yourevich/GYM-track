/* Страница берётся из сети, а без интернета из кеша. Записи тренировок здесь не хранятся. */
const CACHE = 'gym-0e40f164';
const FILES = ["./","manifest.webmanifest","icon-192.png","icon-512.png","icon-180.png","inter-tight-cyrillic-wght-normal.woff2","inter-tight-latin-wght-normal.woff2"];

self.addEventListener('install', (event) => {
  const save = caches.open(CACHE).then((cache) => cache.addAll(FILES));
  event.waitUntil(save.then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  const clean = caches
    .keys()
    .then((keys) => keys.filter((key) => key.startsWith('gym-') && key !== CACHE))
    .then((old) => Promise.all(old.map((key) => caches.delete(key))));
  event.waitUntil(clean.then(() => self.clients.claim()));
});

async function page(event) {
  try {
    const response = await fetch(event.request);
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put('./', copy)));
    }
    return response;
  } catch {
    return caches.match('./');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') event.respondWith(page(event));
  else event.respondWith(caches.match(request).then((saved) => saved ?? fetch(request)));
});
