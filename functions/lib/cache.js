/* 《铸途星图》Cloudflare 边缘基础设施公共库（Phase 2-B 模块化收口）
 * 统一管理：来源白名单校验、KV/Edge 共享缓存、D1 共享 POI 坐标库、单 IP 边缘限流
 */

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export function jsonResp(data, status = 200, extraHeaders = null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS, ...(extraHeaders || {}) }
  });
}

export function isAllowedOrigin(request) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return true;
  return /^https:\/\/([a-z0-9-]+\.)?zhutu-star-atlas\.pages\.dev$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$|^chrome-extension:\/\//i.test(origin);
}

export async function sha256Hex(str, len = 24) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(str || '')));
  const full = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  return len > 0 ? full.slice(0, len) : full;
}

export function normKeyPart(s) {
  return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function canonicalizeUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    ['utm_source', 'utm_medium', 'utm_campaign', 'xsec_source', 'xsec_token', 'spm_id_from', 'share_from'].forEach(k => u.searchParams.delete(k));
    return `${u.origin}${u.pathname}${u.search}`.toLowerCase();
  } catch { return normKeyPart(raw); }
}

export async function resolveSharedCachePolicy(body) {
  if (!body || body.noCache === true || body.refresh === true) return null;
  const m = String(body.mode || '');
  const dest = normKeyPart(body.destination);
  if (m === 'dest_photos' && dest) {
    return { key: `v1:photos:${await sha256Hex(`${dest}|${normKeyPart(body.localDest)}`)}`, ttl: 2592000 };
  }
  if (m === 'recommend_transport' && dest) {
    return { key: `v1:trans:${await sha256Hex(`${normKeyPart(body.originCity)}|${dest}|${Number(body.days) || 0}`)}`, ttl: 2592000 };
  }
  if (m === 'recommend_stay' && dest) {
    return { key: `v1:stay:${await sha256Hex(`${dest}|${normKeyPart(body.hotelMode)}|${Number(body.days) || 0}|${normKeyPart(body.budgetTier)}|${normKeyPart(body.userNote)}`)}`, ttl: 1209600 };
  }
  if (m === 'route_expedition' && dest) {
    return { key: `v1:route:${await sha256Hex(`${dest}|${normKeyPart(body.routeStyle)}|${Number(body.spanDays) || 0}|${Number(body.tripDays) || 0}|${normKeyPart(body.userNote)}`)}`, ttl: 2592000 };
  }
  if (m === 'search_guides' && dest) {
    return { key: `v1:guides:${await sha256Hex(`${dest}|${normKeyPart(body.focus || body.topic)}|${Number(body.month) || 0}|${normKeyPart(body.query || body.keyword)}`)}`, ttl: 1209600 };
  }
  if (m === 'import_guide' && body.url && !String(body.rawText || '').trim()) {
    return { key: `v1:impurl:${await sha256Hex(`${dest}|${canonicalizeUrl(body.url)}`)}`, ttl: 2592000 };
  }
  if (m === 'place_deck' && dest && !(Array.isArray(body.excludeNames) && body.excludeNames.length > 0)) {
    const cats = Array.isArray(body.categories) ? [...body.categories].sort().join(',') : '';
    return { key: `v1:deck:${await sha256Hex(`${dest}|${cats}|${normKeyPart(body.userNote || body.focus)}|${Number(body.days) || 0}`)}`, ttl: 1209600 };
  }
  if (m === 'generate_checklist' && dest) {
    return { key: `v1:chk:${await sha256Hex(`${dest}|${Number(body.month) || 0}|${normKeyPart(body.companionsMode)}|${Number(body.days) || 0}`)}`, ttl: 2592000 };
  }
  return null;
}

export async function sharedCacheGet(env, key) {
  if (!key) return null;
  if (env && env.ATLAS_CACHE) {
    try {
      const val = await env.ATLAS_CACHE.get(key, 'json');
      if (val && val.ok) return { data: val, src: 'HIT-KV' };
    } catch (_) {}
  }
  try {
    if (typeof caches !== 'undefined' && caches.default) {
      const req = new Request(`https://cache.zhutu-star-atlas.internal/${encodeURIComponent(key)}`);
      const hit = await caches.default.match(req);
      if (hit) {
        const val = await hit.json().catch(() => null);
        if (val && val.ok) return { data: val, src: 'HIT-EDGE' };
      }
    }
  } catch (_) {}
  return null;
}

export function sharedCachePut(env, waitUntil, key, data, ttl) {
  if (!key || !data || !data.ok) return;
  const payload = JSON.stringify(data);
  const run = async () => {
    if (env && env.ATLAS_CACHE) {
      try { await env.ATLAS_CACHE.put(key, payload, { expirationTtl: ttl }); } catch (_) {}
    }
    try {
      if (typeof caches !== 'undefined' && caches.default) {
        const req = new Request(`https://cache.zhutu-star-atlas.internal/${encodeURIComponent(key)}`);
        await caches.default.put(req, new Response(payload, {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttl}` }
        }));
      }
    } catch (_) {}
  };
  if (typeof waitUntil === 'function') waitUntil(run());
  else run();
}

let d1PoiReady = false;
async function ensurePoiTable(db) {
  if (!db || d1PoiReady) return Boolean(db);
  try {
    await db.prepare(
      'CREATE TABLE IF NOT EXISTS poi_geo_cache (k TEXT PRIMARY KEY, dest TEXT, name TEXT, local_name TEXT, lat REAL, lng REAL, coord_sys TEXT, src TEXT, updated_at INTEGER)'
    ).run();
    d1PoiReady = true;
    return true;
  } catch (_) { return false; }
}

export async function d1GeoBatchRead(db, destKey, names) {
  const map = new Map();
  if (!db || !names.length) return map;
  if (!(await ensurePoiTable(db))) return map;
  try {
    const keys = names.slice(0, 32).map(n => `${destKey}::${normKeyPart(n)}`);
    const ph = keys.map(() => '?').join(',');
    const res = await db.prepare(`SELECT name, local_name, lat, lng, coord_sys, src FROM poi_geo_cache WHERE k IN (${ph})`).bind(...keys).all();
    for (const r of (res && res.results) || []) {
      if (r && r.name && Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lng))) {
        map.set(r.name, { name: r.name, localName: r.local_name || '', lat: Number(r.lat), lng: Number(r.lng), coordSys: r.coord_sys || 'wgs84', src: `d1_${r.src || 'geo'}` });
      }
    }
  } catch (_) {}
  return map;
}

export async function d1GeoBatchWrite(db, waitUntil, destKey, hits) {
  if (!db || !hits.length) return;
  const run = async () => {
    if (!(await ensurePoiTable(db))) return;
    const now = Date.now();
    try {
      const stmts = hits.slice(0, 32).map(h =>
        db.prepare('INSERT OR REPLACE INTO poi_geo_cache (k, dest, name, local_name, lat, lng, coord_sys, src, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(`${destKey}::${normKeyPart(h.name)}`, destKey, h.name, h.localName || '', h.lat, h.lng, h.coordSys || 'wgs84', String(h.src || 'geo').replace(/^d1_/, ''), now)
      );
      await db.batch(stmts);
    } catch (_) {}
  };
  if (typeof waitUntil === 'function') waitUntil(run());
  else await run();
}

const memRateMap = new Map();
export async function checkRateLimit(request, env, { prefix = 'rl', limit = 45, windowMs = 600000, bypass = false } = {}) {
  if (bypass) return { ok: true };
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
  const bucket = Math.floor(Date.now() / windowMs);
  const ttlSec = Math.max(60, Math.ceil(windowMs / 1000) + 60);
  const rk = `${prefix}:${ip}:${bucket}`;
  if (env && env.ATLAS_CACHE) {
    try {
      const cur = Number(await env.ATLAS_CACHE.get(rk)) || 0;
      if (cur >= limit) return { ok: false, retrySec: 120 };
      await env.ATLAS_CACHE.put(rk, String(cur + 1), { expirationTtl: ttlSec });
      return { ok: true };
    } catch (_) {}
  }
  const cur = memRateMap.get(rk) || 0;
  if (cur >= limit) return { ok: false, retrySec: 120 };
  memRateMap.set(rk, cur + 1);
  if (memRateMap.size > 500) memRateMap.clear();
  return { ok: true };
}
