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

【规划硬标准（真实 > 完善 > 丰富）】
1. 每一个 title 必须是真实存在、能在地图直接搜到的具体地名/景点/街区/餐厅专有名词（如“清水寺”“锦市场”），严禁出现“宗教殿堂”“顶级博物馆”“核心街区”“标志性地标”“自由漫步”“在地老店”等任何虚词或泛指描述！宁可某天只排 1–2 个真实地点，也绝不凑数。
2. 必须按地理片区顺路编排，避免来回折返；Day 1 考虑航班/高铁落地与入住时间，末日预留退房与返程时间。
3. 若某天天气标注 [有降水]，优先安排具体真实的室内场馆/商场/老街，并在 rainAlt 写明具体真实室内备选地名。
4. title 简洁（≤16字，去除一切修饰语），area 写明具体片区或街道，why 写一句客观实用提示（如开放时段/必看点/交通，≤24字）。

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

  // 必去真实地点卡片篮子模式（真实 > 完善 > 丰富，彻底禁绝空洞修饰词）
  if (body.mode === 'place_deck') {
    const dest = String(body.destination || '').trim();
    if (!dest) return jsonResp({ ok: false, msg: '缺少目的地名称' }, 400);
    const focusArea = String(body.focusArea || '').trim();
    const userNote = String(body.userNote || '').trim();
    const existing = Array.isArray(body.existingNames) ? body.existingNames.filter(Boolean).slice(0, 30) : [];
    const deckPrompt = `你是严谨的实地旅行地理顾问。请为【${dest}】${focusArea ? `（重点聚焦片区/关键词：${focusArea}）` : ''}提供一批真实可导航的具体地点与非景点在地体验卡片。

【铁律（必须严格遵守）】
1. 真实 > 完善 > 丰富：每一个 name 必须是真实存在、能在高德地图或 Google Maps 直接搜到确切位置的具体专有名词（如“清水寺”“锦市场”“下北泽”“士林夜市”“安吉云上草原”“镰仓海滨网球场”）。
2. 严禁泛指与修饰词：绝对禁止出现“顶级博物馆”“宗教殿堂”“老城中轴”“核心街区”“标志性地标”“在地老店”“网红餐厅”“自由漫步”等任何泛指词或空洞形容词！
3. 兼顾景点与非景点体验：除了必去地标，请至少包含 30%–40% 当地真实的**非景点生活体验**（如某条具体街区 Citywalk、具体夜市/早市、特色运动/温泉/酒吧/咖啡街等真实地名）。
4. 精力耗费打分（stamina，1~6 整数）：
   - 1 分：轻松休闲/咖啡/短街漫步（≤1.5小时）
   - 2 分：常规街区 Citywalk / 夜市 / 单个小型展馆（1.5–2.5小时）
   - 3 分：核心景点 / 大型博物馆 / 特色运动休闲（2.5–3.5小时）
   - 4 分：半日深度徒步 / 大型片区游览（4–5小时）
   - 5~6 分：远郊、跳岛、跨市或需长途往返的全日行程（此时 isRemote 必须为 true，且说明往返交通耗时）
5. 宁缺毋滥：确定几个就输出几个（常规 7–10 个，小众地哪怕只有 3–4 个也绝不凑数）。排除已存在地点：${existing.length ? existing.join('、') : '无'}
6. 参考条件：酒店位置=${body.hotel || '未定'}；同行=${body.companions || '未定'}；额外偏好=${userNote || '经典必去与非景点在地体验兼顾'}。

严格只输出合法 JSON（无 Markdown 代码块）：
{
  "places": [
    {
      "name": "具体真实地名或体验（≤15字，不带虚词）",
      "area": "具体片区/街道（如：东山区 / 岚山）",
      "mapQuery": "地图精确搜索词（如：京都 锦市场）",
      "duration": "建议耗时（如：2小时 / 半日 / 全日）",
      "cat": "地标|Citywalk|夜市美食|运动休闲|展馆|远郊跳岛",
      "stamina": 2,
      "isRemote": false,
      "remoteTip": "若 isRemote 为 true，简述往返交通耗时（如：往返车程约2.5小时，建议单日仅排此项）；否则留空",
      "bookTip": "免预约|建议提前预约|需抢票"
    }
  ]
}`;
    let dErr = '';
    for (const model of models) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: deckPrompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.35, maxOutputTokens: 2048 }
          })
        });
        const payload = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          dErr = payload?.error?.message || `HTTP ${resp.status}`;
          if (resp.status === 401 || resp.status === 403) return jsonResp({ ok: false, code: 'AUTH_ERROR', msg: dErr }, 401);
          continue;
        }
        const txt = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        const data = extractJson(txt);
        if (data && Array.isArray(data.places)) {
          console.log(JSON.stringify({ event: 'place_deck_ok', model, dest, cnt: data.places.length, ms: Date.now() - t0 }));
          return jsonResp({ ok: true, model, places: data.places });
        }
      } catch (e) { dErr = e.message; }
    }
    return jsonResp({ ok: false, msg: `地点卡片获取失败：${dErr}` }, 502);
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
