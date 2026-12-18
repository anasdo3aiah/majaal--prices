/* مجال برايس — service worker: الشبكة أولًا، والكاش احتياطي لما النت يقطع بس.
   كده أي نشر جديد بيوصل للمستخدم من أول زيارة، ومفيش ملف قديم بيفضل عالق. */
const CACHE = 'majaal-prices-v4';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './logo-mark.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    /* كل ملف بيتجاب من الشبكة لوحده: فشل ملف واحد مايوقفش الباقي،
       وما بيتخزنش أي رد فاضي أو غير سليم */
    await Promise.all(ASSETS.map(async url => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && res.ok) await cache.put(url, res.clone());
      } catch (e) { /* الملف هيتجاب من الشبكة وقت الاستخدام */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  event.respondWith((async () => {
    const isNav = req.mode === 'navigate';
    try {
      const res = await fetch(req, isNav ? { cache: 'no-store' } : { cache: 'no-cache' });
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }
      const hit = await caches.match(req);
      return hit || res;
    } catch (e) {
      const hit = await caches.match(req);
      if (hit) return hit;
      if (isNav) {
        const shell = await caches.match('./index.html');
        if (shell) return shell;
      }
      /* مفيش نت ومفيش نسخة متخزنة: رد خطأ صريح، مش رد فاضي */
      return new Response('offline', { status: 504, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
