// Aurora Pathshala Service Worker (Installable Android/iOS PWA + Safe Offline Fallback)
const CACHE_NAME = 'aurora-pathshala-v2.5';
const OFFLINE_URL = '/offline.html';

const STATIC_ASSETS = [
  '/',
  '/student',
  '/verify',
  '/offline.html',
  '/manifest.json',
  '/favicon.ico',
  '/icon.png',
  '/apple-icon.png',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/maskable-icon-192x192.png',
  '/icons/maskable-icon-512x512.png',
  '/logos/aurora_pathshala_brand.png',
  '/backgrounds/white-theme-blue-curve.jpg',
];

// Install Event - Pre-cache vital shell & offline assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        STATIC_ASSETS.map((asset) =>
          cache.add(asset).catch(() => {
            // Skip individual optional pre-cache failures silently
          })
        )
      );
    })
  );
  self.skipWaiting();
});

// Activate Event - Clean outdated caches cleanly
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return undefined;
        })
      )
    )
  );
  self.clients.claim();
});

// Allow client app to request immediate activation
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Fetch Event - Never cache /api/ or /auth/; Network-First for pages; Cache-First for immutable assets
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Critical: NEVER intercept API routes, OAuth callbacks, or Next.js dynamic JS chunks
  // (caching dynamic chunks across Vercel deploys causes ChunkLoadError on sidebar switches!)
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/_next/static/chunks/') ||
    url.pathname.startsWith('/_next/data/')
  ) {
    return;
  }

  // Immutable brand media & fonts -> Cache First with background fill
  if (
    request.destination === 'image' ||
    request.destination === 'font' ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/logos/') ||
    url.pathname.startsWith('/backgrounds/')
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => caches.match('/icon.png'));
      })
    );
    return;
  }

  // HTML Navigation -> Network First -> Cached route -> Cached root -> /offline.html
  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(async () => {
          const exactMatch = await caches.match(request);
          if (exactMatch) return exactMatch;
          const rootMatch = await caches.match('/');
          if (rootMatch) return rootMatch;
          const offlineMatch = await caches.match(OFFLINE_URL);
          if (offlineMatch) return offlineMatch;
          return new Response('Offline — please reconnect to load Aurora Pathshala.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain' },
          });
        })
    );
    return;
  }

  // Other same-origin GET assets -> Network First with Cache Fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
