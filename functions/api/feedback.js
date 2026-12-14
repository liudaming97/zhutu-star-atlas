/* Cloudflare Pages Function: /api/feedback
 * 内测意见与报错回收引擎（直连 Cloudflare D1 env.ATLAS_DB，零第三方依赖）
 * - POST (action='submit' 默认)：体验者提交意见/Bug + 自动上下文 + 最多 3 张压缩截图（单 IP 防刷）
 * - GET  (需 adminKey)：管理员批量拉取 JSON 或 Markdown 汇总（支持按 status/category/stage 筛选）
 * - POST (action='update'|'delete'，需 adminKey)：管理员标记处理状态（new / triaged / done / wontfix）或清理测试条目
 */

import { CORS_HEADERS, jsonResp, isAllowedOrigin, checkRateLimit } from '../lib/cache.js';

let fbTableReady = false;
async function ensureFeedbackTable(db) {
  if (!db) return false;
  if (fbTableReady) return true;
  try {
    await db.prepare(
      `CREATE TABLE IF NOT EXISTS beta_feedback (
        id TEXT PRIMARY KEY,
        created_at INTEGER NOT NULL,
        reporter TEXT,
        category TEXT NOT NULL,
        severity TEXT NOT NULL,
        page_stage TEXT NOT NULL,
        card_id TEXT,
        card_title TEXT,
        content TEXT NOT NULL,
        screenshots TEXT,
        device_info TEXT,
        recent_errors TEXT,
        status TEXT NOT NULL DEFAULT 'new',
        dev_note TEXT
      )`
    ).run();
    fbTableReady = true;
    return true;
  } catch (_) {
    return false;
  }
}

function getAdminKey(env) {
  return String((env && env.FEEDBACK_ADMIN_KEY) || 'zhutu-damien-2026').trim();
}

function isAdminAuthorized(request, url, env, body = null) {
  const expected = getAdminKey(env);
  const supplied = String(
    request.headers.get('X-Admin-Key') ||
    url.searchParams.get('key') ||
    (body && body.adminKey) ||
    ''
  ).trim();
  return Boolean(expected && supplied && supplied === expected);
}

function safeJsonParse(raw, fallback) {
  try { return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
}

function formatMarkdownReport(rows) {
  const byCat = {};
  const byStage = {};
  for (const r of rows) {
    byCat[r.category] = (byCat[r.category] || 0) + 1;
    byStage[r.page_stage] = (byStage[r.page_stage] || 0) + 1;
  }
  const lines = [
    `# 《铸途星图》内测反馈汇总（共 ${rows.length} 条）`,
    `> 导出时间：${new Date().toISOString()}`,
    `> 分类分布：${Object.entries(byCat).map(([k, v]) => `${k}(${v})`).join(' · ') || '无'}`,
    `> 环节分布：${Object.entries(byStage).map(([k, v]) => `${k}(${v})`).join(' · ') || '无'}`,
    ''
  ];
  for (const r of rows) {
    const dt = new Date(Number(r.created_at) || Date.now()).toISOString().replace('T', ' ').slice(0, 16);
    const shots = safeJsonParse(r.screenshots, []);
    const dev = safeJsonParse(r.device_info, {});
    const errs = safeJsonParse(r.recent_errors, []);
    lines.push(`## [${r.id}] [${r.status}] ${r.severity} · ${r.category} · ${r.page_stage}`);
    lines.push(`- **时间**：${dt} UTC｜**体验者**：${r.reporter || '匿名'}${r.card_title ? `｜**关联目的地**：${r.card_title} (${r.card_id || ''})` : ''}`);
    lines.push(`- **终端**：${dev.platform || ''} ${dev.viewport || ''}｜**运行时**：${dev.runtime || ''}`);
    lines.push(`- **意见内容**：${r.content}`);
    if (shots.length) lines.push(`- **附带截图**：${shots.length} 张`);
    if (errs.length) lines.push(`- **自动捕获报错**：\`${errs.slice(-3).join(' | ').slice(0, 260)}\``);
    if (r.dev_note) lines.push(`- **处理备注**：${r.dev_note}`);
    lines.push('');
  }
  return lines.join('\n');
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: { ...CORS_HEADERS, 'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key' }
  });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const db = env && env.ATLAS_DB;
  if (!db) return jsonResp({ ok: false, code: 'NO_D1', msg: 'D1 数据库未绑定' }, 503);
  if (!(await ensureFeedbackTable(db))) return jsonResp({ ok: false, msg: '反馈表初始化失败' }, 500);

  if (url.searchParams.get('ping') === '1') {
    return jsonResp({ ok: true, enabled: true });
  }
  if (!isAdminAuthorized(request, url, env)) {
    return jsonResp({ ok: false, code: 'UNAUTHORIZED', msg: '需要管理员口令' }, 401);
  }

  const status = String(url.searchParams.get('status') || 'all').toLowerCase();
  const includeImages = url.searchParams.get('images') !== '0';
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 100));

  const sql = status !== 'all'
    ? 'SELECT * FROM beta_feedback WHERE status = ? ORDER BY created_at DESC LIMIT ?'
    : 'SELECT * FROM beta_feedback ORDER BY created_at DESC LIMIT ?';
  const stmt = status !== 'all' ? db.prepare(sql).bind(status, limit) : db.prepare(sql).bind(limit);
  const res = await stmt.all();
  const rows = (res && res.results) || [];

  if (url.searchParams.get('format') === 'md') {
    return new Response(formatMarkdownReport(rows), {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="zhutu-beta-feedback.md"',
        ...CORS_HEADERS
      }
    });
  }

  const items = rows.map(r => {
    const shots = safeJsonParse(r.screenshots, []);
    return {
      id: r.id,
      createdAt: Number(r.created_at) || 0,
      reporter: r.reporter || '匿名',
      category: r.category,
      severity: r.severity,
      pageStage: r.page_stage,
      cardId: r.card_id || '',
      cardTitle: r.card_title || '',
      content: r.content,
      screenshotCount: shots.length,
      screenshots: includeImages ? shots : [],
      deviceInfo: safeJsonParse(r.device_info, {}),
      recentErrors: safeJsonParse(r.recent_errors, []),
      status: r.status || 'new',
      devNote: r.dev_note || ''
    };
  });

  const summary = {
    total: items.length,
    newCount: items.filter(x => x.status === 'new').length,
    byCategory: {},
    byStage: {}
  };
  items.forEach(x => {
    summary.byCategory[x.category] = (summary.byCategory[x.category] || 0) + 1;
    summary.byStage[x.pageStage] = (summary.byStage[x.pageStage] || 0) + 1;
  });

  return jsonResp({ ok: true, summary, items });
}

export async function onRequestPost({ request, env }) {
  if (!isAllowedOrigin(request)) {
    return jsonResp({ ok: false, code: 'FORBIDDEN_ORIGIN', msg: '非法来源域名' }, 403);
  }
  const db = env && env.ATLAS_DB;
  if (!db) return jsonResp({ ok: false, code: 'NO_D1', msg: 'D1 数据库未绑定' }, 503);
  if (!(await ensureFeedbackTable(db))) return jsonResp({ ok: false, msg: '反馈表初始化失败' }, 500);

  let body = {};
  try { body = await request.json(); } catch (_) { return jsonResp({ ok: false, msg: 'JSON 格式无效' }, 400); }
  const url = new URL(request.url);
  const action = String(body.action || 'submit').toLowerCase();

  // 管理员状态更新 / 删除
  if (action === 'update' || action === 'delete') {
    if (!isAdminAuthorized(request, url, env, body)) {
      return jsonResp({ ok: false, code: 'UNAUTHORIZED', msg: '管理员口令错误' }, 401);
    }
    const id = String(body.id || '').trim();
    if (!id) return jsonResp({ ok: false, msg: '缺少反馈 ID' }, 400);
    if (action === 'delete') {
      await db.prepare('DELETE FROM beta_feedback WHERE id = ?').bind(id).run();
      return jsonResp({ ok: true, deleted: id });
    }
    const nextStatus = ['new', 'triaged', 'done', 'wontfix'].includes(body.status) ? body.status : 'triaged';
    const devNote = String(body.devNote || '').trim().slice(0, 500);
    await db.prepare('UPDATE beta_feedback SET status = ?, dev_note = ? WHERE id = ?').bind(nextStatus, devNote, id).run();
    return jsonResp({ ok: true, id, status: nextStatus });
  }

  // 体验者提交反馈（防刷：每 IP 每 10 分钟最多 20 条）
  const rl = await checkRateLimit(request, env, { prefix: 'rl_fb', limit: 20, windowMs: 600000 });
  if (!rl.ok) return jsonResp({ ok: false, code: 'RATE_LIMITED', msg: '提交过于频繁，请稍后再试' }, 429);

  const content = String(body.content || '').trim().slice(0, 2000);
  if (content.length < 2) return jsonResp({ ok: false, msg: '请简要描述您遇到的问题或建议（至少 2 个字）' }, 400);

  const category = String(body.category || '体验建议').trim().slice(0, 24);
  const severity = String(body.severity || '难受(想改)').trim().slice(0, 24);
  const pageStage = String(body.pageStage || '未知页面').trim().slice(0, 48);
  const reporter = String(body.reporter || '').trim().slice(0, 32) || '匿名体验者';
  const cardId = String(body.cardId || '').trim().slice(0, 24);
  const cardTitle = String(body.cardTitle || '').trim().slice(0, 48);

  const rawShots = Array.isArray(body.screenshots) ? body.screenshots : [];
  const screenshots = rawShots
    .filter(s => typeof s === 'string' && /^data:image\/(webp|jpeg|jpg|png);base64,/i.test(s) && s.length <= 420000)
    .slice(0, 3);

  const deviceInfo = (body.deviceInfo && typeof body.deviceInfo === 'object') ? body.deviceInfo : {};
  const recentErrors = Array.isArray(body.recentErrors) ? body.recentErrors.slice(-8).map(x => String(x).slice(0, 240)) : [];

  const now = Date.now();
  const id = `FB-${now.toString(36).toUpperCase().slice(-5)}${Math.random().toString(36).toUpperCase().slice(2, 5)}`;

  await db.prepare(
    `INSERT INTO beta_feedback
      (id, created_at, reporter, category, severity, page_stage, card_id, card_title, content, screenshots, device_info, recent_errors, status, dev_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '')`
  ).bind(
    id, now, reporter, category, severity, pageStage, cardId, cardTitle, content,
    JSON.stringify(screenshots), JSON.stringify(deviceInfo), JSON.stringify(recentErrors)
  ).run();

  return jsonResp({ ok: true, id, screenshotCount: screenshots.length });
}
