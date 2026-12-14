#!/usr/bin/env node
/* 《铸途星图》283 城边缘 KV / D1 知识包定时预热器（Item 2）
 * 运行位置：香港服务器 /opt/personal/zhutu-star-atlas（Cron 每周定时轮转刷新）
 * 效果：把高频目的地的实拍图集、大交通方案、住宿片区、经典多日路线提前写入 Cloudflare ATLAS_CACHE (KV)
 *      让线上用户首次打开即享 ~30-280ms 命中与 0 Token 消耗。
 *
 * 用法：
 *   node scripts/warm_city_cache.mjs --limit=15 --modes=dest_photos,recommend_transport --delay=1200
 *   node scripts/warm_city_cache.mjs --limit=30 --modes=dest_photos,recommend_transport,recommend_stay --rotate
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BASE_URL = process.env.ZHUTU_BASE_URL || 'https://zhutu-star-atlas.pages.dev';
const STATE_FILE = path.join(ROOT, '.warm_cursor.json');

function parseArgs(argv) {
  const out = { limit: 15, delay: 1200, origin: '上海', modes: ['dest_photos', 'recommend_transport'], rotate: false };
  for (const a of argv.slice(2)) {
    if (a.startsWith('--limit=')) out.limit = Math.max(1, Number(a.slice(8)) || 15);
    else if (a.startsWith('--delay=')) out.delay = Math.max(200, Number(a.slice(8)) || 1200);
    else if (a.startsWith('--origin=')) out.origin = a.slice(9).trim() || '上海';
    else if (a.startsWith('--modes=')) out.modes = a.slice(8).split(',').map(s => s.trim()).filter(Boolean);
    else if (a === '--rotate') out.rotate = true;
  }
  return out;
}

function loadCardsPrioritized() {
  const raw = fs.readFileSync(path.join(ROOT, 'prototype/app/db.js'), 'utf-8');
  const marker = 'window.ATLAS_DB = ';
  const jsonStr = raw.slice(raw.indexOf(marker) + marker.length).trim().replace(/;$/, '').trim();
  const db = JSON.parse(jsonStr);
  const tierRank = { diamond: 5, gold: 4, silver: 3, bronze: 2, stone: 1 };
  return (db.cards || []).slice().sort((a, b) => {
    const da = a.isDefaultActive ? 1 : 0;
    const dbv = b.isDefaultActive ? 1 : 0;
    if (dbv !== da) return dbv - da;
    if ((b.stars || 0) !== (a.stars || 0)) return (b.stars || 0) - (a.stars || 0);
    return (tierRank[b.tier] || 0) - (tierRank[a.tier] || 0);
  });
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function buildPayload(mode, card, originCity) {
  const isOverseas = card.regionId !== 'china';
  const days = Math.max(2, Math.min(8, Number(card.minDays) || 4));
  if (mode === 'dest_photos') {
    return { mode: 'dest_photos', destination: card.title, localDest: card.localName || '' };
  }
  if (mode === 'recommend_transport') {
    return { mode: 'recommend_transport', destination: card.title, localDest: card.localName || '', originCity, days, isOverseas };
  }
  if (mode === 'recommend_stay') {
    return { mode: 'recommend_stay', destination: card.title, localDest: card.localName || '', days, hotelMode: 'single', budgetTier: card.budgetBand || 'B3', isOverseas };
  }
  if (mode === 'route_expedition') {
    return { mode: 'route_expedition', destination: card.title, localDest: card.localName || '', isOverseas, centerLat: card.lat, centerLng: card.lng, geoRadiusDeg: card.geoRadiusDeg || 2.5, routeStyle: 'scenic', spanDays: 0, tripDays: days };
  }
  return null;
}

async function main() {
  const opts = parseArgs(process.argv);
  const allCards = loadCardsPrioritized();
  let offset = 0;
  if (opts.rotate && fs.existsSync(STATE_FILE)) {
    try { offset = Number(JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8')).offset) || 0; } catch (_) {}
    if (offset >= allCards.length) offset = 0;
  }

  const batch = [];
  for (let i = 0; i < Math.min(opts.limit, allCards.length); i++) {
    batch.push(allCards[(offset + i) % allCards.length]);
  }

  console.log(`[warm_city_cache] base=${BASE_URL} totalCards=${allCards.length} batch=${batch.length} offset=${offset} modes=${opts.modes.join(',')}`);
  const stats = { hit: 0, warmed: 0, rateLimited: 0, errors: 0 };

  for (const card of batch) {
    for (const mode of opts.modes) {
      const payload = buildPayload(mode, card, opts.origin);
      if (!payload) continue;
      const t0 = Date.now();
      try {
        const resp = await fetch(`${BASE_URL}/api/ai-plan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'User-Agent': 'zhutu-warmer/2.0' },
          body: JSON.stringify(payload)
        });
        const ms = Date.now() - t0;
        const j = await resp.json().catch(() => ({}));
        const hdr = resp.headers.get('x-atlas-cache') || '';
        if (resp.status === 429) {
          stats.rateLimited++;
          console.log(`  [429] ${card.id} ${card.title} (${mode}) -> stopping early to respect edge quota`);
          if (opts.rotate) fs.writeFileSync(STATE_FILE, JSON.stringify({ offset, updatedAt: new Date().toISOString() }));
          console.log('[warm_city_cache] summary:', JSON.stringify(stats));
          return;
        }
        if (resp.ok && j.ok) {
          if (j.cached || hdr.startsWith('HIT')) {
            stats.hit++;
            console.log(`  [HIT ] ${card.id} ${card.title} | ${mode} | ${ms}ms (${hdr || j.cacheSrc})`);
          } else {
            stats.warmed++;
            console.log(`  [WARM] ${card.id} ${card.title} | ${mode} | ${ms}ms (${j.model || 'wikimedia'})`);
            await sleep(opts.delay);
          }
        } else {
          stats.errors++;
          console.log(`  [ERR ] ${card.id} ${card.title} | ${mode} | HTTP ${resp.status} ${j.msg || ''}`);
        }
      } catch (e) {
        stats.errors++;
        console.log(`  [FAIL] ${card.id} ${card.title} | ${mode} | ${e.message}`);
      }
    }
  }

  if (opts.rotate) {
    const nextOffset = (offset + batch.length) % allCards.length;
    fs.writeFileSync(STATE_FILE, JSON.stringify({ offset: nextOffset, updatedAt: new Date().toISOString() }));
  }
  console.log('[warm_city_cache] DONE summary:', JSON.stringify(stats));
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
