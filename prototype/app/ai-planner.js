/* 《铸途星图》AI 每日候选行程策展工坊（Cloudflare Pages Function + Gemini Flash + 本地 JSON 兜底） */
const AIPlanner = (() => {
  const KEY_STORE = 'zhutu_user_gemini_key_v1';
  const PREF_CHIPS = ['地道美食探店', '绝美出片机位', '小众避人流', '慢节奏咖啡散步', '博物馆与在地文化', '夜景与微醺'];

  // 接收自用 Chrome 采集器通过 #clip= 传入的攻略正文（启动时自动捕获并暂存）
  try {
    if (typeof location !== 'undefined' && location.hash && location.hash.startsWith('#clip=')) {
      const decoded = decodeURIComponent(location.hash.slice(6)).trim();
      if (decoded) {
        sessionStorage.setItem('zhutu_pending_clip', decoded);
        if (history && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
      }
    }
  } catch (_) {}

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fetchWithTimeout(url, init = {}, ms = 55000) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    return fetch(url, ctrl ? { ...init, signal: ctrl.signal } : init)
      .catch(e => {
        if (e && e.name === 'AbortError') throw new Error('请求超时，请检查网络后重试');
        throw e;
      })
      .finally(() => { if (timer) clearTimeout(timer); });
  }

  function addDaysISO(isoStr, delta) {
    const d = new Date(isoStr + 'T00:00:00');
    d.setDate(d.getDate() + delta);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function fmtDayHead(startDate, dayIdx) {
    if (!startDate) return `Day ${dayIdx + 1}`;
    const dt = new Date(addDaysISO(startDate, dayIdx) + 'T00:00:00');
    const wds = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `Day ${dayIdx + 1} · ${dt.getMonth() + 1}月${dt.getDate()}日 ${wds[dt.getDay()]}`;
  }

  function getSavedKey() {
    try { return localStorage.getItem(KEY_STORE) || ''; } catch (_) { return ''; }
  }
  function saveUserKey(k) {
    try { if (k) localStorage.setItem(KEY_STORE, k); else localStorage.removeItem(KEY_STORE); } catch (_) {}
  }

  function buildPersonaSummary(ws) {
    const pf = AtlasEngine.getProfileStats().profile || {};
    const stMap = { low: '悠闲低精力(≤6点/天)', mid: '常规适中(≤8点/天)', high: '高能充沛(≤10点/天)' };
    const bdMap = { B2: '经济实用', B3: '舒适品质', B4: '奢华不设限' };
    const prefMap = { nature: '自然风光', resort: '海岛度假', culture: '人文遗迹', metropolis: '都市漫游', food: '美食夜市', citywalk: '慢节奏Citywalk' };
    const hmMap = { single: '全程住同一家酒店(拒绝频繁换宿与超长折返)', flex: '可接受1-2次换宿', loop: '接受跨城多地环线换宿' };
    const tp = (ws && ws.tripPrefs) || {};
    const parts = [
      `精力=${stMap[pf.staminaLevel || 'mid']}`,
      `预算档=${bdMap[pf.budgetTier || 'B3']}`,
      pf.canDrive ? '可自驾' : '公共交通/打车/包车为主'
    ];
    if (Array.isArray(pf.destPrefs) && pf.destPrefs.length) {
      parts.push(`常玩偏好=${pf.destPrefs.map(k => prefMap[k] || k).join('、')}`);
    }
    if (tp.hotelMode && hmMap[tp.hotelMode]) parts.push(`本次换宿边界=${hmMap[tp.hotelMode]}`);
    if (Array.isArray(tp.focusTags) && tp.focusTags.length) parts.push(`本次活动诉求=${tp.focusTags.join('、')}`);
    if (tp.note) parts.push(`本次特别备注=${tp.note}`);
    return parts.join('；');
  }

  function buildPayload(card, ws, weather, userNote) {
    const pf = AtlasEngine.getProfileStats().profile;
    const pace = pf.planStyle || 'P';
    const personaLine = buildPersonaSummary(ws);
    return {
      destination: card.title,
      localDest: card.localName || '',
      gateway: card.gateway || '',
      isOverseas: card.regionId !== 'china',
      subtitle: card.subtitle || '',
      startDate: ws.startDate || '',
      days: ws.days || card.minDays || 3,
      pace,
      companions: `${(ws.companions && ws.companions.mode) || '双人'} ${(ws.companions && ws.companions.count) || 2}人`,
      transport: (ws.bookings && ws.bookings.transport) || '',
      hotel: (ws.bookings && ws.bookings.hotel) || '',
      stayOrder: (ws.tripPrefs && ws.tripPrefs.stayOrder) || ((ws.bookings && ws.bookings.hotel) ? 'hotel_first' : 'itinerary_first'),
      weatherDays: weather && Array.isArray(weather.days) ? weather.days : [],
      weatherSummary: (weather && weather.badge) || card.bestSeason || '',
      userNote: [personaLine, userNote].filter(Boolean).join(' | ')
    };
  }

  function buildCopyablePrompt(payload) {
    const wx = payload.weatherDays.length
      ? payload.weatherDays.map(d => `Day${d.day}(${d.date}):${d.text} ${d.tMin}~${d.tMax}°C`).join('；')
      : payload.weatherSummary;
    return `请为我规划【${payload.destination}】${payload.days}天行程（${payload.startDate}出发，${payload.companions}，${payload.pace === 'J' ? 'J人精密节奏' : 'P人松弛锚点'}）。已订交通：${payload.transport || '上海常规往返'}；住宿：${payload.hotel || '核心便利区'}；天气：${wx}；偏好：${payload.userNote || '经典与小众兼顾'}。请严格只返回如下 JSON：{"summary":"整体策略","days":[{"day":1,"theme":"主题","items":[{"time":"09:30","title":"景点/餐厅","area":"片区与耗时","why":"推荐理由","rainAlt":"雨天室内备选"}]}]}`;
  }

  async function requestAIPlan(payload, userKey) {
    // 1. 优先请求同源 Cloudflare Pages Function (/api/ai-plan)
    try {
      const resp = await fetchWithTimeout('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userKey ? { ...payload, apiKey: userKey } : payload)
      });
      const ct = resp.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = await resp.json();
        if (resp.ok && data.ok && data.plan) return { ok: true, model: data.model || 'gemini-flash', plan: data.plan };
        if (data.code === 'NO_API_KEY' && !userKey) return { ok: false, needKey: true, msg: data.msg };
        return { ok: false, msg: data.msg || `服务返回异常 (${resp.status})` };
      }
    } catch (_) {
      // 本地纯静态预览无 /api/ai-plan 时，若用户填了本地 Key 则直连 Gemini REST API
    }
    if (!userKey) {
      return { ok: false, needKey: true, msg: '当前为本地静态预览或尚未在 Cloudflare Pages 配置 GEMINI_API_KEY，可在下方填入个人 Gemini Key 直连，或使用「复制提示词 / 粘贴 JSON」。' };
    }
    const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash'];
    let lastErr = '';
    for (const model of models) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': userKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: buildCopyablePrompt(payload) }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.72 }
          })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { lastErr = j?.error?.message || `HTTP ${r.status}`; continue; }
        const txt = j?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        const cleaned = txt.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
        const plan = JSON.parse(cleaned.slice(cleaned.indexOf('{'), cleaned.lastIndexOf('}') + 1));
        if (plan && Array.isArray(plan.days)) return { ok: true, model, plan };
      } catch (e) { lastErr = e.message; }
    }
    return { ok: false, msg: `直连 Gemini 失败：${lastErr}` };
  }

  function applyPlanToWorkspace(ws, planState) {
    const daysData = (planState.days || []).slice().sort((a, b) => a.day - b.day);
    const newDayItems = [];
    const newJSchedule = [];

    for (let d = 1; d <= ws.days; d++) {
      const found = daysData.find(x => Number(x.day) === d);
      const picked = found ? (found.items || []).filter(it => it._picked !== false) : [];
      if (picked.length) {
        newDayItems.push({
          day: d,
          anchors: picked.map(it => {
            const label = it._useRain && it.rainAlt ? it.rainAlt : it.title;
            return `${it.time ? `${it.time} ` : ''}${label}`;
          })
        });
        picked.forEach((it, idx) => {
          const label = it._useRain && it.rainAlt ? it.rainAlt : it.title;
          newJSchedule.push({
            id: `ai_${d}_${idx}_${Date.now().toString(36)}`,
            day: d,
            time: /^\d{2}:\d{2}$/.test(it.time || '') ? it.time : (['09:30', '13:30', '17:30', '20:00'][idx] || '10:00'),
            title: label,
            note: [it.area, it.why].filter(Boolean).join(' · ')
          });
        });
      } else {
        const oldDay = (ws.dayItems || []).find(x => x.day === d);
        newDayItems.push(oldDay ? { day: d, anchors: [...oldDay.anchors] } : { day: d, anchors: ['自由漫步探索'] });
      }
    }
    ws.dayItems = newDayItems;
    ws.jSchedule = newJSchedule;
    ws.aiSummary = planState.summary || '';
    ws.multiStayAlert = planState.multiStayAlert || '';
    ws.dayStayTips = ws.dayStayTips || {};
    ws.geoCache = ws.geoCache || {};
    daysData.forEach(fd => {
      if (fd.stayArea) ws.dayStayTips[Number(fd.day)] = fd.stayArea;
      (fd.items || []).forEach(it => {
        if (it.title && Number.isFinite(Number(it.lat)) && Number.isFinite(Number(it.lng))) {
          ws.geoCache[String(it.title).trim()] = { lat: Number(it.lat), lng: Number(it.lng), localName: it.localName || '', localChecked: true, src: 'ai' };
        }
      });
    });
  }

  function openModal({ card, ws, weather = null, onApply = null }) {
    const old = document.getElementById('ai-planner-overlay');
    if (old) old.remove();

    let userNote = '';
    let userKey = getSavedKey();
    let showKeyBox = false;
    let showPasteBox = false;
    let loading = false;
    let errMsg = '';
    let serverReady = null; // null | true | false
    let serverModel = 'gemini-3.8-flash';
    let planState = null; // { model, summary, days: [{ day, theme, items: [{..., _picked, _useRain}] }] }

    const ov = document.createElement('div');
    ov.id = 'ai-planner-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '355';
    document.body.appendChild(ov);

    // 静默探测同源 Cloudflare Pages Function 是否已配置 GEMINI_API_KEY
    fetch('/api/ai-plan').then(r => r.ok ? r.json() : null).then(d => {
      if (d && d.ok) {
        serverReady = !!d.configured;
        if (d.model) serverModel = d.model;
        if (!serverReady && !userKey) showKeyBox = true;
      } else {
        serverReady = false;
        if (!userKey) showKeyBox = true;
      }
      if (document.body.contains(ov) && !loading) render();
    }).catch(() => {
      serverReady = false;
      if (!userKey) showKeyBox = true;
      if (document.body.contains(ov) && !loading) render();
    });

    function normalizePlan(rawPlan, modelName) {
      return {
        model: modelName || serverModel,
        summary: rawPlan.summary || '',
        multiStayAlert: rawPlan.multiStayAlert || '',
        days: (rawPlan.days || []).map((d, idx) => ({
          day: Number(d.day) || (idx + 1),
          theme: d.theme || '',
          stayArea: d.stayArea || '',
          items: (d.items || []).map(it => ({
            time: it.time || '',
            title: it.title || '精选点位',
            localName: it.localName || '',
            area: it.area || '',
            lat: Number.isFinite(Number(it.lat)) ? Number(it.lat) : null,
            lng: Number.isFinite(Number(it.lng)) ? Number(it.lng) : null,
            why: it.why || '',
            rainAlt: it.rainAlt || '',
            _picked: true,
            _useRain: false
          }))
        }))
      };
    }

    async function runGenerate() {
      loading = true; errMsg = '';
      render();
      const payload = buildPayload(card, ws, weather, userNote);
      const res = await requestAIPlan(payload, userKey.trim());
      loading = false;
      if (!res.ok) {
        errMsg = res.msg || '生成失败，请稍后重试';
        if (res.needKey) showKeyBox = true;
      } else {
        planState = normalizePlan(res.plan, res.model);
      }
      render();
    }

    function render() {
      const prevModalScroll = ov.querySelector('.planner-modal') ? ov.querySelector('.planner-modal').scrollTop : 0;
      const prevResScroll = ov.querySelector('.ai-result-wrap') ? ov.querySelector('.ai-result-wrap').scrollTop : 0;
      const payload = buildPayload(card, ws, weather, userNote);
      const pickedTotal = planState
        ? planState.days.reduce((sum, d) => sum + d.items.filter(it => it._picked).length, 0) : 0;

      const statusBadge = serverReady === true
        ? `<span class="ai-status-pill is-ok">✦ 云端 ${escHtml(serverModel)} 已就绪</span>`
        : (userKey
          ? `<span class="ai-status-pill is-ok">✦ 已配置本机 Key</span>`
          : `<span class="ai-status-pill is-warn">⚙ 待配置 AI Key（点此展开）</span>`);

      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal ai-plan-modal" style="max-width:780px">
          <div class="pl-head">
            <div>
              <h2 class="serif">✦ AI 每日行程策展 · ${escHtml(card.title)}</h2>
            </div>
            <button type="button" class="pl-close" id="ai-x">×</button>
          </div>

          <div class="ai-ctx-strip">
            <span>📅 ${escHtml(payload.startDate)} · ${payload.days}天</span>
            <span>👥 ${escHtml(payload.companions)} · ${payload.pace === 'J' ? 'J人精密' : 'P人松弛'}</span>
            ${payload.transport ? `<span>✈ ${escHtml(payload.transport.slice(0, 22))}</span>` : ''}
            ${payload.hotel ? `<span>🏨 ${escHtml(payload.hotel.slice(0, 18))}</span>` : ''}
            <button type="button" class="ai-status-btn" id="ai-toggle-key">${statusBadge}</button>
          </div>

          ${showKeyBox ? `
            <div class="ai-key-box">
              <div style="font-size:12px;color:#d8ccb4;line-height:1.5;margin-bottom:8px">
                <strong>云端免配置：</strong>在 Cloudflare Pages → <code>Settings → Variables and Secrets</code> 新增 <code>DASHSCOPE_API_KEY</code>（通义千问）或 <code>GEMINI_API_KEY</code> 后重新部署即可。<br/>
                或在此临时填写个人 Key（支持千问 <code>sk-...</code> / Gemini <code>AIza...</code>）：
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <input type="password" id="ai-key-inp" class="arc-input" style="flex:1;min-width:200px" value="${escHtml(userKey)}" placeholder="sk-... 或 AIzaSy..."/>
                <button type="button" class="mini-btn on" id="ai-key-save">保存本机 Key</button>
                <button type="button" class="mini-btn" id="ai-toggle-paste">${showPasteBox ? '收起手动导入' : '📋 复制提示词 / 粘贴JSON'}</button>
              </div>
            </div>` : ''}

          ${showPasteBox ? `
            <div class="ai-key-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span style="font-size:12px;color:#ffe49c">手动导入兜底：复制提示词发给任意 AI，再把返回的 JSON 粘贴到下方</span>
                <button type="button" class="mini-btn on" id="ai-copy-prompt">复制结构化提示词</button>
              </div>
              <textarea id="ai-json-paste" rows="3" class="arc-input" placeholder='{"summary":"...","days":[...]}'></textarea>
              <div style="margin-top:6px;text-align:right">
                <button type="button" class="mini-btn on" id="ai-import-json">解析并载入候选卡</button>
              </div>
            </div>` : ''}

          <div class="ai-pref-box">
            <div class="ai-chip-row">
              ${PREF_CHIPS.map(ch => `<button type="button" class="mini-btn ${userNote.includes(ch) ? 'on' : ''}" data-ai-chip="${ch}">＋ ${ch}</button>`).join('')}
            </div>
            <div style="display:flex;gap:8px;margin-top:8px">
              <input type="text" id="ai-note-inp" class="arc-input" style="flex:1" value="${escHtml(userNote)}" placeholder="补充特别要求（如：不想早起 / 想去一家米其林拉面 / 带长辈少爬坡）..."/>
              <button type="button" class="craft-btn craft-gold" id="ai-run-btn" style="padding:9px 18px;min-height:42px;font-size:14px;white-space:nowrap" ${loading ? 'disabled' : ''}>
                ${loading ? '✦ 推演动线中...' : (planState ? '↻ 重新推演' : '✦ AI 生成候选方案')}
              </button>
            </div>
          </div>

          ${errMsg ? `<div class="ai-err-box">⚠ ${escHtml(errMsg)}</div>` : ''}

          ${loading ? `
            <div class="ai-loading-box">
              <div class="ai-spinner"></div>
              <p class="serif">正在结合日期、酒店动线与天气预报推演 ${payload.days} 天候选行程...</p>
            </div>` : ''}

          ${planState && !loading ? `
            <div class="ai-result-wrap">
              <div class="ai-summary-bar">
                <strong class="serif">✦ 策展总策略（${escHtml(planState.model)}）</strong>
                <p>${escHtml(planState.summary)}</p>
              </div>
              ${planState.multiStayAlert ? `
                <div class="ws-remote-alert" style="margin:0 0 10px;line-height:1.5">
                  🏨 <strong>跨区换宿建议：</strong>${escHtml(planState.multiStayAlert)}
                </div>` : ''}
              <div class="ai-days-list">
                ${planState.days.map((d, di) => `
                  <div class="ai-day-group">
                    <div class="ai-day-hd">
                      <strong>${fmtDayHead(ws.startDate, di)}</strong>
                      <span>${escHtml(d.theme)}</span>
                      ${d.stayArea ? `<span style="margin-left:auto;font-size:11.5px;color:#fde68a">🏨 建议宿：${escHtml(d.stayArea)}</span>` : ''}
                    </div>
                    <div class="ai-cand-grid">
                      ${d.items.map((it, ii) => `
                        <div class="ai-cand-card ${it._picked ? 'is-picked' : ''}" data-ai-toggle="${di}:${ii}">
                          <div class="ai-cand-top">
                            <span class="ai-cand-time">${escHtml(it.time || '建议时段')}</span>
                            <span class="ai-cand-chk">${it._picked ? '✓ 已选入' : '＋ 点击选入'}</span>
                          </div>
                          <div class="ai-cand-title">${escHtml(it._useRain && it.rainAlt ? it.rainAlt : it.title)}</div>
                          ${it.area ? `<div class="ai-cand-area">📍 ${escHtml(it.area)}</div>` : ''}
                          ${it.why ? `<div class="ai-cand-why">${escHtml(it.why)}</div>` : ''}
                          ${it.rainAlt ? `
                            <button type="button" class="ai-rain-btn ${it._useRain ? 'on' : ''}" data-ai-rain="${di}:${ii}">
                              ${it._useRain ? '☂ 已切雨天室内备选（点此切回）' : `☂ 雨天备选：${escHtml(it.rainAlt.slice(0, 18))}`}
                            </button>` : ''}
                        </div>`).join('')}
                    </div>
                  </div>`).join('')}
              </div>
            </div>` : ''}

          <div class="modal-footer-bar">
            <button type="button" class="craft-btn back-btn" id="ai-close">← 返回工作台</button>
            ${planState && !loading ? `
              <button type="button" class="craft-btn craft-gold" id="ai-apply-btn" style="padding:10px 22px;min-height:44px;font-size:15px">
                ✦ 采纳已选 ${pickedTotal} 项写入每日行程
              </button>` : ''}
          </div>
        </div>`;

      const close = () => ov.remove();
      ov._onEscClose = close;
      ov.onclick = e => { if (e.target === ov) close(); };
      ov.querySelector('#ai-x').onclick = close;
      ov.querySelector('#ai-close').onclick = close;
      ov.querySelector('#ai-toggle-key').onclick = () => { showKeyBox = !showKeyBox; render(); };

      const keySave = ov.querySelector('#ai-key-save');
      if (keySave) keySave.onclick = () => {
        userKey = (ov.querySelector('#ai-key-inp').value || '').trim();
        saveUserKey(userKey);
        showToast(userKey ? '已保存个人 Gemini API Key（仅存本机）' : '已清除本机 Key');
        showKeyBox = false;
        render();
      };
      const tpBtn = ov.querySelector('#ai-toggle-paste');
      if (tpBtn) tpBtn.onclick = () => { showPasteBox = !showPasteBox; render(); };
      const cpBtn = ov.querySelector('#ai-copy-prompt');
      if (cpBtn) cpBtn.onclick = () => {
        const pr = buildCopyablePrompt(buildPayload(card, ws, weather, userNote));
        if (navigator.clipboard) navigator.clipboard.writeText(pr).then(() => showToast('已复制结构化提示词，发给任意 AI 后把 JSON 粘贴回来'));
      };
      const impBtn = ov.querySelector('#ai-import-json');
      if (impBtn) impBtn.onclick = () => {
        try {
          const raw = ov.querySelector('#ai-json-paste').value.trim();
          const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
          const parsed = JSON.parse(cleaned.slice(cleaned.indexOf('{'), cleaned.lastIndexOf('}') + 1));
          if (!parsed || !Array.isArray(parsed.days)) throw new Error('缺少 days 字段');
          planState = normalizePlan(parsed, '手动导入 JSON');
          errMsg = ''; showPasteBox = false;
          render();
        } catch (e) {
          errMsg = `JSON 解析失败：${e.message}`;
          render();
        }
      };

      const noteInp = ov.querySelector('#ai-note-inp');
      if (noteInp) noteInp.oninput = () => { userNote = noteInp.value; };
      ov.querySelectorAll('[data-ai-chip]').forEach(btn => {
        btn.onclick = () => {
          const ch = btn.dataset.aiChip;
          if (userNote.includes(ch)) userNote = userNote.replace(ch, '').replace(/[、，\s]{2,}/g, '、').replace(/^[、，\s]+|[、，\s]+$/g, '');
          else userNote = userNote ? `${userNote}、${ch}` : ch;
          render();
        };
      });

      const runBtn = ov.querySelector('#ai-run-btn');
      if (runBtn) runBtn.onclick = runGenerate;

      ov.querySelectorAll('[data-ai-rain]').forEach(btn => {
        btn.onclick = e => {
          e.stopPropagation();
          const [di, ii] = btn.dataset.aiRain.split(':').map(Number);
          const it = planState.days[di].items[ii];
          it._useRain = !it._useRain;
          it._picked = true;
          render();
        };
      });
      ov.querySelectorAll('[data-ai-toggle]').forEach(el => {
        el.onclick = () => {
          const [di, ii] = el.dataset.aiToggle.split(':').map(Number);
          planState.days[di].items[ii]._picked = !planState.days[di].items[ii]._picked;
          render();
        };
      });

      const applyBtn = ov.querySelector('#ai-apply-btn');
      if (applyBtn) applyBtn.onclick = () => {
        if (pickedTotal === 0) return showToast('请至少选入 1 项行程');
        applyPlanToWorkspace(ws, planState);
        close();
        if (typeof showToast === 'function') showToast(`已写入 ${pickedTotal} 项每日行程（P人锚点与J人时刻表同步更新）`);
        if (onApply) onApply();
      };

      // 彻底锁定恢复滚动位置，杜绝点选选项/切换雨天备选时跳回顶部
      const newModal = ov.querySelector('.planner-modal');
      const newRes = ov.querySelector('.ai-result-wrap');
      if (newModal && prevModalScroll) newModal.scrollTop = prevModalScroll;
      if (newRes && prevResScroll) newRes.scrollTop = prevResScroll;
    }

    render();
  }

  /* 机酒订单短信：离线正则秒解析 + 云端 Gemini Flash 精准识别双引擎 */
  function localParseBooking(raw) {
    const t = String(raw || '').replace(/\s+/g, ' ').trim();
    const out = { startDate: '', departTime: '', days: null, transport: '', hotel: '' };
    const isoM = t.match(/(202\d)[-\/.年](\d{1,2})[-\/.月](\d{1,2})/);
    if (isoM) {
      out.startDate = `${isoM[1]}-${String(isoM[2]).padStart(2, '0')}-${String(isoM[3]).padStart(2, '0')}`;
    } else {
      const mdM = t.match(/(\d{1,2})月(\d{1,2})日/);
      if (mdM) {
        const y = new Date().getFullYear();
        out.startDate = `${y}-${String(mdM[1]).padStart(2, '0')}-${String(mdM[2]).padStart(2, '0')}`;
      }
    }
    const timeM = t.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (timeM) out.departTime = `${String(timeM[1]).padStart(2, '0')}:${timeM[2]}`;

    const codeM = t.match(/\b([A-Z]{2}\d{3,4}|[GDCZTKY]\d{1,4})\b/);
    const routeM = t.match(/([\u4e00-\u9fa5A-Za-z0-9]{2,10}(?:机场|航站楼|T[123]|站|浦东|虹桥))\s*(?:[-→至到—]+)\s*([\u4e00-\u9fa5A-Za-z0-9]{2,12}(?:机场|航站楼|T[123]|站)?)/);
    if (codeM || routeM) {
      out.transport = [codeM ? codeM[1] : '', out.departTime, routeM ? `${routeM[1]} → ${routeM[2]}` : ''].filter(Boolean).join(' ');
    }
    const hotelM = t.match(/([\u4e00-\u9fa5A-Za-z0-9·\s]{2,22}(?:酒店|民宿|旅馆|度假村|客栈|Hotel|Resort|Inn|Ryokan))/i);
    if (hotelM) out.hotel = hotelM[1].trim();
    const nightM = t.match(/(\d+)\s*晚/);
    if (nightM) out.days = Math.min(21, Math.max(2, Number(nightM[1]) + 1));
    return out;
  }

  function openBookingParserModal({ card, ws, onApplied = null }) {
    const old = document.getElementById('ai-planner-overlay');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'ai-planner-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '360';
    ov.innerHTML = `
      <div class="planner-modal pl-clean-modal" style="max-width:560px">
        <div class="pl-head">
          <div>
            <h2 class="serif">✦ 机酒智能识别</h2>
          </div>
          <button type="button" class="pl-close" id="bp-x">×</button>
        </div>
        <textarea id="bp-raw" rows="5" class="arc-input" style="margin-top:12px" placeholder="【粘贴订单短信】或【直接手输一句话】，例如：&#10;· 2月6日东航MU523 09:20 浦东飞普吉，住卡伦海滩希尔顿酒店，5天4晚&#10;· 【携程】您预订的5月1日 G1234 虹桥站→杭州东站 已出票，入住西湖某民宿2晚"></textarea>
        <div id="bp-status" style="font-size:12px;color:#9cf5df;margin-top:8px;min-height:18px"></div>
        <div class="modal-footer-bar">
          <button type="button" class="craft-btn back-btn" id="bp-cancel">← 返回</button>
          <button type="button" class="craft-btn craft-gold" id="bp-go" style="padding:10px 22px;min-height:44px;font-size:14.5px">✦ 识别并自动同步到行程</button>
        </div>
      </div>`;
    const close = () => ov.remove();
    ov._onEscClose = close;
    ov.onclick = e => { if (e.target === ov) close(); };
    ov.querySelector('#bp-x').onclick = close;
    ov.querySelector('#bp-cancel').onclick = close;
    ov.querySelector('#bp-go').onclick = async () => {
      const raw = (ov.querySelector('#bp-raw').value || '').trim();
      if (!raw) return showToast('请粘贴订单短信，或直接手打一句话描述航班与酒店');
      const stEl = ov.querySelector('#bp-status');
      stEl.textContent = '✦ 正在解析航班、日期与住宿信息...';
      let parsed = localParseBooking(raw);
      const userKey = getSavedKey();
      try {
        const resp = await fetchWithTimeout('/api/ai-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'parse_booking', rawText: raw, apiKey: userKey || undefined })
        }, 25000);
        if (resp.ok) {
          const j = await resp.json().catch(() => null);
          if (j && j.ok && j.parsed) {
            parsed = {
              startDate: j.parsed.startDate || parsed.startDate,
              departTime: j.parsed.departTime || parsed.departTime,
              days: j.parsed.days || parsed.days,
              transport: j.parsed.transport || parsed.transport,
              hotel: j.parsed.hotel || parsed.hotel
            };
          }
        }
      } catch (_) {}

      const hits = [];
      if (parsed.startDate && /^\d{4}-\d{2}-\d{2}$/.test(parsed.startDate)) { ws.startDate = parsed.startDate; hits.push(`出发日 ${parsed.startDate}`); }
      if (parsed.departTime && /^\d{2}:\d{2}$/.test(parsed.departTime)) { ws.departTime = parsed.departTime; hits.push(`时刻 ${parsed.departTime}`); }
      if (parsed.days && Number(parsed.days) >= 1) { ws.days = Math.min(21, Number(parsed.days)); hits.push(`${ws.days}天`); }
      if (parsed.transport) { ws.bookings.transport = parsed.transport; hits.push('大交通'); }
      if (parsed.hotel) { ws.bookings.hotel = parsed.hotel; hits.push('住宿'); }

      if (!hits.length) {
        stEl.textContent = '⚠ 未识别到明确日期/航班/酒店信息，请检查文本或直接手动填写';
        return;
      }
      close();
      if (typeof showToast === 'function') showToast(`已自动识别并回填：${hits.join(' · ')}`);
      if (onApplied) onApplied(parsed);
    };
    document.body.appendChild(ov);
  }

  /* 必去真实地点卡片篮子生成（真实 > 完善 > 丰富，彻底禁绝泛指修饰词，支持按片区/关键词按需补卡，0 跳顶） */
  function buildMapSearchUrl(card, query) {
    const raw = String(query || '').trim();
    if (card.regionId === 'china') return `https://uri.amap.com/search?keyword=${encodeURIComponent(raw || card.title)}&callnative=1`;
    const localDest = String(card.localName || '').trim();
    const regionTail = localDest ? localDest.split(',').slice(-1)[0].trim() : '';
    const q = raw
      ? (regionTail && !raw.toLowerCase().includes(regionTail.toLowerCase()) ? `${raw}, ${regionTail}` : raw)
      : (localDest || card.title);
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  function inferStamina(p) {
    if (Number.isFinite(Number(p.stamina)) && Number(p.stamina) >= 0) return Math.min(6, Math.max(0, Math.round(Number(p.stamina))));
    const txt = `${p.name || ''} ${p.duration || ''} ${p.cat || ''}`;
    if (/躺平|休息|放空|发呆|SPA|温泉/.test(txt)) return 0;
    if (/随机应变|咖啡|甜品|早茶/.test(txt)) return 1;
    if (p.isRemote || /远郊|跳岛|跨市|全日|一天|出海/.test(txt)) return 5;
    if (/半日|4小时|5小时|徒步|爬山/.test(txt)) return 4;
    if (/3小时|博物馆|乐园/.test(txt)) return 3;
    if (/夜市|Citywalk|街区|漫步|2小时/i.test(txt)) return 2;
    return 2;
  }

  function openPlaceDeckModal({ card, ws, weather = null, focusArea = '', targetDay = null, presetCat = '', autoFetch = false, onAddPlaces = null, onApplyPlan = null }) {
    const old = document.getElementById('ai-planner-overlay');
    if (old) old.remove();

    const CAT_LIST = (typeof RouteMap !== 'undefined' && Array.isArray(RouteMap.PLACE_CATS))
      ? RouteMap.PLACE_CATS
      : [
          { key: 'sight', ico: '📷', label: '观光参观', full: '观光与参观', promptHint: '自然风光、景区地标、博物馆古迹或老街游览' },
          { key: 'food',  ico: '🍽', label: '美食饮品', full: '美食与饮品', promptHint: '地道老字号餐厅、夜市小吃、咖啡或酒吧' },
          { key: 'sport', ico: '🏃', label: '运动户外', full: '运动与户外', promptHint: '潜水/滑雪/网球/高尔夫/攀岩/徒步等运动户外' },
          { key: 'shop',  ico: '🛍', label: '购物娱乐', full: '购物与娱乐', promptHint: '商圈百货、买手店、市集、乐园或剧场演出' },
          { key: 'relax', ico: '⛱️', label: '休闲放松', full: '休闲与放松', promptHint: '温泉私汤、SPA 按摩、足浴或疗愈放空' }
        ];
    let modalTab = 'ai'; // 'ai' | 'guides'
    let withSchedule = false; // false=仅推荐地点池 | true=一并安排逐日排期
    let selectedCatKey = presetCat || '';
    let areaInput = focusArea || '';
    let noteInput = '';
    let guideAngle = '';
    let guides = [];
    let guidesLoading = false;
    let guidesErr = '';
    let extractingIdx = -1;
    let extractedGuideNote = '';
    let userKey = getSavedKey();
    let showKeyBox = false;
    let loading = false;
    let errMsg = '';
    let modelUsed = '';
    let places = [];
    let planState = null;

    const ov = document.createElement('div');
    ov.id = 'ai-planner-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '360';
    document.body.appendChild(ov);

    async function searchGuides() {
      guidesLoading = true;
      guidesErr = '';
      render();
      try {
        const resp = await fetchWithTimeout('/api/ai-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'search_guides',
            destination: card.title,
            localDest: card.localName || '',
            isOverseas: card.regionId !== 'china',
            days: ws.days || card.minDays || 3,
            angle: guideAngle.trim(),
            apiKey: userKey.trim() || undefined
          })
        }, 45000);
        const j = await resp.json().catch(() => ({}));
        if (!resp.ok || !j.ok || !Array.isArray(j.guides)) {
          guidesErr = j.msg || `搜索公开游记失败 (${resp.status})`;
        } else {
          guides = j.guides.map(g => ({ ...g, _extractedCnt: 0, _blocked: false }));
          if (!guides.length) guidesErr = '未检索到可直接阅读的公开游记，可换个侧重关键词重试';
        }
      } catch (e) {
        guidesErr = `网络异常：${e.message || e}`;
      }
      guidesLoading = false;
      if (document.body.contains(ov)) render();
    }

    async function extractFromGuide(gIdx) {
      const g = guides[gIdx];
      if (!g || extractingIdx >= 0) return;
      extractingIdx = gIdx;
      guidesErr = '';
      render();
      const existingNames = [...new Set([
        ...(ws.placeDeck || []).map(p => p.name),
        ...(ws.dayItems || []).flatMap(d => d.anchors || []),
        ...places.map(p => p.name)
      ].filter(Boolean))];
      try {
        const resp = await fetchWithTimeout('/api/ai-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'import_guide',
            destination: card.title,
            localDest: card.localName || '',
            guideTitle: g.title || '',
            isOverseas: card.regionId !== 'china',
            centerLat: card.lat,
            centerLng: card.lng,
            geoRadiusDeg: card.geoRadiusDeg || 1.5,
            rawText: g.url,
            existingNames,
            apiKey: userKey.trim() || undefined
          })
        }, 38000);
        const j = await resp.json().catch(() => ({}));
        if (!resp.ok || !j.ok || !Array.isArray(j.places)) {
          if (j.code === 'URL_BLOCKED' || j.code === 'URL_EMPTY') {
            g._blocked = true;
            guidesErr = `《${g.title.slice(0, 22)}》所在平台限制自动抓取全文。你可以先点「查看原文」浏览，再复制正文或截图点「去手动导入」。`;
          } else {
            guidesErr = j.msg || `提取地点失败 (${resp.status})`;
          }
        } else {
          const isOv = card.regionId !== 'china';
          const existSet = new Set(places.map(p => String(p.name || '').trim()));
          const incoming = j.places.filter(p => p && p.name).map(p => {
            const isRem = !!p.isRemote || /远郊|跳岛|跨市|出海|全日/.test(`${p.cat || ''} ${p.duration || ''} ${p.remoteTip || ''}`);
            const cleanNm = (typeof RouteMap !== 'undefined' && RouteMap.cleanPlaceName) ? (RouteMap.cleanPlaceName(p.name) || String(p.name).trim()) : String(p.name).trim();
            const locNm = String(p.localName || '').trim();
            return {
              id: 'pl_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
              name: cleanNm,
              localName: locNm,
              area: String(p.area || '').trim(),
              mapQuery: isOv ? (locNm || String(p.mapQuery || '').trim() || cleanNm) : String(p.mapQuery || `${card.title} ${cleanNm}`).trim(),
              lat: p.lat != null && Number.isFinite(Number(p.lat)) ? Number(p.lat) : null,
              lng: p.lng != null && Number.isFinite(Number(p.lng)) ? Number(p.lng) : null,
              coordSys: p.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
              geoSrc: String(p.geoSrc || 'ai_approx'),
              duration: String(p.duration || '').trim(),
              cat: String(p.cat || '观光参观').trim(),
              stamina: inferStamina({ ...p, isRemote: isRem }),
              isRemote: isRem,
              remoteTip: String(p.remoteTip || (isRem ? '涉及远郊/跳岛/跨市交通，通常单日仅建议排 1 个' : '')).trim(),
              bookTip: String(p.bookTip || '').trim(),
              _picked: true,
              _fromGuide: g.site || '公开游记'
            };
          }).filter(p => {
            if (!p.name || existSet.has(p.name)) return false;
            existSet.add(p.name);
            return true;
          });
          g._extractedCnt = incoming.length;
          places = [...places, ...incoming];
          withSchedule = false;
          extractedGuideNote = incoming.length
            ? `✓ 已从《${g.title.slice(0, 22)}》提取 ${incoming.length} 处真实地点并自动勾选，可在下方确认后装入地图`
            : `这篇游记中的地点均已在你的候选池中`;
          if (typeof showToast === 'function') showToast(extractedGuideNote);
        }
      } catch (e) {
        guidesErr = `提取异常：${e.message || e}`;
      }
      extractingIdx = -1;
      if (document.body.contains(ov)) render();
    }

    async function fetchDeck() {
      loading = true; errMsg = '';
      render();
      if (withSchedule) {
        const extra = [areaInput.trim() ? `聚焦片区：${areaInput.trim()}` : '', noteInput.trim()].filter(Boolean).join('；');
        const payload = buildPayload(card, ws, weather, extra);
        const res = await requestAIPlan(payload, userKey.trim());
        loading = false;
        if (!res.ok) {
          errMsg = res.msg || '排期生成失败，请重试';
          if (res.needKey) showKeyBox = true;
        } else {
          modelUsed = res.model || 'qwen-plus';
          const rawPlan = res.plan;
          planState = {
            model: modelUsed,
            summary: rawPlan.summary || '',
            multiStayAlert: rawPlan.multiStayAlert || '',
            days: (rawPlan.days || []).map((d, idx) => ({
              day: Number(d.day) || (idx + 1),
              theme: d.theme || '',
              stayArea: d.stayArea || '',
              items: (d.items || []).map(it => ({
                time: it.time || '',
                title: it.title || '精选点位',
                localName: it.localName || '',
                area: it.area || '',
                lat: Number.isFinite(Number(it.lat)) ? Number(it.lat) : null,
                lng: Number.isFinite(Number(it.lng)) ? Number(it.lng) : null,
                why: it.why || '',
                rainAlt: it.rainAlt || '',
                _picked: true,
                _useRain: false
              }))
            }))
          };
        }
        if (document.body.contains(ov)) render();
        return;
      }
      const existingNames = [...new Set([
        ...(ws.placeDeck || []).map(p => p.name),
        ...(ws.dayItems || []).flatMap(d => d.anchors || []),
        ...places.map(p => p.name)
      ].filter(Boolean))];
      const selCatObj = CAT_LIST.find(x => x.key === selectedCatKey) || null;
      const body = {
        mode: 'place_deck',
        destination: card.title,
        localDest: card.localName || '',
        gateway: card.gateway || '',
        isOverseas: card.regionId !== 'china',
        centerLat: card.lat,
        centerLng: card.lng,
        geoRadiusDeg: card.geoRadiusDeg || 1.5,
        focusArea: areaInput.trim(),
        focusCat: selCatObj ? `${selCatObj.full}（${selCatObj.promptHint}）` : '',
        focusCatKey: selCatObj ? selCatObj.key : '',
        userNote: [buildPersonaSummary(ws), noteInput.trim()].filter(Boolean).join(' | '),
        hotel: (ws.bookings && ws.bookings.hotel) || '',
        stayOrder: (ws.tripPrefs && ws.tripPrefs.stayOrder) || ((ws.bookings && ws.bookings.hotel) ? 'hotel_first' : 'itinerary_first'),
        companions: `${(ws.companions && ws.companions.mode) || '双人'} ${(ws.companions && ws.companions.count) || 2}人`,
        existingNames,
        apiKey: userKey.trim() || undefined
      };
      try {
        const resp = await fetchWithTimeout('/api/ai-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        const j = await resp.json().catch(() => ({}));
        if (!resp.ok || !j.ok || !Array.isArray(j.places)) {
          errMsg = j.msg || `请求失败 (${resp.status})`;
          if (j.code === 'NO_API_KEY') showKeyBox = true;
        } else {
          modelUsed = j.model || 'gemini-flash';
          const isOv = card.regionId !== 'china';
          const existSet = new Set(places.map(p => String(p.name || '').trim()));
          const incoming = j.places.filter(p => p && p.name).map(p => {
            const isRem = !!p.isRemote || /远郊|跳岛|跨市|出海|全日/.test(`${p.cat || ''} ${p.duration || ''} ${p.remoteTip || ''}`);
            const cleanNm = (typeof RouteMap !== 'undefined' && RouteMap.cleanPlaceName) ? (RouteMap.cleanPlaceName(p.name) || String(p.name).trim()) : String(p.name).trim();
            const locNm = String(p.localName || '').trim();
            return {
              id: 'pl_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
              name: cleanNm,
              localName: locNm,
              area: String(p.area || '').trim(),
              mapQuery: isOv ? (locNm || String(p.mapQuery || '').trim() || cleanNm) : String(p.mapQuery || `${card.title} ${cleanNm}`).trim(),
              lat: p.lat != null && Number.isFinite(Number(p.lat)) ? Number(p.lat) : null,
              lng: p.lng != null && Number.isFinite(Number(p.lng)) ? Number(p.lng) : null,
              coordSys: p.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
              geoSrc: String(p.geoSrc || 'ai_approx'),
              duration: String(p.duration || '').trim(),
              cat: String(p.cat || '地点').trim(),
              why: String(p.why || '').trim(),
              stamina: inferStamina({ ...p, isRemote: isRem }),
              isRemote: isRem,
              remoteTip: String(p.remoteTip || (isRem ? '涉及远郊/跳岛/跨市交通，通常单日仅建议排 1 个' : '')).trim(),
              bookTip: String(p.bookTip || '').trim(),
              _picked: true
            };
          }).filter(p => {
            if (!p.name || existSet.has(p.name)) return false;
            existSet.add(p.name);
            return true;
          });
          // 再补一批采用追加合并（保留之前已推荐项与勾选状态），不再覆盖替换
          places = [...places, ...incoming];
          if (!places.length) errMsg = '该片区未返回确定实体地点，可换个片区关键词或直接手动添加。';
          else if (!incoming.length && typeof showToast === 'function') showToast('暂未发现更多不重复新地点，可换个品类或片区关键词试试');
        }
      } catch (e) {
        errMsg = `网络异常：${e.message || e}`;
      }
      loading = false;
      render();
    }

    function render() {
      const prevModalScroll = ov.querySelector('.planner-modal') ? ov.querySelector('.planner-modal').scrollTop : 0;
      const prevListScroll = ov.querySelector('.ai-result-wrap') ? ov.querySelector('.ai-result-wrap').scrollTop : 0;
      const pickedCnt = places.filter(p => p._picked).length;
      const planPickedCnt = planState ? planState.days.reduce((sum, d) => sum + d.items.filter(it => it._picked).length, 0) : 0;

      const guideAngleChips = ['深度小众', '美食扫街', '经典路线', '徒步户外', '亲子慢游'];
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal ai-plan-modal" style="max-width:760px">
          <div class="pl-head">
            <div>
              <h2 class="serif">✦ 地点探索与游记采风 · ${escHtml(card.title)}</h2>
            </div>
            <button type="button" class="pl-close" id="pd-x">×</button>
          </div>

          <div style="display:flex;gap:8px;margin-bottom:10px">
            <button type="button" class="mini-btn ${modalTab === 'ai' ? 'on' : ''}" data-pd-tab="ai" style="flex:1;padding:7px 10px;font-size:13px">✦ AI 定向补点</button>
            <button type="button" class="mini-btn ${modalTab === 'guides' ? 'on' : ''}" data-pd-tab="guides" style="flex:1;padding:7px 10px;font-size:13px">📚 搜真实游记攻略${guides.length ? ` (${guides.length})` : ''}</button>
          </div>

          ${modalTab === 'ai' ? `
            <div class="ai-pref-box">
              <div class="ai-chip-row" style="margin-bottom:8px">
                <button type="button" class="mini-btn ${!selectedCatKey ? 'on' : ''}" data-pd-cat="">✦ 综合推荐</button>
                ${CAT_LIST.map(c => `<button type="button" class="mini-btn ${selectedCatKey === c.key ? 'on' : ''}" data-pd-cat="${c.key}">${c.ico} ${c.label}</button>`).join('')}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <input type="text" id="pd-area" class="arc-input" style="flex:1;min-width:150px" value="${escHtml(areaInput)}" placeholder="限定片区/商圈（选填）"/>
                <input type="text" id="pd-note" class="arc-input" style="flex:1;min-width:150px" value="${escHtml(noteInput)}" placeholder="细分要求（如：室外红土网球场 / 泰式SPA / 深夜拉面）"/>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px">
                <label class="ai-sched-chk ${withSchedule ? 'is-on' : ''}">
                  <input type="checkbox" id="pd-with-sched" ${withSchedule ? 'checked' : ''}/>
                  <span>同步生成逐日日程</span>
                </label>
                <button type="button" class="craft-btn craft-gold" id="pd-run" style="padding:8px 18px;min-height:40px;font-size:13.5px;white-space:nowrap" ${loading ? 'disabled' : ''}>
                  ${loading ? '✦ 推演中...' : (withSchedule ? (planState ? '↻ 重新生成日程' : '✦ 推荐并生成日程') : (places.length ? '↻ 再补一批' : '✦ 开始推荐'))}
                </button>
              </div>
              ${showKeyBox ? `
                <div class="ai-key-box">
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <input type="password" id="pd-key" class="arc-input" style="flex:1" value="${escHtml(userKey)}" placeholder="sk-... 或 AIzaSy..."/>
                    <button type="button" class="mini-btn on" id="pd-save-key">保存本机 Key</button>
                  </div>
                </div>` : ''}
            </div>
            ${errMsg ? `<div class="ai-err-box">⚠ ${escHtml(errMsg)}</div>` : ''}
            ${loading ? `<div class="ai-loading-box"><div class="ai-spinner"></div><p class="serif">${withSchedule ? `正在为【${escHtml(card.title)}】编排 ${ws.days || 3} 天顺路日程...` : `正在筛选【${escHtml(card.title)}】真实地点...`}</p></div>` : ''}
          ` : `
            <div class="ai-pref-box">
              <div class="ai-chip-row" style="margin-bottom:8px">
                ${guideAngleChips.map(ch => `<button type="button" class="mini-btn ${guideAngle === ch ? 'on' : ''}" data-gd-angle="${ch}">${ch}</button>`).join('')}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                <input type="text" id="gd-angle-in" class="arc-input" style="flex:1;min-width:170px" value="${escHtml(guideAngle)}" placeholder="想看哪类游记？（如：3天不踩雷 / 小众秘境 / 本地人吃什么）"/>
                <button type="button" class="craft-btn craft-gold" id="gd-search-btn" style="padding:8px 16px;min-height:40px;font-size:13.5px;white-space:nowrap" ${guidesLoading ? 'disabled' : ''}>
                  ${guidesLoading ? '🔍 检索中...' : (guides.length ? '↻ 换一批游记' : '🔍 搜真实游记')}
                </button>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:6px">
                <span style="font-size:11.5px;color:#a89f8e">实测公开游记：可看原文后一键提取地点入图</span>
                <a class="ws-ms-link" href="https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(`${card.title} ${ws.days || 3}天 ${guideAngle || '攻略'}`.trim())}" target="_blank" rel="noopener noreferrer" style="padding:3px 9px;font-size:11.5px;color:#fda4af;border-color:rgba(251,113,133,.4)">📕 去小红书搜同款 →</a>
              </div>
            </div>
            ${guidesErr ? `
              <div class="ai-err-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <span>⚠ ${escHtml(guidesErr)}</span>
                <button type="button" class="mini-btn on" id="gd-fallback-manual">📋 去粘贴正文/传截图导入</button>
              </div>` : ''}
            ${extractedGuideNote ? `<div style="font-size:12px;color:#9cf5df;background:rgba(45,212,191,.12);border:1px solid rgba(45,212,191,.3);border-radius:8px;padding:7px 10px;margin:6px 0">${escHtml(extractedGuideNote)}</div>` : ''}
            ${guidesLoading ? `<div class="ai-loading-box"><div class="ai-spinner"></div><p class="serif">正在实时联网搜寻【${escHtml(card.title)}】真实公开游记与深度攻略…</p></div>` : ''}
            ${!guidesLoading && guides.length ? `
              <div class="ai-result-wrap" style="max-height:38vh;overflow-y:auto;margin-bottom:8px">
                <div style="display:flex;flex-direction:column;gap:8px">
                  ${guides.map((g, gi) => `
                    <div style="padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid ${g._extractedCnt > 0 ? 'rgba(94,234,212,.42)' : 'rgba(255,255,255,.1)'}">
                      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
                        <div style="min-width:0;flex:1">
                          <div style="font-weight:700;color:#fff6e2;font-size:13.5px;line-height:1.4">${escHtml(g.title)}</div>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:4px;font-size:11px;color:#94a3b8">
                            ${g.tierBadge ? `<span style="padding:1px 6px;border-radius:4px;background:rgba(245,158,11,.16);color:#fde68a;border:1px solid rgba(245,158,11,.35);font-weight:600">${escHtml(g.tierBadge)}</span>` : ''}
                            ${g.site ? `<span style="color:#9cf5df;font-weight:600">${escHtml(g.site)}</span>` : ''}
                            ${g.isEn ? `<span style="padding:1px 5px;border-radius:4px;background:rgba(56,189,248,.14);color:#7dd3fc">英文深度 · 提取自动译中文</span>` : ''}
                            ${(g.tags || []).map(t => `<span style="padding:1px 6px;border-radius:4px;background:rgba(255,255,255,.07);color:#cbd5e1">${escHtml(t)}</span>`).join('')}
                            ${g.mayBlock ? `<span style="color:#fda4af">需原站查看</span>` : ''}
                            ${g._extractedCnt > 0 ? `<span style="color:#86efac;font-weight:600">✓ 已提取 ${g._extractedCnt} 处</span>` : ''}
                          </div>
                          ${g.summary ? `<div style="font-size:12px;color:#d6ccb8;margin-top:5px;line-height:1.45">${escHtml(g.summary)}</div>` : ''}
                        </div>
                      </div>
                      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
                        <a class="ws-ms-link" href="${escHtml(g.url)}" target="_blank" rel="noopener noreferrer" style="padding:4px 10px;font-size:12px">🔗 查看原文</a>
                        <button type="button" class="mini-btn ${g._extractedCnt > 0 ? '' : 'on'}" data-gd-extract="${gi}" style="padding:4px 10px;font-size:12px" ${extractingIdx >= 0 ? 'disabled' : ''}>
                          ${extractingIdx === gi ? '⏳ 正在提取真实地点并精校坐标…' : (g._blocked ? '↻ 重试提取' : (g._extractedCnt > 0 ? '↻ 重新提取' : '＋ 提取此篇地点入图'))}
                        </button>
                      </div>
                    </div>`).join('')}
                </div>
              </div>` : ''}
          `}

          ${!withSchedule && places.length && !loading ? `
            <div class="ai-result-wrap">
              <div style="font-size:12px;color:#9cf5df;margin-bottom:8px">✦ 已备选 ${places.length} 处真实地点${modelUsed ? ` · ${escHtml(modelUsed)}` : ''}（勾选后点下方装入地图）</div>
              <div class="ai-cand-grid">
                ${places.map((p, idx) => `
                  <div class="ai-cand-card ${p._picked ? 'is-picked' : ''}" data-pd-toggle="${idx}">
                    <div class="ai-cand-top">
                      <span class="ai-cand-time">${escHtml(p.cat)} · ⚡${p.stamina}精力${p.duration ? ` · ${escHtml(p.duration)}` : ''}${p._fromGuide ? ` · 📚${escHtml(p._fromGuide)}` : ''}</span>
                      <span class="ai-cand-chk">${p._picked ? '✓ 已选' : '＋ 选入'}</span>
                    </div>
                    <div class="ai-cand-title">${escHtml(p.name)}</div>
                    ${p.why ? `<div class="ai-cand-why" style="font-size:11.5px;color:#fde68a;line-height:1.35">${escHtml(p.why)}</div>` : ''}
                    ${p.area ? `<div class="ai-cand-area">📍 ${escHtml(p.area)}</div>` : ''}
                    ${p.isRemote ? `<div style="font-size:11px;color:#fda4af;background:rgba(244,63,94,0.14);border:1px solid rgba(244,63,94,0.34);padding:2px 6px;border-radius:5px">⚠ 远郊/跨市：${escHtml(p.remoteTip || '通常单日仅排 1 个')}</div>` : ''}
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:auto;padding-top:4px">
                      <span style="font-size:11px;color:#bfb4a0">${escHtml(p.bookTip || '')}</span>
                      <a class="ws-ms-link" href="${buildMapSearchUrl(card, p.mapQuery)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">📍 地图</a>
                    </div>
                  </div>`).join('')}
              </div>
            </div>` : ''}

          ${withSchedule && planState && !loading ? `
            <div class="ai-result-wrap">
              ${planState.summary ? `<div class="ai-summary-bar"><strong class="serif">✦ 策展策略（${escHtml(planState.model)}）</strong><p>${escHtml(planState.summary)}</p></div>` : ''}
              ${planState.multiStayAlert ? `<div class="ws-remote-alert" style="margin:0 0 10px;line-height:1.5">🏨 <strong>换宿建议：</strong>${escHtml(planState.multiStayAlert)}</div>` : ''}
              <div class="ai-days-list">
                ${planState.days.map((d, di) => `
                  <div class="ai-day-group">
                    <div class="ai-day-hd">
                      <strong>${fmtDayHead(ws.startDate, di)}</strong>
                      <span>${escHtml(d.theme)}</span>
                      ${d.stayArea ? `<span style="margin-left:auto;font-size:11.5px;color:#fde68a">🏨 宿：${escHtml(d.stayArea)}</span>` : ''}
                    </div>
                    <div class="ai-cand-grid">
                      ${d.items.map((it, ii) => `
                        <div class="ai-cand-card ${it._picked ? 'is-picked' : ''}" data-sr-plan-toggle="${di}:${ii}">
                          <div class="ai-cand-top">
                            <span class="ai-cand-time">${escHtml(it.time || '建议时段')}</span>
                            <span class="ai-cand-chk">${it._picked ? '✓ 已选' : '＋ 选入'}</span>
                          </div>
                          <div class="ai-cand-title">${escHtml(it._useRain && it.rainAlt ? it.rainAlt : it.title)}</div>
                          ${it.area ? `<div class="ai-cand-area">📍 ${escHtml(it.area)}</div>` : ''}
                          ${it.why ? `<div class="ai-cand-why">${escHtml(it.why)}</div>` : ''}
                          ${it.rainAlt ? `<button type="button" class="ai-rain-btn ${it._useRain ? 'on' : ''}" data-sr-rain="${di}:${ii}">🌧 雨天换：${escHtml(it.rainAlt)}</button>` : ''}
                        </div>`).join('')}
                    </div>
                  </div>`).join('')}
              </div>
            </div>` : ''}

          <div class="modal-footer-bar">
            <button type="button" class="craft-btn back-btn" id="pd-close">← 返回</button>
            ${!withSchedule && places.length && !loading ? `
              <button type="button" class="craft-btn craft-gold" id="pd-apply" style="padding:10px 20px;min-height:44px;font-size:14.5px">
                ✦ 装入地点池并在地图查看（${pickedCnt}处）
              </button>` : ''}
            ${withSchedule && planState && !loading ? `
              <button type="button" class="craft-btn craft-gold" id="pd-apply-plan" style="padding:10px 20px;min-height:44px;font-size:14.5px">
                ✦ 写入逐日行程（共 ${planPickedCnt} 项）
              </button>` : ''}
          </div>
        </div>`;

      const close = () => ov.remove();
      ov._onEscClose = close;
      ov.onclick = e => { if (e.target === ov) close(); };
      ov.querySelector('#pd-x').onclick = close;
      ov.querySelector('#pd-close').onclick = close;
      ov.querySelectorAll('[data-pd-tab]').forEach(btn => {
        btn.onclick = () => {
          const next = btn.dataset.pdTab || 'ai';
          if (modalTab === next) return;
          modalTab = next;
          if (modalTab === 'guides' && !guides.length && !guidesLoading) {
            searchGuides();
          } else {
            render();
          }
        };
      });
      const withSchedChk = ov.querySelector('#pd-with-sched');
      if (withSchedChk) withSchedChk.onchange = () => {
        withSchedule = !!withSchedChk.checked;
        errMsg = '';
        render();
      };
      const pdAreaEl = ov.querySelector('#pd-area');
      if (pdAreaEl) pdAreaEl.oninput = e => { areaInput = e.target.value; };
      const pdNoteEl = ov.querySelector('#pd-note');
      if (pdNoteEl) pdNoteEl.oninput = e => { noteInput = e.target.value; };
      ov.querySelectorAll('[data-pd-cat]').forEach(btn => {
        btn.onclick = () => {
          const k = btn.dataset.pdCat || '';
          selectedCatKey = (selectedCatKey === k && k) ? '' : k;
          ov.querySelectorAll('[data-pd-cat]').forEach(b => b.classList.toggle('on', (b.dataset.pdCat || '') === selectedCatKey));
        };
      });
      const pdRunBtn = ov.querySelector('#pd-run');
      if (pdRunBtn) pdRunBtn.onclick = fetchDeck;
      const sk = ov.querySelector('#pd-save-key');
      if (sk) sk.onclick = () => { userKey = ov.querySelector('#pd-key').value.trim(); saveUserKey(userKey); showKeyBox = false; render(); };

      const gdAngleIn = ov.querySelector('#gd-angle-in');
      if (gdAngleIn) {
        gdAngleIn.oninput = e => { guideAngle = e.target.value; };
        gdAngleIn.onkeydown = e => { if (e.key === 'Enter') searchGuides(); };
      }
      ov.querySelectorAll('[data-gd-angle]').forEach(btn => {
        btn.onclick = () => {
          const val = btn.dataset.gdAngle || '';
          guideAngle = (guideAngle === val) ? '' : val;
          searchGuides();
        };
      });
      const gdSearchBtn = ov.querySelector('#gd-search-btn');
      if (gdSearchBtn) gdSearchBtn.onclick = searchGuides;
      ov.querySelectorAll('[data-gd-extract]').forEach(btn => {
        btn.onclick = () => extractFromGuide(Number(btn.dataset.gdExtract));
      });
      const gdManualBtn = ov.querySelector('#gd-fallback-manual');
      if (gdManualBtn) gdManualBtn.onclick = () => {
        close();
        openGuideImportModal({ card, ws, onAddPlaces });
      };

      // 原地局部切换选中态，0 闪烁 0 跳顶！
      ov.querySelectorAll('[data-pd-toggle]').forEach(el => {
        el.onclick = () => {
          const idx = Number(el.dataset.pdToggle);
          places[idx]._picked = !places[idx]._picked;
          el.classList.toggle('is-picked', places[idx]._picked);
          const chk = el.querySelector('.ai-cand-chk');
          if (chk) chk.textContent = places[idx]._picked ? '✓ 已选' : '＋ 选入';
          const cnt = places.filter(p => p._picked).length;
          const ap = ov.querySelector('#pd-apply');
          if (ap) ap.textContent = `✦ 装入地点池并在地图查看（${cnt}处）`;
        };
      });
      ov.querySelectorAll('[data-sr-plan-toggle]').forEach(el => {
        el.onclick = e => {
          if (e.target.closest('[data-sr-rain]')) return;
          const [di, ii] = el.dataset.srPlanToggle.split(':').map(Number);
          const it = planState && planState.days[di] && planState.days[di].items[ii];
          if (!it) return;
          it._picked = !it._picked;
          render();
        };
      });
      ov.querySelectorAll('[data-sr-rain]').forEach(btn => {
        btn.onclick = e => {
          e.stopPropagation();
          const [di, ii] = btn.dataset.srRain.split(':').map(Number);
          const it = planState && planState.days[di] && planState.days[di].items[ii];
          if (!it) return;
          it._useRain = !it._useRain;
          render();
        };
      });

      const apBtn = ov.querySelector('#pd-apply');
      if (apBtn) apBtn.onclick = () => {
        const chosen = places.filter(p => p._picked).map(({ _picked, ...rest }) => rest);
        if (!chosen.length) return showToast('请至少选择 1 处地点');
        close();
        if (onAddPlaces) onAddPlaces(chosen, targetDay);
      };
      const apPlanBtn = ov.querySelector('#pd-apply-plan');
      if (apPlanBtn) apPlanBtn.onclick = () => {
        if (!planPickedCnt) return showToast('请至少保留 1 项日程');
        applyPlanToWorkspace(ws, planState);
        close();
        showToast(`已写入 ${planPickedCnt} 项逐日排期`);
        if (onApplyPlan) onApplyPlan(planState);
      };

      const nm = ov.querySelector('.planner-modal');
      const nl = ov.querySelector('.ai-result-wrap');
      if (nm && prevModalScroll) nm.scrollTop = prevModalScroll;
      if (nl && prevListScroll) nl.scrollTop = prevListScroll;
    }

    render();
    if (autoFetch && selectedCatKey) {
      fetchDeck();
    }
  }

  function openStayRecommendModal({ card, ws, onApplied = null }) {
    const old = document.getElementById('ai-planner-overlay');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'ai-planner-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '360';
    document.body.appendChild(ov);

    const pf = AtlasEngine.getProfileStats().profile || {};
    const curIsJ = (pf.planStyle || 'P') === 'J';
    const dayLines = Array.from({ length: ws.days || 3 }, (_, i) => {
      const d = i + 1;
      const items = curIsJ
        ? (ws.jSchedule || []).filter(x => Number(x.day) === d).map(x => x.title).filter(Boolean)
        : (((ws.dayItems || []).find(x => Number(x.day) === d) || {}).anchors || []).filter(Boolean);
      return `Day ${d}: ${items.length ? items.join(' → ') : '待定'}`;
    }).join('\n');

    let loading = true, errMsg = '', rec = null;
    function render() {
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal" style="max-width:560px">
          <div class="pl-head">
            <div>
              <h2 class="serif">🏨 推荐住宿位置 · ${escHtml(card.title)}</h2>
            </div>
            <button type="button" class="pl-close" id="sr-x">×</button>
          </div>
          ${loading ? `<div class="ai-loading-box"><div class="ai-spinner"></div><p class="serif">正在分析【${escHtml(card.title)}】各日动线与通勤半径...</p></div>` : ''}
          ${errMsg ? `<div class="ai-err-box">⚠ ${escHtml(errMsg)}</div>` : ''}
          ${rec && !loading ? `
            <div class="ai-summary-bar" style="margin-top:10px">
              <strong class="serif">✦ 选址结论</strong>
              <p>${escHtml(rec.summary || '')}</p>
            </div>
            <div style="display:flex;flex-direction:column;gap:9px;margin-top:10px">
              ${(rec.options || []).map((o, idx) => `
                <div class="ws-sec-block" style="padding:11px 12px;gap:6px">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                    <strong style="color:#ffe59e;font-size:14.5px">🏨 ${escHtml(o.area)}</strong>
                    <span style="font-size:11.5px;color:#9cf5df">${escHtml(o.days || '')}${o.budgetTip ? ` · ${escHtml(o.budgetTip)}` : ''}</span>
                  </div>
                  <div style="font-size:12.5px;color:#dfd4be;line-height:1.45">${escHtml(o.why || '')}</div>
                  <div style="display:flex;gap:8px;margin-top:2px">
                    <button type="button" class="ws-btn-secondary" data-sr-pick="${idx}" style="padding:5px 11px;font-size:12px">✓ 设为下榻片区参考</button>
                    <a class="ws-ms-link" href="${buildMapSearchUrl(card, `${card.title} ${o.area} 酒店`)}" target="_blank" rel="noopener">📍 地图看位置</a>
                  </div>
                </div>`).join('')}
            </div>` : ''}
          <div class="modal-footer-bar">
            <button type="button" class="craft-btn back-btn" id="sr-close">← 返回工作台</button>
          </div>
        </div>`;
      const close = () => ov.remove();
      ov._onEscClose = close;
      ov.onclick = e => { if (e.target === ov) close(); };
      ov.querySelector('#sr-x').onclick = close;
      ov.querySelector('#sr-close').onclick = close;
      ov.querySelectorAll('[data-sr-pick]').forEach(btn => {
        btn.onclick = () => {
          const opt = rec && rec.options && rec.options[Number(btn.dataset.srPick)];
          if (!opt) return;
          ws.bookings = ws.bookings || {};
          ws.bookings.hotel = `${opt.area}附近酒店`;
          close();
          if (typeof showToast === 'function') showToast(`已填入住宿片区参考：${opt.area}（订好具体酒店后可随时替换）`);
          if (onApplied) onApplied(opt);
        };
      });
    }
    render();

    const hmMap = { single: '全程住一家', flex: '可换1-2次酒店', loop: '接受跨城多地换宿' };
    const bdMap = { B2: '经济实用', B3: '舒适品质', B4: '奢华不设限' };
    fetchWithTimeout('/api/ai-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'recommend_stay',
        destination: card.title,
        localDest: card.localName || '',
        gateway: card.gateway || '',
        isOverseas: card.regionId !== 'china',
        days: ws.days || 3,
        dayPlan: dayLines,
        hotelMode: hmMap[(ws.tripPrefs && ws.tripPrefs.hotelMode) || 'flex'] || '适度',
        budgetTier: bdMap[pf.budgetTier || 'B3'] || '舒适品质',
        companions: `${(ws.companions && ws.companions.mode) || '双人'} ${(ws.companions && ws.companions.count) || 2}人`,
        apiKey: getSavedKey() || undefined
      })
    }).then(r => r.json().catch(() => ({}))).then(j => {
      loading = false;
      if (j && j.ok && j.stayRec) rec = j.stayRec;
      else errMsg = (j && j.msg) || '住宿选址推荐请求失败';
      if (document.body.contains(ov)) render();
    }).catch(e => {
      loading = false; errMsg = `网络异常：${e.message || e}`;
      if (document.body.contains(ov)) render();
    });
  }

  function openTransportRecommendModal({ card, ws, onApplied = null }) {
    const old = document.getElementById('ai-planner-overlay');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'ai-planner-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '360';
    document.body.appendChild(ov);

    const pf = AtlasEngine.getProfileStats().profile || {};
    let loading = true, errMsg = '', rec = null;

    function render() {
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal" style="max-width:560px">
          <div class="pl-head">
            <div>
              <h2 class="serif">✈ 推荐往返大交通 · ${escHtml(card.title)}</h2>
            </div>
            <button type="button" class="pl-close" id="tr-x">×</button>
          </div>
          ${loading ? `<div class="ai-loading-box"><div class="ai-spinner"></div><p class="serif">正在匹配 ${escHtml(pf.originCity || '上海')} → ${escHtml(card.title)} 最优航线/车次方案...</p></div>` : ''}
          ${errMsg ? `<div class="ai-err-box">⚠ ${escHtml(errMsg)}</div>` : ''}
          ${rec && !loading ? `
            <div class="ai-summary-bar" style="margin-top:10px">
              <strong class="serif">✦ 出行建议</strong>
              <p>${escHtml(rec.summary || '')}</p>
            </div>
            <div style="display:flex;flex-direction:column;gap:9px;margin-top:10px">
              ${(rec.options || []).map((o, idx) => `
                <div class="ws-sec-block" style="padding:11px 12px;gap:6px">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                    <strong style="color:#ffe59e;font-size:14px">${escHtml(o.title)}</strong>
                    <span style="font-size:11.5px;color:#9cf5df">${escHtml(o.duration || '')}${o.priceTip ? ` · ${escHtml(o.priceTip)}` : ''}</span>
                  </div>
                  <div style="font-size:12.5px;color:#e6decb;line-height:1.45">${escHtml(o.fillText || '')}</div>
                  ${o.why ? `<div style="font-size:12px;color:#a7b1c2;line-height:1.4">${escHtml(o.why)}</div>` : ''}
                  <div style="display:flex;justify-content:flex-end;margin-top:2px">
                    <button type="button" class="ws-btn-secondary" data-tr-pick="${idx}" style="padding:5px 12px;font-size:12px">✓ 填入此方案</button>
                  </div>
                </div>`).join('')}
            </div>` : ''}
          <div class="modal-footer-bar">
            <button type="button" class="craft-btn back-btn" id="tr-close">← 返回</button>
          </div>
        </div>`;

      const close = () => ov.remove();
      ov._onEscClose = close;
      ov.onclick = e => { if (e.target === ov) close(); };
      ov.querySelector('#tr-x').onclick = close;
      ov.querySelector('#tr-close').onclick = close;
      ov.querySelectorAll('[data-tr-pick]').forEach(btn => {
        btn.onclick = () => {
          const opt = rec && rec.options && rec.options[Number(btn.dataset.trPick)];
          if (!opt) return;
          ws.bookings = ws.bookings || {};
          ws.bookings.transport = String(opt.fillText || opt.title || '').trim();
          if (opt.departTime && /^\d{2}:\d{2}$/.test(opt.departTime) && !ws.departTime) {
            ws.departTime = opt.departTime;
          }
          close();
          if (typeof showToast === 'function') showToast(`已填入大交通：${ws.bookings.transport.slice(0, 22)}`);
          if (onApplied) onApplied(opt);
        };
      });
    }
    render();

    const bdMap = { B2: '经济实用', B3: '舒适品质', B4: '奢华不设限' };
    fetchWithTimeout('/api/ai-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'recommend_transport',
        originCity: pf.originCity || '上海',
        destination: card.title,
        localDest: card.localName || '',
        gateway: card.gateway || '',
        startDate: ws.startDate || '',
        days: ws.days || 3,
        isOverseas: card.regionId !== 'china',
        budgetTier: bdMap[pf.budgetTier || 'B3'] || '舒适品质',
        companions: `${(ws.companions && ws.companions.mode) || '双人'} ${(ws.companions && ws.companions.count) || 2}人`,
        apiKey: getSavedKey() || undefined
      })
    }).then(r => r.json().catch(() => ({}))).then(j => {
      loading = false;
      if (j && j.ok && j.transRec) rec = j.transRec;
      else errMsg = (j && j.msg) || '大交通推荐请求失败';
      if (document.body.contains(ov)) render();
    }).catch(e => {
      loading = false; errMsg = `网络异常：${e.message || e}`;
      if (document.body.contains(ov)) render();
    });
  }

  function compressGuideImage(file, maxSide = 1280) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = () => reject(new Error('读取图片失败'));
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('图片格式无效'));
        img.onload = () => {
          const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.80));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function openGuideImportModal({ card, ws, onAddPlaces = null }) {
    const old = document.getElementById('ai-planner-overlay');
    if (old) old.remove();

    let rawText = '';
    try {
      const pendingClip = sessionStorage.getItem('zhutu_pending_clip') || '';
      if (pendingClip) { rawText = pendingClip; sessionStorage.removeItem('zhutu_pending_clip'); }
    } catch (_) {}
    let images = []; // [{ base64, name }]
    let loading = false;
    let errMsg = '';
    let warnNote = '';
    let modelUsed = '';
    let places = [];

    const ov = document.createElement('div');
    ov.id = 'ai-planner-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '360';
    document.body.appendChild(ov);

    async function runExtract() {
      const txt = rawText.trim();
      if (!txt && !images.length) {
        errMsg = '请先粘贴攻略链接 / 正文，或上传攻略截图';
        render();
        return;
      }
      loading = true; errMsg = ''; warnNote = '';
      render();
      const existingNames = [
        ...(ws.placeDeck || []).map(p => p.name),
        ...(ws.dayItems || []).flatMap(d => d.anchors || [])
      ].filter(Boolean);
      try {
        const resp = await fetchWithTimeout('/api/ai-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'import_guide',
            destination: card.title,
            localDest: card.localName || '',
            gateway: card.gateway || '',
            isOverseas: card.regionId !== 'china',
            centerLat: card.lat,
            centerLng: card.lng,
            geoRadiusDeg: card.geoRadiusDeg || 1.5,
            rawText: txt,
            images: images.map(x => ({ base64: x.base64, mime: 'image/jpeg' })),
            existingNames,
            apiKey: getSavedKey() || undefined
          })
        });
        const j = await resp.json().catch(() => ({}));
        if (!resp.ok || !j.ok || !Array.isArray(j.places)) {
          errMsg = j.msg || `识别失败 (${resp.status})`;
        } else {
          modelUsed = j.model || 'gemini-flash';
          if (j.urlStatus === 'blocked') {
            warnNote = '该链接存在平台登录墙，当前已基于粘贴文字/截图识别；若地点不全，可复制正文或补传截图。';
          }
          places = j.places.filter(p => p && p.name).map(p => {
            const isRem = !!p.isRemote || /远郊|跳岛|跨市|出海|全日/.test(`${p.cat || ''} ${p.duration || ''} ${p.remoteTip || ''}`);
            return {
              id: 'gi_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
              name: String(p.name).trim(),
              localName: String(p.localName || '').trim(),
              area: String(p.area || '').trim(),
              mapQuery: String(p.mapQuery || `${card.title} ${p.name}`).trim(),
              lat: p.lat != null && Number.isFinite(Number(p.lat)) ? Number(p.lat) : null,
              lng: p.lng != null && Number.isFinite(Number(p.lng)) ? Number(p.lng) : null,
              coordSys: p.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
              geoSrc: String(p.geoSrc || 'ai_approx'),
              duration: String(p.duration || '').trim(),
              cat: String(p.cat || '攻略地点').trim(),
              stamina: inferStamina({ ...p, isRemote: isRem }),
              isRemote: isRem,
              remoteTip: String(p.remoteTip || (isRem ? '涉及远郊/跨市，单日建议仅排 1 个' : '')).trim(),
              bookTip: String(p.bookTip || '').trim(),
              _picked: true
            };
          });
          if (!places.length) {
            errMsg = j.urlStatus === 'blocked'
              ? '该链接受登录墙限制未能读出地点，请复制笔记正文或上传 1–3 张攻略截图重试。'
              : '未提取到明确可定位的地点，请检查粘贴内容或补充截图。';
          }
        }
      } catch (e) {
        errMsg = `网络异常：${e.message || e}`;
      }
      loading = false;
      if (document.body.contains(ov)) render();
    }

    function render() {
      const pickedCnt = places.filter(p => p._picked).length;
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal ai-plan-modal" style="max-width:680px">
          <div class="pl-head">
            <div>
              <h2 class="serif">📥 手动导入 · ${escHtml(card.title)}</h2>
            </div>
            <button type="button" class="pl-close" id="gi-x">×</button>
          </div>

          <div class="ai-pref-box">
            <textarea id="gi-text" rows="5" class="arc-input" placeholder="输入想去的地点、粘贴小红书口令 / 攻略链接或游记文字，AI 自动提取地点与坐标...">${escHtml(rawText)}</textarea>
            <div class="gi-bar">
              <input type="file" id="gi-file" accept="image/*" multiple hidden/>
              <button type="button" class="ws-btn-gold-outline" id="gi-add-img" style="padding:7px 13px;font-size:13px" ${images.length >= 3 || loading ? 'disabled' : ''}>📷 传截图 (${images.length}/3)</button>
              <button type="button" class="mini-btn" id="gi-paste-clip" style="padding:7px 11px;font-size:12.5px" ${loading ? 'disabled' : ''}>📋 粘贴剪贴板</button>
              <button type="button" class="craft-btn craft-gold" id="gi-run" style="margin-left:auto;padding:8px 18px;min-height:40px;font-size:13.5px" ${loading ? 'disabled' : ''}>
                ${loading ? '✦ 识别提取中...' : (places.length ? '↻ 重新提取' : '✦ AI 自动提取')}
              </button>
            </div>
            ${images.length ? `
              <div class="gi-thumbs">
                ${images.map((im, i) => `
                  <div class="gi-thumb">
                    <img src="${im.base64}" alt="导入图片"/>
                    <button type="button" data-gi-del="${i}" title="移除">×</button>
                  </div>`).join('')}
              </div>` : ''}
          </div>

          ${warnNote ? `<div class="ws-remote-alert" style="margin:8px 0 0">${escHtml(warnNote)}</div>` : ''}
          ${errMsg ? `<div class="ai-err-box">⚠ ${escHtml(errMsg)}</div>` : ''}
          ${loading ? `<div class="ai-loading-box"><div class="ai-spinner"></div><p class="serif">正在提取地点、片区与坐标...</p></div>` : ''}

          ${places.length && !loading ? `
            <div class="ai-result-wrap">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-size:12px;color:#9cf5df">
                <span>✦ 提取到 ${places.length} 处真实地点 · ${escHtml(modelUsed)}</span>
                <button type="button" class="mini-btn" id="gi-toggle-all" style="font-size:11px;padding:3px 9px">${pickedCnt === places.length ? '取消全选' : '全选'}</button>
              </div>
              <div class="ai-cand-grid">
                ${places.map((p, idx) => `
                  <div class="ai-cand-card ${p._picked ? 'is-picked' : ''}" data-gi-toggle="${idx}">
                    <div class="ai-cand-top">
                      <span class="ai-cand-time">${escHtml(p.cat)} · ⚡${p.stamina}${p.duration ? ` · ${escHtml(p.duration)}` : ''}</span>
                      <span class="ai-cand-chk">${p._picked ? '✓ 已选' : '＋ 选入'}</span>
                    </div>
                    <div class="ai-cand-title">${escHtml(p.name)}</div>
                    ${p.localName ? `<div style="font-size:11px;color:#7dd3fc">${escHtml(p.localName)}</div>` : ''}
                    ${p.area ? `<div class="ai-cand-area">📍 ${escHtml(p.area)}</div>` : ''}
                    ${p.isRemote ? `<div style="font-size:11px;color:#fda4af;background:rgba(244,63,94,0.14);border:1px solid rgba(244,63,94,0.34);padding:2px 6px;border-radius:5px">⚠ 远郊：${escHtml(p.remoteTip || '单日建议仅排 1 个')}</div>` : ''}
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:auto;padding-top:4px">
                      <span style="font-size:11px;color:#bfb4a0">${p.lat != null && p.lng != null ? '✓ 已含坐标' : '地图自动定位'}</span>
                      <a class="ws-ms-link" href="${buildMapSearchUrl(card, p.mapQuery)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">📍 核实</a>
                    </div>
                  </div>`).join('')}
              </div>
            </div>` : ''}

          <div class="modal-footer-bar">
            <button type="button" class="craft-btn back-btn" id="gi-close">← 返回</button>
            ${places.length && !loading ? `
              <button type="button" class="craft-btn craft-gold" id="gi-apply" style="padding:10px 20px;min-height:44px;font-size:14.5px">
                ✦ 装入地点池并在地图查看（${pickedCnt}处）
              </button>` : ''}
          </div>
        </div>`;

      const close = () => ov.remove();
      ov._onEscClose = close;
      ov.onclick = e => { if (e.target === ov) close(); };
      ov.querySelector('#gi-x').onclick = close;
      ov.querySelector('#gi-close').onclick = close;
      const ta = ov.querySelector('#gi-text');
      if (ta) {
        ta.oninput = e => { rawText = e.target.value; };
        ta.onpaste = async e => {
          const items = Array.from((e.clipboardData && e.clipboardData.items) || []);
          const imgItems = items.filter(it => it.type && it.type.startsWith('image/')).slice(0, Math.max(0, 3 - images.length));
          if (!imgItems.length) return;
          e.preventDefault();
          for (const it of imgItems) {
            const f = it.getAsFile();
            if (!f) continue;
            try { images.push({ base64: await compressGuideImage(f, 1280), name: 'clip.jpg' }); } catch (_) {}
          }
          render();
        };
      }
      const pasteBtn = ov.querySelector('#gi-paste-clip');
      if (pasteBtn) pasteBtn.onclick = async () => {
        try {
          const t = await navigator.clipboard.readText();
          if (t && t.trim()) { rawText = t.trim(); render(); }
          else if (typeof showToast === 'function') showToast('剪贴板为空');
        } catch (_) {
          if (typeof showToast === 'function') showToast('请直接在输入框长按粘贴或按 Ctrl+V');
        }
      };
      const fileInp = ov.querySelector('#gi-file');
      const addImgBtn = ov.querySelector('#gi-add-img');
      if (addImgBtn && fileInp) {
        addImgBtn.onclick = () => fileInp.click();
        fileInp.onchange = async () => {
          const pickedFiles = Array.from(fileInp.files || []).slice(0, Math.max(0, 3 - images.length));
          for (const f of pickedFiles) {
            try {
              const b64 = await compressGuideImage(f, 1280);
              images.push({ base64: b64, name: f.name || 'img' });
            } catch (_) {}
          }
          render();
        };
      }
      ov.querySelectorAll('[data-gi-del]').forEach(btn => {
        btn.onclick = () => { images.splice(Number(btn.dataset.giDel), 1); render(); };
      });
      const runBtn = ov.querySelector('#gi-run');
      if (runBtn) runBtn.onclick = runExtract;
      const tgAll = ov.querySelector('#gi-toggle-all');
      if (tgAll) tgAll.onclick = () => {
        const allOn = places.every(p => p._picked);
        places.forEach(p => { p._picked = !allOn; });
        render();
      };
      ov.querySelectorAll('[data-gi-toggle]').forEach(el => {
        el.onclick = () => {
          const idx = Number(el.dataset.giToggle);
          places[idx]._picked = !places[idx]._picked;
          el.classList.toggle('is-picked', places[idx]._picked);
          const chk = el.querySelector('.ai-cand-chk');
          if (chk) chk.textContent = places[idx]._picked ? '✓ 已选' : '＋ 选入';
          const cnt = places.filter(p => p._picked).length;
          const ap = ov.querySelector('#gi-apply');
          if (ap) ap.textContent = `✦ 装入地点池并在地图查看（${cnt}处）`;
        };
      });
      const apBtn = ov.querySelector('#gi-apply');
      if (apBtn) apBtn.onclick = () => {
        const chosen = places.filter(p => p._picked).map(({ _picked, ...rest }) => rest);
        if (!chosen.length) return showToast('请至少保留 1 处地点');
        close();
        if (onAddPlaces) onAddPlaces(chosen, null);
      };
    }

    render();
  }

  async function fetchStayCandidates({ card, ws }) {
    const pf = AtlasEngine.getProfileStats().profile || {};
    const curIsJ = (pf.planStyle || 'P') === 'J';
    const dayLines = Array.from({ length: ws.days || 3 }, (_, i) => {
      const d = i + 1;
      const items = curIsJ
        ? (ws.jSchedule || []).filter(x => Number(x.day) === d).map(x => x.title).filter(Boolean)
        : (((ws.dayItems || []).find(x => Number(x.day) === d) || {}).anchors || []).filter(Boolean);
      return `Day ${d}: ${items.length ? items.join(' → ') : '待定'}`;
    }).join('\n');
    const hmMap = { single: '全程住一家', flex: '可换1-2次酒店', loop: '接受跨城多地换宿' };
    const bdMap = { B2: '经济实用', B3: '舒适品质', B4: '奢华不设限' };
    const resp = await fetchWithTimeout('/api/ai-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'recommend_stay',
        destination: card.title,
        localDest: card.localName || '',
        gateway: card.gateway || '',
        isOverseas: card.regionId !== 'china',
        days: ws.days || 3,
        dayPlan: dayLines,
        hotelMode: hmMap[(ws.tripPrefs && ws.tripPrefs.hotelMode) || 'flex'] || '适度',
        budgetTier: bdMap[pf.budgetTier || 'B3'] || '舒适品质',
        companions: `${(ws.companions && ws.companions.mode) || '双人'} ${(ws.companions && ws.companions.count) || 2}人`,
        apiKey: getSavedKey() || undefined
      })
    }, 35000);
    const j = await resp.json().catch(() => ({}));
    if (!resp.ok || !j.ok || !j.stayRec) throw new Error((j && j.msg) || '住宿选址推荐请求失败');
    return j.stayRec;
  }

  async function fetchSmartChecklist({ card, ws, weather = null }) {
    const pf = AtlasEngine.getProfileStats().profile || {};
    const curIsJ = (pf.planStyle || 'P') === 'J';
    const dayLines = Array.from({ length: ws.days || 3 }, (_, i) => {
      const d = i + 1;
      const items = curIsJ
        ? (ws.jSchedule || []).filter(x => Number(x.day) === d).map(x => x.title).filter(Boolean)
        : (((ws.dayItems || []).find(x => Number(x.day) === d) || {}).anchors || []).filter(Boolean);
      return `Day ${d}: ${items.length ? items.join(' → ') : '自由活动'}`;
    }).join('\n');
    const dayHotelsTxt = Object.entries(ws.dayHotels || {})
      .filter(([, v]) => String(v || '').trim())
      .map(([k, v]) => `D${k}:${v}`).join('；');
    const wxSum = (weather && Array.isArray(weather.days) && weather.days.length)
      ? weather.days.map(x => `D${x.day} ${x.tMin}~${x.tMax}° ${x.text}`).join('，')
      : '';
    const resp = await fetchWithTimeout('/api/ai-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'generate_checklist',
        destination: card.title,
        localDest: card.localName || '',
        isOverseas: card.regionId !== 'china',
        startDate: ws.startDate || '',
        days: ws.days || 3,
        companions: `${(ws.companions && ws.companions.mode) || '双人'} ${(ws.companions && ws.companions.count) || 2}人`,
        transport: (ws.bookings && ws.bookings.transport) || '',
        hotel: (ws.bookings && ws.bookings.hotel) || '',
        dayHotels: dayHotelsTxt,
        weatherSummary: wxSum,
        dayPlan: dayLines,
        apiKey: getSavedKey() || undefined
      })
    }, 35000);
    const j = await resp.json().catch(() => ({}));
    if (!resp.ok || !j.ok || !j.checklist) throw new Error((j && j.msg) || '智能清单生成失败');
    return j.checklist;
  }

  /* ==================== 敲定行程后：AI 景区打车/导航具体入口精修弹窗（支持增量精修，未改动地点绝不重复生成） ==================== */
  function openEntryRefineModal({ card, ws, incremental = false, onApplied = null, onSkip = null, confirmLabel = '✓ 确认应用并继续' }) {
    const old = document.getElementById('ai-entry-refine-overlay');
    if (old) old.remove();

    const RM = (typeof RouteMap !== 'undefined') ? RouteMap : null;
    const isOv = card.regionId !== 'china';
    const pf = AtlasEngine.getProfileStats().profile || {};
    const curIsJ = (pf.planStyle || 'P') === 'J';
    const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
    const seen = new Set();
    const stops = [];
    const SKIP_RE = /^(躺平|休息|放空|随机应变|留白|自由活动|自由漫步|周边街区\s*Citywalk|本地夜市\s*\/\s*深夜食堂)/i;

    for (let d = 1; d <= (ws.days || 1); d++) {
      const rawList = curIsJ
        ? (ws.jSchedule || []).filter(x => Number(x.day) === d).map(x => x.title)
        : (((ws.dayItems || []).find(x => Number(x.day) === d) || {}).anchors || []);
      rawList.forEach(raw => {
        const cl = RM && RM.cleanPlaceName ? (RM.cleanPlaceName(raw) || String(raw || '').trim()) : String(raw || '').trim();
        if (!cl || SKIP_RE.test(cl) || seen.has(cl)) return;
        seen.add(cl);
        const dm = deck.find(p => p && (p.name === cl || String(raw || '').includes(p.name))) || null;
        stops.push({ name: cl, localName: (dm && dm.localName) || '', day: d, isRemote: Boolean(dm && dm.isRemote) });
      });
    }

    if (!stops.length) {
      if (onSkip) onSkip();
      return;
    }

    const prevMap = (ws.navEntries && typeof ws.navEntries === 'object') ? ws.navEntries : {};
    const checkedMap = (ws.navEntryChecked && typeof ws.navEntryChecked === 'object') ? ws.navEntryChecked : {};
    // 兼容历史已精修过但尚未记录 navEntryChecked 的旧存档：自动将已有旧地点迁移记入 navEntryChecked，后续再新增地点即可精准增量识别
    const legacyRefined = Boolean(ws.entriesRefinedAt && !Object.keys(checkedMap).length);
    if (legacyRefined) {
      ws.navEntryChecked = ws.navEntryChecked || {};
      stops.forEach(s => { ws.navEntryChecked[s.name] = true; });
    }
    const isAlreadyChecked = nm => Boolean((ws.navEntryChecked && ws.navEntryChecked[nm]) || prevMap[nm]);
    const pendingStops = stops.filter(s => !isAlreadyChecked(s.name));
    const preservedCnt = stops.length - pendingStops.length;

    // 增量模式（如修改日期/顺序后再次敲定）：若所有地点均已检视过且无新增地点，直接秒过不重复弹窗、不重复调 AI
    if (incremental && !pendingStops.length) {
      if (onSkip) onSkip();
      return;
    }

    const buildCachedRows = list => list.map(s => {
      const prev = prevMap[s.name];
      if (prev) {
        return {
          name: s.name,
          needsRefine: true,
          entryQuery: String(prev.entryQuery || s.name).trim(),
          entryLocalName: String(prev.entryLocalName || '').trim(),
          tip: String(prev.tip || '').trim(),
          lat: prev.lat != null && Number.isFinite(Number(prev.lat)) ? Number(prev.lat) : null,
          lng: prev.lng != null && Number.isFinite(Number(prev.lng)) ? Number(prev.lng) : null,
          coordSys: prev.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
          geoSrc: String(prev.src || ''),
          _checked: true,
          _edited: false,
          _cached: true
        };
      }
      return {
        name: s.name,
        needsRefine: false,
        entryQuery: s.name,
        entryLocalName: '',
        tip: '',
        lat: null,
        lng: null,
        coordSys: 'wgs84',
        geoSrc: '',
        _checked: false,
        _edited: false,
        _cached: true
      };
    });

    const ov = document.createElement('div');
    ov.id = 'ai-entry-refine-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '375';
    document.body.appendChild(ov);

    let loading = pendingStops.length > 0;
    let errMsg = '';
    let rows = pendingStops.length ? [] : buildCachedRows(stops);
    let hasAmap = false;
    let curTargetCnt = pendingStops.length || stops.length;

    function render() {
      const needRows = rows.filter(r => r.needsRefine);
      const keepRows = rows.filter(r => !r.needsRefine);
      const checkedCnt = needRows.filter(r => r._checked).length;

      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal ai-plan-modal" style="max-width:680px">
          <div class="pl-head">
            <div>
              <h2 class="serif">🚪 景区打车与导航入口精修 · ${escHtml(card.title)}</h2>
              <p style="font-size:12px;color:#bfb4a0;margin:4px 0 0">识别大型景区并锁定具体入园/游客中心落客点，避免导航把车开到景区正中央</p>
            </div>
            <button type="button" class="pl-close" id="er-x">×</button>
          </div>

          ${loading ? `
            <div class="ai-loading-box" style="padding:32px 12px">
              <div class="ai-spinner"></div>
              <p class="serif">${preservedCnt > 0 && curTargetCnt < stops.length ? `仅针对新增的 ${curTargetCnt} 处地点核验入口（保留 ${preservedCnt} 处已精修旧地点）…` : `正在检视 ${curTargetCnt} 处日程地点并核验具体入口落客点…`}</p>
            </div>` : ''}

          ${errMsg && !loading ? `
            <div class="ai-err-box">⚠ ${escHtml(errMsg)}</div>` : ''}

          ${!loading && !errMsg ? `
            <div class="ai-result-wrap" style="max-height:54vh;overflow-y:auto;padding-right:2px">
              ${needRows.length ? `
                <div style="font-size:12px;color:#9cf5df;margin-bottom:8px">✦ 识别出 ${needRows.length} 处建议锁定具体入口的景区${hasAmap ? ' · 已联动高德真实 POI 校核' : ''}（景点标题保持原名，仅升级打车与导航定位）</div>
                <div style="display:flex;flex-direction:column;gap:8px">
                  ${needRows.map(r => {
                    const idx = rows.indexOf(r);
                    const badge = r.geoSrc === 'amap'
                      ? `<span style="font-size:10.5px;padding:1px 6px;border-radius:4px;background:rgba(34,197,94,.18);color:#86efac;border:1px solid rgba(34,197,94,.38)">✓ 高德入口坐标</span>`
                      : (r.geoSrc === 'osm' || r.geoSrc === 'wiki'
                        ? `<span style="font-size:10.5px;padding:1px 6px;border-radius:4px;background:rgba(56,189,248,.16);color:#7dd3fc;border:1px solid rgba(56,189,248,.35)">✓ 地图核验</span>`
                        : `<span style="font-size:10.5px;padding:1px 6px;border-radius:4px;background:rgba(245,158,11,.15);color:#fde68a;border:1px solid rgba(245,158,11,.32)">关键词精修</span>`);
                    return `
                      <div style="padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid ${r._checked ? 'rgba(94,234,212,.38)' : 'rgba(255,255,255,.1)'}">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                          <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;color:#fff7e6;font-size:13.5px">
                            <input type="checkbox" data-er-chk="${idx}" ${r._checked ? 'checked' : ''}/>
                            <span>${escHtml(r.name)}</span>
                          </label>
                          ${badge}
                          ${r.tip ? `<span style="font-size:11.5px;color:#cbd5e1;margin-left:auto">${escHtml(r.tip)}</span>` : ''}
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                          <span style="font-size:11.5px;color:#7ef2d6;white-space:nowrap">🚪 打车/导航定位：</span>
                          <input type="text" class="arc-input" data-er-q="${idx}" value="${escHtml(r.entryQuery)}" style="flex:1;min-width:170px;padding:5px 9px;font-size:12.5px"/>
                          ${isOv ? `<input type="text" class="arc-input" data-er-loc="${idx}" value="${escHtml(r.entryLocalName)}" placeholder="外语入口原名（Google/Uber）" style="flex:1;min-width:180px;padding:5px 9px;font-size:12px"/>` : ''}
                        </div>
                      </div>`;
                  }).join('')}
                </div>` : `
                <div style="padding:18px 12px;text-align:center;color:#9cf5df;font-size:13px">✓ 本次日程均为精准单体地点，无需额外调整入口</div>`}

              ${keepRows.length ? `
                <details style="margin-top:12px;font-size:12px;color:#a89f8e">
                  <summary style="cursor:pointer;padding:4px 0">▸ 其余 ${keepRows.length} 处单体地点（餐厅/街区/场馆）无需精修，直达原地址</summary>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
                    ${keepRows.map(r => `<span style="padding:2px 8px;border-radius:6px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)">${escHtml(r.name)}</span>`).join('')}
                  </div>
                </details>` : ''}
            </div>` : ''}

          <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08)">
            <button type="button" class="ws-btn-ghost" id="er-skip">${errMsg ? '跳过并继续' : '暂不精修，直接继续'}</button>
            ${!loading && !errMsg ? `
              <button type="button" class="ws-btn-secondary" id="er-retry">↻ 重新分析</button>
              <button type="button" class="craft-btn craft-gold" id="er-apply" style="padding:8px 18px;min-height:40px;font-size:13.5px">
                ${checkedCnt ? `${confirmLabel}（${checkedCnt}处）` : confirmLabel}
              </button>` : ''}
          </div>
        </div>`;

      ov.querySelector('#er-x').onclick = () => { ov.remove(); if (onSkip) onSkip(); };
      ov.querySelector('#er-skip').onclick = () => { ov.remove(); if (onSkip) onSkip(); };
      const retryBtn = ov.querySelector('#er-retry');
      if (retryBtn) retryBtn.onclick = () => runRefine(true);

      ov.querySelectorAll('[data-er-chk]').forEach(el => {
        el.onchange = () => {
          const i = Number(el.dataset.erChk);
          if (rows[i]) { rows[i]._checked = el.checked; render(); }
        };
      });
      ov.querySelectorAll('[data-er-q]').forEach(el => {
        el.oninput = () => {
          const i = Number(el.dataset.erQ);
          if (rows[i]) {
            rows[i].entryQuery = el.value;
            rows[i]._edited = true;
          }
        };
      });
      ov.querySelectorAll('[data-er-loc]').forEach(el => {
        el.oninput = () => {
          const i = Number(el.dataset.erLoc);
          if (rows[i]) {
            rows[i].entryLocalName = el.value;
            rows[i]._edited = true;
          }
        };
      });

      const applyBtn = ov.querySelector('#er-apply');
      if (applyBtn) {
        applyBtn.onclick = () => {
          if (!ws.navEntries || typeof ws.navEntries !== 'object') ws.navEntries = {};
          if (!ws.navEntryChecked || typeof ws.navEntryChecked !== 'object') ws.navEntryChecked = {};
          if (!ws.geoCache || typeof ws.geoCache !== 'object') ws.geoCache = {};
          let applied = 0;
          rows.forEach(r => {
            const cl = RM && RM.cleanPlaceName ? (RM.cleanPlaceName(r.name) || r.name) : r.name;
            if (cl) ws.navEntryChecked[cl] = true;
            if (!r.needsRefine) return;
            if (!r._checked) {
              delete ws.navEntries[cl];
              return;
            }
            const q = String(r.entryQuery || '').trim();
            const loc = String(r.entryLocalName || '').trim();
            if (!q && !loc) return;
            const keepCoord = !r._edited && r.lat != null && r.lng != null;
            ws.navEntries[cl] = {
              entryQuery: q || r.name,
              entryLocalName: loc,
              tip: r.tip || '',
              lat: keepCoord ? Number(r.lat) : null,
              lng: keepCoord ? Number(r.lng) : null,
              coordSys: r.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
              src: keepCoord ? String(r.geoSrc || 'amap') : 'user_entry',
              updatedAt: Date.now()
            };
            if (keepCoord && (!ws.geoCache[cl] || ws.geoCache[cl].src !== 'manual')) {
              ws.geoCache[cl] = {
                ...(ws.geoCache[cl] || {}),
                lat: Number(r.lat),
                lng: Number(r.lng),
                localName: loc || (ws.geoCache[cl] && ws.geoCache[cl].localName) || '',
                coordSys: r.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
                src: String(r.geoSrc || 'amap'),
                gisChecked: true,
                localChecked: Boolean(loc)
              };
            }
            applied++;
          });
          ws.entriesRefinedAt = Date.now();
          ov.remove();
          if (onApplied) onApplied(applied);
        };
      }
    }

    async function runRefine(forceAll = false) {
      const targetStops = (forceAll || !pendingStops.length) ? stops : pendingStops;
      curTargetCnt = targetStops.length;
      loading = true;
      errMsg = '';
      render();
      try {
        const resp = await fetchWithTimeout('/api/ai-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'refine_entries',
            destination: card.title,
            localDest: card.localName || '',
            isOverseas: isOv,
            centerLat: card.lat,
            centerLng: card.lng,
            geoRadiusDeg: card.geoRadiusDeg || 1.5,
            hotel: (ws.bookings && ws.bookings.hotel) || '',
            stops: targetStops,
            apiKey: getSavedKey() || undefined
          })
        }, 38000);
        const j = await resp.json().catch(() => ({}));
        if (!resp.ok || !j.ok || !Array.isArray(j.entries)) {
          errMsg = j.msg || `入口分析请求失败 (${resp.status})`;
        } else {
          hasAmap = Boolean(j.hasAmap);
          const freshRows = j.entries.map(e => {
            const cl = RM && RM.cleanPlaceName ? (RM.cleanPlaceName(e.name) || e.name) : e.name;
            const prev = prevMap[cl];
            return {
              name: String(e.name || '').trim(),
              needsRefine: Boolean(e.needsRefine),
              entryQuery: (prev && prev.entryQuery) || String(e.entryQuery || e.name || '').trim(),
              entryLocalName: (prev && prev.entryLocalName) || String(e.entryLocalName || '').trim(),
              tip: String(e.tip || '').trim(),
              lat: e.lat != null && Number.isFinite(Number(e.lat)) ? Number(e.lat) : null,
              lng: e.lng != null && Number.isFinite(Number(e.lng)) ? Number(e.lng) : null,
              coordSys: e.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
              geoSrc: String(e.geoSrc || ''),
              _checked: Boolean(e.needsRefine),
              _edited: false
            };
          });
          if (!forceAll && preservedCnt > 0 && !incremental) {
            const freshSet = new Set(freshRows.map(x => x.name));
            const keptOld = buildCachedRows(stops.filter(s => !freshSet.has(s.name)));
            rows = [...freshRows, ...keptOld];
          } else {
            rows = freshRows;
          }
        }
      } catch (e) {
        errMsg = `网络异常：${e.message || e}`;
      }
      loading = false;
      if (document.body.contains(ov)) render();
    }

    ov.onclick = e => { if (e.target === ov && !loading) { ov.remove(); if (onSkip) onSkip(); } };
    if (pendingStops.length > 0) runRefine(false);
    else render();
  }

  async function fetchSemanticPool({ query, month, originCity = '上海', cards = [] }) {
    const compact = (cards || []).map(c => ({
      id: c.id,
      t: c.title,
      tier: c.tier,
      reg: c.regionId || 'china',
      lat: Number(c.lat || 0).toFixed(1),
      h: c.travelHours || 3,
      d: c.minDays || 2,
      sea: c.bestSeason || '',
      r: Array.isArray(c.runes) ? c.runes.map(x => `${x.label}(${x.monthsText || ''})`).join('/') : '',
      sub: `${c.subtitle || ''} ${(c.highlight || '').slice(0, 36)}`.trim()
    }));
    const resp = await fetchWithTimeout('/api/ai-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'semantic_pool',
        query,
        month,
        originCity,
        cards: compact,
        apiKey: getSavedKey() || undefined
      })
    }, 32000);
    const j = await resp.json().catch(() => ({}));
    if (!resp.ok || !j.ok || !Array.isArray(j.picks)) {
      throw new Error((j && j.msg) || `定制池筛选失败 (${resp.status})`);
    }
    return j;
  }

  async function fetchRouteExpedition({ card, ws, routeStyle = 'scenic', spanDays = 0, userNote = '' }) {
    const resp = await fetchWithTimeout('/api/ai-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'route_expedition',
        destination: card.title,
        localDest: card.localName || '',
        isOverseas: card.regionId !== 'china',
        centerLat: card.lat,
        centerLng: card.lng,
        geoRadiusDeg: card.geoRadiusDeg || 2.5,
        routeStyle,
        spanDays: Number(spanDays) >= 2 ? Math.min(14, Number(spanDays)) : 0,
        tripDays: Number(ws && ws.days) || 0,
        userNote,
        apiKey: getSavedKey() || undefined
      })
    }, 36000);
    const j = await resp.json().catch(() => ({}));
    if (!resp.ok || !j.ok || !Array.isArray(j.routes)) {
      throw new Error((j && j.msg) || `专题路线生成失败 (${resp.status})`);
    }
    return j;
  }

  return { openModal, openBookingParserModal, openPlaceDeckModal, openStayRecommendModal, openTransportRecommendModal, openGuideImportModal, openEntryRefineModal, fetchStayCandidates, fetchSmartChecklist, fetchSemanticPool, fetchRouteExpedition, buildMapSearchUrl };
})();
