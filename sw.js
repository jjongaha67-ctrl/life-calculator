const scope = self.registration.scope;
const cachePrefix = `life-calculator:${scope}:`;
const cacheName = `${cachePrefix}v3`;
const indexUrl = new URL('index.html', scope);
const manifestUrl = new URL('manifest.json', scope);
const scopePath = new URL(scope).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([indexUrl, manifestUrl].map((url) => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const oldCaches = (await caches.keys())
      .filter((name) => name.startsWith(cachePrefix) && name !== cacheName);
    await Promise.all(oldCaches.map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirst(request, assetUrl) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      await cache.put(assetUrl, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return (await caches.match(assetUrl, { cacheName })) ?? Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== indexUrl.origin) return;

  if (request.mode === 'navigate' && (url.pathname === scopePath || url.pathname === indexUrl.pathname)) {
    event.respondWith(networkFirst(request, indexUrl.href));
  } else if (url.pathname === manifestUrl.pathname) {
    event.respondWith(networkFirst(request, manifestUrl.href));
  }
});
