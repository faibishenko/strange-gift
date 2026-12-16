/*
 * Service Worker «Странный подарок»: cache-first, вся игра работает офлайн.
 * При любом изменении файлов игры увеличь CACHE_VERSION — тогда телефон
 * скачает новую версию. Папка gift/ НЕ кэшируется (всегда из сети).
 */
const CACHE_VERSION = 'v6';
const CACHE_NAME = 'strange-gift-' + CACHE_VERSION;

const ASSETS = [
  './',
  './index.html',
  './config.js',
  './manifest.webmanifest',
  './css/style.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './img/us.png',
  './js/core/util.js',
  './js/core/gfx.js',
  './js/core/font.js',
  './js/core/fx.js',
  './js/core/audio.js',
  './js/core/save.js',
  './js/core/input.js',
  './js/core/ui.js',
  './js/core/level.js',
  './js/core/main.js',
  './js/data/sprites.js',
  './js/data/levels.js',
  './js/lib/qr.js',
  './js/scenes/title.js',
  './js/scenes/map.js',
  './js/scenes/final.js',
  './js/levels/level1.js',
  './js/levels/level2.js',
  './js/levels/level3.js',
  './js/levels/level4.js',
  './js/levels/level5.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith('strange-gift-') && k !== CACHE_NAME)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Страница-подсказка — всегда из сети, никогда не кэшируем
  if (url.pathname.indexOf('/gift/') !== -1) return;

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).catch(() => {
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
