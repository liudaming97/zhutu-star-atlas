/* Cloudflare Pages Function: POST /api/sync
 * 基于 Cloudflare D1 (env.ATLAS_DB) 的零丢档跨设备星图云同步引擎
 * - 客户端持有 12 位恢复码（ZT-XXXX-XXXX-XXXX），服务端仅存其 SHA-256 哈希键，零密码零第三方账号依赖
 * - 乐观锁版本号 rev 防止双端静默覆盖；内置单 IP 限流与来源校验
 */

import { CORS_HEADERS, jsonResp, isAllowedOrigin, sha256Hex, checkRateLimit } from '../lib/cache.js';

let tableReady = false;
async function ensureSyncTable(db) {
  if (!db) return false;
  if (tableReady) return true;
  try {
    await db.prepare(
      'CREATE TABLE IF NOT EXISTS user_saves (sync_key TEXT PRIMARY KEY, rev INTEGER NOT NULL DEFAULT 1, payload TEXT NOT NULL, updated_at INTEGER NOT NULL, device_hint TEXT)'
    ).run();
    tableReady = true;
    return true;
  } catch (_) {
    return false;
  }
}

async function deriveSyncKey(rawCode) {
  const clean = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length < 8 || clean.length > 64) return '';
  return sha256Hex(`zhutu_sync_v1:${clean}`, 0);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet({ env }) {
  return jsonResp({ ok: true, enabled: Boolean(env && env.ATLAS_DB) });
}

export async function onRequestPost({ request, env }) {
  if (!isAllowedOrigin(request)) {
    return jsonResp({ ok: false, code: 'FORBIDDEN_ORIGIN', msg: '非法来源域名' }, 403);
  }
  const db = env && env.ATLAS_DB;
  if (!db) return jsonResp({ ok: false, code: 'NO_D1', msg: '云端数据库尚未绑定' }, 503);
  if (!(await ensureSyncTable(db))) return jsonResp({ ok: false, code: 'DB_INIT_FAIL', msg: '云端存档表初始化失败' }, 500);
  const rl = await checkRateLimit(request, env, { prefix: 'rl_sync', limit: 40, windowMs: 60000 });
  if (!rl.ok) return jsonResp({ ok: false, code: 'RATE_LIMITED', msg: '同步过于频繁，请稍候再试' }, 429);

  let body = {};
  try { body = await request.json(); } catch (_) { return jsonResp({ ok: false, code: 'BAD_JSON', msg: '请求体必须为 JSON' }, 400); }

  const action = String(body.action || 'pull').toLowerCase();
  const syncKey = await deriveSyncKey(body.syncCode);
  if (!syncKey) return jsonResp({ ok: false, code: 'BAD_CODE', msg: '同步码格式无效（至少 8 位字母或数字）' }, 400);

  if (action === 'status') {
    const row = await db.prepare('SELECT rev, updated_at, length(payload) AS bytes, device_hint FROM user_saves WHERE sync_key = ?').bind(syncKey).first();
    if (!row) return jsonResp({ ok: true, found: false, rev: 0 });
    return jsonResp({ ok: true, found: true, rev: Number(row.rev) || 1, updatedAt: Number(row.updated_at) || 0, sizeKB: +(Number(row.bytes || 0) / 1024).toFixed(1), deviceHint: row.device_hint || '' });
  }

  if (action === 'pull') {
    const row = await db.prepare('SELECT rev, payload, updated_at, device_hint FROM user_saves WHERE sync_key = ?').bind(syncKey).first();
    if (!row) return jsonResp({ ok: true, found: false, rev: 0, data: null });
    let data = null;
    try { data = JSON.parse(row.payload); } catch (_) { return jsonResp({ ok: false, code: 'CORRUPT', msg: '云端存档解析异常' }, 500); }
    return jsonResp({ ok: true, found: true, rev: Number(row.rev) || 1, updatedAt: Number(row.updated_at) || 0, deviceHint: row.device_hint || '', data });
  }

  if (action === 'push') {
    const data = body.data;
    if (!data || typeof data !== 'object') return jsonResp({ ok: false, code: 'BAD_DATA', msg: '缺少有效存档数据' }, 400);
    const payload = JSON.stringify(data);
    if (payload.length > 1500000) return jsonResp({ ok: false, code: 'TOO_LARGE', msg: '存档超过 1.5MB 上限（请确保照片已存入本地相册而非内联）' }, 413);

    const baseRev = Math.max(0, Number(body.baseRev) || 0);
    const force = Boolean(body.force);
    const deviceHint = String(body.deviceHint || '').trim().slice(0, 48);
    const now = Date.now();

    const cur = await db.prepare('SELECT rev, payload, updated_at FROM user_saves WHERE sync_key = ?').bind(syncKey).first();
    if (!cur) {
      await db.prepare('INSERT INTO user_saves (sync_key, rev, payload, updated_at, device_hint) VALUES (?, 1, ?, ?, ?)')
        .bind(syncKey, payload, now, deviceHint).run();
      return jsonResp({ ok: true, rev: 1, updatedAt: now, sizeKB: +(payload.length / 1024).toFixed(1) });
    }

    const curRev = Number(cur.rev) || 1;
    if (!force && baseRev > 0 && baseRev < curRev) {
      let serverData = null;
      try { serverData = JSON.parse(cur.payload); } catch (_) {}
      return jsonResp({
        ok: false, code: 'CONFLICT',
        msg: `云端已有更新版本 (v${curRev} > 本地 v${baseRev})`,
        serverRev: curRev, serverUpdatedAt: Number(cur.updated_at) || 0, serverData
      }, 409);
    }

    const nextRev = curRev + 1;
    await db.prepare('UPDATE user_saves SET rev = ?, payload = ?, updated_at = ?, device_hint = ? WHERE sync_key = ?')
      .bind(nextRev, payload, now, deviceHint, syncKey).run();
    return jsonResp({ ok: true, rev: nextRev, updatedAt: now, sizeKB: +(payload.length / 1024).toFixed(1) });
  }

  if (action === 'delete') {
    await db.prepare('DELETE FROM user_saves WHERE sync_key = ?').bind(syncKey).run();
    return jsonResp({ ok: true, deleted: true });
  }

  return jsonResp({ ok: false, code: 'UNKNOWN_ACTION', msg: '不支持的同步操作' }, 400);
}
