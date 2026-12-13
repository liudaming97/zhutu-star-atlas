/* 《铸途星图》内置向导器灵「玑衡」（悬浮鎏金浑天星仪 · 非打扰式上下文气泡 · 玩法诊断 · AI 轻聊） */
const StarCompanion = (() => {
  const SILENT_KEY = 'zhutu_companion_silent_v1';
  const SEEN_TIPS_KEY = 'zhutu_companion_tips_v1';
  const POS_KEY = 'zhutu_companion_pos_v1';
  let bubbleTimer = null;
  let chatHistory = [];

  function isSilent() {
    try { return localStorage.getItem(SILENT_KEY) === '1'; } catch (_) { return false; }
  }
  function setSilent(flag) {
    try { localStorage.setItem(SILENT_KEY, flag ? '1' : '0'); } catch (_) {}
  }
  function getSeenTips() {
    try { return new Set(JSON.parse(localStorage.getItem(SEEN_TIPS_KEY) || '[]')); } catch (_) { return new Set(); }
  }
  function markTipSeen(id) {
    try {
      const s = getSeenTips();
      s.add(id);
      localStorage.setItem(SEEN_TIPS_KEY, JSON.stringify([...s].slice(-40)));
    } catch (_) {}
  }

  function orbSVG(size = 44) {
    return `
      <svg class="comp-svg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
        <defs>
          <radialGradient id="compCore" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="40%" stop-color="#8ff7de"/>
            <stop offset="100%" stop-color="#196b64"/>
          </radialGradient>
          <linearGradient id="compGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff0bc"/>
            <stop offset="50%" stop-color="#d89e3c"/>
            <stop offset="100%" stop-color="#7c4e12"/>
          </linearGradient>
        </defs>
        <g class="comp-ring-outer">
          <circle cx="32" cy="32" r="27" fill="none" stroke="url(#compGold)" stroke-width="2" stroke-dasharray="18 5 6 5"/>
          <circle cx="32" cy="5" r="2.2" fill="#ffe79e"/>
          <circle cx="32" cy="59" r="2.2" fill="#ffe79e"/>
        </g>
        <g class="comp-ring-inner">
          <ellipse cx="32" cy="32" rx="20" ry="11" fill="none" stroke="url(#compGold)" stroke-width="1.5" transform="rotate(-28 32 32)"/>
          <ellipse cx="32" cy="32" rx="20" ry="11" fill="none" stroke="rgba(248,220,140,.58)" stroke-width="1.2" transform="rotate(34 32 32)"/>
        </g>
        <polygon class="comp-core-gem" points="32,19 41,32 32,45 23,32" fill="url(#compCore)" stroke="#fff4ce" stroke-width="1.2"/>
        <circle cx="32" cy="32" r="3" fill="#ffffff" opacity="0.9"/>
      </svg>`;
  }

  function hasBlockingOverlay() {
    return !!(
      document.getElementById('cast-workspace-overlay') ||
      document.getElementById('app-modal-overlay') ||
      document.getElementById('ai-planner-overlay') ||
      document.getElementById('invite-poster-overlay') ||
      document.getElementById('ontrip-today-overlay') ||
      document.getElementById('tutorial-sandbox-overlay')
    );
  }

  function syncVisibility() {
    const host = document.getElementById('companion-host');
    if (!host) return;
    host.classList.toggle('is-hidden', hasBlockingOverlay());
    host.classList.toggle('is-silent', isSilent());
  }

  function mount() {
    if (document.getElementById('companion-host')) {
      syncVisibility();
      return;
    }
    const host = document.createElement('div');
    host.id = 'companion-host';
    host.className = 'companion-host';
    host.innerHTML = `
      <div class="comp-bubble" id="comp-bubble" hidden>
        <div class="comp-bubble-hd">
          <span class="serif">✦ 玑衡 · 星仪器灵</span>
          <button type="button" class="comp-bubble-x" id="comp-bx" title="收起">×</button>
        </div>
        <div class="comp-bubble-txt" id="comp-btxt"></div>
        <div class="comp-bubble-acts" id="comp-bacts"></div>
      </div>
      <button type="button" class="comp-orb-btn" id="comp-orb" title="召唤向导器灵「玑衡」（玩法建议 / 新手教程 / 灵感问答）">
        ${orbSVG(46)}
        <span class="comp-orb-dot" id="comp-dot" hidden></span>
      </button>`;
    document.body.appendChild(host);

    if (!document.getElementById('comp-dock-style')) {
      const st = document.createElement('style');
      st.id = 'comp-dock-style';
      st.textContent = `
        .companion-host.is-dragging { transition: none !important; }
        .companion-host.is-docked-right { transform: translateX(52%); opacity: 0.62; }
        .companion-host.is-docked-left { transform: translateX(-52%); opacity: 0.62; }
        .companion-host.is-docked-right:hover, .companion-host.is-docked-left:hover { opacity: 0.96; }
        .companion-host .comp-orb-btn { touch-action: none; cursor: grab; }
        .companion-host.is-dragging .comp-orb-btn { cursor: grabbing; }
      `;
      document.head.appendChild(st);
    }

    const orbBtn = host.querySelector('#comp-orb');
    const applySavedPos = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
        if (saved && Number.isFinite(saved.top)) {
          const top = Math.max(64, Math.min(window.innerHeight - 80, saved.top));
          host.style.top = `${top}px`;
          host.style.bottom = 'auto';
          if (saved.side === 'left') { host.style.left = '10px'; host.style.right = 'auto'; }
          else { host.style.right = '10px'; host.style.left = 'auto'; }
          host.classList.toggle('is-docked-left', saved.side === 'left' && !!saved.docked);
          host.classList.toggle('is-docked-right', saved.side !== 'left' && !!saved.docked);
        }
      } catch (_) {}
    };
    applySavedPos();

    let dragging = false, moved = false, startX = 0, startY = 0, baseL = 0, baseT = 0;
    orbBtn.addEventListener('pointerdown', e => {
      if (e.button && e.button !== 0) return;
      dragging = true; moved = false;
      startX = e.clientX; startY = e.clientY;
      const rc = host.getBoundingClientRect();
      baseL = rc.left; baseT = rc.top;
      orbBtn.setPointerCapture(e.pointerId);
    });
    orbBtn.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) {
        moved = true;
        hideBubble();
        host.classList.add('is-dragging');
        host.classList.remove('is-docked-left', 'is-docked-right');
      }
      const nx = Math.max(4, Math.min(window.innerWidth - 58, baseL + dx));
      const ny = Math.max(58, Math.min(window.innerHeight - 68, baseT + dy));
      host.style.left = `${nx}px`; host.style.right = 'auto';
      host.style.top = `${ny}px`; host.style.bottom = 'auto';
    });
    const finishDrag = () => {
      if (!dragging) return;
      dragging = false;
      host.classList.remove('is-dragging');
      if (!moved) return;
      const rc = host.getBoundingClientRect();
      const side = (rc.left + rc.width / 2) < window.innerWidth / 2 ? 'left' : 'right';
      const docked = (side === 'left' && rc.left <= 34) || (side === 'right' && (window.innerWidth - rc.right) <= 34);
      const top = Math.max(64, Math.min(window.innerHeight - 76, rc.top));
      host.style.top = `${top}px`; host.style.bottom = 'auto';
      if (side === 'left') { host.style.left = '10px'; host.style.right = 'auto'; }
      else { host.style.right = '10px'; host.style.left = 'auto'; }
      host.classList.toggle('is-docked-left', side === 'left' && docked);
      host.classList.toggle('is-docked-right', side === 'right' && docked);
      try { localStorage.setItem(POS_KEY, JSON.stringify({ side, top, docked })); } catch (_) {}
    };
    orbBtn.addEventListener('pointerup', finishDrag);
    orbBtn.addEventListener('pointercancel', finishDrag);

    host.querySelector('#comp-bx').onclick = e => {
      e.stopPropagation();
      hideBubble();
    };
    orbBtn.onclick = () => {
      if (moved) { moved = false; return; }
      if (host.classList.contains('is-docked-left') || host.classList.contains('is-docked-right')) {
        host.classList.remove('is-docked-left', 'is-docked-right');
        try {
          const cur = JSON.parse(localStorage.getItem(POS_KEY) || '{}');
          localStorage.setItem(POS_KEY, JSON.stringify({ ...cur, docked: false }));
        } catch (_) {}
        return;
      }
      hideBubble();
      openDialogSheet();
    };

    // 监听弹层显隐，专注操作时自动让位
    const mo = new MutationObserver(() => syncVisibility());
    mo.observe(document.body, { childList: true });
    syncVisibility();
  }

  function showBubble(text, opts = {}) {
    mount();
    if (isSilent() && !opts.force) return;
    if (hasBlockingOverlay() && !opts.force) return;
    if (opts.tipId) {
      if (getSeenTips().has(opts.tipId)) return;
      markTipSeen(opts.tipId);
    }
    const host = document.getElementById('companion-host');
    const bub = document.getElementById('comp-bubble');
    const txt = document.getElementById('comp-btxt');
    const acts = document.getElementById('comp-bacts');
    const dot = document.getElementById('comp-dot');
    if (!bub || !txt || !acts) return;

    host.dataset.mood = opts.mood || 'tip';
    txt.textContent = text;
    acts.innerHTML = '';
    (opts.actions || []).forEach(a => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `mini-btn ${a.primary ? 'on' : ''}`;
      b.style.cssText = 'padding:4px 10px;font-size:11.5px';
      b.textContent = a.label;
      b.onclick = e => { e.stopPropagation(); hideBubble(); if (a.onClick) a.onClick(); };
      acts.appendChild(b);
    });
    bub.hidden = false;
    if (dot) dot.hidden = false;

    clearTimeout(bubbleTimer);
    if (!opts.sticky) {
      bubbleTimer = setTimeout(() => hideBubble(), opts.duration || 9500);
    }
  }

  function hideBubble() {
    const bub = document.getElementById('comp-bubble');
    const dot = document.getElementById('comp-dot');
    if (bub) bub.hidden = true;
    if (dot) dot.hidden = true;
    clearTimeout(bubbleTimer);
  }

  function getDiagnosis() {
    const s = AtlasEngine.getState();
    const st = AtlasEngine.getProfileStats();
    const month = new Date().getMonth() + 1;
    const seasonalCards = AtlasEngine.getAllCards().filter(c => AtlasEngine.getActiveRuneForMonth(c, month));
    const readySlots = s.activeSlots.filter(sl => sl.plan && sl.plan.readyToDepart);
    const soonSlot = s.activeSlots
      .map(sl => ({ sl, prog: AtlasEngine.getSlotProgress(sl), card: AtlasEngine.getCard(sl.cardId) }))
      .filter(x => x.prog.daysUntil != null && x.prog.daysUntil >= 0 && x.prog.daysUntil <= 10)
      .sort((a, b) => a.prog.daysUntil - b.prog.daysUntil)[0] || null;
    return { s, st, month, seasonalCards, readySlots, soonSlot };
  }

  function maybeShowContextualTip(viewName = 'home') {
    if (isSilent() || hasBlockingOverlay()) return;
    const diag = getDiagnosis();
    const tutDone = localStorage.getItem('zhutu_tutorial_done_v1') === '1';
    const liveTrip = (typeof OnTripToday !== 'undefined') ? OnTripToday.findActiveTripToday() : null;

    if (viewName === 'home' && liveTrip) {
      showBubble(`旅途愉快！今天是【${liveTrip.card.title}】Day ${liveTrip.dayIndex + 1}，已备好单手随行卡：一键导航、打卡、随手拍直通归来点亮！`, {
        tipId: `ontrip_${liveTrip.card.id}_${new Date().toISOString().slice(0, 10)}`,
        mood: 'excited',
        actions: [
          { label: '📍 打开今日随行卡', primary: true, onClick: () => OnTripToday.open(liveTrip.card, () => typeof renderApp === 'function' && renderApp()) }
        ]
      });
      return;
    }

    if (viewName === 'home' && !tutDone && diag.st.litCount === 0 && diag.s.activeSlots.length === 0) {
      showBubble('初会星海，行者安好。我乃司仪星灵「玑衡」，要不要花 60 秒先亲手体验一次模拟点亮？', {
        tipId: 'welcome_tut',
        mood: 'excited',
        sticky: true,
        actions: [
          { label: '✦ 60秒模拟点亮', primary: true, onClick: () => LazyMod.startTutorial() },
          { label: '我自己先逛逛', onClick: () => {} }
        ]
      });
      return;
    }
    if (viewName === 'home' && diag.soonSlot) {
      const { card, prog } = diag.soonSlot;
      showBubble(`【${card.title}】距出发仅剩 ${prog.daysUntil} 天，实时逐日天气与 AI 行程均已就绪，要核对一下行前日程吗？`, {
        tipId: `soon_${card.id}_${new Date().toISOString().slice(0, 10)}`,
        mood: 'tip',
        actions: [
          { label: '打开行程工作台', primary: true, onClick: () => openAppPlanner(card, () => typeof renderApp === 'function' && renderApp()) }
        ]
      });
      return;
    }
    if (viewName === 'home' && diag.s.activeSlots.length === 0 && diag.seasonalCards.length) {
      const sample = diag.seasonalCards[0];
      const rune = AtlasEngine.getActiveRuneForMonth(sample, diag.month);
      showBubble(`眼下契约台正空着，${diag.month}月星盘正值【${sample.title} · ${rune ? rune.label : '当季限定'}】好时节，要起一卦吗？`, {
        tipId: `empty_season_${diag.month}`,
        mood: 'calm',
        actions: [
          { label: '前往当季星盘', primary: true, onClick: () => { if (typeof UI !== 'undefined') UI.drawFilter.poolKey = 'seasonal'; if (typeof goView === 'function') goView('draw'); } }
        ]
      });
    }
  }

  const TOPIC_GUIDES = {
    setup: '先定出发日期、天数和同行人数，确认后自动进入三步筹划。',
    route: '第一步定大交通与主住宿（支持展开多日换宿/营地）；第二步在地点池用「AI 补点/搜游记」「专题路线」或「导入」收集地点；第三步在地图连选或列表拖入每日行程。',
    timeline: '在筹备清单里核对机酒、签证/预约与打包项，也可上传订单凭证。',
    ready: '点击顶部「✎ 改图纸 / 🗺 定稿图纸」随时切换；支持导出含真实地图底图的高清长图、PDF 或离线网页。',
    forging: '核心闭环：抽卡/定制池选目的地 → 三步筹划定稿图纸 → 旅途中随行打卡拍照 → 归来点亮卡片并生成战报。',
    persona: '行者档案用于设置出发地、P/J 排程风格与精力档位，会自动同步到抽卡耗时和每日负荷提示。'
  };

  function buildLocalSmartReply(q) {
    const d = getDiagnosis();
    if (/抽卡|定制池|地图对比|选卡/.test(q)) {
      return '在「星盘选卡」可按假期时长选岩石/青铜/白银/黄金/钻石或当季池；想按季节气候或玩法筛选，切到「✨ 定制池」直接输入心愿。抽出的 3 张卡支持切「🗺 地图对比」看位置再定。';
    }
    if (/三步|筹划|地图|分配|地点池|排布/.test(q)) return TOPIC_GUIDES.route;
    if (/游记|小红书|导入|换宿|营地|徒步|自驾|专题路线/.test(q)) {
      return '第二步点「AI 补点/搜游记」可联网找知乎/Reddit/携程/值得买游记并一键提取地点；小红书可点快捷跳转后截图或用浏览器插件一键导入。长线徒步/自驾点「🗺 专题路线」可整条落图并自动填沿途多日换宿。';
    }
    if (/定稿|图纸|导出|长图|打印|PDF/.test(q)) return TOPIC_GUIDES.ready;
    if (/点亮|随行|战报|收藏|浇筑/.test(q)) {
      return '出发当日点「今日随行」可导航打卡与随手拍；归来后点「完成浇筑」即可点亮藏品卡，在个人中心可一键生成多套风格远征战报。';
    }
    if (/当季|炫彩|几月|季节/.test(q)) {
      const picks = d.seasonalCards.slice(0, 4).map(c => {
        const r = AtlasEngine.getActiveRuneForMonth(c, d.month);
        return `【${c.title}·${r ? r.label : '当季'}】`;
      }).join('、');
      return `${d.month}月当季限定推荐：${picks || '各地时令目的地'}，切到「当季限定」池即可抽取。`;
    }
    return `核心流程：选卡/定制池 → 三步筹划（大交通与换宿 / 筛选地点与专题路线 / 逐日排布） → 定稿导图 → 归来点亮。请直接问具体功能。`;
  }

  async function askCompanion(msg) {
    const q = String(msg || '').trim();
    // 高频核心玩法 FAQ 本地 0ms / 0 Token 秒答，避免无意义大模型消耗
    if (/^(怎么|如何)?(抽卡|定制池|三步|筹划|游记|小红书|导|换宿|定稿|图纸|导出|点亮|战报|当季|炫彩)/.test(q) || /怎么抽卡|三步筹划|怎么搜游记|怎么定稿|怎么旅途打卡/.test(q)) {
      return buildLocalSmartReply(q);
    }
    const d = getDiagnosis();
    const context = `行者：${d.st.profile.name}，出发地：${d.st.profile.originCity}，已点亮${d.st.litCount}城，在途${d.s.activeSlots.length}席，当前${d.month}月。`;
    const userKey = (() => { try { return localStorage.getItem('zhutu_user_gemini_key_v1') || ''; } catch (_) { return ''; } })();
    try {
      const r = await fetch('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'chat', message: msg, context, apiKey: userKey || undefined })
      });
      if (r.ok) {
        const j = await r.json().catch(() => null);
        if (j && j.ok && j.reply) return j.reply;
      }
    } catch (_) {}
    return buildLocalSmartReply(msg);
  }

  function openDialogSheet(topic = '') {
    const old = document.getElementById('companion-sheet-overlay');
    if (old) old.remove();
    const diag = getDiagnosis();
    let silent = isSilent();
    let sending = false;

    if (!chatHistory.length) {
      chatHistory.push({
        role: 'bot',
        text: `玩法助手已就绪（已点亮 ${diag.st.litCount} 城 · 筹划中 ${diag.s.activeSlots.length} 项）。点下方高频问题或直接输入即可；悬浮球支持拖动并贴边收起。`
      });
    }
    if (topic && TOPIC_GUIDES[topic]) {
      const tipText = TOPIC_GUIDES[topic];
      const last = chatHistory[chatHistory.length - 1];
      if (!last || last.text !== tipText) {
        chatHistory.push({ role: 'bot', text: tipText });
        if (chatHistory.length > 16) chatHistory = chatHistory.slice(-16);
      }
    }

    const ov = document.createElement('div');
    ov.id = 'companion-sheet-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '430';
    document.body.appendChild(ov);

    function render() {
      const quickQs = [
        '怎么抽卡和用定制池？',
        '三步筹划和地图选点怎么用？',
        '怎么搜游记、导小红书和规划多日换宿？',
        '怎么定稿图纸和导出带地图长图？',
        '怎么旅途打卡点亮和生成战报？'
      ];
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal comp-sheet" style="max-width:560px">
          <div class="pl-head">
            <div style="display:flex;align-items:center;gap:12px">
              <div class="comp-sheet-avatar">${orbSVG(44)}</div>
              <div>
                <h2 class="serif">司仪星灵 · 玑衡</h2>
              </div>
            </div>
            <button type="button" class="pl-close" id="cs-x">×</button>
          </div>

          <div class="comp-quick-bar">
            <button type="button" class="seg-pill on" id="cs-tut">✦ 60秒新手引导</button>
            <button type="button" class="seg-pill" id="cs-intro">◈ 重温启封动画</button>
            <button type="button" class="seg-pill ${silent ? 'on' : ''}" id="cs-silent">${silent ? '🔕 静默中' : '🔔 主动气泡'}</button>
          </div>

          <div class="comp-chat-log" id="cs-log">
            ${chatHistory.map(m => `
              <div class="comp-msg ${m.role === 'user' ? 'is-user' : 'is-bot'}">
                <span>${String(m.text).replace(/</g, '&lt;')}</span>
              </div>`).join('')}
            ${sending ? `<div class="comp-msg is-bot"><span>✦ 星环推演中...</span></div>` : ''}
          </div>

          <div class="comp-preset-qs">
            ${quickQs.map(q => `<button type="button" class="mini-btn" data-cq="${q}">${q}</button>`).join('')}
          </div>

          <div class="comp-input-row">
            <input type="text" id="cs-inp" class="arc-input" maxlength="140" placeholder="问问玑衡..."/>
            <button type="button" class="craft-btn craft-gold" id="cs-send" style="padding:8px 18px;min-height:40px;font-size:14px" ${sending ? 'disabled' : ''}>发讯</button>
          </div>
        </div>`;

      const logEl = ov.querySelector('#cs-log');
      if (logEl) logEl.scrollTop = logEl.scrollHeight;

      const close = () => ov.remove();
      ov._onEscClose = close;
      ov.onclick = e => { if (e.target === ov) close(); };
      ov.querySelector('#cs-x').onclick = close;
      ov.querySelector('#cs-tut').onclick = () => {
        close();
        LazyMod.startTutorial();
      };
      ov.querySelector('#cs-intro').onclick = () => {
        close();
        if (typeof window.replayZhutuOpening === 'function') window.replayZhutuOpening();
      };
      ov.querySelector('#cs-silent').onclick = () => {
        silent = !silent;
        setSilent(silent);
        syncVisibility();
        if (typeof showToast === 'function') showToast(silent ? '玑衡气泡已静默' : '已开启玑衡主动气泡');
        render();
      };

      async function sendMsg(text) {
        const clean = String(text || '').trim();
        if (!clean || sending) return;
        chatHistory.push({ role: 'user', text: clean });
        sending = true;
        render();
        const reply = await askCompanion(clean);
        chatHistory.push({ role: 'bot', text: reply });
        if (chatHistory.length > 16) chatHistory = chatHistory.slice(-16);
        sending = false;
        render();
      }

      ov.querySelectorAll('[data-cq]').forEach(b => { b.onclick = () => sendMsg(b.dataset.cq); });
      const inp = ov.querySelector('#cs-inp');
      ov.querySelector('#cs-send').onclick = () => sendMsg(inp.value);
      if (inp) inp.onkeydown = e => { if (e.key === 'Enter') sendMsg(inp.value); };
    }

    render();
  }

  return { mount, showBubble, hideBubble, maybeShowContextualTip, openDialogSheet, syncVisibility, TOPIC_GUIDES };
})();
