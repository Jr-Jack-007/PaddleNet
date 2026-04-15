const CACHE_NAME = 'paddlenet-v1';
const URLS_TO_CACHE = ['/', '/index.html', '/manifest.json'];

// Install event: cache essential files and skip waiting
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(URLS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate event: claim all clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Fetch event: cache-first strategy with network fallback
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip caching external URLs (PeerJS CDN, Google Fonts, Supabase, etc.)
  if (url.origin !== self.location.origin) {
    event.respondWith(fetch(request));
    return;
  }

  // Cache-first strategy: serve from cache, fall back to network
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }

      return fetch(request).then((response) => {
        // Don't cache non-successful responses
        if (!response || response.status !== 200 || response.type === 'error') {
          return response;
        }

        // Clone and cache the response for future use
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(request, responseToCache);
        });

        return response;
      }).catch(() => {
        // If both cache and network fail, return a custom offline response
        // (optional: you could return a cached offline page here)
        return new Response('Offline: Unable to fetch resource', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({ 'Content-Type': 'text/plain' }),
        });
      });
    })
  );
});
