/* Kiwi Roam service worker. Built by the kiwi-sw plugin in vite.config.ts,
 * which fills in VERSION and the app-shell file list. */
const VERSION = '__VERSION__';
const SHELL_FILES = __SHELL__;
const DATA_FILES = __DATA__;

const SHELL = `kr-shell-${VERSION}`;
const DATA = 'kr-data-v1'; // place GeoJSON: stale-while-revalidate
const MAP = 'kr-map-v1'; // basemap style, tiles, glyphs, sprites, web fonts
const MAP_MAX = 2500;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      await (await caches.open(SHELL)).addAll(SHELL_FILES);
      await (await caches.open(DATA)).addAll(DATA_FILES);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith('kr-shell-') && key !== SHELL) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function staleWhileRevalidate(cacheName, request, event) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreVary: true });
  const fresh = fetch(request)
    .then((res) => {
      if (res.ok) {
        cache.put(request, res.clone());
        if (cacheName === MAP && Math.random() < 0.02) trim(MAP, MAP_MAX);
      }
      return res;
    })
    .catch(() => hit || Response.error());
  if (hit) {
    event.waitUntil(fresh);
    return hit;
  }
  return fresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // pages: network first, so a new release shows up; the cached shell offline
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match('/', { ignoreSearch: true, ignoreVary: true })) || Response.error()));
    return;
  }
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/places/')) {
      event.respondWith(staleWhileRevalidate(DATA, request, event));
      return;
    }
    // hashed build files and icons never change under the same name
    event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request)));
    return;
  }
  if (url.hostname === 'tiles.openfreemap.org' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(MAP, request, event));
  }
  // anything else (photos, LINZ, Wikipedia): straight to the network
});
