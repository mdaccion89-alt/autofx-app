const CACHE_NAME = 'autofx-shell-v1';
const STATIC_PATHS = ['/manifest.json', '/icons/autofx-192.svg', '/icons/autofx-512.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const shellResponse = await fetch('/');
      if (!shellResponse.ok) throw new Error('Unable to cache the AutoFX app shell.');

      const html = await shellResponse.clone().text();
      const appAssets = Array.from(
        new Set(
          [...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))(?:\?[^"']*)?["']/g)]
            .map((match) => new URL(match[1], self.location.origin))
            .filter((url) => url.origin === self.location.origin)
            .map((url) => url.href),
        ),
      );

      await cache.put('/', shellResponse);
      await cache.addAll([...STATIC_PATHS, ...appAssets]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('autofx-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone())),
            );
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) ?? (await caches.match('/')),
      ),
    );
    return;
  }

  if (['script', 'style', 'image', 'font', 'manifest'].includes(request.destination)) {
    event.respondWith(
      caches.match(request).then(async (cached) => {
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          event.waitUntil(
            caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone())),
          );
        }
        return response;
      }),
    );
  }
});
