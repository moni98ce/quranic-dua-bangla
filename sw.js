/* All Quranic dua data and fonts are stored together as one version. */
const PREFIX = 'quran-dua-offline-';
const CACHE = PREFIX + 'v18-siratul-mustaqim';
const FILES = ['index.html','privacy.html','app.js','data.js','offline.js','manifest.json','icon-192.png','icon-512.png','icon-180.png','NotoSansBengali-Regular.ttf','NotoSansBengali-Bold.ttf','IndoPak-Nastaleeq-WL-v4.2.1.woff2','credits.html','audit.html','OFL.txt','audio.js','audio-data.js','audio.css','adhan.js','prayer-core.js','prayer-ui.js','prayer.css','ADHAN-LICENSE.txt','devotion-data.js','devotion-ui.js','devotion.css','NotoNaskhArabic-Regular.ttf','NOTO-ARABIC-LICENSE.txt','quran-full-data.js','quran-pronunciation-bn.js','QURAN-PRONUNCIATION-MIT.txt','QURAN-PRONUNCIATION-NOTES.txt','quran-full-ui.js','quran-full.css','DigitalKhattIndoPak-VF.woff2','DIGITALKHATT-MIT.txt','DIGITALKHATT-OFL.txt','learning.css','learning-data.js','learning-core.js','learning-ui.js','pilgrim.css','pilgrim-data.js','pilgrim-ui.js','azan-core.js','azan-ui.js','azan.css','azan-regular.mp3','azan-fajr.mp3','AZAN-AUDIO-LICENSE.txt','kids-audio-data.js','kids-audio-ui.js','kids-audio.css','KIDS-AUDIO-LICENSE.txt','KIDS-AUDIO-SOURCES.csv'];
const URLS = FILES.map(file => new URL(file, self.registration.scope).href);
const INDEX = URLS[0];
const AUDIO_CACHE='dua-audio-alafasy-v1:'+new URL(self.registration.scope).pathname;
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
  if (request.method === 'GET' && url.origin === 'https://cdn.islamic.network' && /^\/quran\/audio\/64\/ar\.alafasy\/\d+\.mp3$/.test(url.pathname) && url.searchParams.get('dua_audio_cache') === '1') {
    event.respondWith((async()=>{const cached=await (await caches.open(AUDIO_CACHE)).match(url.origin+url.pathname);return cached||Response.error()})());
    return;
  }
  // User-initiated personal ayah cache; preserve the older full-surah and dua caches.
  if (request.method === 'GET' && url.origin === 'https://cdn.islamic.network' && /^\/quran\/audio\/(128\/(ar\.alafasy|ar\.hudhaify|ar\.muhammadayyoub)|192\/ar\.abdulbasitmurattal)\/[1-9]\d*\.mp3$/.test(url.pathname) && url.searchParams.get('quran_ayah_cache') === '1') {
    event.respondWith((async()=>{const cached=await (await caches.open('quran-ayah-personal-audio-v1:'+new URL(self.registration.scope).pathname)).match(url.origin+url.pathname);return cached||Response.error()})());
    return;
  }
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const key = request.mode === 'navigate' ? (['privacy.html','credits.html','audit.html'].some(f=>url.pathname.endsWith('/'+f)) ? new URL(url.pathname.split('/').pop(), self.registration.scope).href : INDEX) : URLS.find(asset => asset === url.href);
  if (!key) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    if(cached && /azan-(regular|fajr)\.mp3$/.test(url.pathname) && request.headers.has('Range')){
      const buf=await cached.arrayBuffer(), total=buf.byteLength, range=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range'));
      const bad=()=>new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}});
      if(!range||(!range[1]&&!range[2]))return bad();
      let start=range[1]?Number(range[1]):Math.max(0,total-Number(range[2])),end=range[1]&&range[2]?Math.min(total-1,Number(range[2])):total-1;
      if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=total||end<start)return bad();
      return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+start+'-'+end+'/'+total,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
    }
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
