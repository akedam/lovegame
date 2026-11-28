const prefix = 'hai-minh:' + self.registration.scope + ':';
const cacheName = prefix + 'v2';
const siteFiles = [
  './', './index.html', './game.js', './questions.json',
  './manifest.webmanifest', './app-icon.png', './app-icon.svg'
];
const urls = new Set(siteFiles.map(file => new URL(file, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(siteFiles.map(file => new Request(new URL(file, self.registration.scope), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  url.search = '';
  if (request.method !== 'GET' || !urls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const latest = await fetch(request, { cache: 'no-cache' });
      if (latest.ok) {
        try {
          await cache.put(url.href, latest.clone());
        } catch {
          // A full cache should not interrupt online play.
        }
        return latest;
      }
      return (await cache.match(url.href)) ?? latest;
    } catch {
      return (await cache.match(url.href)) ?? Response.error();
    }
  })());
});
