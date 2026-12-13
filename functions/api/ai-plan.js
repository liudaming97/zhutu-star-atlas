/* Cloudflare Pages Function: POST /api/ai-plan
 * 双引擎 AI 代理：优先阿里云百炼通义千问（OpenAI 兼容接口，国内/香港节点直连稳定，单 Key 覆盖文本 + 多模态识图）
 * 并兼容保留 Google Gemini Flash 自动兜底。
 *
 * 环境变量：
 * - DASHSCOPE_API_KEY（或 QWEN_API_KEY）：阿里云百炼 API Key（推荐必填）
 * - QWEN_MODEL（可选，默认 qwen-plus）、QWEN_VL_MODEL（可选，默认 qwen-vl-max）
 * - DASHSCOPE_BASE_URL（可选，默认 https://dashscope.aliyuncs.com/compatible-mode/v1）
 * - GEMINI_API_KEY（可选兜底）、GEMINI_MODEL（可选）、AI_PROVIDER（可选：qwen | gemini | auto）
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS }
  });
}

function resolveEngineConfig(env, userKeyRaw = '') {
  const userKey = String(userKeyRaw || '').trim();
  const userIsQwen = /^sk-/i.test(userKey);
  const userIsGemini = /^AIza/i.test(userKey);
  const qwenKey = String((env && (env.DASHSCOPE_API_KEY || env.QWEN_API_KEY)) || (userIsQwen ? userKey : '') || '').trim();
  const geminiKey = String((env && env.GEMINI_API_KEY) || (userIsGemini ? userKey : (!userIsQwen ? userKey : '')) || '').trim();
  const qwenBaseUrl = String((env && env.DASHSCOPE_BASE_URL) || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '');
  const qwenTextPref = String((env && env.QWEN_MODEL) || 'qwen-plus').trim();
  const qwenVlPref = String((env && env.QWEN_VL_MODEL) || 'qwen-vl-max').trim();
  const geminiPref = String((env && env.GEMINI_MODEL) || 'gemini-3.5-flash-lite').trim();
  const prefer = String((env && env.AI_PROVIDER) || 'auto').toLowerCase();

  return {
    qwenKey,
    geminiKey,
    qwenBaseUrl,
    qwenTextModels: [...new Set([qwenTextPref, 'qwen-flash', 'qwen-plus'])].slice(0, 2),
    qwenVlModels: [...new Set([qwenVlPref, 'qwen-vl-max', 'qwen-vl-plus'])].slice(0, 2),
    geminiModels: [...new Set([geminiPref, 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash'])].slice(0, 3),
    prefer
  };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet({ env }) {
  const cfg = resolveEngineConfig(env);
  const useQwen = Boolean(cfg.qwenKey) && !(cfg.prefer === 'gemini' && cfg.geminiKey);
  return jsonResp({
    ok: true,
    configured: Boolean(cfg.qwenKey || cfg.geminiKey),
    hasAmap: Boolean(env && env.AMAP_KEY),
    hasKV: Boolean(env && env.ATLAS_CACHE),
    hasD1: Boolean(env && env.ATLAS_DB),
    provider: useQwen ? 'qwen' : (cfg.geminiKey ? 'gemini' : 'none'),
    model: useQwen ? cfg.qwenTextModels[0] : cfg.geminiModels[0]
  });
}

/* ==================== Phase 1-C：KV 全局共享缓存 + D1 持久化 POI 坐标库 + 边缘防刷 ==================== */
async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(str || '')));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
}

function normKeyPart(s) {
  return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function canonicalizeUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    ['utm_source', 'utm_medium', 'utm_campaign', 'xsec_source', 'xsec_token', 'spm_id_from', 'share_from'].forEach(k => u.searchParams.delete(k));
    return `${u.origin}${u.pathname}${u.search}`.toLowerCase();
  } catch { return normKeyPart(raw); }
}

async function resolveSharedCachePolicy(body) {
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

async function sharedCacheGet(env, key) {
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

function sharedCachePut(env, waitUntil, key, data, ttl) {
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

async function d1GeoBatchRead(db, destKey, names) {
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

async function d1GeoBatchWrite(db, waitUntil, destKey, hits) {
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
async function checkRateLimit(request, env, isUserOwnKey) {
  if (isUserOwnKey) return { ok: true };
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
  const bucket = Math.floor(Date.now() / 600000); // 10 分钟窗口
  const limit = 45;
  const rk = `rl:${ip}:${bucket}`;
  if (env && env.ATLAS_CACHE) {
    try {
      const cur = Number(await env.ATLAS_CACHE.get(rk)) || 0;
      if (cur >= limit) return { ok: false, retrySec: 120 };
      await env.ATLAS_CACHE.put(rk, String(cur + 1), { expirationTtl: 660 });
      return { ok: true };
    } catch (_) {}
  }
  const cur = memRateMap.get(rk) || 0;
  if (cur >= limit) return { ok: false, retrySec: 120 };
  memRateMap.set(rk, cur + 1);
  if (memRateMap.size > 500) memRateMap.clear();
  return { ok: true };
}

function sanitizeJsonText(str) {
  return String(str || '')
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/[\u0000-\u0019]+/g, ' ')
    .trim();
}

function salvageTruncatedArray(raw, key) {
  const re = new RegExp(`"${key}"\\s*:\\s*\\[`);
  const m = re.exec(raw);
  if (!m) return null;
  let i = m.index + m[0].length;
  const items = [];
  let depth = 0, inStr = false, esc = false, start = -1;
  for (; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        const chunk = raw.slice(start, i + 1);
        try { items.push(JSON.parse(chunk)); }
        catch (_) {
          try { items.push(JSON.parse(sanitizeJsonText(chunk))); } catch (_2) {}
        }
        start = -1;
      }
    } else if (ch === ']' && depth === 0) {
      break;
    }
  }
  return items.length ? { [key]: items } : null;
}

function extractJson(rawText, arrayKey = '') {
  const raw = String(rawText || '').trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const cleaned = (fenced ? fenced[1] : raw).trim();
  const candidates = [];

  const firstObj = cleaned.indexOf('{');
  const lastObj = cleaned.lastIndexOf('}');
  if (firstObj !== -1 && lastObj > firstObj) {
    candidates.push(cleaned.slice(firstObj, lastObj + 1));
  }
  if (arrayKey) {
    const firstArr = cleaned.indexOf('[');
    const lastArr = cleaned.lastIndexOf(']');
    if (firstArr !== -1 && lastArr > firstArr && (firstObj === -1 || firstArr < firstObj)) {
      candidates.push(`{"${arrayKey}":${cleaned.slice(firstArr, lastArr + 1)}}`);
    }
  }

  let lastErr = null;
  for (const cand of candidates) {
    try { return JSON.parse(cand); } catch (e) { lastErr = e; }
    try { return JSON.parse(sanitizeJsonText(cand)); } catch (e) { lastErr = e; }
  }

  if (arrayKey) {
    const salvaged = salvageTruncatedArray(cleaned, arrayKey);
    if (salvaged) return salvaged;
  }

  throw new Error(lastErr ? lastErr.message : '模型未返回有效 JSON');
}

function extractInteractionText(payload) {
  if (!payload || typeof payload !== 'object') return '';
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) return payload.output_text;
  if (Array.isArray(payload.outputs)) {
    const t = payload.outputs.map(o => (typeof o === 'string' ? o : (o && (o.text || (Array.isArray(o.parts) ? o.parts.map(p => p.text || '').join('') : '')))) || '').join('');
    if (t.trim()) return t;
  }
  const cand = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  return cand;
}

function isSafePublicUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') ||
      /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h) || h === '::1' || h === '0.0.0.0'
    ) return false;
    return true;
  } catch (_) {
    return false;
  }
}

function decodeHtmlEntities(s) {
  return String(s || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/* 通过 Reddit 官方公开 .rss / .json 读取主帖与高赞评论（避免机房抓取 HTML 403） */
async function fetchRedditPublicThread(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!/(^|\.)reddit\.com$/i.test(u.hostname) || !/\/comments\//i.test(u.pathname)) return null;
    const basePath = u.pathname.replace(/\/+$/, '');
    const rssUrl = `https://www.reddit.com${basePath}.rss`;
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 6500);
    const resp = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept': 'application/atom+xml,application/xml,text/xml;q=0.9,*/*;q=0.5'
      },
      signal: ctrl.signal
    }).finally(() => clearTimeout(tm));
    if (resp.ok) {
      const xml = await resp.text();
      const titleM = xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const entries = [...xml.matchAll(/<content[^>]*>([\s\S]*?)<\/content>/gi)]
        .map(m => decodeHtmlEntities(m[1]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
        .filter(t => t.length >= 12)
        .slice(0, 14);
      const title = titleM ? decodeHtmlEntities(titleM[1]).trim() : '';
      const text = [title, ...entries].filter(Boolean).join('\n').slice(0, 4600);
      if (text.length >= 80) return { status: 'ok', title, text, via: 'reddit_rss' };
    }
  } catch (_) {}
  return null;
}

/* 通过开源 Jina Reader (r.jina.ai) 将公开网页转为干净 Markdown */
async function fetchViaJinaReader(rawUrl, env) {
  try {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 8500);
    const headers = { 'Accept': 'text/plain', 'X-Return-Format': 'markdown' };
    if (env && env.JINA_API_KEY) headers['Authorization'] = `Bearer ${env.JINA_API_KEY}`;
    const resp = await fetch(`https://r.jina.ai/${rawUrl}`, { headers, signal: ctrl.signal }).finally(() => clearTimeout(tm));
    if (!resp.ok) return null;
    const md = (await resp.text()).trim();
    if (md.length < 120) return null;
    if (/target url returned error|you've been blocked|verify you are human|安全验证|请先登录|403 forbidden/i.test(md.slice(0, 600))) return null;
    const titleM = md.match(/^Title:\s*(.+)$/m);
    const title = titleM ? titleM[1].trim() : '';
    return { status: 'ok', title, text: md.slice(0, 4800), via: 'jina_reader' };
  } catch (_) {
    return null;
  }
}

/* 当直抓与 Jina 均被机房拦截时（如知乎/强盾站），依次用 Gemini url_context 与纯 google_search 公开索引读取该帖内容 */
async function fetchViaGeminiUrlContext(rawUrl, ctx, destHint = '', titleHint = '') {
  if (!ctx || !ctx.geminiKey) return null;
  const models = (ctx.geminiModels && ctx.geminiModels.length) ? [...new Set([ctx.geminiModels[0], 'gemini-3.8-flash'])].slice(0, 2) : ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
  const attempts = [
    {
      model: models[0],
      tools: [{ google_search: {} }],
      prompt: `Search Google for the exact travel post at ${rawUrl}${titleHint ? ` titled "${titleHint}"` : ''}${destHint ? ` about ${destHint}` : ''}. Summarize the post and list every concrete attraction, scenic spot, restaurant, cafe, street, or itinerary stop mentioned in it. Only list real places evidenced by search results.`
    },
    {
      model: models[models.length - 1],
      tools: [{ url_context: {} }],
      prompt: `Read ${rawUrl}${destHint ? ` (${destHint})` : ''} and list every concrete attraction, restaurant, street, or itinerary stop mentioned in this page.`
    }
  ];
  for (const att of attempts) {
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 9500);
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(att.model)}:generateContent`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ctx.geminiKey },
        signal: ctrl.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: att.prompt }] }],
          tools: att.tools,
          generationConfig: { temperature: 0.15, maxOutputTokens: 1100 }
        })
      }).finally(() => clearTimeout(tm));
      if (!resp.ok) continue;
      const j = await resp.json().catch(() => ({}));
      const parts = j?.candidates?.[0]?.content?.parts || [];
      const txt = parts.map(p => (p && p.text) || '').join('\n').trim();
      if (txt.length >= 60 && !/cannot access|unable to access|无法访问|无法读取该链接|无法直接访问/i.test(txt.slice(0, 180))) {
        return { status: 'ok', title: titleHint || '', text: txt.slice(0, 4500), via: 'gemini_search_index' };
      }
    } catch (_) {}
  }
  return null;
}

async function fetchPublicGuideUrl(rawUrl, ctx = null, env = null, destHint = '', titleHint = '') {
  if (!isSafePublicUrl(rawUrl)) return { status: 'invalid', title: '', text: '' };
  // 1. Reddit 专用公开 RSS 通道（免 403，直接带高赞评论）
  const redditHit = await fetchRedditPublicThread(rawUrl);
  if (redditHit) return redditHit;

  // 2. 标准浏览器头直抓公开网页
  let directRes = { status: 'error', title: '', text: '' };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6500);
    const resp = await fetch(rawUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
      }
    });
    clearTimeout(timer);
    if (!resp.ok) {
      directRes = { status: (resp.status === 401 || resp.status === 403 || resp.status === 429) ? 'blocked' : 'error', title: '', text: '' };
    } else {
      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/') || ct.includes('html') || ct.includes('xml')) {
        const html = (await resp.text()).slice(0, 260000);
        const titleM = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const ogTitleM = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
          || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
        const ogDescM = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)
          || html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
        const title = decodeHtmlEntities((ogTitleM && ogTitleM[1]) || (titleM && titleM[1]) || '');
        const desc = decodeHtmlEntities((ogDescM && ogDescM[1]) || '');
        const bodyText = decodeHtmlEntities(
          html
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
        ).slice(0, 4200);
        const combined = [title, desc, bodyText].filter(Boolean).join('\n').trim();
        const looksBlocked = /安全验证|旅行验证|滑动验证|验证码|访问受限|请先登录|登录后查看|Access Denied|Verify you are human|You've been blocked/i.test(title + ' ' + bodyText.slice(0, 380))
          || (combined.length < 100 && /xiaohongshu|xhslink|zhihu|reddit/i.test(resp.url || rawUrl));
        if (!looksBlocked && combined.length >= 120) {
          return { status: 'ok', title, text: combined.slice(0, 4500), via: 'direct' };
        }
        directRes = { status: looksBlocked ? 'blocked' : 'empty', title, text: [title, desc].filter(Boolean).join('\n').slice(0, 600) };
      }
    }
  } catch (_) {}

  // 3. 开源 Jina Reader Markdown 通道兜底（对普通/JS渲染游记站极稳）
  const jinaHit = await fetchViaJinaReader(rawUrl, env);
  if (jinaHit) return jinaHit;

  // 4. Gemini google_search + url_context 公开索引兜底（解决知乎/强盾站机房403）
  const geminiHit = await fetchViaGeminiUrlContext(rawUrl, ctx, destHint, titleHint);
  if (geminiHit) return geminiHit;

  return directRes;
}

function extractOpenAIText(payload) {
  const msg = payload?.choices?.[0]?.message;
  if (!msg) return '';
  if (typeof msg.content === 'string') return msg.content;
  if (Array.isArray(msg.content)) {
    return msg.content.map(p => (typeof p === 'string' ? p : (p && p.text) || '')).join('');
  }
  return '';
}

async function callGeminiWithFallback(engineCtx, models, prompt, opts = {}) {
  const ctx = (engineCtx && typeof engineCtx === 'object')
    ? engineCtx
    : { geminiKey: String(engineCtx || ''), geminiModels: Array.isArray(models) ? models : ['gemini-3.5-flash-lite'], qwenKey: '', prefer: 'gemini' };
  const {
    expectJson = true,
    arrayKey = '',
    validate = null,
    temperature = 0.45,
    maxTokens = 2048,
    timeoutMs = 28000,
    preferFast = false,
    imageBase64 = '',
    imageMime = 'image/jpeg',
    images = []
  } = opts;
  const errs = [];
  const imgList = [
    ...(imageBase64 ? [{ data: imageBase64, mime: imageMime }] : []),
    ...(Array.isArray(images) ? images.filter(x => x && x.data) : [])
  ].slice(0, 4);
  const hasImg = imgList.length > 0;

  const tryParseResult = (model, chTag, rawText) => {
    const text = String(rawText || '').trim();
    if (!text) return null;
    if (!expectJson) return { ok: true, model, text };
    try {
      const parsed = extractJson(text, arrayKey);
      if (validate && !validate(parsed)) {
        errs.push(`${model}(${chTag}): JSON缺少关键字段`);
        return null;
      }
      return { ok: true, model, text, parsed };
    } catch (e) {
      errs.push(`${model}(${chTag}): JSON解析异常(${e.message.slice(0, 40)})`);
      return null;
    }
  };

  const fetchUpstream = (url, init, ms = 15000) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    return fetch(url, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(t));
  };

  const callQwenModel = async model => {
    try {
      const messages = [];
      if (expectJson && !hasImg) {
        messages.push({ role: 'system', content: '你是严谨的旅行数据引擎，必须严格只输出合法 JSON 对象，禁止输出 Markdown 代码块或多余文字。' });
      }
      if (hasImg) {
        messages.push({
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            ...imgList.map(im => ({
              type: 'image_url',
              image_url: { url: `data:${im.mime || 'image/jpeg'};base64,${im.data}` }
            }))
          ]
        });
      } else {
        messages.push({ role: 'user', content: prompt });
      }
      const reqBody = {
        model,
        messages,
        temperature,
        max_tokens: maxTokens
      };
      if (expectJson && !hasImg) reqBody.response_format = { type: 'json_object' };
      if (!hasImg) reqBody.enable_thinking = false;

      const sendQwen = async bodyObj => fetchUpstream(`${ctx.qwenBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${ctx.qwenKey}`
        },
        body: JSON.stringify(bodyObj)
      }, hasImg ? Math.max(timeoutMs, 28000) : timeoutMs);

      let qResp = await sendQwen(reqBody);
      let qPayload = await qResp.json().catch(() => ({}));
      // 兼容不支持 enable_thinking 参数的旧模型/代理端点：若 400 则去掉该参数立刻重试一次
      if (!qResp.ok && qResp.status === 400 && reqBody.enable_thinking === false) {
        const retryBody = { ...reqBody };
        delete retryBody.enable_thinking;
        qResp = await sendQwen(retryBody);
        qPayload = await qResp.json().catch(() => ({}));
      }
      if (qResp.ok) {
        return tryParseResult(model, 'qwen', extractOpenAIText(qPayload));
      }
      const msg = qPayload?.error?.message || `HTTP ${qResp.status}`;
      if (qResp.status === 401 || qResp.status === 403) {
        return { ok: false, authError: true, err: `通义千问 API Key 无效或无权限：${msg}` };
      }
      errs.push(`${model}(qwen): ${msg.slice(0, 72)}`);
    } catch (e) {
      errs.push(`${model}(qwen): ${e.name === 'AbortError' ? '上游超时' : e.message}`);
    }
    return null;
  };

  const runQwenEngine = async () => {
    if (!ctx.qwenKey) return null;
    const baseTextModels = ctx.qwenTextModels || ['qwen-plus', 'qwen-flash'];
    const fastTextModels = [...new Set(['qwen-flash', 'qwen-plus', ...baseTextModels])].slice(0, 2);
    const qModels = hasImg
      ? (ctx.qwenVlModels || ['qwen-vl-max', 'qwen-vl-plus'])
      : (preferFast ? fastTextModels : baseTextModels);
    for (const m of qModels) {
      const hit = await callQwenModel(m);
      if (hit) {
        if (hit.ok) return hit;
        if (hit.authError && !ctx.geminiKey) return hit;
        if (hit.authError) { errs.push(hit.err); break; }
      }
    }
    return null;
  };

  const apiKey = ctx.geminiKey;
  const callGenerateContent = async model => {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const genCfg = { temperature, maxOutputTokens: maxTokens };
      if (expectJson) genCfg.responseMimeType = 'application/json';
      const parts = [{ text: prompt }, ...imgList.map(im => ({ inline_data: { mime_type: im.mime || 'image/jpeg', data: im.data } }))];
      const gResp = await fetchUpstream(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: genCfg
        })
      }, hasImg ? 18000 : 14000);
      const gPayload = await gResp.json().catch(() => ({}));
      if (gResp.ok) {
        return tryParseResult(model, 'gen', extractInteractionText(gPayload));
      }
      const msg = gPayload?.error?.message || `HTTP ${gResp.status}`;
      if (gResp.status === 401 || gResp.status === 403) {
        return { ok: false, authError: true, err: `Gemini API Key 无效或无权限：${msg}` };
      }
      errs.push(`${model}(gen): ${msg.slice(0, 72)}`);
    } catch (e) {
      errs.push(`${model}(gen): ${e.name === 'AbortError' ? '上游超时' : e.message}`);
    }
    return null;
  };

  const callInteractions = async model => {
    try {
      const interactionInput = hasImg
        ? [
            { type: 'text', text: prompt },
            ...imgList.map(im => ({ type: 'image', data: im.data, mime_type: im.mime || 'image/jpeg' }))
          ]
        : prompt;
      const iResp = await fetchUpstream('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({ model, input: interactionInput })
      }, hasImg ? 18000 : 14000);
      const iPayload = await iResp.json().catch(() => ({}));
      if (iResp.ok) {
        return tryParseResult(model, 'int', extractInteractionText(iPayload));
      }
      const msg = iPayload?.error?.message || `HTTP ${iResp.status}`;
      if (iResp.status === 401 || iResp.status === 403) {
        return { ok: false, authError: true, err: `Gemini API Key 无效或无权限：${msg}` };
      }
      errs.push(`${model}(int): ${msg.slice(0, 72)}`);
    } catch (e) {
      errs.push(`${model}(int): ${e.name === 'AbortError' ? '上游超时' : e.message}`);
    }
    return null;
  };

  const runGeminiEngine = async () => {
    if (!apiKey) return null;
    const gModels = (ctx.geminiModels || models || ['gemini-3.5-flash-lite']).slice(0, 2);
    for (const model of gModels) {
      const hit = await callGenerateContent(model);
      if (hit) {
        if (hit.ok) return hit;
        if (hit.authError && !ctx.qwenKey) return hit;
        if (hit.authError) { errs.push(hit.err); return null; }
      }
    }
    return null;
  };

  // 默认优先走通义千问（国内/香港节点免代理直连极稳），若同时配了 Gemini Key 则自动兜底
  const engines = (ctx.prefer === 'gemini' && ctx.geminiKey)
    ? [runGeminiEngine, runQwenEngine]
    : [runQwenEngine, runGeminiEngine];

  for (const run of engines) {
    const hit = await run();
    if (hit) return hit;
  }

  return { ok: false, err: errs.slice(0, 4).join(' | ') || '所有候选模型均未响应' };
}

/* 通义千问联网真实检索（只极速拉取真实 search_info.search_results 链接池，不生成长正文，控制在 3-8 秒内） */
async function callQwenWebSearch(ctx, prompt) {
  if (!ctx || !ctx.qwenKey) return { ok: false, err: '未配置阿里云百炼 DASHSCOPE_API_KEY，无法联网检索攻略' };
  const model = 'qwen-flash';
  let origin = 'https://dashscope.aliyuncs.com';
  try { origin = new URL(ctx.qwenBaseUrl).origin; } catch (_) {}

  const extractResults = payload => {
    const raw = (payload && payload.output && payload.output.search_info && payload.output.search_info.search_results)
      || (payload && payload.search_info && payload.search_info.search_results)
      || [];
    const seen = new Set();
    const out = [];
    for (const item of (Array.isArray(raw) ? raw : [])) {
      const url = String((item && item.url) || '').trim();
      const title = String((item && item.title) || '').trim();
      if (!url || !/^https?:\/\//i.test(url) || seen.has(url)) continue;
      seen.add(url);
      let host = '';
      try { host = new URL(url).hostname.replace(/^www\./i, ''); } catch (_) {}
      out.push({
        index: Number(item.index) || (out.length + 1),
        title: title || host || '公开攻略',
        url,
        site: String(item.site_name || host || '').trim(),
        snippet: String(item.snippet || item.content || '').trim()
      });
    }
    return out;
  };

  // 1. 优先百炼原生接口（严格限 11s + max_tokens=180 极速拿真实来源列表）
  let timedOut = false;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 11000);
    const resp = await fetch(`${origin}/api/v1/services/aigc/text-generation/generation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ctx.qwenKey}` },
      signal: ctrl.signal,
      body: JSON.stringify({
        model,
        input: {
          messages: [
            { role: 'system', content: '请先联网检索高质真实旅游游记网页，最后只需用一句话回复检索到的主题即可。' },
            { role: 'user', content: prompt }
          ]
        },
        parameters: {
          result_format: 'message',
          enable_search: true,
          enable_thinking: false,
          max_tokens: 180,
          search_options: {
            enable_source: true,
            forced_search: true,
            search_strategy: 'standard'
          },
          temperature: 0.25
        }
      })
    }).finally(() => clearTimeout(t));
    const j = await resp.json().catch(() => ({}));
    if (resp.ok) {
      const results = extractResults(j);
      if (results.length) return { ok: true, model, results, text: '' };
    }
  } catch (e) {
    if (e && e.name === 'AbortError') timedOut = true;
  }

  if (timedOut) return { ok: false, err: '千问联网检索超时' };

  // 2. 兼容模式兜底（仅当原生接口非超时失败时启用，严格限 10s）
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    const resp = await fetch(`${ctx.qwenBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ctx.qwenKey}` },
      signal: ctrl.signal,
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: '请联网检索真实旅游游记，最后只需一句话简答。' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 180,
        enable_search: true,
        enable_thinking: false,
        search_options: { enable_source: true, forced_search: true, search_strategy: 'standard' },
        temperature: 0.25
      })
    }).finally(() => clearTimeout(t));
    const j = await resp.json().catch(() => ({}));
    if (resp.ok) {
      const results = extractResults(j);
      if (results.length) return { ok: true, model, results, text: '' };
    }
    return { ok: false, err: (j && j.error && j.error.message) || `联网检索未返回有效结果 (${resp.status})` };
  } catch (e) {
    return { ok: false, err: e.name === 'AbortError' ? '联网检索超时，请重试' : (e.message || '网络异常') };
  }
}

/* Google Search Grounding 真实检索（提取 groundingSupports 真实片段 + 空块自动切模型兜底） */
async function callGeminiGoogleSearch(ctx, prompt) {
  if (!ctx || !ctx.geminiKey) return { ok: false, results: [] };
  const models = (ctx.geminiModels && ctx.geminiModels.length)
    ? [...new Set([ctx.geminiModels[0], 'gemini-3.8-flash'])].slice(0, 2)
    : ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

  const unwrapRedirect = async rawUrl => {
    if (!/vertexaisearch\.cloud\.google\.com\/grounding-api-redirect/i.test(rawUrl)) return rawUrl;
    for (const method of ['HEAD', 'GET']) {
      try {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 1600);
        const r = await fetch(rawUrl, { method, redirect: 'manual', signal: ctrl.signal }).finally(() => clearTimeout(tm));
        const loc = r.headers.get('location');
        if (loc && /^https?:\/\//i.test(loc)) return loc;
      } catch (_) {}
    }
    return rawUrl;
  };

  for (let mi = 0; mi < models.length; mi++) {
    const model = models[mi];
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), mi === 0 ? 10500 : 8500);
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ctx.geminiKey },
        signal: ctrl.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 380 }
        })
      }).finally(() => clearTimeout(tm));
      if (!resp.ok) continue;
      const j = await resp.json().catch(() => ({}));
      const cand = j?.candidates?.[0];
      const gm = cand?.groundingMetadata || {};
      const chunks = Array.isArray(gm.groundingChunks) ? gm.groundingChunks : [];
      const supports = Array.isArray(gm.groundingSupports) ? gm.groundingSupports : [];
      const snippetByIdx = new Map();
      for (const sp of supports) {
        const txt = String(sp?.segment?.text || '').trim();
        if (!txt) continue;
        for (const ci of (Array.isArray(sp?.groundingChunkIndices) ? sp.groundingChunkIndices : [])) {
          const prev = snippetByIdx.get(ci) || '';
          if (prev.length < 180) snippetByIdx.set(ci, prev ? `${prev} ${txt}` : txt);
        }
      }
      const indexedWebs = chunks
        .map((c, ci) => ({ w: c && c.web, ci }))
        .filter(x => x.w && x.w.uri && /^https?:\/\//i.test(x.w.uri));
      if (!indexedWebs.length) continue;

      const resolved = await Promise.all(indexedWebs.slice(0, 12).map(async ({ w, ci }, idx) => {
        const finalUrl = await unwrapRedirect(String(w.uri).trim());
        let host = '';
        try { host = new URL(finalUrl).hostname.replace(/^www\./i, ''); } catch (_) {}
        const rawTitle = String(w.title || '').trim();
        return {
          index: idx + 1,
          title: (rawTitle && rawTitle !== host) ? rawTitle : (host || '深度游记'),
          url: finalUrl,
          site: host || rawTitle || '',
          snippet: String(snippetByIdx.get(ci) || '').replace(/\s+/g, ' ').trim().slice(0, 180),
          engine: 'google'
        };
      }));
      return { ok: true, model, results: resolved, text: '' };
    } catch (_) {}
  }
  return { ok: false, results: [] };
}

/* 当搜索源仅返回裸域名（如 reddit.com）时，从 URL slug 还原可读主题，避免裸域名展示与主编盲写 */
function humanizeUrlSlug(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const segs = u.pathname.split('/').filter(Boolean)
      .map(s => { try { return decodeURIComponent(s); } catch (_) { return s; } });
    // 取最具语义的尾部 slug（过滤纯数字/短 ID/常见路由词）
    const cand = [...segs].reverse().find(s =>
      s.length >= 6 &&
      !/^\d+(\.html?)?$/i.test(s) &&
      !/^(comments|detail|article|post|posts|note|notes|question|answer|travels|moments|index\.html?)$/i.test(s)
    );
    if (!cand) return '';
    const cleaned = cand
      .replace(/\.(html?|shtml|php|aspx)$/i, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length < 5 || /^[\da-f\s]+$/i.test(cleaned)) return '';
    return cleaned.slice(0, 76);
  } catch (_) {
    return '';
  }
}

/* 极速补全裸域名标题与缺失摘要（仅读前 18KB HTML，2.2s 超时，过滤反爬拦截页） */
async function enrichGuideMeta(item) {
  const host = String(item.host || '').toLowerCase();
  const curTitle = String(item.title || '').trim();
  const isBareTitle = !curTitle || curTitle.toLowerCase() === host || /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(curTitle);
  const needMeta = isBareTitle || !item.snippet;
  if (!needMeta) return item;

  const badTitleRe = /just a moment|attention required|access denied|forbidden|403|404|not found|robot|captcha|verify you are human|安全验证|旅行验证|携程旅行验证|安全校验|身份验证|访问受限|登录|请先登录|reddit - dive into anything|reddit - the heart of the internet/i;
  let fetchedTitle = '';
  let fetchedDesc = '';
  try {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 2200);
    const resp = await fetch(item.url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8'
      }
    }).finally(() => clearTimeout(tm));
    if (resp.ok && resp.body) {
      const reader = resp.body.getReader();
      const dec = new TextDecoder('utf-8');
      let html = '';
      while (html.length < 18000) {
        const { done, value } = await reader.read();
        if (done) break;
        html += dec.decode(value, { stream: true });
        if (/<\/head>/i.test(html)) break;
      }
      try { reader.cancel(); } catch (_) {}
      const ogT = (html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) || [])[1]
        || (html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i) || [])[1] || '';
      const hT = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
      const rawT = (ogT || hT).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
      if (rawT && !badTitleRe.test(rawT) && rawT.toLowerCase() !== host) fetchedTitle = rawT.slice(0, 76);

      const desc = (html.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=["']([^"']+)["']/i) || [])[1]
        || (html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["'](?:description|og:description)["']/i) || [])[1] || '';
      const cleanD = desc.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
      if (cleanD && !badTitleRe.test(cleanD)) fetchedDesc = cleanD.slice(0, 160);
    }
  } catch (_) {}

  const slugTitle = isBareTitle ? humanizeUrlSlug(item.url) : '';
  const finalTitle = isBareTitle ? (fetchedTitle || slugTitle || curTitle) : curTitle;
  const finalSnippet = item.snippet || fetchedDesc || '';
  return { ...item, title: finalTitle.slice(0, 76), snippet: finalSnippet.slice(0, 160) };
}

function buildPlanPrompt(body) {
  const days = Math.max(1, Math.min(14, Number(body.days) || 3));
  const paceDesc = body.pace === 'J'
    ? 'J人精密充实节奏（每天安排 3–4 个带精确时间点、顺路动线的具体地点）'
    : 'P人随性松弛节奏（每天安排 2–3 个高质感具体地点，拒绝特种兵赶场）';
  const wxLines = Array.isArray(body.weatherDays) && body.weatherDays.length
    ? body.weatherDays.map(d => `Day ${d.day}(${d.date}): ${d.text} ${d.tMin}~${d.tMax}°C${d.wet ? ' [有降水]' : ''}`).join('；')
    : (body.weatherSummary || '参考当季常年气候');

  const isOverseas = Boolean(body.isOverseas || body.localDest);
  const localDest = String(body.localDest || '').trim();
  const gateway = String(body.gateway || '').trim();
  const destLabel = isOverseas && localDest ? `${localDest}（中文参考：${body.destination}）` : `${body.destination}`;

  return `你是严谨的实地旅行规划师，请为【${destLabel}】制定可直接导航使用的每日候选行程。
严格只输出合法 JSON，不要输出任何 Markdown 代码块标记或多余解释。

【行程约束】
- 目的地：${destLabel}（${body.subtitle || ''}）${gateway ? `\n- 推荐落地枢纽：${gateway}` : ''}
- 日期与天数：${body.startDate || '近期'} 出发，共 ${days} 天
- 同行画像：${body.companions || '双人'} | 节奏：${paceDesc}
- 已订交通：${body.transport || (gateway ? `上海飞抵 ${gateway}` : '上海常规往返')} | 已订住宿：${body.hotel || '尚未确定（请按路线推荐最佳住宿片区）'}
- 住宿决策模式：${body.stayOrder === 'hotel_first' && body.hotel ? `先定住宿，围绕【${body.hotel}】辐射安排顺路动线，避免折返` : '先定行程，按最终景点分布推荐最省通勤的住宿片区'}
- 天气：${wxLines} | 特别偏好：${body.userNote || '经典与小众兼顾'}

【硬标准（真实 > 完善 > 丰富）】
1. ${isOverseas ? '【海外当地语言优先铁律】请先用当地官方语言/通用英文精确地名（localName）定位和编排地理动线，中文 title 仅作为简洁展示译名！localName 必须必填且可直接搜到（如 "First Cliff Walk, Grindelwald"、"Gornergrat Bahn, Zermatt"）。' : '每一个 title 必须是真实存在、高德地图直接可搜的具体专有名词（如“清水寺”“锦市场”）。'}
2. 【严格纯地名规范】title 必须是 ≤12 字的纯专有名词，严禁包含“清晨/上午/午后/傍晚/全天/乘/驱车/前往/俯瞰/打卡”等时间词、动词或长句描述，也严禁出现“宗教殿堂”“顶级博物馆”“核心街区”“自由漫步”等虚词！
3. 按地理片区顺路编排；降水日优先排具体真实室内场馆。
4. 跨区/复合目的地换宿提醒：若行程跨越多城或每日景点跨度超 50km，必须在 multiStayAlert 中明确提醒切勿全程只住一地，并给出逐晚推荐住宿区域；同时在每天（返程末日除外）的 stayArea 填写当晚建议住宿片区。单一紧凑城市则 multiStayAlert 留空。

【严格 JSON 格式】
{"summary":"一句凝练整体策略","multiStayAlert":"跨区换宿提醒(单城留空)","days":[{"day":1,"theme":"当日片区主题","stayArea":"当晚建议住宿片区(末日留空)","items":[{"time":"14:30","title":"纯地名(中文≤12字，禁用时间词与动词)","localName":"海外必填当地官方外语/英文精确地名，国内留空","area":"具体片区","lat":35.01,"lng":135.76,"why":"客观实用提示","rainAlt":"具体室内备选地名"}]}]}`;
}

/* ==================== 多源高精度 GIS 校验引擎（高德 POI + Wikipedia 坐标 + Photon + Nominatim 择优打分） ==================== */
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normGeoText(s) {
  return String(s || '').toLowerCase().replace(/[\s\-_·,，。()（）【】'"`]+/g, '');
}

function scoreGeoCandidate(targetName, candName, distKm, maxKm, cityBlock = [], allowEntrance = false) {
  const a = normGeoText(targetName);
  const b = normGeoText(candName);
  if (!a || !b) return { nameScore: 0, total: 0 };
  const blocked = new Set((cityBlock || []).map(normGeoText).filter(Boolean));
  if (blocked.has(b) && !blocked.has(a)) return { nameScore: 0, total: 0 };
  let nameScore = 0;
  if (a === b) nameScore = 60;
  else if (b.includes(a) || a.includes(b)) {
    nameScore = Math.min(a.length, b.length) >= 2 ? 38 : 0;
  } else {
    const tokens = String(targetName || '').toLowerCase().split(/[\s,·\-/]+/).filter(t => t.length >= 2);
    if (tokens.length >= 2) {
      const ratio = tokens.filter(t => b.includes(normGeoText(t))).length / tokens.length;
      if (ratio >= 0.5) nameScore = Math.round(ratio * 34);
    } else if (a.length >= 2) {
      let bgHit = 0;
      const totalBg = a.length - 1;
      for (let i = 0; i < totalBg; i++) if (b.includes(a.slice(i, i + 2))) bgHit++;
      if (bgHit > 0 && bgHit / totalBg >= 0.4) nameScore = Math.round((bgHit / totalBg) * 36);
    }
  }
  const rawCand = String(candName || '');
  if (allowEntrance) {
    if (/洗手间|卫生间|公厕|ATM|快递|加油站|Toilet/i.test(rawCand)) nameScore -= 28;
    if (/大门|南门|北门|东门|西门|正门|入口|游客中心|游客服务中心|换乘中心|集散中心|售票处|索道|缆车站|码头|Entrance|Gate|Visitor Center|Terminal/i.test(rawCand)) {
      nameScore += 12;
    }
  } else if (/停车场|洗手间|卫生间|公厕|售票处|公交站|地铁口|出入口|入口|出口|ATM|快递|加油站|Parking|Toilet|Bus Stop/i.test(rawCand)) {
    nameScore -= 28;
  }
  const distScore = (Number.isFinite(distKm) && maxKm > 0) ? Math.max(0, Math.round((1 - Math.min(distKm, maxKm) / maxKm) * 18)) : 0;
  return { nameScore, total: nameScore + distScore };
}

async function verifyPlacesGeoBatch(rawItems, ctx, env) {
  const dest = String(ctx.dest || '').trim();
  const localDest = String(ctx.localDest || '').trim();
  const isOverseas = Boolean(ctx.isOverseas || localDest);
  const allowEntrance = Boolean(ctx.allowEntrance);
  const cLat = Number(ctx.centerLat), cLng = Number(ctx.centerLng);
  const hasCenter = Number.isFinite(cLat) && Number.isFinite(cLng);
  const rawRadDeg = Number(ctx.geoRadiusDeg);
  const baseKm = Number.isFinite(rawRadDeg) && rawRadDeg > 0
    ? (rawRadDeg <= 1.5 ? 95 : Math.max(110, Math.min(720, rawRadDeg * 108)))
    : (isOverseas ? 180 : 105);
  const amapKey = String((env && env.AMAP_KEY) || '').trim();
  const rawFirst = dest.split(/[、与和·\-/ ]/)[0].trim();
  const cnCityM = rawFirst.match(/^(上海|北京|天津|重庆|广州|深圳|成都|杭州|苏州|南京|宁波|嘉兴|湖州|绍兴|台州|舟山|盐城|无锡|常州|扬州|镇江|南通|泰州|徐州|宣城|金华|温州|丽水|衢州|黄山|安庆|池州|芜湖|合肥|厦门|福州|泉州|漳州|青岛|烟台|威海|济南|大连|沈阳|哈尔滨|长春|延吉|长沙|武汉|郑州|洛阳|西安|敦煌|张掖|兰州|西宁|银川|拉萨|林芝|昆明|大理|丽江|香格里拉|腾冲|西双版纳|贵阳|桂林|北海|三亚|万宁|海口|珠海|汕头|潮州|香港|澳门|台北|台南|高雄|花莲)/);
  const cityHint = (cnCityM && cnCityM[1]) || rawFirst.replace(/(黄海湿地|古城|古镇|景区|环线|海岛|雪山|草原|湿地|湖|山)$/g, '').trim() || dest;
  const countryHint = localDest ? localDest.split(',').slice(-1)[0].trim() : '';
  const cityBlock = [dest, `${dest}市`, cityHint, `${cityHint}市`, localDest.split(',')[0].trim(), countryHint].filter(Boolean);

  const checkCoord = (lat, lng, isRemote = false) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, km: Infinity };
    if (Math.abs(lat) < 0.001 && Math.abs(lng) < 0.001) return { ok: false, km: Infinity };
    if (Math.abs(lat) > 85 || Math.abs(lng) > 180) return { ok: false, km: Infinity };
    const maxKm = isRemote ? Math.min(820, baseKm * 1.45) : baseKm;
    const km = hasCenter ? haversineKm(lat, lng, cLat, cLng) : 0;
    return { ok: km <= maxKm, km, maxKm };
  };

  const lookupAmap = async (name, isRemote = false) => {
    if (!amapKey) return null;
    const runSearch = async (kw, cityLimit) => {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 4800);
        const cityParam = cityLimit ? `&city=${encodeURIComponent(cityHint)}&citylimit=true` : `&city=${encodeURIComponent(cityHint)}`;
        const u = `https://restapi.amap.com/v3/place/text?key=${encodeURIComponent(amapKey)}&keywords=${encodeURIComponent(kw)}&offset=8&extensions=base${cityParam}`;
        const r = await fetch(u, { signal: ctrl.signal }).finally(() => clearTimeout(t));
        if (!r.ok) return null;
        const j = await r.json().catch(() => null);
        const pois = (j && j.status === '1' && Array.isArray(j.pois)) ? j.pois : [];
        let best = null;
        for (const p of pois) {
          if (!p || !p.location) continue;
          const [lngStr, latStr] = String(p.location).split(',');
          const lat = Number(latStr), lng = Number(lngStr);
          const chk = checkCoord(lat, lng, isRemote);
          if (!chk.ok) continue;
          const { nameScore, total } = scoreGeoCandidate(name, p.name || '', chk.km, chk.maxKm, cityBlock, allowEntrance);
          if (nameScore >= 20 && (!best || total > best.sc)) best = { lat, lng, coordSys: 'gcj02', src: 'amap', sc: total, matchedName: p.name || '' };
        }
        return best ? { lat: best.lat, lng: best.lng, coordSys: 'gcj02', src: 'amap', matchedName: best.matchedName } : null;
      } catch (_) { return null; }
    };
    return (await runSearch(name, true)) || (await runSearch(`${cityHint} ${name}`, false));
  };

  const lookupWikipedia = async (query, targetName, lang, isRemote = false) => {
    const q = String(query || '').trim();
    if (!q) return null;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4200);
      const u = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=4&prop=coordinates&format=json`;
      const r = await fetch(u, { headers: { 'User-Agent': 'ZhutuStarAtlas/1.3' }, signal: ctrl.signal }).finally(() => clearTimeout(t));
      if (!r.ok) return null;
      const j = await r.json().catch(() => null);
      const pages = (j && j.query && j.query.pages) ? Object.values(j.query.pages) : [];
      let best = null;
      for (const p of pages) {
        const co = Array.isArray(p && p.coordinates) ? p.coordinates[0] : null;
        if (!co) continue;
        const lat = Number(co.lat), lng = Number(co.lon);
        const chk = checkCoord(lat, lng, isRemote);
        if (!chk.ok) continue;
        const { nameScore, total } = scoreGeoCandidate(targetName, p.title || '', chk.km, chk.maxKm, cityBlock);
        if (nameScore >= 22 && (!best || total > best.sc)) best = { lat, lng, coordSys: 'wgs84', src: 'wiki', sc: total };
      }
      return best ? { lat: best.lat, lng: best.lng, coordSys: 'wgs84', src: 'wiki' } : null;
    } catch (_) { return null; }
  };

  const lookupOsmBest = async (q, targetName, isRemote = false) => {
    const cands = [];
    // 1. Photon（快速、带中心偏置、多候选择优）
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4200);
      const bias = hasCenter ? `&lat=${cLat.toFixed(3)}&lon=${cLng.toFixed(3)}` : '';
      const r = await fetch(`https://photon.komoot.io/api/?limit=6${bias}&q=${encodeURIComponent(q)}`, { signal: ctrl.signal }).finally(() => clearTimeout(t));
      if (r.ok) {
        const j = await r.json().catch(() => null);
        for (const f of (Array.isArray(j && j.features) ? j.features : [])) {
          const c = f && f.geometry && f.geometry.coordinates;
          if (!c || c.length < 2) continue;
          const lat = Number(c[1]), lng = Number(c[0]);
          const chk = checkCoord(lat, lng, isRemote);
          if (!chk.ok) continue;
          const props = f.properties || {};
          const nm = props.name || props.street || '';
          const { nameScore, total } = scoreGeoCandidate(targetName, nm, chk.km, chk.maxKm, cityBlock, allowEntrance);
          if (nameScore >= 20) cands.push({ lat, lng, coordSys: 'wgs84', src: 'osm', sc: total });
        }
      }
    } catch (_) {}

    if (cands.length) {
      cands.sort((a, b) => b.sc - a.sc);
      return { lat: cands[0].lat, lng: cands[0].lng, coordSys: 'wgs84', src: 'osm' };
    }

    // 2. Nominatim（严格视口 bounded=1 防跨城/跨洲跑偏）
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4800);
      const vbDeg = Math.max(0.7, Math.min(6.5, (isRemote ? baseKm * 1.45 : baseKm) / 92));
      const vb = hasCenter ? `&bounded=1&viewbox=${(cLng - vbDeg).toFixed(3)},${(cLat + vbDeg).toFixed(3)},${(cLng + vbDeg).toFixed(3)},${(cLat - vbDeg).toFixed(3)}` : '';
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5${vb}&q=${encodeURIComponent(q)}`, {
        headers: { 'User-Agent': 'ZhutuStarAtlas/1.3', 'Accept-Language': isOverseas ? 'en,*' : 'zh-CN,zh,en' },
        signal: ctrl.signal
      }).finally(() => clearTimeout(t));
      if (r.ok) {
        const arr = await r.json().catch(() => []);
        for (const it of (Array.isArray(arr) ? arr : [])) {
          const lat = Number(it.lat), lng = Number(it.lon);
          const chk = checkCoord(lat, lng, isRemote);
          if (!chk.ok) continue;
          const nm = String(it.name || (it.display_name || '').split(',')[0] || '');
          const { nameScore, total } = scoreGeoCandidate(targetName, nm, chk.km, chk.maxKm, cityBlock, allowEntrance);
          if (nameScore >= 20) cands.push({ lat, lng, coordSys: 'wgs84', src: 'osm', sc: total });
        }
      }
    } catch (_) {}

    if (!cands.length) return null;
    cands.sort((a, b) => b.sc - a.sc);
    return { lat: cands[0].lat, lng: cands[0].lng, coordSys: 'wgs84', src: 'osm' };
  };

  const resolveOne = async it => {
    const nm = String(it.name || '').trim();
    const isRem = Boolean(it.isRemote);
    const loc = String(it.localName || (!/[\u4e00-\u9fa5]/.test(it.mapQuery || '') ? it.mapQuery : '') || (!/[\u4e00-\u9fa5]/.test(nm) ? nm : '')).trim();
    if (!isOverseas) {
      if (amapKey) {
        const hit = await lookupAmap(nm, isRem);
        if (hit) return { name: nm, localName: '', ...hit };
      }
      const wikiHit = await lookupWikipedia(`${cityHint} ${nm}`, nm, 'zh', isRem);
      if (wikiHit) return { name: nm, localName: '', ...wikiHit };
      const osmHit = await lookupOsmBest(`${cityHint} ${nm}`, nm, isRem);
      if (osmHit) return { name: nm, localName: '', ...osmHit };
      return null;
    }
    const coreQ = loc || nm;
    const baseQ = (countryHint && !coreQ.toLowerCase().includes(countryHint.toLowerCase())) ? `${coreQ}, ${countryHint}` : coreQ;
    const shortTarget = coreQ.split(',')[0].trim();
    if (loc) {
      const osmHit = await lookupOsmBest(baseQ, shortTarget, isRem);
      if (osmHit) return { name: nm, localName: loc, ...osmHit };
      const wikiHit = await lookupWikipedia(baseQ, shortTarget, 'en', isRem);
      if (wikiHit) return { name: nm, localName: loc, ...wikiHit };
    }
    return null;
  };

  const resultMap = new Map();
  const destKey = normKeyPart(dest || localDest || 'global');
  const d1Db = env && env.ATLAS_DB;
  const validItems = (rawItems || []).filter(it => it && it.name);
  // 1. 先查 D1 全局共享 POI 坐标库（1 次批量查询 ~3ms，命中即零外部 GIS 请求）
  if (d1Db && validItems.length) {
    const d1Hits = await d1GeoBatchRead(d1Db, destKey, validItems.map(x => String(x.name).trim()));
    for (const [nm, hit] of d1Hits.entries()) {
      const chk = checkCoord(hit.lat, hit.lng, Boolean(validItems.find(x => String(x.name).trim() === nm)?.isRemote));
      if (chk.ok) resultMap.set(nm, hit);
    }
  }
  const newlyResolved = [];
  await Promise.all(validItems.map(async it => {
    const nm = String(it.name).trim();
    if (resultMap.has(nm)) return;
    const hit = await resolveOne(it);
    if (hit) {
      resultMap.set(nm, hit);
      newlyResolved.push(hit);
    }
  }));
  // 2. 新解析出的真实高德/OSM/Wiki 坐标持久化进 D1，供全站永久复用
  if (d1Db && newlyResolved.length) {
    await d1GeoBatchWrite(d1Db, ctx && ctx.waitUntil, destKey, newlyResolved);
  }
  return { resultMap, hasAmap: Boolean(amapKey), checkCoord, baseKm };
}

export async function onRequestPost(context) {
  const { request, env, waitUntil } = context;
  const origin = request.headers.get('Origin') || '';
  if (origin && !/^https:\/\/([a-z0-9-]+\.)?zhutu-star-atlas\.pages\.dev$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$|^chrome-extension:\/\//i.test(origin)) {
    return jsonResp({ ok: false, code: 'FORBIDDEN_ORIGIN', msg: '非法来源域名' }, 403);
  }
  let body = {};
  try {
    body = await request.json();
  } catch (_) {
    return jsonResp({ ok: false, code: 'BAD_JSON', msg: '请求体必须为 JSON' }, 400);
  }

  // 1. 全局共享缓存优先拦截（KV -> Edge Cache；命中零 Token、零限流消耗、~30ms 返回）
  const cachePolicy = await resolveSharedCachePolicy(body);
  if (cachePolicy) {
    const hit = await sharedCacheGet(env, cachePolicy.key);
    if (hit && hit.data) {
      return new Response(JSON.stringify({ ...hit.data, cached: true, cacheSrc: hit.src }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Atlas-Cache': hit.src, ...CORS_HEADERS }
      });
    }
  }

  // 2. 仅对未命中缓存且使用公共密钥的请求执行单 IP 限流防刷
  const rl = await checkRateLimit(request, env, Boolean(body.apiKey));
  if (!rl.ok) {
    return jsonResp({ ok: false, code: 'RATE_LIMITED', msg: '请求过于频繁，请稍候 1–2 分钟后再试（或在设置中填写个人 API Key 免限流）' }, 429);
  }

  const resp = await handleAiPost(body, env, waitUntil);
  if (cachePolicy && resp && resp.status === 200) {
    try {
      const cloned = resp.clone();
      const parsed = await cloned.json().catch(() => null);
      if (parsed && parsed.ok) {
        sharedCachePut(env, waitUntil, cachePolicy.key, parsed, cachePolicy.ttl);
      }
    } catch (_) {}
  }
  return resp;
}

async function handleAiPost(body, env, waitUntil) {
  const t0 = Date.now();

  const engineCtx = resolveEngineConfig(env, body.apiKey);
  if (!engineCtx.qwenKey && !engineCtx.geminiKey) {
    return jsonResp({
      ok: false,
      code: 'NO_API_KEY',
      msg: '服务端尚未配置 AI 密钥。请在 Cloudflare Pages 环境变量中添加 DASHSCOPE_API_KEY（通义千问）或 GEMINI_API_KEY。'
    }, 400);
  }
  const apiKey = engineCtx;
  const models = engineCtx.geminiModels;

  // 1. 轻聊向导模式（玑衡：精简实用，聚焦核心玩法与出行规划，零无关客套）
  if (body.mode === 'chat') {
    const q = String(body.message || '').trim().slice(0, 300);
    if (!q) return jsonResp({ ok: false, msg: '请输入问题' }, 400);
    const chatPrompt = `你是《铸途星图》的内置玩法与出行助手。直接、简练、实用地用简体中文回答用户问题（≤110字）。
要求：只回答与本应用核心玩法（抽卡/定制池、三步筹划、搜游记导地点、多日路线与换宿、定稿图纸导出、旅途打卡点亮）或当前目的地实用建议直接相关的内容；不要角色扮演、不要讲闲话或寒暄、不要生成无关扩展。
当前状态：${String(body.context || '').slice(0, 400)}
用户问题：${q}`;
    const res = await callGeminiWithFallback(apiKey, models, chatPrompt, { expectJson: false, temperature: 0.35, maxTokens: 320, preferFast: true });
    if (!res.ok) return jsonResp({ ok: false, msg: `回答暂时受阻：${res.err}` }, res.authError ? 401 : 502);
    return jsonResp({ ok: true, model: res.model, reply: res.text });
  }

  // 2. 机酒订单短信解析模式
  if (body.mode === 'parse_booking') {
    const raw = String(body.rawText || '').trim().slice(0, 1500);
    if (!raw) return jsonResp({ ok: false, msg: '请粘贴确认短信' }, 400);
    const parsePrompt = `从以下旅行确认短信提取结构化信息，仅返回合法 JSON（未提及字段置空字符串或 null）：
{"startDate":"YYYY-MM-DD","departTime":"HH:MM","days":null,"transport":"航班/车次与起降机场","hotel":"酒店名称"}
短信内容：${raw}`;
    const res = await callGeminiWithFallback(apiKey, models, parsePrompt, { expectJson: true, temperature: 0.1, maxTokens: 1024 });
    if (!res.ok) return jsonResp({ ok: false, msg: `AI 解析失败：${res.err}` }, res.authError ? 401 : 502);
    return jsonResp({ ok: true, model: res.model, parsed: res.parsed });
  }

  // 3. 必去真实地点卡片篮子模式（真实 > 完善 > 丰富）
  if (body.mode === 'place_deck') {
    const dest = String(body.destination || '').trim();
    if (!dest) return jsonResp({ ok: false, msg: '缺少目的地名称' }, 400);
    const isOverseas = Boolean(body.isOverseas || body.localDest);
    const localDest = String(body.localDest || '').trim();
    const gateway = String(body.gateway || '').trim();
    const destLabel = isOverseas && localDest ? `${localDest}（中文参考：${dest}）` : dest;
    const focusArea = String(body.focusArea || '').trim();
    const focusCat = String(body.focusCat || '').trim();
    const userNote = String(body.userNote || '').trim();
    const existing = Array.isArray(body.existingNames) ? body.existingNames.filter(Boolean).slice(0, 30) : [];
    const deckPrompt = `你是严谨的实地旅行地理顾问。请为【${destLabel}】${gateway ? `（标准落地枢纽：${gateway}）` : ''}${focusArea ? `（聚焦片区/关键词：${focusArea}）` : ''}${focusCat ? `【定向品类需求：请全部只推荐“${focusCat}”类别下的真实地点/场馆/店铺！】` : ''}提供一批真实可导航的具体地点卡片。

【铁律】
1. ${isOverseas ? '海外当地语言优先：请优先基于当地官方语言/通用英文检索真实 POI，localName 必填精确当地官方原名（带城镇名防重名，如 "First Cliff Walk, Grindelwald"、"Staubbach Falls, Lauterbrunnen"），mapQuery 必须直接填当地外语原名，中文 name 仅作简洁展示译名！' : '真实 > 完善 > 丰富：每一个 name 必须是真实存在、能在高德地图直接搜到确切位置的具体专有名词。'}
2. 严禁病句与虚词：name 必须是 ≤12 字的纯专有名词，绝对禁止出现“清晨/上午/午后/傍晚/乘/驱车/前往/俯瞰/打卡”等时间词、动词或长句描述，禁止“顶级博物馆”“核心街区”“标志性地标”“网红餐厅”“自由漫步”等泛指词！
3. ${focusCat ? `定向精准：全部结果必须严格属于【${focusCat}】品类（4–7 个真实高价值口碑地点即可，宁缺毋滥，绝不塞入其他品类凑数）。` : '五大类均衡覆盖：请合理覆盖「观光参观」「美食饮品」「运动户外」「购物娱乐」「休闲放松」五大类真实地点（至少 35% 非传统景区生活体验）。'}
3.5 【餐厅与休闲娱乐品质门槛（严禁充数普通店）】：
- 涉及「美食饮品」：只推荐**当地公认代表性老字号、米其林/必比登/黑珍珠/Tabelog高分馆、或有明确招牌菜与风味辨识度的特色独立馆/咖啡馆/夜市名摊**；**严禁**推荐无特色的常规普通饭店、全国通用连锁快餐或纯商场大众餐饮！
- 涉及「休闲放松 / 购物娱乐」：只推荐**真正有当地特色与质感记忆点的体验**（如特色天然温泉/私汤汤泉 SPA、古宅茶馆、高空/临海景观露台、独立买手/手工艺街区、特色Livehouse或剧场）；**严禁**推荐普通足疗店、普通连锁影院或千篇一律的商业广场。
- 每个地点必须用 why 字段给出 ≤18 字的具体招牌菜/独特体验亮点（如“百年老字号蟹黄面”“悬崖海景天然硫磺私汤”），绝不写空泛夸赞！
4. 精力分（stamina 1~6）：1=轻松咖啡/按摩/短逛；2=美食/购物/街区漫步；3=核心观光/博物馆/运动场馆；4=半日深度游；5~6=远郊、跳岛、跨市全日行程（此时 isRemote 必须为 true）。
5. 宁缺毋滥：确定几个输出几个（常规 7–10 个，小众地 3–4 个也绝不凑数）。排除已存在：${existing.length ? existing.join('、') : '无'}
6. 酒店=${body.hotel || '未定'}（${body.stayOrder === 'hotel_first' && body.hotel ? `用户已确定住【${body.hotel}】，请优先围绕该酒店周边与顺路通勤半径出卡` : '先定行程后定住宿，无需受单一酒店限制'}）；同行=${body.companions || '未定'}；偏好=${userNote || '经典地标与高质感在地体验兼顾'}。

严格只输出合法 JSON（无 Markdown 代码块，字段值内禁用未转义双引号）：
{"places":[{"name":"纯地名(中文≤12字，禁用时间词与动词)","localName":"海外必填当地官方外语/英文精确名(含城镇名)，国内留空","area":"具体片区/街道","mapQuery":"地图精确搜索词(海外必填纯外语原名)","why":"≤18字具体招牌菜/必体验亮点","lat":35.01,"lng":135.76,"duration":"建议耗时","cat":"观光参观|美食饮品|运动户外|购物娱乐|休闲放松","stamina":2,"isRemote":false,"remoteTip":"若isRemote为true简述往返交通耗时否则留空","bookTip":"免预约|建议提前预约|需抢票"}]}`;

    const res = await callGeminiWithFallback(apiKey, models, deckPrompt, {
      expectJson: true,
      arrayKey: 'places',
      validate: d => Boolean(d && Array.isArray(d.places) && d.places.length > 0),
      temperature: 0.35,
      maxTokens: 3072,
      timeoutMs: 26000,
      preferFast: true
    });
    if (!res.ok) return jsonResp({ ok: false, msg: `地点卡片获取失败：${res.err}` }, res.authError ? 401 : 502);
    // 服务端直接并发过真实 GIS（高德/Wikipedia/OSM）精校，避免 AI 估算漂移点直接上屏
    const rawPlaces = res.parsed.places.filter(p => p && p.name);
    const cLat = Number(body.centerLat), cLng = Number(body.centerLng);
    const hasCenter = Number.isFinite(cLat) && Number.isFinite(cLng);
    const geoRes = await verifyPlacesGeoBatch(
      rawPlaces.map(p => ({ name: String(p.name).trim(), localName: String(p.localName || '').trim(), mapQuery: String(p.mapQuery || '').trim(), isRemote: Boolean(p.isRemote) })),
      { dest, localDest, isOverseas, centerLat: cLat, centerLng: cLng, geoRadiusDeg: body.geoRadiusDeg },
      env
    );
    const enriched = rawPlaces.map(p => {
      const nm = String(p.name).trim();
      const hit = geoRes.resultMap.get(nm);
      if (hit) {
        return { ...p, lat: hit.lat, lng: hit.lng, coordSys: hit.coordSys, geoSrc: hit.src };
      }
      const aiLat = Number(p.lat), aiLng = Number(p.lng);
      const chk = geoRes.checkCoord(aiLat, aiLng, Boolean(p.isRemote));
      const tooCloseToCenter = hasCenter && chk.km < 0.12 && !dest.includes(nm);
      const aiMaxKm = Math.min(chk.maxKm || 95, Boolean(p.isRemote) ? 160 : 85);
      if (chk.ok && !tooCloseToCenter && chk.km <= aiMaxKm) {
        return { ...p, lat: aiLat, lng: aiLng, coordSys: 'wgs84', geoSrc: 'ai_approx' };
      }
      return { ...p, lat: null, lng: null, coordSys: 'wgs84', geoSrc: 'unverified' };
    });
    console.log(JSON.stringify({ event: 'place_deck_ok', model: res.model, dest, cnt: enriched.length, gisHit: geoRes.resultMap.size, hasAmap: geoRes.hasAmap, ms: Date.now() - t0 }));
    return jsonResp({ ok: true, model: res.model, hasAmap: geoRes.hasAmap, places: enriched });
  }

  // 3.5 旅途随拍 AI 识图 + 命名模式（Interactions / generateContent 多模态）
  if (body.mode === 'identify_photo') {
    const rawImg = String(body.imageBase64 || '').trim();
    if (!rawImg) return jsonResp({ ok: false, msg: '缺少图片数据' }, 400);
    const mimeMatch = rawImg.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/i);
    const imageMime = (mimeMatch && mimeMatch[1]) || body.imageMime || 'image/jpeg';
    const imageBase64 = rawImg.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/i, '');
    if (imageBase64.length > 4_000_000) return jsonResp({ ok: false, msg: '图片体积过大，请压缩后重试' }, 400);
    const dest = String(body.destination || '').trim();
    const dayNum = Number(body.dayNum) || 1;
    const stops = Array.isArray(body.plannedStops) ? body.plannedStops.filter(Boolean).slice(0, 12).join('、') : '';
    const photoPrompt = `你是旅行摄影归档助手，请识别这张旅途随拍照片并给出简洁、真实的中文命名。
【旅途背景】目的地：${dest || '旅途中'}（Day ${dayNum}）${stops ? `；本日计划地点：${stops}` : ''}
【要求】
1. 真实优先：若画面与本日计划地点或知名地标/菜品明显吻合，请准确点出名称；若无法确认为特定地标，则据实描述画面主体（如街角咖啡馆、晚霞海面、拉面等），严禁胡编地名。
2. 命名简练有画面感（4–14字），短注客观克制（≤28字），禁用任何 AI 套话。
严格只输出合法 JSON（无 Markdown 代码块）：
{"title":"简洁照片命名(4-14字)","spot":"识别出的地点/菜品/场景(≤12字)","caption":"一句简洁现场短注(≤28字)","tags":["地标|美食|街景|自然|人文|场馆 中选1-2个"]}`;

    const res = await callGeminiWithFallback(apiKey, models, photoPrompt, {
      expectJson: true,
      temperature: 0.35,
      maxTokens: 1024,
      imageBase64,
      imageMime
    });
    if (!res.ok) return jsonResp({ ok: false, msg: `AI 识图失败：${res.err}` }, res.authError ? 401 : 502);
    const meta = res.parsed || {};
    return jsonResp({
      ok: true,
      model: res.model,
      photoMeta: {
        title: String(meta.title || '').trim().slice(0, 24),
        spot: String(meta.spot || '').trim().slice(0, 18),
        caption: String(meta.caption || '').trim().slice(0, 48),
        tags: Array.isArray(meta.tags) ? meta.tags.map(x => String(x || '').trim()).filter(Boolean).slice(0, 3) : []
      }
    });
  }

  // 3.6 批量地点经纬度解析模式（高德真实POI + Wikipedia 坐标 + Photon/Nominatim 多源打分择优；缺失外语原名由 AI 补全后立刻二次 GIS 精校）
  if (body.mode === 'geocode_batch') {
    const dest = String(body.destination || '').trim();
    const localDest = String(body.localDest || '').trim();
    const rawItems = Array.isArray(body.items) && body.items.length
      ? body.items.map(x => ({
          name: String((x && x.name) || '').trim(),
          localName: String((x && x.localName) || '').trim(),
          mapQuery: String((x && x.mapQuery) || '').trim(),
          isRemote: Boolean(x && x.isRemote)
        })).filter(x => x.name).slice(0, 24)
      : (Array.isArray(body.places) ? body.places.map(x => ({ name: String(x || '').trim(), localName: '', mapQuery: '', isRemote: false })).filter(x => x.name).slice(0, 24) : []);
    const places = rawItems.map(x => x.name);
    const itemByName = new Map(rawItems.map(x => [x.name, x]));
    if (!places.length) return jsonResp({ ok: false, msg: '缺少地点列表' }, 400);
    const cLat = Number(body.centerLat), cLng = Number(body.centerLng);
    const hasCenter = Number.isFinite(cLat) && Number.isFinite(cLng);
    const centerHint = hasCenter ? `（中心参考坐标：${cLat.toFixed(3)}, ${cLng.toFixed(3)}）` : '';
    const isOverseas = Boolean(body.isOverseas || localDest);
    const geoCtx = { dest, localDest, isOverseas, centerLat: cLat, centerLng: cLng, geoRadiusDeg: body.geoRadiusDeg };

    const firstPass = await verifyPlacesGeoBatch(rawItems, geoCtx, env);
    const resultMap = firstPass.resultMap;

    // 余项：若海外缺当地原名或真实 GIS 暂未命中，用 AI 补全标准当地原名后再做一次真实 GIS 精校
    const stillNeedAi = places.filter(nm => !resultMap.has(nm));
    if (stillNeedAi.length) {
      const destForGeo = isOverseas && localDest ? `${localDest}（中文参考：${dest}）` : dest;
      const geoPrompt = `你是严谨的地理坐标检索助手。请为【${destForGeo}】${centerHint}的以下具体地点返回其真实 WGS-84 经纬度坐标${isOverseas ? '以及当地官方语言/通用英文精确地名（用于 OpenStreetMap/Wikipedia 地图直接检索）' : ''}。
地点列表：${JSON.stringify(stillNeedAi)}
要求：
1. 若某项夹杂“清晨/上午/乘/俯瞰”等多余修饰词，请提取其中的真实核心地名进行定位，但返回 JSON 的 name 字段必须与输入原字符串一字不差。
2. 必须返回精确到小数点后 4 位的真实陆地坐标，严禁偷懒填市中心统一坐标；若是非具体地点（如“自由活动/休息”），lat 和 lng 填 null。${isOverseas ? '\n3. 【海外铁律】localName 必须填当地官方语言或通行英文精确专有名词+所在城镇名（如 "Gornergrat Bahn, Zermatt"、"First Cliff Walk, Grindelwald"），严禁残留中文或时间动词！' : ''}
严格只输出合法 JSON（无 Markdown 代码块）：
{"coords":[{"name":"原地点名","localName":"当地官方外语/英文精确名(国内留空)","lat":46.6863,"lng":7.8632}]}`;

      const res = await callGeminiWithFallback(apiKey, models, geoPrompt, {
        expectJson: true,
        arrayKey: 'coords',
        validate: d => Boolean(d && Array.isArray(d.coords)),
        temperature: 0.1,
        maxTokens: 2048,
        timeoutMs: 22000,
        preferFast: true
      });
      if (res.ok && res.parsed && Array.isArray(res.parsed.coords)) {
        const aiRows = res.parsed.coords.filter(it => it && it.name);
        // 拿到标准 localName 后，海外立即二次走真实 GIS（OSM/Wikipedia）覆盖 AI 估算
        const secondItems = isOverseas
          ? aiRows.map(it => {
              const nm = String(it.name).trim();
              const prev = itemByName.get(nm) || {};
              return { name: nm, localName: String(it.localName || prev.localName || '').trim(), mapQuery: '', isRemote: Boolean(prev.isRemote) };
            }).filter(x => x.localName)
          : [];
        const secondPass = secondItems.length ? await verifyPlacesGeoBatch(secondItems, geoCtx, env) : { resultMap: new Map() };
        aiRows.forEach(it => {
          const nm = String(it.name).trim();
          const prev = itemByName.get(nm) || {};
          const locNm = String(it.localName || prev.localName || '').trim();
          const realHit = secondPass.resultMap.get(nm);
          if (realHit) {
            resultMap.set(nm, realHit);
            return;
          }
          const lat = Number(it.lat), lng = Number(it.lng);
          const chk = firstPass.checkCoord(lat, lng, Boolean(prev.isRemote));
          const tooCloseToCenter = hasCenter && chk.km < 0.12 && !dest.includes(nm);
          const aiMaxKm = Math.min(chk.maxKm || 95, Boolean(prev.isRemote) ? 160 : 85);
          if (chk.ok && !tooCloseToCenter && chk.km <= aiMaxKm) {
            resultMap.set(nm, { name: nm, localName: locNm, lat, lng, coordSys: 'wgs84', src: 'ai_approx' });
          }
        });
      } else if (!resultMap.size) {
        return jsonResp({ ok: false, msg: `AI 坐标解析失败：${res.err}` }, res.authError ? 401 : 502);
      }
    }

    const list = places.map(nm => resultMap.get(nm)).filter(Boolean);
    return jsonResp({ ok: true, hasAmap: firstPass.hasAmap, coords: list });
  }

  // 3.65 景区/目的地真实打车入口精修模式（区分大型景区与单体建筑，AI 给出精确入园/落客关键词后，立即走高德/OSM 入口加权真坐标校验）
  if (body.mode === 'refine_entries') {
    const dest = String(body.destination || '').trim();
    const localDest = String(body.localDest || '').trim();
    const isOverseas = Boolean(body.isOverseas || localDest);
    const destLabel = isOverseas && localDest ? `${localDest}（中文参考：${dest}）` : dest;
    const hotel = String(body.hotel || '').trim();
    const stops = Array.isArray(body.stops)
      ? body.stops.map(s => ({
          name: String((typeof s === 'string' ? s : s && s.name) || '').trim(),
          localName: String((typeof s === 'object' && s && s.localName) || '').trim(),
          day: Number((typeof s === 'object' && s && s.day) || 0),
          isRemote: Boolean(typeof s === 'object' && s && s.isRemote)
        })).filter(x => x.name).slice(0, 24)
      : [];
    if (!dest || !stops.length) return jsonResp({ ok: false, msg: '缺少目的地或日程地点' }, 400);

    const stopLines = stops.map((s, i) => `${i + 1}. ${s.name}${s.localName ? ` (${s.localName})` : ''}${s.day ? ` [Day ${s.day}]` : ''}`).join('\n');
    const entryPrompt = `你是精通实地打车与入园动线的旅行交通顾问。用户已敲定【${destLabel}】行程${hotel ? `（下榻酒店/片区：${hotel}）` : ''}，请检查以下日程地点，识别出哪些是「大型景区/公园/古镇/保护区/山岳/大博物馆/度假区」（地图直接搜景区名容易定到景区中心或荒野），并给出**打车/导航软件应搜索的最准确具体入口/落客点关键词**。

【已敲定日程地点】
${stopLines}

【严格规则】
1. 精准区分，绝不强凑：
   - **需要精修（needsRefine: true）**：大型自然景区、湿地/保护区、古镇古城、大型公园、山岳峡谷、多入口大型博物馆/宫殿/乐园等。请给出游客最常打车/检票入园的真实入口名称（如：拙政园 → 拙政园游客中心、黄山 → 黄山风景区南大门换乘中心、大丰麋鹿保护区 → 中华麋鹿园游客中心、西湖灵隐 → 灵隐飞来峰景区售票处、卢浮宫 → 卢浮宫金字塔主入口）。
   - **无需精修（needsRefine: false）**：具体单体餐厅、咖啡馆、商场、独立小店、酒店、明确街道/夜市等本身就是精确门牌或单入口的地点，保持原名即可。
2. 关键词必须是能在${isOverseas ? 'Google Maps / Uber / Grab' : '高德地图 / 滴滴出行'}直接精准搜到的真实 POI 名称（国内如「XX景区游客中心」「XX南门」「XX东门换乘中心」；${isOverseas ? '海外 entryLocalName 必填当地官方语言或通用英文精确入口名+城镇名，如 "Louvre Pyramid Entrance, Paris"、"Fushimi Inari Taisha Main Gate, Kyoto"' : '国内 entryLocalName 留空'}）。
3. 返回数组每项的 name 字段必须与输入地点名一字不差。tip 用 ≤20 字说明为什么选这个入口（如“正门检票口，打车直达免绕行”）。

严格只输出合法 JSON（无 Markdown 代码块）：
{"entries":[{"name":"输入原地点名","needsRefine":true,"entryQuery":"打车/导航精确入口关键词","entryLocalName":"海外精确外语入口名(国内留空)","tip":"≤20字简短理由"}]}`;

    const res = await callGeminiWithFallback(apiKey, models, entryPrompt, {
      expectJson: true,
      arrayKey: 'entries',
      validate: d => Boolean(d && Array.isArray(d.entries)),
      temperature: 0.15,
      maxTokens: 3072
    });
    if (!res.ok) return jsonResp({ ok: false, msg: `入口精修分析失败：${res.err}` }, res.authError ? 401 : 502);

    const stopMap = new Map(stops.map(s => [s.name, s]));
    const rawEntries = res.parsed.entries.filter(e => e && e.name);
    const toVerify = rawEntries
      .filter(e => Boolean(e.needsRefine) && String(e.entryQuery || e.entryLocalName || '').trim())
      .map(e => {
        const orig = stopMap.get(String(e.name).trim()) || {};
        const qName = String(e.entryQuery || e.name).trim();
        const qLoc = String(e.entryLocalName || '').trim();
        return { origName: String(e.name).trim(), name: qName, localName: qLoc, mapQuery: qLoc || qName, isRemote: Boolean(orig.isRemote) };
      });

    const geoRes = toVerify.length
      ? await verifyPlacesGeoBatch(
          toVerify,
          { dest, localDest, isOverseas, centerLat: body.centerLat, centerLng: body.centerLng, geoRadiusDeg: body.geoRadiusDeg, allowEntrance: true },
          env
        )
      : { resultMap: new Map(), hasAmap: Boolean(env && env.AMAP_KEY) };

    const outEntries = rawEntries.map(e => {
      const origName = String(e.name).trim();
      const needsRefine = Boolean(e.needsRefine);
      const entryQuery = needsRefine ? String(e.entryQuery || origName).trim() : origName;
      const entryLocalName = needsRefine ? String(e.entryLocalName || '').trim() : '';
      const hit = needsRefine ? geoRes.resultMap.get(entryQuery) : null;
      return {
        name: origName,
        needsRefine,
        entryQuery: (hit && hit.matchedName && !isOverseas && hit.src === 'amap') ? hit.matchedName : entryQuery,
        aiEntryQuery: entryQuery,
        entryLocalName,
        tip: String(e.tip || '').trim().slice(0, 28),
        lat: hit ? hit.lat : null,
        lng: hit ? hit.lng : null,
        coordSys: hit ? hit.coordSys : 'wgs84',
        geoSrc: hit ? hit.src : ''
      };
    });

    console.log(JSON.stringify({ event: 'refine_entries_ok', model: res.model, dest, total: outEntries.length, refined: toVerify.length, verified: geoRes.resultMap.size, hasAmap: geoRes.hasAmap, ms: Date.now() - t0 }));
    return jsonResp({ ok: true, model: res.model, hasAmap: geoRes.hasAmap, entries: outEntries });
  }

  // 3.7 根据已排逐日行程反推最佳住宿位置模式（返回带坐标与适用天数的候选片区，支持直接投射到地图敲定）
  if (body.mode === 'recommend_stay') {
    const dest = String(body.destination || '').trim();
    const localDest = String(body.localDest || '').trim();
    const gateway = String(body.gateway || '').trim();
    const isOverseas = Boolean(body.isOverseas || localDest);
    const destLabel = isOverseas && localDest ? `${localDest}（中文参考：${dest}）` : dest;
    const dayPlan = String(body.dayPlan || '').trim();
    if (!dest) return jsonResp({ ok: false, msg: '缺少目的地' }, 400);
    const stayPrompt = `你是严谨的实地旅行住宿选址顾问。用户已为【${destLabel}】${gateway ? `（落地枢纽：${gateway}）` : ''}（共 ${Number(body.days) || 3} 天）排好以下逐日行程，请反推最省通勤的真实住宿片区方案。
【已排行程】
${dayPlan || '尚未填入具体地点，请按该目的地常规核心动线推荐'}
【约束】换宿偏好：${body.hotelMode || '适度'}；预算档：${body.budgetTier || '舒适品质'}；同行：${body.companions || '双人'}。
要求：
1. 每个 area 必须是真实可搜索的具体商圈/片区/古镇/海滩名（如“四条河原町”“丽江古城南门”“卡伦海滩”），严禁写“市中心便利区”等虚词。
2. 若跨度过大需要换宿，请按天数拆出分地住宿建议，并在 dayNums 填入对应天数数组（如 [1] 或 [2,3]）；若为全程主住宿选项，dayNums 填空数组 []。
3. 每个选项必须提供精确的 WGS-84 经纬度 (lat, lng)；${isOverseas ? '海外目的地 localName 必填当地官方外语或英文地名，方便地图精确校准。' : '国内目的地 localName 留空字符串。'}
严格只输出合法 JSON（无 Markdown 代码块）：
{"summary":"一句整体选址结论（含是否需要换宿）","options":[{"area":"具体片区名","localName":"海外外语地名或空","days":"适用天数如全程或D1-D2","dayNums":[],"lat":26.87,"lng":100.23,"why":"结合用户已排景点的通勤优势(≤35字)","budgetTip":"对应档位每晚参考价"}]}`;

    const res = await callGeminiWithFallback(apiKey, models, stayPrompt, {
      expectJson: true,
      arrayKey: 'options',
      validate: d => Boolean(d && Array.isArray(d.options)),
      temperature: 0.3,
      maxTokens: 2048
    });
    if (!res.ok) return jsonResp({ ok: false, msg: `住宿推荐失败：${res.err}` }, res.authError ? 401 : 502);
    return jsonResp({ ok: true, model: res.model, stayRec: res.parsed });
  }

  // 3.72 根据已敲定行程智能匹配行前筹备清单（机酒凭证、门票餐厅预约、交通向导、户外装备物资）
  if (body.mode === 'generate_checklist') {
    const dest = String(body.destination || '').trim();
    const localDest = String(body.localDest || '').trim();
    const isOverseas = Boolean(body.isOverseas || localDest);
    const destLabel = isOverseas && localDest ? `${localDest}（中文参考：${dest}）` : dest;
    if (!dest) return jsonResp({ ok: false, msg: '缺少目的地' }, 400);
    const prepPrompt = `你是资深私人旅行统筹师。请根据用户【已敲定的真实行程与机酒意向】，量身生成一份“可直接逐条打钩执行”的行前筹备清单。
【目的地】${destLabel}（${isOverseas ? '出境游' : '国内游'}）
【档期与同行】${body.startDate || '近期'} 出发 · 共 ${Number(body.days) || 3} 天 · ${body.companions || '双人'}
【大交通意向】${String(body.transport || '未填').slice(0, 140)}
【住宿意向】主住宿：${String(body.hotel || '未填').slice(0, 120)}${body.dayHotels ? `；分日换宿：${String(body.dayHotels).slice(0, 260)}` : ''}
【气象/气候参考】${String(body.weatherSummary || '按季节常规气候').slice(0, 160)}
【已排逐日行程】
${String(body.dayPlan || '尚未排具体景点，请按该目的地经典核心玩法生成').slice(0, 1800)}

规则：
1. 行程规划阶段填写的机酒只是意向方向，清单中必须生成对应的正式预订核验项（大交通正式出票、每段不同住宿的正式订房确认），并标记 needVoucher: true。
2. 逐条扫描【已排逐日行程】：
   - 凡涉及热门需实名预约/限流抢票的景区、索道、博物馆、演出、热门餐厅，必须列出具体预约项（needVoucher: true）；
   - 凡涉及跨城/山区/岛屿/环线，列出租车/包车/船票/当地向导或接送机确认（needVoucher: true）；
   - 结合目的地海拔/气候/玩法（高反、徒步、海岛、极寒、出境签证/外币/流量卡/转换插头等），列出真正用得上的装备与物资（needVoucher: false）。
3. 精准去重，控制在 8–14 条，严禁空泛套话（如“保持好心情”）。cat 仅限：机酒凭证、门票预约、交通向导、装备物资、证件通讯。
严格只输出合法 JSON（无 Markdown 代码块）：
{"summary":"一句筹备重点提示","items":[{"cat":"机酒凭证","offsetDays":14,"title":"正式预订往返大交通并保存电子客票凭证","needVoucher":true,"hint":"核对起降航站楼与行李额"}]}`;

    const res = await callGeminiWithFallback(apiKey, models, prepPrompt, {
      expectJson: true,
      arrayKey: 'items',
      validate: d => Boolean(d && Array.isArray(d.items) && d.items.length > 0),
      temperature: 0.25,
      maxTokens: 2048,
      timeoutMs: 24000,
      preferFast: true
    });
    if (!res.ok) return jsonResp({ ok: false, msg: `智能清单生成失败：${res.err}` }, res.authError ? 401 : 502);
    return jsonResp({ ok: true, model: res.model, checklist: res.parsed });
  }

  // 3.75 航班/高铁大交通推荐模式（提供真实航线/车站方案，一键填入行程并同步地图枢纽）
  if (body.mode === 'recommend_transport') {
    const dest = String(body.destination || '').trim();
    const localDest = String(body.localDest || '').trim();
    const gateway = String(body.gateway || '').trim();
    const destLabel = body.isOverseas && localDest ? `${localDest}（中文参考：${dest}）` : dest;
    const origin = String(body.originCity || '上海').trim();
    if (!dest) return jsonResp({ ok: false, msg: '缺少目的地' }, 400);
    const transPrompt = `你是严谨的实地旅行大交通顾问。请为从【${origin}】前往【${destLabel}】${gateway ? `（标准推荐落地枢纽：${gateway}）` : ''}（出发日：${body.startDate || '近期'}，共 ${Number(body.days) || 3} 天，同行：${body.companions || '双人'}，预算档：${body.budgetTier || '舒适品质'}，${body.isOverseas ? '出境航线' : '国内航线/高铁'}）推荐 2–3 套最实用、真实存在的大交通往返方案。
要求：
1. 必须使用真实机场/高铁站名称（如“上海浦东T2 → 关西国际机场”“上海虹桥站 → 杭州东站”“上海浦东 → 丽江三义机场”），禁止虚构具体航班号或车次号（可写常规航司/直飞或高铁时段建议，如“东航/南航直飞 早去晚回”）。
2. 若目的地为复合多地（如丽江+香格里拉），可包含“异地开口（进A出B）”或“机场+城际动车/包车衔接”等更省折返的真实方案。
3. fillText 必须是一行精炼文本，包含真实起降机场或车站（便于地图自动解析枢纽坐标）。
严格只输出合法 JSON（无 Markdown 代码块）：
{"summary":"一句整体出行交通建议","options":[{"title":"方案标题(如直飞早去晚回/高铁往返/开口程)","fillText":"单行填入文本(如上海浦东 → 丽江三义机场 · 直飞早去晚回)","departTime":"08:30","duration":"单程约3.5h","why":"核心优缺点与衔接建议(≤35字)","priceTip":"往返人均参考价"}]}`;

    const res = await callGeminiWithFallback(apiKey, models, transPrompt, {
      expectJson: true,
      arrayKey: 'options',
      validate: d => Boolean(d && Array.isArray(d.options) && d.options.length > 0),
      temperature: 0.3,
      maxTokens: 2048
    });
    if (!res.ok) return jsonResp({ ok: false, msg: `大交通推荐失败：${res.err}` }, res.authError ? 401 : 502);
    return jsonResp({ ok: true, model: res.model, transRec: res.parsed });
  }

  // 3.78 高质公开游记三路并发检索（Google Search Grounding + 通义千问双视角并发 + 严苛黑名单 + 裸标题还原 + 防幻觉主编精筛）
  if (body.mode === 'search_guides') {
    const dest = String(body.destination || '').trim();
    const localDest = String(body.localDest || '').trim();
    const isOverseas = Boolean(body.isOverseas || localDest);
    const angle = String(body.angle || '').trim();
    const days = Number(body.days) || 0;
    if (!dest) return jsonResp({ ok: false, msg: '缺少目的地名称' }, 400);

    const localShort = isOverseas && localDest ? localDest.split(',')[0].trim() : '';
    const angleHint = angle || '深度长游记 小众冷门 真实避坑 本地美食';

    // 路 1：Google Search Grounding（精准定向高口碑真实社区，稳定触发 google_search 工具与 groundingSupports）
    const googlePrompt = isOverseas
      ? `Search the web for 6 to 10 in-depth personal travelogues and itinerary guides for ${localDest || dest} (${dest})${days ? ` ${days} days` : ''}, focusing on ${angleHint}. Prioritize authentic posts on reddit.com, japan-guide.com, atlasobscura.com, mafengwo.cn, bbs.qyer.com, zhuanlan.zhihu.com, post.smzdm.com, wikivoyage.org, timeout.com, or established travel blogs.`
      : `Use Google Search to find 6 to 10 authentic Chinese travelogues and itinerary guides for ${dest} (${dest} ${days ? `${days}天` : ''} 自由行 深度游记 攻略 ${angleHint}) specifically from site:zhihu.com, site:mafengwo.cn, site:douban.com, site:post.smzdm.com, site:bbs.qyer.com, or site:you.ctrip.com/travels. Briefly summarize specific attractions and routes mentioned in each real post.`;

    // 路 2：通义千问视角 A（马蜂窝 / 知乎 / 穷游真人路线游记）
    const qwenPromptA = `请搜索关于【${dest}】${localShort ? ` ${localShort}` : ''}${days ? ` ${days}天` : ''}自由行深度游记与真实路线攻略（侧重：${angleHint}），优先找知乎高赞回答、马蜂窝精华游记、穷游网长帖，简述每篇提到的具体景点或动线。`;

    // 路 3：通义千问视角 B（什么值得买 / 豆瓣 / 携程真人游记与美食避坑）
    const qwenPromptB = isOverseas
      ? `请搜索关于【${dest}】${localShort ? `（${localShort}）` : ''}实测自由行游记、餐厅美食推荐与交通避坑攻略（什么值得买、豆瓣、携程游记、Reddit 或英文权威旅行指南），简述关键看点。`
      : `请搜索关于【${dest}】实测自由行长游记、特色博物馆/园林/咖啡馆与地道美食攻略（优先什么值得买 post.smzdm.com、豆瓣日记、携程游记、知乎专栏或 B站专栏），简述具体地点与看点。`;

    const [gRes, qResA, qResB] = await Promise.all([
      callGeminiGoogleSearch(apiKey, googlePrompt),
      callQwenWebSearch(apiKey, qwenPromptA),
      callQwenWebSearch(apiKey, qwenPromptB)
    ]);

    const qResults = [
      ...(qResA.ok && Array.isArray(qResA.results) ? qResA.results : []),
      ...(qResB.ok && Array.isArray(qResB.results) ? qResB.results : [])
    ];
    const qOk = qResults.length > 0;

    const rawPool = [
      ...(gRes.ok && Array.isArray(gRes.results) ? gRes.results : []),
      ...qResults.map(x => ({ ...x, engine: 'qwen' }))
    ];
    if (!rawPool.length) {
      return jsonResp({ ok: false, msg: (qResA && qResA.err) || (qResB && qResB.err) || '暂未检索到公开游记，请稍后重试' }, 502);
    }

    // 第一道防线：严格低质/营销号/文库/预订广告/寄生虫泛站群黑名单过滤
    const spamHostRe = /(?:^|\.)(?:wenku\.baidu\.com|baike\.baidu\.com|zhidao\.baidu\.com|jingyan\.baidu\.com|baijiahao\.baidu\.com|mbd\.baidu\.com|sohu\.com|163\.com|sina\.com\.cn|toutiao\.com|360doc\.com|docin\.com|doc88\.com|bendibao\.com|booking\.com|agoda\.com|klook\.com|getyourguide\.com|viator\.com|expedia\.com|hotels\.com|fliggy\.com|douyin\.com|tiktok\.com|kuaishou\.com|new\.qq\.com|view\.inews\.qq\.com|gov\.cn|edu\.cn)$/i;
    const spamUrlRe = /baidu\.com\/s\?|google\.com\/search|bing\.com\/search|bilibili\.com\/video|vacations\.ctrip\.com|hotels\.ctrip\.com|qunar\.com\/piao|\/product\/|\/ticket\/|\/hotel\/|\/sight\/[^/]+\/\d+\.html|\/moban\/|\/[a-z0-9]{4,}\/\d{5,}[a-z]{3,}\.html|\/\d{5,}[a-z]{3,}\.html/i;
    const spamTitleRe = /城中村小巷子|站街|洗浴中心|桑拿|夜场|私藏不外传|哪里有小巷子|小巷子在哪里/i;

    // 第二道防线：黄金社区白名单分级评分
    const t1CommunityRe = /mafengwo\.cn|qyer\.com|zhihu\.com|douban\.com|smzdm\.com|you\.ctrip\.com\/travels|trip\.com\/moments|mp\.weixin\.qq\.com|bilibili\.com\/read|sspai\.com|reddit\.com\/r\//i;
    const t1AuthorityRe = /atlasobscura\.com|japan-guide\.com|lonelyplanet\.com|wikivoyage\.org|timeout\.com|ricksteves\.com|nomadicmatt\.com|nationalgeographic\.com|cntraveler\.com|culturetrip\.com|saltinourhair\.com|eater\.com|bontraveler\.com/i;
    const loginWallRe = /xiaohongshu\.com|xhslink\.com|instagram\.com/i;

    const prettySiteName = (host, rawSite) => {
      const h = String(host || '').toLowerCase();
      if (h.includes('mafengwo')) return '马蜂窝';
      if (h.includes('qyer')) return '穷游网';
      if (h.includes('zhihu')) return '知乎';
      if (h.includes('douban')) return '豆瓣';
      if (h.includes('smzdm')) return '什么值得买';
      if (h.includes('weixin.qq.com')) return '微信公众号';
      if (h.includes('bilibili')) return 'B站专栏';
      if (h.includes('sspai')) return '少数派';
      if (h.includes('reddit')) return 'Reddit';
      if (h.includes('atlasobscura')) return 'Atlas Obscura';
      if (h.includes('japan-guide')) return 'Japan-Guide';
      if (h.includes('lonelyplanet')) return 'Lonely Planet';
      if (h.includes('wikivoyage')) return 'Wikivoyage';
      if (h.includes('timeout')) return 'TimeOut';
      if (h.includes('ctrip') || h.includes('trip.com')) return '携程游记';
      if (h.includes('xiaohongshu') || h.includes('xhslink')) return '小红书';
      return rawSite || host || '旅行攻略';
    };

    const dedup = new Map();
    for (const item of rawPool) {
      const u = String(item.url || '').trim();
      if (!u || !/^https?:\/\//i.test(u) || spamUrlRe.test(u)) continue;
      if (spamTitleRe.test(String(item.title || ''))) continue;
      let host = '', pathname = '', proto = '';
      try {
        const parsedU = new URL(u);
        proto = parsedU.protocol;
        host = parsedU.hostname.replace(/^www\./i, '');
        pathname = parsedU.pathname || '/';
      } catch (_) { continue; }
      if (!host || spamHostRe.test(host)) continue;
      const isT1Comm = t1CommunityRe.test(u);
      const isT1Auth = t1AuthorityRe.test(u);
      // 拦截非白名单的纯 http:// 站点或可疑中文路径杂牌站（国内泛站群重灾区）
      let decodedPath = pathname || '';
      try { decodedPath = decodeURIComponent(decodedPath); } catch (_) {}
      if (!isT1Comm && !isT1Auth && (proto === 'http:' || /[^\x00-\x7F]/.test(decodedPath))) continue;
      // 去掉无文章路径的纯首页（仅保留有实质页面路径的帖子）
      if (pathname === '/' && !item.snippet) continue;
      const normKey = `${host}${pathname}`.replace(/\/+$/, '').toLowerCase();
      if (dedup.has(normKey)) continue;

      const mayBlock = loginWallRe.test(u);
      const isEn = !/[\u4e00-\u9fa5]/.test(item.title || '') && isOverseas;
      const tierBadge = isT1Comm ? '🏆 深度游记' : (isT1Auth ? '🧭 权威指南' : '✍ 精选长文');
      const score = (isT1Comm ? 8 : 0) + (isT1Auth ? 7 : 0) + (item.engine === 'google' ? 2 : 0) + (item.snippet ? 1 : 0) - (mayBlock ? 4 : 0) - (!isOverseas && !isT1Comm && !isT1Auth ? 5 : 0);

      dedup.set(normKey, {
        idx: dedup.size + 1,
        title: String(item.title || '').trim().slice(0, 72),
        url: u,
        host,
        site: prettySiteName(host, item.site),
        snippet: String(item.snippet || '').trim().slice(0, 140),
        tierBadge,
        isEn,
        mayBlock,
        _score: score
      });
    }

    // 按分值排序 + 同站群限额（每站优先保留最多 2 篇，确保马蜂窝/穷游/知乎/豆瓣/Reddit/携程多元分布）
    const sortedRaw = [...dedup.values()].sort((a, b) => b._score - a._score);
    const siteCnt = new Map();
    const diverse = [];
    const overflow = [];
    for (const c of sortedRaw) {
      const sk = String(c.site || c.host || '').toLowerCase();
      const cnt = siteCnt.get(sk) || 0;
      if (cnt < 2) {
        siteCnt.set(sk, cnt + 1);
        diverse.push(c);
      } else {
        overflow.push(c);
      }
    }
    const preCandidates = [...diverse, ...(diverse.length < 8 ? overflow : [])].slice(0, 14);
    if (!preCandidates.length) {
      return jsonResp({ ok: false, msg: '过滤掉文库与低质营销号后暂无符合标准的深度游记，请换个侧重方向重试' }, 404);
    }

    // 轻量并发补全裸域名标题与缺失摘要（仅对需要补全的候选项，2.2s 硬超时）
    const candidates = await Promise.all(preCandidates.map(async c => {
      const enriched = await enrichGuideMeta(c);
      const isEn = !/[\u4e00-\u9fa5]/.test(enriched.title || '') && isOverseas;
      return { ...enriched, isEn };
    }));

    // 第三道防线：qwen-flash 严苛主编精筛（仅 ~2 秒），严禁编造未出现地名，提炼真实干货看点
    const candLines = candidates.map((c, i) => `${i + 1}. [${c.site} | ${c.tierBadge}] ${c.title}${c.snippet ? ` — 片段：${c.snippet}` : ''}`).join('\n');
    const curatePrompt = `你是严苛的旅行杂志主编。以下是联网检索到的关于【${dest}】${angle ? `（偏好：${angle}）` : ''}的 ${candidates.length} 篇真实网页候选，请做二次质检精选：
${candLines}

【精选硬规则】
1. 淘汰明显像“套模板水文/旅游团广告/纯酒店或门票列表/与目的地无关”的低质项；保留最值得旅行者点开细读的 **4–7 篇**高质量深度游记或权威攻略（尽量覆盖不同平台，同一平台不超过 2 篇）。
2. 对保留的每一篇，写一句**简体中文看点摘要（16–36字）**：
   - **严禁脑补或编造**上述标题与片段中未出现的具体景点名、餐厅名或精确时间点；
   - 若片段中有具体地点/路线/避坑信息，直接忠实提炼；若仅有标题或主题线索，就如实概括该帖的讨论焦点与适合人群；
   - 若原标题是英文或 URL 主题词，请务必给一个自然准确的中文标题 zhTitle；
   - 禁用“干货满满/值得一去/攻略很全”等空废话。
3. 给 1–2 个精准标签（如：深度小众 / 真人实测 / 美食扫街 / 徒步路线 / 避坑指南 / 英文宝藏）。

严格只输出合法 JSON（无 Markdown 代码块）：
{"picks":[{"idx":1,"zhTitle":"中文标题(原为中文可留空)","summary":"16-36字忠实看点","tags":["标签1","标签2"]}]}`;

    const curRes = await callGeminiWithFallback(apiKey, models, curatePrompt, {
      expectJson: true,
      arrayKey: 'picks',
      validate: d => Boolean(d && Array.isArray(d.picks) && d.picks.length > 0),
      temperature: 0.2,
      maxTokens: 1536,
      timeoutMs: 14000,
      preferFast: true
    });

    let guides = [];
    if (curRes.ok && curRes.parsed && Array.isArray(curRes.parsed.picks)) {
      const used = new Set();
      const pickedSiteCnt = new Map();
      for (const pk of curRes.parsed.picks) {
        const i = Number(pk && pk.idx) - 1;
        const c = candidates[i];
        if (!c || used.has(i)) continue;
        const sk = String(c.site || c.host || '').toLowerCase();
        if ((pickedSiteCnt.get(sk) || 0) >= 2 && candidates.length >= 5) continue;
        used.add(i);
        pickedSiteCnt.set(sk, (pickedSiteCnt.get(sk) || 0) + 1);
        const zhT = String(pk.zhTitle || '').trim();
        guides.push({
          index: guides.length + 1,
          title: (c.isEn && zhT) ? `${zhT} (${c.title.slice(0, 36)})` : c.title,
          url: c.url,
          site: c.site,
          tierBadge: c.tierBadge,
          isEn: c.isEn,
          summary: String(pk.summary || c.snippet || '').trim().slice(0, 76),
          tags: Array.isArray(pk.tags) ? pk.tags.map(x => String(x || '').trim()).filter(Boolean).slice(0, 2) : [],
          mayBlock: c.mayBlock
        });
        if (guides.length >= 7) break;
      }
    }
    if (!guides.length) {
      guides = candidates.slice(0, 6).map((c, idx) => ({
        index: idx + 1,
        title: c.title,
        url: c.url,
        site: c.site,
        tierBadge: c.tierBadge,
        isEn: c.isEn,
        summary: c.snippet || '真实公开游记攻略，点击查看原文后可一键提取地点入图',
        tags: [],
        mayBlock: c.mayBlock
      }));
    }

    console.log(JSON.stringify({ event: 'search_guides_ok', dest, googleCnt: (gRes.results || []).length, qwenCnt: qResults.length, kept: candidates.length, final: guides.length, ms: Date.now() - t0 }));
    return jsonResp({ ok: true, model: `${gRes.ok ? 'google+' : ''}${qOk ? 'qwen-flash' : ''}`.replace(/\+$/, '') || 'search', guides });
  }

  // 3.79 语义定制抽卡池模式（结合当前真实月份、全球气候与用户心愿，从候选卡库精准筛出主题池与理由）
  if (body.mode === 'semantic_pool') {
    const query = String(body.query || '').trim().slice(0, 160);
    const cards = Array.isArray(body.cards) ? body.cards.filter(c => c && c.id && c.t).slice(0, 320) : [];
    const month = Math.max(1, Math.min(12, Number(body.month) || (new Date().getMonth() + 1)));
    const originCity = String(body.originCity || '上海').trim();
    if (!query) return jsonResp({ ok: false, msg: '请输入你想去的方向或季节心愿' }, 400);
    if (!cards.length) return jsonResp({ ok: false, msg: '当前可选卡库为空，请放宽筛选条件或扩大到全库' }, 400);

    const compactLines = cards.map(c =>
      `${c.id}|${c.t}|${c.tier}|${c.reg}|lat${c.lat}|${c.h}h|${c.d}d|季:${c.sea}${c.r ? `|符:${c.r}` : ''}|${c.sub}`
    ).join('\n');

    const semPrompt = `你是精通全球地理、气候季节与旅行体验的星图策展官。用户从【${originCity}】出发，当前/目标出行月份为【${month}月】，提出了以下定制抽卡心愿：
【用户心愿】${query}

请结合全球实时气候常识（温度/雨季/极光/花季/雪季/南北半球季节反转）、距${originCity}耗时与景观特色，从下方真实候选卡库中精准筛选出最契合该心愿的目的地卡片。

【候选卡库（每行格式：ID|地名|品阶|大区|纬度|单程小时|最少天数|最佳季|当季符文|简介）】
${compactLines}

【严格规则】
1. 只能从上述候选卡库中选择真实存在的 ID，严禁编造任何不在列表中的 ID。
2. 气候与季节必须严格符合事实：例如 12 月冬季找「温暖避寒」优先选低纬度热带/亚热带或南半球正值夏季的暖地（如三亚、万宁、西双版纳、东南亚海岛、清迈、新加坡、迪拜、澳新、南非、毛里求斯等），严禁把 12 月零下的高寒地区混进来；同理看极光选高纬极光带、看樱花选春樱名城等。
3. 宁缺毋滥，按契合度从高到低输出 3–24 张（若确实契合的极少，1–2 张也如实返回）。
4. 每张卡附一句 ≤22 字的精准契合理由（如“12月均温26℃，上海直飞3.5h避寒海岛”），禁用 AI 虚词。

严格只输出合法 JSON（无 Markdown 代码块）：
{"poolTitle":"4-10字主题池名(如冬日暖阳避寒池)","summary":"一句≤36字的筛选思路说明","picks":[{"id":"卡片ID","reason":"≤22字契合理由"}]}`;

    const res = await callGeminiWithFallback(apiKey, models, semPrompt, {
      expectJson: true,
      arrayKey: 'picks',
      validate: d => Boolean(d && Array.isArray(d.picks)),
      temperature: 0.25,
      maxTokens: 2560,
      timeoutMs: 28000,
      preferFast: true
    });
    if (!res.ok) return jsonResp({ ok: false, msg: `定制池筛选失败：${res.err}` }, res.authError ? 401 : 502);

    const validIdSet = new Set(cards.map(c => String(c.id)));
    const seen = new Set();
    const picks = [];
    for (const p of (res.parsed.picks || [])) {
      const id = String((p && p.id) || '').trim();
      if (!id || !validIdSet.has(id) || seen.has(id)) continue;
      seen.add(id);
      picks.push({ id, reason: String((p && p.reason) || '').trim().slice(0, 34) });
      if (picks.length >= 28) break;
    }
    console.log(JSON.stringify({ event: 'semantic_pool_ok', model: res.model, month, query: query.slice(0, 24), inCnt: cards.length, outCnt: picks.length, ms: Date.now() - t0 }));
    return jsonResp({
      ok: true,
      model: res.model,
      poolTitle: String(res.parsed.poolTitle || '专属心愿定制池').trim().slice(0, 18),
      summary: String(res.parsed.summary || '').trim().slice(0, 60),
      picks
    });
  }

  // 3.8 三方攻略导入模式（支持链接合规读取 + 复制正文 + 1-3张攻略截图多模态识别 → 批量输出真实地点与高德/OSM精校坐标）
  if (body.mode === 'import_guide') {
    const dest = String(body.destination || '').trim();
    if (!dest) return jsonResp({ ok: false, msg: '缺少目的地名称' }, 400);
    const rawText = String(body.rawText || '').trim().slice(0, 6000);
    const rawImgs = Array.isArray(body.images) ? body.images.slice(0, 3) : [];
    const cleanImgs = [];
    let totalB64 = 0;
    for (const im of rawImgs) {
      const s = String((typeof im === 'string' ? im : im && im.base64) || '').trim();
      if (!s) continue;
      const mm = s.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/i);
      const mime = (mm && mm[1]) || (typeof im === 'object' && im.mime) || 'image/jpeg';
      const data = s.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/i, '');
      totalB64 += data.length;
      if (totalB64 > 6_000_000) break;
      cleanImgs.push({ data, mime });
    }
    if (!rawText && !cleanImgs.length) {
      return jsonResp({ ok: false, msg: '请粘贴攻略链接/正文，或上传 1–3 张攻略截图' }, 400);
    }

    const urlMatch = rawText.match(/https?:\/\/[^\s<>"'）)，。！？]+/i);
    let urlInfo = { status: 'none', title: '', text: '', via: '' };
    if (urlMatch) {
      urlInfo = await fetchPublicGuideUrl(urlMatch[0], apiKey, env, dest, String(body.guideTitle || '').trim());
    }
    const textWithoutUrl = rawText.replace(/https?:\/\/[^\s<>"'）)，。！？]+/gi, '').trim();
    const hasUsableText = textWithoutUrl.length >= 12 || (urlInfo.status === 'ok' && urlInfo.text.length >= 40) || urlInfo.text.length >= 50;
    if (!cleanImgs.length && !hasUsableText) {
      if (urlInfo.status === 'blocked') {
        return jsonResp({
          ok: false,
          code: 'URL_BLOCKED',
          msg: '该链接所在平台存在登录墙/访问限制，无法直接抓取全文。请直接复制攻略正文粘贴到上方，或上传 1–3 张攻略截图识别。'
        }, 422);
      }
      if (urlMatch) {
        return jsonResp({
          ok: false,
          code: 'URL_EMPTY',
          msg: '未能从该链接读取到有效正文，请复制攻略文字粘贴到上方，或上传攻略截图识别。'
        }, 422);
      }
    }

    const existing = Array.isArray(body.existingNames) ? body.existingNames.filter(Boolean).slice(0, 40) : [];
    const localDest = String(body.localDest || '').trim();
    const isOverseas = Boolean(body.isOverseas || localDest);
    const destLabel = isOverseas && localDest ? `${localDest}（中文参考：${dest}）` : dest;
    const sourceBlocks = [
      textWithoutUrl ? `【用户粘贴的攻略文本/口令】\n${textWithoutUrl.slice(0, 4000)}` : '',
      urlInfo.text ? `【从链接读取到的公开网页内容】\n${urlInfo.text.slice(0, 4000)}` : '',
      cleanImgs.length ? `【附带 ${cleanImgs.length} 张攻略截图】请完整识别截图中的所有文字、路线清单与地图标注地名。` : ''
    ].filter(Boolean).join('\n\n');

    const guidePrompt = `你是严谨的实地旅行地理提取助手。用户正在规划【${destLabel}】行程，请从下方攻略材料（文本/网页/截图）中提取所有真实存在、可在高德或 Google 地图定位的具体地点、景点、餐厅、街区、咖啡馆或体验点。

${sourceBlocks}

【严格要求】
1. 只提取材料中明确提及的具体真实地点（纯专有名词，≤12字），必须彻底剥离“清晨/上午/午后/傍晚/乘/驱车/前往/俯瞰/打卡”等时间词、动词和整句描述，剔除泛指词，严禁凭空编造未提及地点。
2. 尽量按材料中的先后出现顺序排列（最多 16 处），并补全每个地点的真实 WGS-84 经纬度（lat/lng，不确定填 null，绝不瞎编）、片区（area）与合理精力分（stamina 1–6；远郊/跨市/跳岛填 5–6 且 isRemote=true）。
3. ${isOverseas ? '【海外当地语言优先】localName 必填当地官方语言或通行英文精确地名+城镇名，mapQuery 必须直接填纯外语原名，中文 name 仅作简洁译名。' : '国内目的地 localName 留空字符串。'}
4. 已有地点可跳过避免重复：${existing.length ? existing.join('、') : '无'}。

严格只输出合法 JSON（无 Markdown 代码块，字段值内禁用未转义双引号）：
{"sourceNote":"一句话概括识别来源或提示","places":[{"name":"纯地名(中文≤12字，禁用时间词与动词)","localName":"海外必填当地官方外语/英文精确名，国内留空","area":"具体片区/街道","mapQuery":"地图精确搜索词(海外必填外语原名)","lat":35.01,"lng":135.76,"duration":"建议耗时","cat":"观光参观|美食饮品|运动户外|购物娱乐|休闲放松","stamina":2,"isRemote":false,"remoteTip":"远郊简述交通耗时否则留空","bookTip":"免预约|建议提前预约|需抢票"}]}`;

    const res = await callGeminiWithFallback(apiKey, models, guidePrompt, {
      expectJson: true,
      arrayKey: 'places',
      validate: d => Boolean(d && Array.isArray(d.places)),
      temperature: 0.25,
      maxTokens: 4096,
      images: cleanImgs
    });
    if (!res.ok) return jsonResp({ ok: false, msg: `攻略识别失败：${res.err}` }, res.authError ? 401 : 502);
    const rawList = (res.parsed && Array.isArray(res.parsed.places)) ? res.parsed.places.filter(p => p && p.name) : [];
    const cLat = Number(body.centerLat), cLng = Number(body.centerLng);
    const hasCenter = Number.isFinite(cLat) && Number.isFinite(cLng);
    let list = rawList;
    if (rawList.length && hasCenter) {
      const geoRes = await verifyPlacesGeoBatch(
        rawList.map(p => ({ name: String(p.name).trim(), localName: String(p.localName || '').trim(), mapQuery: String(p.mapQuery || '').trim(), isRemote: Boolean(p.isRemote) })),
        { dest, localDest, isOverseas, centerLat: cLat, centerLng: cLng, geoRadiusDeg: body.geoRadiusDeg },
        env
      );
      list = rawList.map(p => {
        const nm = String(p.name).trim();
        const hit = geoRes.resultMap.get(nm);
        if (hit) return { ...p, lat: hit.lat, lng: hit.lng, coordSys: hit.coordSys, geoSrc: hit.src };
        const aiLat = Number(p.lat), aiLng = Number(p.lng);
        const chk = geoRes.checkCoord(aiLat, aiLng, Boolean(p.isRemote));
        if (chk.ok) return { ...p, lat: aiLat, lng: aiLng, coordSys: 'wgs84', geoSrc: 'ai_approx' };
        return { ...p, lat: null, lng: null, coordSys: 'wgs84', geoSrc: 'unverified' };
      });
    }
    console.log(JSON.stringify({ event: 'import_guide_ok', model: res.model, dest, cnt: list.length, imgs: cleanImgs.length, urlStatus: urlInfo.status, ms: Date.now() - t0 }));
    return jsonResp({
      ok: true,
      model: res.model,
      places: list,
      urlStatus: urlInfo.status,
      urlTitle: urlInfo.title || '',
      sourceNote: String((res.parsed && res.parsed.sourceNote) || '').trim()
    });
  }

  // 3.85 徒步 / 自驾 / 大区域自然风光多日专题路线模式（输出整条路线途经点、逐日路段与沿途换宿/营地建议）
  if (body.mode === 'route_expedition') {
    const dest = String(body.destination || '').trim();
    if (!dest) return jsonResp({ ok: false, msg: '缺少目的地名称' }, 400);
    const localDest = String(body.localDest || '').trim();
    const isOverseas = Boolean(body.isOverseas || localDest);
    const destLabel = isOverseas && localDest ? `${localDest}（中文参考：${dest}）` : dest;
    const styleKey = String(body.routeStyle || 'scenic').trim(); // 'trek' | 'roadtrip' | 'scenic'
    const styleLabel = styleKey === 'trek' ? '多日徒步/重装或轻装山野路线（含营地/山屋换宿）' : (styleKey === 'roadtrip' ? '多日自驾公路环线（含沿途城镇换宿与观景驿站）' : '大区域自然风光连贯环线（含分段核心节点与沿途换宿）');
    const reqSpan = Number(body.spanDays) || 0; // 0 = 由 AI 按经典走法自主推荐最合适天数
    const tripDays = Math.max(0, Math.min(21, Number(body.tripDays || body.days) || 0));
    const spanHint = reqSpan >= 2
      ? `用户指定跨度约 ${Math.min(14, reqSpan)} 天`
      : `请按该目的地真实地理尺度与最经典走法自主推荐最合理的实际天数${tripDays >= 2 ? `（用户本次总行程约 ${tripDays} 天，优先贴合；若经典完整线需要不同跨度，请给出 2 条不同天数的经典方案，如紧凑精华版 vs 经典完整版）` : '（给出 2 条不同天数/强度的经典方案供选择）'}`;
    const userNote = String(body.userNote || '').trim();
    const routePrompt = `你是资深户外路线与自驾地理规划师。请为【${destLabel}】推荐 2 条最经典、真实可落地执行的【${styleLabel}】（${spanHint}；特别要求：${userNote || '经典高光与沿途换宿合理衔接'}）。
【硬标准】
1. 必须是真实存在的经典路线（如巴塔哥尼亚百内W线、百内O线、菲茨罗伊峰徒步、加州一号公路、川西小环线、冰岛南岸/全环岛、熊野古道中边路、雨崩徒步等），绝不编造虚构地名。
2. 每条路线必须明确给出最合理的推荐天数 spanDays（2–14 之间的整数）以及一句简短天数依据 daysReason（如“经典4天3晚山屋版，日均15-18km”或“5天环线，日均车程3h内”）。
3. 按地理先后顺序列出 4–7 个真实途经核心节点（stops），明确每天安排（dayOffset 严格覆盖 1..spanDays，每天 1 个核心节点即可）及对应夜晚的真实换宿/营地/山屋/小镇（stayName，含精确地名便于地图定位），并给出准确的 lat/lng 经纬度。
4. ${isOverseas ? '海外目的地所有节点与换宿地点的 localName 必填精确当地外语/英文名（带国家/地区防重名）。' : '国内目的地 localName 留空。'}
严格只输出合法 JSON（无 Markdown 代码块）：
{"routes":[{"name":"路线名(如百内W线东向西徒步/冰岛南岸冰川自驾)","style":"${styleKey}","spanDays":4,"daysReason":"≤22字推荐天数理由","distanceTip":"总里程/累计爬升或车程(如约76km徒步/约680km自驾)","summary":"≤36字路线核心亮点与季节提示","stops":[{"dayOffset":1,"name":"节点纯地名(≤12字)","localName":"海外外语精确名","role":"起点|营地|垭口|观景台|驿站|终点","lat":0,"lng":0,"note":"≤24字当日路段与看点","stayName":"当晚住宿/营地/小镇真实名(最后一天可留空)","stayLocalName":"海外换宿外语名","stayType":"营地|山屋|小镇酒店|民宿"}]}]}`;

    const res = await callGeminiWithFallback(apiKey, models, routePrompt, {
      expectJson: true,
      arrayKey: 'routes',
      validate: d => Boolean(d && Array.isArray(d.routes) && d.routes.length > 0),
      temperature: 0.3,
      maxTokens: 2600,
      timeoutMs: 22000,
      preferFast: true
    });
    if (!res.ok) return jsonResp({ ok: false, msg: `专题路线生成失败：${res.err}` }, res.authError ? 401 : 502);

    const cLat = Number(body.centerLat), cLng = Number(body.centerLng);
    const hasCenter = Number.isFinite(cLat) && Number.isFinite(cLng);
    const rawRoutes = (res.parsed.routes || []).slice(0, 2).map(rt => ({
      rt,
      stops: Array.isArray(rt && rt.stops) ? rt.stops.filter(s => s && s.name).slice(0, 9) : []
    })).filter(x => x.stops.length > 0);

    // 合并两条路线的唯一途经点做一次并发地理校验，并限定 8.5s 预算避免偏远营地拖垮整次请求
    let geoMap = new Map();
    const fallbackCheck = (lat, lng) => {
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (Math.abs(lat) < 0.001 && Math.abs(lng) < 0.001) || Math.abs(lat) > 85 || Math.abs(lng) > 180) return false;
      return !hasCenter || haversineKm(lat, lng, cLat, cLng) <= 850;
    };
    if (hasCenter && rawRoutes.length) {
      const uniqMap = new Map();
      rawRoutes.forEach(x => x.stops.forEach(s => {
        const nm = String(s.name).trim();
        if (nm && !uniqMap.has(nm)) uniqMap.set(nm, { name: nm, localName: String(s.localName || '').trim(), mapQuery: String(s.localName || s.name).trim(), isRemote: true });
      }));
      try {
        const geoRes = await Promise.race([
          verifyPlacesGeoBatch([...uniqMap.values()], { dest, localDest, isOverseas, centerLat: cLat, centerLng: cLng, geoRadiusDeg: Math.max(Number(body.geoRadiusDeg) || 2.5, 3.0) }, env),
          new Promise(resolve => setTimeout(() => resolve(null), 8500))
        ]);
        if (geoRes && geoRes.resultMap) geoMap = geoRes.resultMap;
      } catch (_) {}
    }

    const routes = [];
    for (const { rt, stops: rawStops } of rawRoutes) {
      const verifiedStops = rawStops.map(s => {
        const nm = String(s.name).trim();
        const hit = geoMap.get(nm);
        if (hit) return { ...s, lat: hit.lat, lng: hit.lng, coordSys: hit.coordSys, geoSrc: hit.src };
        const aiLat = Number(s.lat), aiLng = Number(s.lng);
        if (fallbackCheck(aiLat, aiLng)) return { ...s, lat: aiLat, lng: aiLng, coordSys: 'wgs84', geoSrc: 'ai_approx' };
        return { ...s, lat: null, lng: null, coordSys: 'wgs84', geoSrc: 'unverified' };
      });
      const maxOff = verifiedStops.reduce((m, s) => Math.max(m, Math.max(1, Number(s.dayOffset) || 1)), 1);
      const calcSpan = Math.max(2, Math.min(14, Math.max(Number(rt.spanDays) || (reqSpan || 4), maxOff)));
      routes.push({
        name: String(rt.name || `${dest}专题路线`).trim().slice(0, 28),
        style: String(rt.style || styleKey),
        spanDays: calcSpan,
        daysReason: String(rt.daysReason || '').trim().slice(0, 32),
        distanceTip: String(rt.distanceTip || '').trim().slice(0, 32),
        summary: String(rt.summary || '').trim().slice(0, 64),
        stops: verifiedStops
      });
    }
    return jsonResp({ ok: true, model: res.model, routes });
  }

  // 3.88 目的地真实风景实拍图集（Wikimedia Commons 公开高清实拍，零示意图）
  if (body.mode === 'dest_photos') {
    const dest = String(body.destination || '').trim();
    const localDest = String(body.localDest || '').trim();
    const q = (localDest || dest).replace(/[（(][^）)]*[）)]/g, '').trim();
    if (!q) return jsonResp({ ok: false, photos: [] }, 400);
    const badPhotoRe = /map|flag|coat[_ ]of[_ ]arms|logo|emblem|seal|icon|locator|diagram|chart|portrait|passport|stamp|blank|outline|vector|\.svg$/i;
    const queries = [...new Set([
      localDest ? `${localDest.split(',')[0].trim()} landscape` : `${dest} 风景`,
      localDest ? localDest.split(',')[0].trim() : dest
    ])].filter(Boolean);
    const photos = [];
    const seen = new Set();
    for (const sq of queries) {
      if (photos.length >= 6) break;
      try {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 5500);
        const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(sq)}&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=960`;
        const r = await fetch(u, { headers: { 'User-Agent': 'ZhutuStarAtlas/1.0 (https://zhutu-star-atlas.pages.dev)' }, signal: ctrl.signal }).finally(() => clearTimeout(tm));
        if (!r.ok) continue;
        const j = await r.json().catch(() => ({}));
        const pages = Object.values(j?.query?.pages || {});
        for (const p of pages) {
          const title = String(p?.title || '');
          const info = p?.imageinfo?.[0];
          if (!info || !info.thumburl) continue;
          const mime = String(info.mime || '').toLowerCase();
          if (!mime.includes('jpeg') && !mime.includes('jpg') && !mime.includes('webp') && !mime.includes('png')) continue;
          if (badPhotoRe.test(title) || badPhotoRe.test(info.url || '')) continue;
          if ((info.width || 0) < 600 || (info.height || 0) < 350) continue;
          const ratio = (info.width || 1) / Math.max(1, info.height || 1);
          if (ratio < 0.7 || ratio > 2.6) continue;
          if (seen.has(info.thumburl)) continue;
          seen.add(info.thumburl);
          const cleanCap = title.replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 48);
          photos.push({ url: info.thumburl, fullUrl: info.url || info.thumburl, caption: cleanCap, credit: 'Wikimedia Commons' });
          if (photos.length >= 6) break;
        }
      } catch (_) {}
    }
    return jsonResp({ ok: true, photos });
  }

  // 4. 整套按日排程模式
  if (!body.destination) return jsonResp({ ok: false, code: 'MISSING_DEST', msg: '缺少目的地名称' }, 400);
  const res = await callGeminiWithFallback(apiKey, models, buildPlanPrompt(body), {
    expectJson: true,
    arrayKey: 'days',
    validate: d => Boolean(d && Array.isArray(d.days) && d.days.length > 0),
    temperature: 0.6,
    maxTokens: 4096,
    timeoutMs: 32000,
    preferFast: true
  });
  if (!res.ok) return jsonResp({ ok: false, code: 'UPSTREAM_ERROR', msg: `AI 行程生成失败：${res.err}` }, res.authError ? 401 : 502);
  console.log(JSON.stringify({ event: 'ai_plan_ok', model: res.model, dest: body.destination, days: body.days, ms: Date.now() - t0 }));
  return jsonResp({ ok: true, model: res.model, plan: res.parsed });
}
