/* All Quranic dua data and fonts are stored together as one version. */
const PREFIX = 'quran-dua-offline-';
const CACHE = PREFIX + 'v5-indopak';
const FILES = ['index.html','privacy.html','app.js','data.js','offline.js','manifest.json','icon-192.png','icon-512.png','NotoSansBengali-Regular.ttf','NotoSansBengali-Bold.ttf','IndoPak-Nastaleeq-WL-v4.2.1.woff2','credits.html','audit.html','OFL.txt'];
const URLS = FILES.map(file => new URL(file, self.registration.scope).href);
const INDEX = URLS[0];
async function completeCache() {
  const cache = await caches.open(CACHE);
  return (await Promise.all(URLS.map(url => cache.match(url)))).every(Boolean);
}
async function download() {
  const cache = await caches.open(CACHE);
  await cache.addAll(URLS.map(url => new Request(url, {cache:'reload'})));
  if (!await completeCache()) throw new Error('Incomplete offline download');
}
self.addEventListener('install', event => event.waitUntil((async () => {
  await download();
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  if (await completeCache()) {
    await Promise.all((await caches.keys()).filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const key = request.mode === 'navigate' ? (['privacy.html','credits.html','audit.html'].some(f=>url.pathname.endsWith('/'+f)) ? new URL(url.pathname.split('/').pop(), self.registration.scope).href : INDEX) : URLS.find(asset => asset === url.href);
  if (!key) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    return cached || fetch(request);
  })());
});
self.addEventListener('message', event => {
  if (!event.ports[0] || !['CHECK_OFFLINE','REPAIR_OFFLINE'].includes(event.data?.type)) return;
  event.waitUntil((async () => {
    try {
      if (event.data.type === 'REPAIR_OFFLINE' && !await completeCache()) await download();
      event.ports[0].postMessage({ready:await completeCache()});
    } catch {event.ports[0].postMessage({ready:false});}
  })());
});
