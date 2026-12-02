const CACHE_NAME = 'bustore-pwa-v2';
const WIKI_OFFLINE_CACHE = 'bustore-wiki-offline-v1';
const WIKI_OFFLINE_URL = '/__offline/wikipedia-master-table.json';

const CORE_ASSETS = [
  '/',
  '/mobile',
  '/index.html',
  '/manifest.json',
  '/mobile-manifest.json',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/assets/aistudio/received_28584626341216518_9c48fc9f.jpeg',
  '/assets/developer-google-2.6-profile.png',
  '/assets/developer-google-2.6-profile.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== WIKI_OFFLINE_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'CACHE_WIKIPEDIA_AGGRESSIVE') {
    event.waitUntil(
      (async () => {
        try {
          const shellCache = await caches.open(CACHE_NAME);
          await shellCache.addAll(CORE_ASSETS);
        } catch {
          // ignore shell pre-warm errors
        }

        if (data.payload) {
          try {
            const wikiCache = await caches.open(WIKI_OFFLINE_CACHE);
            const response = new Response(JSON.stringify(data.payload), {
              status: 200,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'public, max-age=31536000',
              },
            });
            await wikiCache.put(WIKI_OFFLINE_URL, response);
          } catch {
            // ignore cache write errors
          }
        }
      })()
    );
  } else if (data.type === 'CLEAR_WIKIPEDIA_AGGRESSIVE') {
    event.waitUntil(caches.delete(WIKI_OFFLINE_CACHE).catch(() => undefined));
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Skip external Firebase / Google APIs so auth & Firestore remain live
  if (url.origin !== self.location.origin) return;

  if (url.pathname === WIKI_OFFLINE_URL) {
    event.respondWith(
      caches.open(WIKI_OFFLINE_CACHE).then((cache) =>
        cache.match(WIKI_OFFLINE_URL).then((cached) => {
          if (cached) return cached;
          return new Response(JSON.stringify({ entries: [] }), {
            status: 404,
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          });
        })
      )
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return networkRes;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});
