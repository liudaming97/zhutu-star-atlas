/* Cloudflare Pages Function: POST /api/ai-plan
 * 代理 Google Gemini Flash 为《铸途星图》浇筑工作台生成结构化每日候选行程（结合出发日期、航班、酒店与实时天气）
 * 环境变量：GEMINI_API_KEY（必填，建议在 Cloudflare Pages Settings -> Variables and Secrets 中配置为 Secret）
 * 可选变量：GEMINI_MODEL（默认 gemini-3.8-flash，自动按可用性降级）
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

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet({ env }) {
  return jsonResp({
    ok: true,
    configured: Boolean(env && env.GEMINI_API_KEY),
    model: (env && env.GEMINI_MODEL) || 'gemini-3.8-flash'
  });
}

function buildPrompt(body) {
  const days = Math.max(1, Math.min(14, Number(body.days) || 3));
  const paceDesc = body.pace === 'J'
    ? 'J人精密充实节奏（每天安排 4 个带精确时间点、顺路动线的点位，含餐饮或交通衔接）'
    : 'P人随性松弛节奏（每天安排 3 个高质感核心锚点，拒绝特种兵赶场，留足散步发呆余地）';
  const wxLines = Array.isArray(body.weatherDays) && body.weatherDays.length
    ? body.weatherDays.map(d => `Day ${d.day}(${d.date}): ${d.text} ${d.tMin}~${d.tMax}°C${d.wet ? ' [有降水]' : ''}`).join('；')
    : (body.weatherSummary || '参考当季常年气候');

  return `你是《铸途星图》资深私人旅行策展人，请为行者定制一份可直接用于实际出行的每日候选行程表。
严格输出合法 JSON，不要输出任何 Markdown 代码块标记或多余解释文字。

【行程硬约束】
- 目的地：${body.destination}（${body.subtitle || ''}）
- 出发日期与天数：${body.startDate || '近期'} 出发，共 ${days} 天
- 同行画像：${body.companions || '双人'}
- 节奏偏好：${paceDesc}
- 已订大交通：${body.transport || '上海出发（按常规午间抵达、末日下午返程估算）'}
- 已订住宿位置：${body.hotel || '核心便利商圈/景观点附近'}
- 对应日期天气：${wxLines}
- 行者特别偏好：${body.userNote || '无特殊限制，兼顾经典地标与小众高质感体验'}

【规划硬标准】
1. 必须按地理片区顺路编排，避免来回折返；Day 1 考虑航班/高铁落地与办理入住时间，最后一天预留退房与返程赴机场/车站时间。
2. 若某天天气标注 [有降水]，优先安排室内/半室内高质感体验，并在 rainAlt 字段给出替代方案。
3. 每天输出 3~4 个精选候选项目（含 1 个地道餐饮或夜景微体验），title 简洁（≤18字），area 写明片区或距酒店大致耗时，why 写一句真正有用的推荐理由（≤28字）。

【必须严格遵守的 JSON 结构】
{
  "summary": "一句凝练的整体动线与节奏策略（≤55字）",
  "days": [
    {
      "day": 1,
      "theme": "当日主题（≤14字）",
      "items": [
        {
          "time": "14:30",
          "title": "景点或餐厅名称",
          "area": "片区与交通耗时",
          "why": "一句精准推荐理由",
          "rainAlt": "雨天室内备选（若晴天可简写顺路备选）"
        }
      ]
    }
  ]
}`;
}

function extractJson(rawText) {
  const cleaned = String(rawText || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  if (first === -1 || last === -1) throw new Error('模型未返回有效 JSON');
  return JSON.parse(cleaned.slice(first, last + 1));
}

export async function onRequestPost({ request, env }) {
  const t0 = Date.now();
  let body = {};
  try {
    body = await request.json();
  } catch (_) {
    return jsonResp({ ok: false, code: 'BAD_JSON', msg: '请求体必须为 JSON' }, 400);
  }

  const apiKey = String((env && env.GEMINI_API_KEY) || body.apiKey || '').trim();
  if (!apiKey) {
    return jsonResp({
      ok: false,
      code: 'NO_API_KEY',
      msg: '服务端尚未配置 GEMINI_API_KEY。请在 Cloudflare Pages 环境变量中添加，或在下方面板临时填入个人 Gemini Key。'
    }, 400);
  }

  const preferred = (env && env.GEMINI_MODEL) || 'gemini-3.8-flash';
  const models = [...new Set([preferred, 'gemini-3.5-flash', 'gemini-2.5-flash'])];

  // 轻聊向导模式：供星仪向导「玑衡」实时回答旅行灵感与玩法建议
  if (body.mode === 'chat') {
    const q = String(body.message || '').trim().slice(0, 300);
    if (!q) return jsonResp({ ok: false, msg: '请输入问题' }, 400);
    const ctxText = String(body.context || '').slice(0, 500);
    const chatPrompt = `你是《铸途星图》（一款暗夜星盘×旅行筹备×收藏卡片PWA）的内置向导器灵「玑衡」（一枚沉静博学、带点大航海浪漫气质的鎏金浑天星仪）。
请用简体中文、温暖简练的口吻（不超过 120 字，直奔重点，禁止客套废话）回答行者的问题。
行者当前状态：${ctxText || '上海出发，正在探索星图'}
行者提问：${q}`;
    let chatErr = '';
    for (const model of models) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: chatPrompt }] }],
            generationConfig: { temperature: 0.78, maxOutputTokens: 420 }
          })
        });
        const payload = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          chatErr = payload?.error?.message || `HTTP ${resp.status}`;
          if (resp.status === 401 || resp.status === 403) return jsonResp({ ok: false, code: 'AUTH_ERROR', msg: chatErr }, 401);
          continue;
        }
        const reply = (payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '').trim();
        if (reply) return jsonResp({ ok: true, model, reply });
      } catch (e) { chatErr = e.message; }
    }
    return jsonResp({ ok: false, msg: `玑衡传讯受阻：${chatErr}` }, 502);
  }

  // 机酒订单短信解析模式：抽取出发日期、时刻、天数、航班/高铁车次与酒店名称
  if (body.mode === 'parse_booking') {
    const raw = String(body.rawText || '').trim().slice(0, 1500);
    if (!raw) return jsonResp({ ok: false, msg: '请粘贴机票、高铁或酒店确认短信' }, 400);
    const parsePrompt = `从以下中文或英文旅行确认短信/订单文本中提取结构化行程信息。仅返回合法 JSON，未提及的字段置为空字符串 "" 或 null：
{
  "startDate": "YYYY-MM-DD（出发或入住日期，若无年份默认今年或明年最近日期）",
  "departTime": "HH:MM（起飞或发车时间，如 09:20）",
  "days": null,
  "transport": "简洁的大交通摘要（如：MU523 09:20 浦东T1 → 关西T1，或 G123 08:15 上海虹桥 → 杭州东）",
  "hotel": "简洁的酒店/民宿名称与区域"
}
订单文本：
${raw}`;
    let pErr = '';
    for (const model of models) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: parsePrompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.1, maxOutputTokens: 512 }
          })
        });
        const payload = await resp.json().catch(() => ({}));
        if (!resp.ok) { pErr = payload?.error?.message || `HTTP ${resp.status}`; continue; }
        const txt = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        const parsed = extractJson(txt);
        return jsonResp({ ok: true, model, parsed });
      } catch (e) { pErr = e.message; }
    }
    return jsonResp({ ok: false, msg: `AI 解析失败：${pErr}` }, 502);
  }

  if (!body.destination) {
    return jsonResp({ ok: false, code: 'MISSING_DEST', msg: '缺少目的地名称' }, 400);
  }
  const prompt = buildPrompt(body);
  let lastErr = '';

  for (const model of models) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.72,
            maxOutputTokens: 4096
          }
        })
      });

      const payload = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        const msg = (payload && payload.error && payload.error.message) || `HTTP ${resp.status}`;
        lastErr = `[${model}] ${msg}`;
        // 模型不存在/暂不可用时自动降级下一个 Flash 版本；密钥错误直接返回
        if (resp.status === 401 || resp.status === 403) {
          return jsonResp({ ok: false, code: 'AUTH_ERROR', msg: `Gemini API Key 无效或无权限：${msg}` }, 401);
        }
        continue;
      }

      const text = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      const plan = extractJson(text);
      if (!plan || !Array.isArray(plan.days) || !plan.days.length) {
        lastErr = `[${model}] 返回结构缺少 days 数组`;
        continue;
      }

      console.log(JSON.stringify({ event: 'ai_plan_ok', model, dest: body.destination, days: body.days, ms: Date.now() - t0 }));
      return jsonResp({ ok: true, model, plan });
    } catch (err) {
      lastErr = `[${model}] ${err.message || err}`;
    }
  }

  console.log(JSON.stringify({ event: 'ai_plan_fail', dest: body.destination, err: lastErr, ms: Date.now() - t0 }));
  return jsonResp({ ok: false, code: 'UPSTREAM_ERROR', msg: `AI 行程生成失败：${lastErr}` }, 502);
}
