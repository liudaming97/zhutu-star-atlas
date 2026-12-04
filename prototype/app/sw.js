/* 《铸途星图》PWA 离线缓存 Service Worker（App Shell 网络优先降级 + 卡面图片按需缓存） */
const SHELL_CACHE = 'zhutu-shell-v6-56';
const ASSET_CACHE = 'zhutu-assets-v6-56';

const CORE_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  '../v2-showcase/cards.css',
  '../v2-showcase/planner.css',
  '../v2-showcase/ornaments.js',
  '../v2-showcase/bleed.js',
  './vendor/leaflet.min.css',
  './vendor/leaflet.min.js',
  './vendor/driver.css',
  './vendor/driver.js.iife.js',
  './app.css',
  './ui-art.css',
  './workspace.css',
  './fonts.css',
  './mobile.css',
  './db.js',
  './place-pools.js',
  './art-synth.js',
  './storage.js',
  './engine.js',
  './itinerary.js',
  './modals.js',
  './ai-planner.js',
  './ontrip.js',
  './route-map.js',
  './guide-export.js',
  './workspace.js',
  './profile-modals.js',
  './custom-footprint.js',
  './ui-art.js',
  './map-bg.js',
  './chroma-fx.js',
  './awaken-fx.js',
  './cast-ceremony.js',
  './card-view.js',
  './poster-studio.js',
  './showcase-binder.js',
  './companion.js',
  './tutorial.js',
  './app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon.ico'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(CORE_SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== SHELL_CACHE && k !== ASSET_CACHE)
          .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // API 接口、在线地理编码、实时气象接口直接走网络（不走缓存）
  if (url.pathname.startsWith('/api/') || url.hostname.includes('nominatim.openstreetmap.org') || url.hostname.includes('open-meteo.com')) return;

  // 卡面原画、静态图片与 ArcGIS / 高德地形瓦片：Cache-First 按需缓存，二次打开地图与图鉴秒开
  const isMapTile = (url.hostname.includes('arcgisonline.com') && url.pathname.includes('/tile/')) || url.hostname.includes('autonavi.com');
  if (isMapTile || req.destination === 'image' || /\.(jpg|jpeg|png|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(cache =>
        cache.match(req).then(hit => {
          if (hit) return hit;
          return fetch(req).then(resp => {
            if (resp && (resp.ok || resp.type === 'opaque') && (isMapTile || url.origin === self.location.origin || url.hostname.includes('cdn.jsdelivr.net'))) {
              cache.put(req, resp.clone());
            }
            return resp;
          }).catch(() => hit);
        })
      )
    );
    return;
  }

  // 代码与页面：Network-First（保证版本更新即生效），离线时无缝降级本地缓存
  if (url.origin === self.location.origin || url.hostname.includes('cdn.jsdelivr.net')) {
    event.respondWith(
      fetch(req).then(resp => {
        if (resp && resp.ok) {
          caches.open(SHELL_CACHE).then(c => c.put(req, resp.clone()));
        }
        return resp;
      }).catch(() => caches.match(req))
    );
  }
});
