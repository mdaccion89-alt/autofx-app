const CACHE_NAME = 'autofx-shell-v6';
const STATIC_PATHS = [
  'manifest.json',
  'icons/autofx-192.svg',
  'icons/autofx-512.svg',
  'models/face_landmarker.task',
  'models/selfie_segmenter.tflite',
  'models/pose_landmarker_lite.task',
  'mediapipe/wasm/vision_wasm_internal.js',
  'mediapipe/wasm/vision_wasm_internal.wasm',
  'mediapipe/wasm/vision_wasm_module_internal.js',
  'mediapipe/wasm/vision_wasm_module_internal.wasm',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const appRoot = new URL('./', self.registration.scope).href;
      const shellResponse = await fetch(appRoot, { cache: 'no-store' });
      if (!shellResponse.ok) throw new Error('Unable to cache the AutoFX app shell.');

      const html = await shellResponse.clone().text();
      const appAssets = Array.from(
        new Set(
          [...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))(?:\?[^"']*)?["']/g)]
            .map((match) => new URL(match[1], appRoot))
            .filter((url) => url.origin === self.location.origin)
            .map((url) => url.href),
        ),
      );

      await cache.put(appRoot, shellResponse);
      const staticAssets = STATIC_PATHS.map((path) => new URL(path, self.registration.scope).href);
      await cache.addAll([...staticAssets, ...appAssets]);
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
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          if (response.ok) {
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone())),
            );
          }
          return response;
        })
        .catch(async () => {
          const appRoot = new URL('./', self.registration.scope).href;
          return (await caches.match(request)) ?? (await caches.match(appRoot));
        }),
    );
    return;
  }

  const isVisionAsset = url.pathname.includes('/models/') || url.pathname.includes('/mediapipe/wasm/');
  if (isVisionAsset || ['image', 'font', 'manifest'].includes(request.destination)) {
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
    return;
  }

  if (['script', 'style'].includes(request.destination)) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          if (response.ok) {
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone())),
            );
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) ?? Response.error()),
    );
  }
});
