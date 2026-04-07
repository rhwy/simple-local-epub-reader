// ─── Scholar Reader · Service Worker ───────────────────────────────────────
// Caches the app shell and epub.js so the reader works fully offline.
// Version bump forces re-cache on update.

const CACHE_NAME = 'scholar-reader-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  'https://cdn.jsdelivr.net/npm/epubjs@0.3.93/dist/epub.min.js'
];

// ── Install: pre-cache app shell ──────────────────────────────────────────
self.addEventListener('install', (event) => {
  console.log('[SW] Installing Scholar Reader service worker…');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Pre-caching app shell and libraries…');
      return cache.addAll(APP_SHELL);
    }).then(() => {
      console.log('[SW] App shell cached successfully.');
      return self.skipWaiting();
    }).catch((err) => {
      console.error('[SW] Failed to cache app shell:', err);
    })
  );
});

// ── Activate: clean up old caches ─────────────────────────────────────────
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker…');
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => {
          console.log('[SW] Removing old cache:', k);
          return caches.delete(k);
        })
      );
    }).then(() => {
      console.log('[SW] Service worker activated and controlling pages.');
      return self.clients.claim();
    })
  );
});

// ── Fetch: serve from cache, fallback to network ──────────────────────────
self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        console.log('[SW] Serving from cache:', event.request.url);
        return cached;
      }
      console.log('[SW] Fetching from network:', event.request.url);
      return fetch(event.request).then((response) => {
        // Cache successful responses for future offline use
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, clone);
          });
        }
        return response;
      }).catch((err) => {
        console.warn('[SW] Network fetch failed for:', event.request.url, err);
        // Could return a fallback page here if needed
      });
    })
  );
});
