/* 《铸途星图》PWA 离线缓存 Service Worker（Phase 1-A：代码壳与媒体缓存永久解耦 + SWR 秒开） */
const SHELL_CACHE = 'zhutu-shell-v7-04';
const ASSET_CACHE = 'zhutu-media-v1'; // 独立持久媒体库：代码升级永不清空 283 张卡面与地图瓦片！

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
  './app.css',
  './ui-art.css',
  './fonts.css',
  './mobile.css',
  './db.js',
  './art-synth.js',
  './region-adapter.js',
  './modal-manager.js',
  './storage.js',
  './engine.js',
  './modals.js',
  './lazy-loader.js',
  './ontrip.js',
  './ui-art.js',
  './map-bg.js',
  './chroma-fx.js',
  './awaken-fx.js',
  './cast-ceremony.js',
  './card-view.js',
  './profile-modals.js',
  './companion.js',
  './beta-feedback.js',
  './app.js',
  './icons/icon-192.png',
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

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const tm = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(req).then(r => { clearTimeout(tm); resolve(r); }, e => { clearTimeout(tm); reject(e); });
  });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // API 接口、在线地理编码、实时气象接口直接走网络（不走缓存）
  if (url.pathname.startsWith('/api/') || url.hostname.includes('nominatim.openstreetmap.org') || url.hostname.includes('open-meteo.com')) return;

  // 卡面原画、静态图片、字体与 ArcGIS / 高德地形瓦片：Cache-First 永久独立缓存，跨版本零失效
  const isMapTile = (url.hostname.includes('arcgisonline.com') && url.pathname.includes('/tile/')) || url.hostname.includes('autonavi.com');
  if (isMapTile || req.destination === 'image' || /\.(jpg|jpeg|png|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(cache =>
        cache.match(req).then(hit => {
          if (hit) return hit;
          return fetch(req).then(resp => {
            if (resp && (resp.ok || resp.type === 'opaque') && (isMapTile || url.origin === self.location.origin || url.hostname.includes('zeoseven.com'))) {
              cache.put(req, resp.clone());
            }
            return resp;
          }).catch(() => hit);
        })
      )
    );
    return;
  }

  // HTML 入口：Network-First（2.5s 超时快速降级缓存，保证发版秒同步且弱网不白屏）
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      fetchWithTimeout(req, 2500).then(resp => {
        if (resp && resp.ok) caches.open(SHELL_CACHE).then(c => c.put(req, resp.clone()));
        return resp;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // JS/CSS 静态代码：Stale-While-Revalidate（有缓存 <20ms 秒开，后台静默拉最新）
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(cache =>
        cache.match(req).then(cached => {
          const net = fetch(req).then(resp => {
            if (resp && resp.ok) cache.put(req, resp.clone());
            return resp;
          }).catch(() => cached);
          return cached || net;
        })
      )
    );
  }
});
