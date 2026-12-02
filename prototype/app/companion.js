/* 《铸途星图》内置向导器灵「玑衡」（悬浮鎏金浑天星仪 · 非打扰式上下文气泡 · 玩法诊断 · AI 轻聊） */
const StarCompanion = (() => {
  const SILENT_KEY = 'zhutu_companion_silent_v1';
  const SEEN_TIPS_KEY = 'zhutu_companion_tips_v1';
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

    host.querySelector('#comp-bx').onclick = e => {
      e.stopPropagation();
      hideBubble();
    };
    host.querySelector('#comp-orb').onclick = () => {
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
          { label: '✦ 60秒模拟点亮', primary: true, onClick: () => typeof StarTutorial !== 'undefined' && StarTutorial.start() },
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

  function buildLocalSmartReply(q) {
    const d = getDiagnosis();
    if (/当季|炫彩|这个月|几月|季节/.test(q)) {
      const picks = d.seasonalCards.slice(0, 4).map(c => {
        const r = AtlasEngine.getActiveRuneForMonth(c, d.month);
        return `【${c.title}·${r ? r.label : '当季'}】`;
      }).join('、');
      return `${d.month}月正值星盘当季限定窗，推荐留意：${picks || '各地时令好景'}。在星盘切换到「✦ ${d.month}月当季限定」即可直接抽取炫彩实景卡。`;
    }
    if (/请假|周末|短假|请1休|拼假/.test(q)) {
      const shortList = AtlasEngine.getAllCards().filter(c => (c.tier === 'stone' || c.tier === 'bronze') && c.stars >= 4).slice(0, 4).map(c => c.title).join('、');
      return `周末或请1休3优先从「岩石·周末」与「青铜·短假」池抽取（如 ${shortList}）。选定后打开浇筑工作台「✈ 拼假与同行」，会自动算好未来 6 个月最省年假的 Top 3 窗口与参考票价。`;
    }
    if (/怎么玩|流程|规则|新手|教程/.test(q)) {
      return `三步循环很顺手：①「星盘」按假期长度三选一落印；②「浇筑」用 AI 排每日行程、核对天气与清单并导手机日历；③「收藏」归来点亮渗染全彩，出明信片和远征战报。点上方「60秒新手引导」可亲手演练一遍！`;
    }
    return `我已记下你的想法（当前已点亮 ${d.st.litCount} 城、在途 ${d.s.activeSlots.length} 席）。在 Cloudflare 配置 GEMINI_API_KEY 后，我还能连上 Gemini Flash 为你自由推演任意目的地的冷门玩法与路线！`;
  }

  async function askCompanion(msg) {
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

  function openDialogSheet() {
    const old = document.getElementById('companion-sheet-overlay');
    if (old) old.remove();
    const diag = getDiagnosis();
    let silent = isSilent();
    let sending = false;

    if (!chatHistory.length) {
      chatHistory.push({
        role: 'bot',
        text: `行者 ${diag.st.profile.name} 安好。我乃星仪器灵「玑衡」——已为你盘点：收藏 ${diag.st.litCount} 城、在途契约 ${diag.s.activeSlots.length} 席。需要引路、诊断行程，或聊聊下一次去哪？`
      });
    }

    const ov = document.createElement('div');
    ov.id = 'companion-sheet-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '350';
    document.body.appendChild(ov);

    function render() {
      const quickQs = [
        `${diag.month}月哪些地方正值季节炫彩？`,
        '周末或请1休3适合抽哪些目的地？',
        '星盘、浇筑、收藏怎么配合最顺手？'
      ];
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal comp-sheet" style="max-width:560px">
          <div class="pl-head">
            <div style="display:flex;align-items:center;gap:12px">
              <div class="comp-sheet-avatar">${orbSVG(44)}</div>
              <div>
                <h2 class="serif">司仪星灵 · 玑衡</h2>
                <p>星图向导 · 行程诊断 · 轻量灵感问答</p>
              </div>
            </div>
            <button type="button" class="pl-close" id="cs-x">×</button>
          </div>

          <div class="comp-quick-bar">
            <button type="button" class="seg-pill on" id="cs-tut">✦ 60秒新手引导（模拟点亮）</button>
            <button type="button" class="seg-pill" id="cs-intro">◈ 重温启封动画</button>
            <button type="button" class="seg-pill ${silent ? 'on' : ''}" id="cs-silent">${silent ? '🔕 气泡已静默' : '🔔 主动气泡：开'}</button>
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
            <input type="text" id="cs-inp" class="arc-input" maxlength="140" placeholder="问问玑衡：去哪玩 / 怎么拼假 / 帮我挑一张卡..."/>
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
        if (typeof StarTutorial !== 'undefined') StarTutorial.start();
      };
      ov.querySelector('#cs-intro').onclick = () => {
        close();
        if (typeof window.replayZhutuOpening === 'function') window.replayZhutuOpening();
      };
      ov.querySelector('#cs-silent').onclick = () => {
        silent = !silent;
        setSilent(silent);
        syncVisibility();
        if (typeof showToast === 'function') showToast(silent ? '玑衡已进入静默模式（点击右下角星仪仍可随时召唤）' : '已恢复玑衡主动上下文提示');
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

  return { mount, showBubble, hideBubble, maybeShowContextualTip, openDialogSheet, syncVisibility };
})();
