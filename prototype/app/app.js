/* 《铸途星图》v2.0 沉浸式版面控制器：立体地图大厅 / 纯净大卡选卡 / 在途铸模殿 / 典藏画廊 */
const UI = {
  view: 'home', // 'home' | 'draw' | 'active' | 'atlas'
  atlasMode: 'gallery', // 'gallery' | 'map'
  atlasDensity: (typeof localStorage !== 'undefined' && localStorage.getItem('zhutu_atlas_density')) || 'showcase', // 'showcase' | 'compact'
  pwaPrompt: null,
  pendingDrawFocusIdx: null,
  drawCompareMap: false,
  drawFocusIdx: 0,
  _drawCompareLeaflet: null,
  drawFilter: {
    poolKey: 'stone',
    month: new Date().getMonth() + 1,
    include3Star: false,
    prefer5Star: false,
    allowRevisitChroma: false,
    maxBudget: '',
    cats: [],
    seasonalTier: 'all'
  },
  customPool: {
    query: '',
    month: new Date().getMonth() + 1,
    tierLimit: 'all', // 'all' | 'stone' | 'bronze' | 'silver' | 'gold_dia'
    expandAll283: false,
    loading: false,
    err: '',
    poolTitle: '',
    summary: '',
    picks: [] // [{ id, reason }]
  },
  atlasFilter: {
    status: 'lit', // 默认只显示已拥有，点击“显示未拥有”切换为 all
    tier: 'all',
    cat: 'all',
    sort: 'lit_desc', // 'lit_desc' | 'lit_asc' | 'tier_desc' | 'stars_desc' | 'region'
    show3Star: false,
    search: ''
  }
};

let toastTimer = null;
function showToast(msg, duration) {
  const el = document.getElementById('toast');
  if (!el || !msg) return;
  const txt = String(msg);
  el.textContent = txt;
  el.classList.add('show');
  clearTimeout(toastTimer);
  const ms = Number.isFinite(duration) ? duration : (txt.length > 22 ? 2300 : 1650);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function goView(v) {
  UI.view = v;
  const isColMap = (v === 'atlas' && UI.atlasMode === 'map');
  if (isColMap) {
    ExpeditionMap.setCollectionMapMode(true);
  } else {
    ExpeditionMap.setCollectionMapMode(false);
    ExpeditionMap.setHomeMode(v === 'home');
  }
  ExpeditionMap.refresh();
  renderApp();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderApp() {
  const prevY = UI.view === 'atlas' ? window.scrollY : 0;
  ExpeditionMap.refresh();
  const root = document.getElementById('app-shell');
  if (UI.view === 'home') renderHomeLobby(root);
  else if (UI.view === 'draw') renderDrawStage(root);
  else if (UI.view === 'active') renderActiveVault(root);
  else {
    renderAtlasGallery(root);
    if (prevY > 0) requestAnimationFrame(() => window.scrollTo({ top: prevY, behavior: 'instant' }));
  }
}

/* ==================== 1. 首页大厅：全屏 3D 立体远征地图（支持分大区点击放大）+ 3 枚主线大入口 ==================== */
function renderHomeLobby(root) {
  const s = AtlasEngine.getState();
  const pf = AtlasEngine.getProfileStats();
  const litCnt = pf.litCount;
  const curMonth = new Date().getMonth() + 1;
  const curReg = ExpeditionMap.getRegion();

  const headerTitle = `<h1 class="serif">铸途星图</h1>`;

  root.innerHTML = `
    <section class="home-lobby">
      <div class="home-top">
        <div class="home-title-box">
          ${headerTitle}
          <div class="map-legend">
            <span><i class="lg-dot" style="background:#c4321c"></i>${pf.profile.originCity}</span>
            <span><i class="lg-dot" style="background:#c43e1c;border:1px solid #fff"></i>已收藏 (${litCnt})</span>
            <span><i class="lg-dot" style="background:#187c92"></i>在途 (${s.activeSlots.length})</span>
            <span><i class="lg-dot" style="background:#168773"></i>${curMonth}月当季</span>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
          <button class="profile-chip" id="btn-home-profile" title="查看动态行者档案">
            <span>✦ ${pf.profile.name}</span>
            <small>${pf.regionsLitCount}/7区 · ${litCnt}城</small>
          </button>
          <button class="profile-chip" id="btn-home-packs" title="管理 8 大全球地域拓展包">
            <span>❖ 拓展包</span>
            <small>${pf.enabledPacksCount}/${AtlasEngine.getPacks().length}</small>
          </button>
          ${curReg.id !== 'global' ? `<button class="craft-btn back-btn" id="btn-map-global">↺ 返回全球</button>` : ''}
          <button class="craft-round" id="btn-home-settings" title="设置与跨端备份">${iconSpan('gear')}</button>
        </div>
      </div>

      ${(() => {
        const lt = typeof OnTripToday !== 'undefined' ? OnTripToday.findActiveTripToday() : null;
        return `
      <div class="home-bottom ${lt ? 'has-ontrip' : ''}">
        ${lt ? `
        <button class="craft-btn craft-ontrip lobby-btn" id="enter-ontrip" data-ontrip-id="${lt.card.id}">
          ${iconSpan('ontrip')}
          <div>
            <span class="lobby-title">今日随行</span>
            <span class="craft-sub">熔铸中 · ${lt.card.title}</span>
          </div>
          <span class="lobby-badge">D${lt.dayIndex + 1}</span>
        </button>` : ''}

        <button class="craft-btn craft-gold lobby-btn" id="enter-draw">
          ${iconSpan('astrolabe')}
          <div>
            <span class="lobby-title">选卡</span>
            <span class="craft-sub">三境择一 · 启封素坯</span>
          </div>
        </button>

        <button class="craft-btn craft-azure lobby-btn" id="enter-active">
          ${iconSpan('compass')}
          <div>
            <span class="lobby-title">浇筑</span>
            <span class="craft-sub">图纸设计 · 旅途熔铸</span>
          </div>
          <span class="lobby-badge">${s.activeSlots.length}</span>
        </button>

        <button class="craft-btn craft-bronze lobby-btn" id="enter-atlas">
          ${iconSpan('atlas')}
          <div>
            <span class="lobby-title">收藏</span>
            <span class="craft-sub">星图典藏 · 季节炫彩</span>
          </div>
          <span class="lobby-badge">${litCnt}</span>
        </button>
      </div>`;
      })()}
    </section>`;

  root.querySelector('#enter-draw').onclick = () => goView('draw');
  root.querySelector('#enter-active').onclick = () => goView('active');
  root.querySelector('#enter-atlas').onclick = () => goView('atlas');
  root.querySelector('#btn-home-profile').onclick = () => openProfileModal(renderApp);
  root.querySelector('#btn-home-packs').onclick = () => openPackWorkshopModal(renderApp);
  root.querySelector('#btn-home-settings').onclick = openSettingsDrawer;
  const otBtn = root.querySelector('#enter-ontrip');
  if (otBtn) otBtn.onclick = () => {
    const c = AtlasEngine.getCard(otBtn.dataset.ontripId);
    if (c && typeof OnTripToday !== 'undefined') OnTripToday.open(c, renderApp);
  };
  const mg = root.querySelector('#btn-map-global');
  if (mg) mg.onclick = () => ExpeditionMap.focusRegion('global');
}

/* ==================== 2. 纯净选卡台（悬停半透明详情 + 点击卡面直选 + 卡下仅留轮换钮） ==================== */
function renderDrawStage(root) {
  const f = UI.drawFilter;
  const s = AtlasEngine.getState();
  const eligible = AtlasEngine.getEligiblePool(f);

  const pools = [
    { k: 'stone',    label: '岩石 · 周末' },
    { k: 'bronze',   label: '青铜 · 短假' },
    { k: 'silver',   label: '白银 · 长假' },
    { k: 'gold',     label: '黄金 · 超长假' },
    { k: 'diamond',  label: '💎 钻石 · 人生级', cls: 'diamond' },
    { k: 'seasonal', label: `✦ ${f.month}月当季限定`, cls: 'seasonal' },
    { k: 'custom',   label: '✨ 定制池', cls: 'custom' }
  ];

  const getCustomPresets = m => {
    const winter = [11, 12, 1, 2].includes(m);
    const spring = [3, 4, 5].includes(m);
    const summer = [6, 7, 8].includes(m);
    const list = [];
    if (winter) {
      list.push(
        { label: '☀ 冬季避寒暖地', q: `${m}月温暖避寒，气温舒适不冷的海岛或暖城` },
        { label: '🌌 追极光/冰雪奇观', q: `${m}月看极光或顶级冰雪雾凇奇观` },
        { label: '♨ 温泉私汤慢度假', q: `${m}月适合泡温泉私汤、慢节奏放空疗愈` }
      );
    } else if (spring) {
      list.push(
        { label: '🌸 赏樱与春日花海', q: `${m}月赏樱花、油菜花海或春茶古韵` },
        { label: '🌿 江南踏青与山水', q: `${m}月气候宜人、适合轻徒步踏青的山水古城` }
      );
    } else if (summer) {
      list.push(
        { label: '🌲 清凉避暑胜地', q: `${m}月凉爽避暑的草原、雪山、林海或高原` },
        { label: '🏝 玻璃海潜水跳岛', q: `${m}月海水通透、适合潜水冲浪与跳岛度假` }
      );
    } else {
      list.push(
        { label: '🍁 红枫秋色天花板', q: `${m}月红枫银杏胡杨林等顶级秋色` },
        { label: '🏔 秋高气爽看雪山', q: `${m}月能见度高、适合看日照金山与徒步` }
      );
    }
    list.push(
      { label: '🍜 吃货碳水/美食之都', q: '美食密度极高、适合周末或短假专程去吃的地方' },
      { label: '🏝 海岛躺平/潜水', q: '热带海岛度假、玻璃海潜水或沙滩放空' },
      { label: '🌸 樱花季提前看', q: '以绝美樱花闻名的海内外目的地（不限本月）' },
      { label: '🌌 极光奇观清单', q: '能看到北极光或极地奇观的目的地' }
    );
    return list.slice(0, 6);
  };

  let bodyHtml = '';
  if (s.draft && s.draft.options && s.draft.options.length) {
    const dMonth = s.draft.filterCfg.month;
    const isSeasonalDraft = (s.draft.filterCfg && s.draft.filterCfg.poolKey === 'seasonal') || f.poolKey === 'seasonal';
    const isCustomDraft = s.draft.filterCfg && s.draft.filterCfg.poolKey === 'custom';
    const customReasonMap = new Map((UI.customPool.picks || []).map(p => [p.id, p.reason]));
    const viewSwitchBar = `
      <div style="margin-bottom:10px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap">
        ${isCustomDraft ? `<span class="seg-pill on">✨ ${UI.customPool.poolTitle || '定制池'}</span><button type="button" class="seg-pill" id="btn-back-custom-grid">← 返回定制池</button>` : ''}
        <div class="ws-mode-switch" role="tablist">
          <button type="button" class="ws-mode-btn ${!UI.drawCompareMap ? 'on' : ''}" data-draw-view="cards">🃏 大卡视角</button>
          <button type="button" class="ws-mode-btn is-final ${UI.drawCompareMap ? 'on' : ''}" data-draw-view="map">🗺 地图对比位置</button>
        </div>
      </div>`;
    const slotCols = ['#2dd4bf', '#f59e0b', '#38bdf8'];
    bodyHtml = UI.drawCompareMap ? `
      ${viewSwitchBar}
      <div class="draw-compare-shell">
        <div class="draw-mini-list">
          ${s.draft.options.map((opt, idx) => {
            const card = AtlasEngine.getCard(opt.cardId);
            const ti = TIER_META[card.tier] || TIER_META.stone;
            const activeRune = AtlasEngine.getActiveRuneForMonth(card, dMonth);
            const thumb = (typeof getThumbArtUrl === 'function' ? getThumbArtUrl(card, isSeasonalDraft && activeRune ? activeRune.id : null) : getCardArtUrl(card, null));
            const cReason = isCustomDraft ? (customReasonMap.get(card.id) || '') : '';
            const colC = slotCols[idx % slotCols.length];
            return `
              <div class="draw-mini-card ${UI.drawFocusIdx === idx ? 'on' : ''}" data-dc-focus="${idx}">
                <img src="${thumb}" alt="${card.title}"/>
                <div style="min-width:0;flex:1;text-align:left">
                  <div style="display:flex;align-items:center;gap:6px">
                    <span style="display:inline-flex;width:20px;height:20px;align-items:center;justify-content:center;border-radius:50%;background:${colC};color:#09101d;font-weight:800;font-size:12px">${idx + 1}</span>
                    <strong style="color:#fff6e2;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${card.title}</strong>
                  </div>
                  <div style="font-size:11.5px;color:#9cf5df;margin-top:3px">${ti.short} ${'✦'.repeat(card.stars)} · ${card.travelHours.toFixed(1)}h · ${card.minDays}天 · ¥${card.budgetCNY.toLocaleString()}</div>
                  ${cReason ? `<div style="font-size:11px;color:#fde68a;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${cReason}</div>` : ''}
                  <div style="display:flex;gap:6px;margin-top:6px">
                    <button type="button" class="mini-btn on" data-selfpick-card="${card.id}" style="padding:3px 9px;font-size:11.5px">✦ 选定</button>
                    <button type="button" class="mini-btn" data-inspect-card="${card.id}" data-inspect-month="${dMonth}" data-inspect-mode="pick" style="padding:3px 8px;font-size:11.5px">详情</button>
                    <button type="button" class="mini-btn" data-reroll="${idx}" ${opt.rerolled ? 'disabled' : ''} style="padding:3px 8px;font-size:11.5px">${opt.rerolled ? '已换' : '↻ 换'}</button>
                  </div>
                </div>
              </div>`;
          }).join('')}
        </div>
        <div class="draw-compare-map" id="draw-compare-map"></div>
      </div>
      <div style="margin-top:12px">
        <button class="craft-btn craft-bronze" id="btn-recast" style="min-width:240px">
          ${iconSpan('reroll')}<span>重铸星盘（余 ${s.tokens.recast}）</span>
        </button>
      </div>` : `
      ${viewSwitchBar}
      <div class="grand-cards-row">
        ${s.draft.options.map((opt, idx) => {
          const card = AtlasEngine.getCard(opt.cardId);
          const activeRune = AtlasEngine.getActiveRuneForMonth(card, dMonth);
          const drawState = (isSeasonalDraft && activeRune) ? 'chroma' : 'preview';
          const drawChromaId = (isSeasonalDraft && activeRune) ? activeRune.id : null;
          const cReason = isCustomDraft ? (customReasonMap.get(card.id) || '') : '';
          return `
            <div class="grand-slot" data-slot-idx="${idx}">
              ${renderFullCardHTML(card, { domId: `hex_${idx}_${card.id}`, state: drawState, chromaId: drawChromaId, activeMonth: dMonth, pickMode: true })}
              ${cReason ? `<div class="custom-reason-pill">✦ ${cReason}</div>` : ''}
              <div class="slot-quick-actions">
                <button type="button" class="seg-pill slot-detail-btn" data-inspect-card="${card.id}" data-inspect-month="${dMonth}" data-inspect-mode="pick" title="查看风物详情与实拍图集">ℹ 详情</button>
                <button class="craft-round" data-reroll="${idx}" title="${opt.rerolled ? '已轮换' : '轮换此张'}" ${opt.rerolled ? 'disabled' : ''}>
                  ${iconSpan('reroll')}
                </button>
              </div>
            </div>`;
        }).join('')}
      </div>
      <div class="mobile-swipe-dots" id="swipe-dots">
        ${s.draft.options.map((_, i) => `<button type="button" class="ms-dot ${i===0?'on':''}" data-dot="${i}" aria-label="第${i+1}张"></button>`).join('')}
      </div>
      <div style="margin-top:20px">
        <button class="craft-btn craft-bronze" id="btn-recast" style="min-width:250px">
          ${iconSpan('reroll')}<span>重铸星盘（余 ${s.tokens.recast}）</span>
        </button>
      </div>`;
  } else if (f.poolKey === 'custom') {
    const cp = UI.customPool;
    const presets = getCustomPresets(cp.month);
    const tierOpts = [
      { id: 'all',      label: '不限时长' },
      { id: 'stone',    label: '周末(岩石)' },
      { id: 'bronze',   label: '短假(青铜)' },
      { id: 'silver',   label: '长假(白银)' },
      { id: 'gold_dia', label: '超长假(金/钻)' }
    ];
    const matchedCards = (cp.picks || []).map(p => ({ card: AtlasEngine.getCard(p.id), reason: p.reason })).filter(x => x.card);
    const availCustomIds = matchedCards.filter(({ card }) => {
      const col = AtlasEngine.getCol(card.id);
      return !(col && col.status === 'lit') && !AtlasEngine.isActive(card.id);
    }).map(x => x.card.id);
    bodyHtml = `
      <div class="custom-pool-panel">
        <div class="custom-pool-row">
          <select id="cp-month" class="custom-pool-month" title="选择计划出行月份">
            ${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${cp.month === i + 1 ? 'selected' : ''}>${i + 1}月出行</option>`).join('')}
          </select>
          <input type="text" id="cp-query" class="custom-pool-input" value="${String(cp.query || '').replaceAll('"', '&quot;')}" placeholder="描述你想去的地方：如“12月温暖避寒的海岛” / “看极光” / “高铁3小时美食小城”"/>
          <button type="button" class="craft-btn craft-gold" id="cp-run" style="padding:9px 18px;min-height:42px;font-size:13.5px;white-space:nowrap" ${cp.loading ? 'disabled' : ''}>
            ${cp.loading ? '✨ 筛选中…' : '✨ 筛选定制池'}
          </button>
        </div>
        <div class="custom-chip-bar">
          ${presets.map((pr, pi) => `<button type="button" class="mini-btn ${cp.query === pr.q ? 'on' : ''}" data-cp-preset="${pi}">${pr.label}</button>`).join('')}
        </div>
        <div class="custom-opt-bar">
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
            <span>假期：</span>
            ${tierOpts.map(t => `<button type="button" class="mini-btn ${cp.tierLimit === t.id ? 'on' : ''}" data-cp-tier="${t.id}">${t.label}</button>`).join('')}
          </div>
          <label class="custom-expand-chk" title="默认仅在已解锁主力卡与已启拓展包中筛选；勾选后扫描全库全部 283 张卡">
            <input type="checkbox" id="cp-expand283" ${cp.expandAll283 ? 'checked' : ''}/>
            <span>扩大到全库 283 张卡（含 3★ 与全部拓展包）</span>
          </label>
        </div>
        ${cp.err ? `<div style="margin-top:8px;font-size:12.5px;color:#fda4af">⚠ ${cp.err}</div>` : ''}
      </div>
      ${cp.loading ? `
        <div class="ai-loading-box" style="margin:24px auto;max-width:520px">
          <div class="ai-spinner"></div>
          <p class="serif">正在结合 ${cp.month} 月全球气候与星图全库语义筛选专属目的地池…</p>
        </div>` : (matchedCards.length ? `
        <div class="diamond-selfpick-head">
          <div>
            <strong class="serif" style="font-size:17px;color:#9cf5df">✨ ${cp.poolTitle || '专属心愿定制池'}（命中 ${matchedCards.length} 张）</strong>
            ${cp.summary ? `<div style="font-size:12.5px;color:#cbd5e1;margin-top:3px">${cp.summary}</div>` : ''}
          </div>
          ${availCustomIds.length >= 3 ? `<button type="button" class="seg-pill on" id="btn-custom-draw3">✦ 从此池随机摇 3 张</button>` : ''}
        </div>
        <div class="diamond-selfpick-grid">
          ${matchedCards.map(({ card, reason }, idx) => {
            const isLit = !!(AtlasEngine.getCol(card.id) && AtlasEngine.getCol(card.id).status === 'lit');
            const act = AtlasEngine.isActive(card.id);
            const activeRune = AtlasEngine.getActiveRuneForMonth(card, cp.month);
            return `
              <div class="grand-slot" data-slot-idx="${idx}">
                ${renderFullCardHTML(card, { domId: `cus_${card.id}`, state: activeRune ? 'chroma' : 'preview', chromaId: activeRune ? activeRune.id : null, activeMonth: cp.month, pickMode: !isLit && !act })}
                ${reason ? `<div class="custom-reason-pill">✦ ${reason}</div>` : ''}
                <div class="slot-quick-actions">
                  <button type="button" class="seg-pill slot-detail-btn" data-inspect-card="${card.id}" data-inspect-month="${cp.month}" data-inspect-mode="${!isLit && !act ? 'pick' : 'view'}">ℹ 详情</button>
                  ${isLit ? `<span class="seg-pill">✦ 已点亮</span>` : (act ? `<span class="seg-pill on">⏳ 在途筹备中</span>` : `<button type="button" class="seg-pill on" data-selfpick-card="${card.id}">✨ 自选入列</button>`)}
                </div>
              </div>`;
          }).join('')}
        </div>` : `
        <div style="text-align:center;padding:24px 16px;color:#b8ae9a;font-size:13.5px">
          点击上方快捷灵感，或输入任何旅行心愿（如「12月上海出发温暖避寒」「看极光」「看樱花」），即可生成专属定制池
        </div>`)}`;
  } else if (f.poolKey === 'diamond') {
    const allDiamonds = AtlasEngine.getAllCards().filter(c => c.tier === 'diamond');
    const availDiamonds = allDiamonds.filter(c => {
      const col = AtlasEngine.getCol(c.id);
      return !(col && col.status === 'lit') && !AtlasEngine.isActive(c.id);
    });
    bodyHtml = `
      <div class="diamond-selfpick-head">
        <div>
          <strong class="serif" style="font-size:17px;color:#e6fbff">💎 钻石 · 人生级远征（不设时限 · 自由自选）</strong>
          <div style="font-size:12.5px;color:#b8ddec;margin-top:3px">人生必赴的超长远征与完整大环线：无需抽卡限制，点击任意卡片即可直接落印入列，永不封匣</div>
        </div>
        ${availDiamonds.length >= 3 ? `<button type="button" class="seg-pill on" id="btn-draw">✦ 随机摇 3 张找灵感</button>` : ''}
      </div>
      <div class="diamond-selfpick-grid">
        ${(availDiamonds.length ? availDiamonds : allDiamonds).map((card, idx) => {
          const isLit = !!(AtlasEngine.getCol(card.id) && AtlasEngine.getCol(card.id).status === 'lit');
          const act = AtlasEngine.isActive(card.id);
          return `
            <div class="grand-slot" data-slot-idx="${idx}">
              ${renderFullCardHTML(card, { domId: `dia_${card.id}`, state: 'preview', activeMonth: f.month, pickMode: !isLit && !act })}
              <div class="slot-quick-actions">
                <button type="button" class="seg-pill slot-detail-btn" data-inspect-card="${card.id}" data-inspect-month="${f.month}" data-inspect-mode="${!isLit && !act ? 'pick' : 'view'}">ℹ 详情</button>
                ${isLit ? `<span class="seg-pill">✦ 已点亮</span>` : (act ? `<span class="seg-pill on">⏳ 在途筹备中</span>` : `<button type="button" class="seg-pill on" data-selfpick-card="${card.id}">💎 自选入列</button>`)}
              </div>
            </div>`;
        }).join('')}
      </div>`;
  } else {
    bodyHtml = `
      <div style="text-align:center;padding:6px 20px 24px">
        ${renderAstrolabePortalSVG(eligible.length)}
      </div>`;
  }

  root.innerHTML = `
    <header class="sub-topbar">
      <button class="craft-btn back-btn" id="btn-back">← 返回地图</button>
      <div class="sub-title-center">
        <h2 class="serif">星盘选卡</h2>
      </div>
      <div class="sub-right-tools">
        <span class="token-pill">重铸令 <strong>${s.tokens.recast}</strong></span>
        <button class="craft-round" id="btn-draw-filter" title="偏好筛选">${iconSpan('filter')}</button>
      </div>
    </header>
    <div class="pool-bar-clean">
      ${pools.map(p => `<button class="pool-tab ${p.cls||''} ${f.poolKey===p.k?'on':''}" data-pool="${p.k}">${p.label}</button>`).join('')}
    </div>
    <div class="draw-quick-strip">
      <button class="seg-pill ${f.prefer5Star?'on':''}" id="btn-prefer5">★ 五星优先${f.prefer5Star ? ' · 开' : ''}</button>
      ${f.poolKey === 'seasonal' ? `<button class="seg-pill ${f.allowRevisitChroma?'on':''}" id="btn-revisit-chroma" title="开启后允许重游已点亮地点以解锁当季未拥有炫彩">❖ 重游刷炫彩${f.allowRevisitChroma ? ' · 开' : ''}</button>` : ''}
      <button class="direct-search-link" id="btn-top-direct">⌕ 定向寻卡</button>
    </div>
    <main class="grand-stage">${bodyHtml}</main>`;

  function handlePickCard(cardId) {
    const card = AtlasEngine.getCard(cardId);
    const res = AtlasEngine.lockCard(card.id);
    if (!res.ok) return showToast(res.msg);
    playCastToMapCeremony(card, {
      onDepartNow: c => {
        goView('active');
        setTimeout(() => openAppPlanner(c, renderApp), 120);
      },
      onWait: c => {
        showToast(`【${c.title}】已浇筑落位，随时可点击地图上的立体星卡启程`);
      }
    });
  }

  bind3DCards(root, handlePickCard);
  bindMobileSwipeDots(root);
  root.querySelector('#btn-back').onclick = () => goView('home');
  root.querySelector('#btn-draw-filter').onclick = openDrawFilterDrawer;
  root.querySelector('#btn-prefer5').onclick = () => {
    UI.drawFilter.prefer5Star = !UI.drawFilter.prefer5Star;
    showToast(UI.drawFilter.prefer5Star ? '已开启「五星优先」' : '已恢复均衡概率');
    renderApp();
  };
  const rvBtn = root.querySelector('#btn-revisit-chroma');
  if (rvBtn) rvBtn.onclick = () => {
    UI.drawFilter.allowRevisitChroma = !UI.drawFilter.allowRevisitChroma;
    AtlasEngine.getState().draft = null;
    showToast(UI.drawFilter.allowRevisitChroma ? '已允许当季池重游刷未解锁炫彩' : '已过滤所有已去过/补录地点');
    renderApp();
  };
  root.querySelectorAll('[data-selfpick-card]').forEach(b => {
    b.onclick = () => handlePickCard(b.dataset.selfpickCard);
  });
  root.querySelectorAll('[data-inspect-card]').forEach(b => {
    b.onclick = () => {
      const card = AtlasEngine.getCard(b.dataset.inspectCard);
      openQuickInspectSheet(card, {
        activeMonth: Number(b.dataset.inspectMonth) || f.month,
        mode: b.dataset.inspectMode || 'pick',
        onPrimary: () => handlePickCard(card.id)
      });
    };
  });
  root.querySelectorAll('[data-pool]').forEach(b => b.onclick = () => {
    UI.drawFilter.poolKey = b.dataset.pool;
    AtlasEngine.getState().draft = null;
    renderApp();
  });

  const runCustomPoolSearch = async () => {
    const cp = UI.customPool;
    const q = String(cp.query || '').trim();
    if (!q) return showToast('请先输入想去的季节、气候或玩法心愿');
    if (typeof AIPlanner === 'undefined' && typeof LazyMod !== 'undefined') {
      try { await LazyMod.ensureAI(); } catch (_) {}
    }
    if (typeof AIPlanner === 'undefined' || !AIPlanner.fetchSemanticPool) {
      return showToast('语义筛选模块未加载');
    }
    const allCards = AtlasEngine.getAllCards();
    const candCards = allCards.filter(c => {
      if (AtlasEngine.isActive(c.id)) return false;
      const col = AtlasEngine.getCol(c.id);
      if (col && col.status === 'lit') return false;
      if (!cp.expandAll283) {
        if (c.packId && !AtlasEngine.isPackEnabled(c.packId)) return false;
        if (!c.packId && !c.isDefaultActive && c.tier !== 'diamond') return false;
      }
      if (cp.tierLimit === 'stone' && c.tier !== 'stone') return false;
      if (cp.tierLimit === 'bronze' && c.tier !== 'bronze') return false;
      if (cp.tierLimit === 'silver' && c.tier !== 'silver') return false;
      if (cp.tierLimit === 'gold_dia' && c.tier !== 'gold' && c.tier !== 'diamond') return false;
      return true;
    });
    if (!candCards.length) {
      cp.err = '当前范围下暂无未去过的候选卡片，可勾选「扩大到全库 283 张卡」或放宽假期限制。';
      renderApp();
      return;
    }
    cp.loading = true;
    cp.err = '';
    AtlasEngine.getState().draft = null;
    renderApp();
    try {
      const originCity = (AtlasEngine.getProfileStats().profile.originCity) || '上海';
      const res = await AIPlanner.fetchSemanticPool({
        query: q,
        month: cp.month,
        originCity,
        cards: candCards
      });
      cp.poolTitle = res.poolTitle || '专属心愿定制池';
      cp.summary = res.summary || '';
      cp.picks = Array.isArray(res.picks) ? res.picks : [];
      if (!cp.picks.length) {
        cp.err = cp.expandAll283 ? '全库中未找到高度契合该描述的目的地，可换个说法试试。' : '当前主力卡库未命中，可勾选「扩大到全库 283 张卡」重试。';
      }
    } catch (e) {
      cp.err = e.message || '语义定制池筛选失败，请稍后重试';
    }
    cp.loading = false;
    renderApp();
  };

  const cpMonthEl = root.querySelector('#cp-month');
  if (cpMonthEl) cpMonthEl.onchange = () => {
    UI.customPool.month = Number(cpMonthEl.value) || (new Date().getMonth() + 1);
    renderApp();
  };
  const cpQueryEl = root.querySelector('#cp-query');
  if (cpQueryEl) {
    cpQueryEl.oninput = () => { UI.customPool.query = cpQueryEl.value; };
    cpQueryEl.onkeydown = e => { if (e.key === 'Enter') runCustomPoolSearch(); };
  }
  const cpRunBtn = root.querySelector('#cp-run');
  if (cpRunBtn) cpRunBtn.onclick = runCustomPoolSearch;
  root.querySelectorAll('[data-cp-preset]').forEach(btn => {
    btn.onclick = () => {
      const presets = getCustomPresets(UI.customPool.month);
      const pr = presets[Number(btn.dataset.cpPreset)];
      if (!pr) return;
      UI.customPool.query = pr.q;
      runCustomPoolSearch();
    };
  });
  root.querySelectorAll('[data-cp-tier]').forEach(btn => {
    btn.onclick = () => {
      UI.customPool.tierLimit = btn.dataset.cpTier || 'all';
      if (UI.customPool.query && UI.customPool.picks.length) runCustomPoolSearch();
      else renderApp();
    };
  });
  const cpExpEl = root.querySelector('#cp-expand283');
  if (cpExpEl) cpExpEl.onchange = () => {
    UI.customPool.expandAll283 = !!cpExpEl.checked;
    if (UI.customPool.query && UI.customPool.picks.length) runCustomPoolSearch();
    else renderApp();
  };
  const cpDraw3Btn = root.querySelector('#btn-custom-draw3');
  if (cpDraw3Btn) cpDraw3Btn.onclick = () => {
    const ids = (UI.customPool.picks || []).map(p => p.id);
    const res = AtlasEngine.startHexDraw({
      ...UI.drawFilter,
      poolKey: 'custom',
      month: UI.customPool.month,
      customIds: ids
    });
    if (!res.ok) return showToast(res.msg);
    renderApp();
  };
  const backCustomBtn = root.querySelector('#btn-back-custom-grid');
  if (backCustomBtn) backCustomBtn.onclick = () => {
    AtlasEngine.getState().draft = null;
    UI.drawFilter.poolKey = 'custom';
    renderApp();
  };

  const drawBtn = root.querySelector('#btn-draw');
  if (drawBtn) drawBtn.onclick = () => {
    const res = AtlasEngine.startHexDraw({ ...UI.drawFilter });
    if (!res.ok) return showToast(res.msg);
    drawBtn.classList.add('spinning');
    setTimeout(() => renderApp(), 360);
  };
  const ds1 = root.querySelector('#btn-direct-search');
  if (ds1) ds1.onclick = openDirectSearchDrawer;
  const ds2 = root.querySelector('#btn-top-direct');
  if (ds2) ds2.onclick = openDirectSearchDrawer;
  const rcBtn = root.querySelector('#btn-recast');
  if (rcBtn) rcBtn.onclick = () => {
    const res = AtlasEngine.recastAll();
    if (!res.ok) return showToast(res.msg);
    showToast('星盘重铸完毕');
    renderApp();
  };
  root.querySelectorAll('[data-draw-view]').forEach(b => {
    b.onclick = () => {
      UI.drawCompareMap = b.dataset.drawView === 'map';
      renderApp();
    };
  });
  if (UI._drawCompareLeaflet) { try { UI._drawCompareLeaflet.remove(); } catch (_) {} UI._drawCompareLeaflet = null; }
  const dcMapEl = root.querySelector('#draw-compare-map');
  if (UI.drawCompareMap && dcMapEl && s.draft && s.draft.options && typeof L !== 'undefined') {
    const slotCols = ['#2dd4bf', '#f59e0b', '#38bdf8'];
    const orig = [31.23, 121.47];
    const map = L.map(dcMapEl, { zoomControl: true, attributionControl: false, worldCopyJump: true });
    UI._drawCompareLeaflet = map;
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18 }).addTo(map);
    const pts = [orig];
    L.circleMarker(orig, { radius: 6, color: '#ffffff', weight: 2, fillColor: '#ef4444', fillOpacity: 0.95 })
      .bindTooltip('出发地 · 上海', { direction: 'top' }).addTo(map);
    const markers = [];
    s.draft.options.forEach((opt, idx) => {
      const c = AtlasEngine.getCard(opt.cardId);
      if (!c || !Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return;
      const pt = [c.lat, c.lng];
      pts.push(pt);
      const colC = slotCols[idx % slotCols.length];
      L.polyline([orig, pt], { color: colC, weight: 2.2, opacity: 0.72, dashArray: '6 6' }).addTo(map);
      const ic = L.divIcon({
        className: 'rm-pin-host',
        html: `<div class="rm-pin-wrap"><div class="rm-pin" style="background:${colC};color:#09101d;font-weight:800;border-color:#fff">${idx + 1}</div><span class="rm-pin-lbl" style="border-left:3px solid ${colC}">${c.title} · ${c.travelHours.toFixed(1)}h</span></div>`,
        iconSize: [28, 28], iconAnchor: [14, 14]
      });
      const mk = L.marker(pt, { icon: ic, zIndexOffset: 200 + idx * 10 })
        .bindPopup(`<div class="rm-pop"><strong>${idx + 1}. ${c.title}</strong><span>${c.travelHours.toFixed(1)}h · 建议 ${c.minDays}天 · ¥${c.budgetCNY.toLocaleString()}</span></div>`)
        .addTo(map);
      mk.on('click', () => {
        UI.drawFocusIdx = idx;
        root.querySelectorAll('[data-dc-focus]').forEach(el => el.classList.toggle('on', Number(el.dataset.dcFocus) === idx));
      });
      markers[idx] = { mk, pt };
    });
    if (pts.length >= 2) map.fitBounds(pts, { padding: [44, 44], maxZoom: 7 });
    else map.setView(orig, 4);
    setTimeout(() => { try { map.invalidateSize(); } catch (_) {} }, 120);
    root.querySelectorAll('[data-dc-focus]').forEach(el => {
      el.onclick = e => {
        if (e.target.closest('button')) return;
        const idx = Number(el.dataset.dcFocus);
        UI.drawFocusIdx = idx;
        root.querySelectorAll('[data-dc-focus]').forEach(x => x.classList.toggle('on', Number(x.dataset.dcFocus) === idx));
        const hit = markers[idx];
        if (hit) { map.flyTo(hit.pt, Math.max(map.getZoom(), 5), { duration: 0.55 }); hit.mk.openPopup(); }
      };
    });
  }

  root.querySelectorAll('[data-reroll]').forEach(b => b.onclick = () => {
    const idx = Number(b.dataset.reroll);
    const res = AtlasEngine.rerollSlot(idx);
    if (!res.ok) return showToast(res.msg);
    UI.pendingDrawFocusIdx = idx;
    showToast(`已轮换为【${res.card.title}】`);
    renderApp();
  });
}

/* ==================== 3. 浇筑 · 星仪契约陈列台（按状态分殿展架 + 四阶契约槽位栏） ==================== */
function renderActiveVault(root) {
  const s = AtlasEngine.getState();
  const now = Date.now();
  const tierKeys = ['stone', 'bronze', 'silver', 'gold', 'diamond'];

  const slotStripHtml = `
    <div class="vault-slot-strip">
      ${tierKeys.map(tk => {
        const tm = TIER_META[tk];
        const used = AtlasEngine.getActiveByTier(tk).length;
        const full = !tm.noDeadline && used >= tm.slots;
        return `
          <button type="button" class="vault-tier-pill tier-${tk} ${full ? 'is-full' : ''}" data-go-tier="${tk}" title="${full ? `${tm.short}槽位已满` : `点击前往${tm.name}`}">
            <span class="vtp-dot"></span>
            <span class="vtp-name">${tm.noDeadline ? '💎 钻石人生' : `${tm.short}契约槽`}</span>
            <strong>${tm.noDeadline ? `${used} 项` : `${used} / ${tm.slots}`}</strong>
            ${tm.noDeadline ? '<em class="vtp-add">＋ 自选</em>' : (!full ? '<em class="vtp-add">＋ 选卡</em>' : '<em class="vtp-full">已满</em>')}
          </button>`;
      }).join('')}
    </div>`;

  function renderSlotCard(slot) {
    const card = AtlasEngine.getCard(slot.cardId);
    const ti = TIER_META[slot.tier] || TIER_META.gold;
    const isNoDeadline = Boolean(ti.noDeadline || !slot.deadlineAt);
    const leftDays = isNoDeadline ? null : Math.max(0, Math.ceil((slot.deadlineAt - now) / 86400000));
    const prog = AtlasEngine.getSlotProgress(slot);
    const isReady = !!(slot.plan && slot.plan.readyToDepart);
    const readyDateTxt = slot.plan && slot.plan.startDate
      ? `${slot.plan.startDate}${slot.plan.departTime ? ` ${slot.plan.departTime}` : ''} · 待出行`
      : '万事俱备 · 待出行';
    const subStatus = isReady
      ? `✦ ${readyDateTxt}`
      : (slot.plan && slot.plan.startDate
        ? `✈ ${slot.plan.startDate} 出发 · ${slot.plan.days}天（${slot.plan.leaveCount === 0 ? '免请假' : `请${slot.plan.leaveCount}天假`}${slot.plan.hitRuneLabel ? ` · ✦${slot.plan.hitRuneLabel}` : ''}）`
        : '＋ 点此设定出发日期与每日行程');
    const forgeBarHtml = `
      <button type="button" class="vault-forge-bar ${isReady ? 'is-ready' : ''}" data-plan="${card.id}" title="打开浇筑行程工作台">
        <div class="vault-forge-top">
          <span>${isReady ? `✦ 图纸定稿 · ${prog.daysUntil != null && prog.daysUntil > 0 ? `距出发 ${prog.daysUntil} 天` : '静候启程'}` : `日程 ${prog.lockedDays}/${prog.totalDays} · 机酒 ${prog.bookDone}/${prog.bookTotal} · 清单 ${prog.msDone}/${prog.msTotal}`}</span>
          <strong>${prog.pct}%</strong>
        </div>
        <div class="vault-forge-track"><i style="width:${prog.pct}%"></i></div>
        <div style="font-size:12px;color:${isReady ? '#9cf5df' : '#e6d8bc'};text-align:left;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${subStatus}</div>
      </button>`;
    return `
      <div class="grand-slot">
        ${renderFullCardHTML(card, { domId: `act_${slot.uid}`, state: 'cast', castPlanMode: true })}
        ${forgeBarHtml}
        <div class="clean-meta-line">${isNoDeadline ? `💎 <strong style="color:#a8ecff">人生级远征 · 不设时限</strong> · ${ti.name}` : `⏳ 距封匣余 <strong style="color:#fce3a2">${leftDays} 天</strong> · ${ti.name}`}</div>
        <div class="clean-actions">
          <button type="button" class="craft-round" data-inspect-card="${card.id}" title="查看风物详情与图集" style="font-size:15px;font-weight:700">ℹ</button>
          <button class="craft-btn craft-gold" data-lit="${slot.uid}" data-cid="${card.id}">${iconSpan('awaken')}<span>完成浇筑</span></button>
          <button class="craft-round" data-more="${slot.uid}" title="延期或暂封归匣">${iconSpan('more')}</button>
        </div>
      </div>`;
  }

  const todayISO = fmtISO(new Date());
  const isSlotMelting = sl => {
    if (!sl || !sl.plan || !sl.plan.startDate) return false;
    const d0 = new Date(sl.plan.startDate + 'T00:00:00');
    const days = Math.max(1, Number(sl.plan.days) || 2);
    d0.setDate(d0.getDate() + days - 1);
    const endISO = fmtISO(d0);
    return todayISO >= sl.plan.startDate && todayISO <= endISO;
  };
  const meltingSlots = s.activeSlots.filter(isSlotMelting);
  const readySlots = s.activeSlots.filter(sl => !meltingSlots.includes(sl) && sl.plan && sl.plan.readyToDepart);
  const forgingSlots = s.activeSlots.filter(sl => !meltingSlots.includes(sl) && !readySlots.includes(sl) && sl.plan && (sl.plan.startDate || (sl.plan.milestones && sl.plan.milestones.some(m => m.done))));
  const rawSlots = s.activeSlots.filter(sl => !meltingSlots.includes(sl) && !readySlots.includes(sl) && !forgingSlots.includes(sl));

  const sections = [
    { key: 'melting', cls: 'altar-ready',   badge: '🔥 MELTING · 熔铸中',    title: '熔铸中 · 旅途随行', sub: '', items: meltingSlots },
    { key: 'ready',   cls: 'altar-ready',   badge: '✦ BLUEPRINT READY',    title: '图纸定稿 · 待出行', sub: '', items: readySlots },
    { key: 'forging', cls: 'altar-forging', badge: '📐 BLUEPRINT DESIGN',  title: '图纸设计中',        sub: '', items: forgingSlots },
    { key: 'raw',     cls: 'altar-raw',     badge: '◎ RAW BLANK',          title: '待绘图纸 · 素坯',   sub: '', items: rawSlots }
  ].filter(sec => sec.items.length > 0);

  const bodyHtml = !s.activeSlots.length
    ? `<div class="vault-altar-frame altar-empty">
         <div class="altar-corner tl"></div><div class="altar-corner tr"></div>
         <div class="altar-corner bl"></div><div class="altar-corner br"></div>
         <div class="altar-empty-body">
           <div class="altar-kicker">✦ ASTROLABE FORGE HALL ✦</div>
           <p class="serif" style="font-size:24px;color:#fff4d4;margin:8px 0 22px">星仪契约台空置中</p>
           <button class="craft-btn craft-gold" id="go-draw-now">${iconSpan('astrolabe')}<span>前往星盘选卡</span></button>
         </div>
       </div>`
    : `<div class="vault-altars-stack">
         ${sections.map(sec => `
           <section class="vault-altar-frame ${sec.cls}">
             <div class="altar-corner tl"></div><div class="altar-corner tr"></div>
             <div class="altar-corner bl"></div><div class="altar-corner br"></div>
             <header class="altar-head">
               <div>
                 <span class="altar-kicker">${sec.badge}</span>
                 <h3 class="serif">${sec.title} <em>(${sec.items.length})</em></h3>
               </div>
               ${sec.sub ? `<p>${sec.sub}</p>` : ''}
             </header>
             <div class="grand-cards-row">${sec.items.map(renderSlotCard).join('')}</div>
             ${sec.items.length > 1 ? `
               <div class="mobile-swipe-dots" data-vault-dots>
                 ${sec.items.map((_, i) => `<button type="button" class="ms-dot ${i === 0 ? 'on' : ''}" data-dot="${i}" aria-label="第 ${i + 1} 张"></button>`).join('')}
               </div>
               <div class="mobile-swipe-hint">← 左右滑动切换 ${sec.items.length} 张契约卡 →</div>` : ''}
           </section>`).join('')}
       </div>`;

  root.innerHTML = `
    <header class="sub-topbar">
      <button class="craft-btn back-btn" id="btn-back">← 返回地图</button>
      <div class="sub-title-center">
        <h2 class="serif">浇筑 · 在途契约殿</h2>
      </div>
      <div class="sub-right-tools">
        <span class="token-pill">缓期封蜡 <strong>${s.tokens.extend}</strong></span>
      </div>
    </header>
    ${slotStripHtml}
    <main class="grand-stage vault-stage">${bodyHtml}</main>`;

  bind3DCards(root, cardId => openAppPlanner(AtlasEngine.getCard(cardId), renderApp));
  root.querySelectorAll('[data-go-tier]').forEach(b => {
    b.onclick = () => {
      UI.drawFilter.poolKey = b.dataset.goTier;
      AtlasEngine.getState().draft = null;
      goView('draw');
    };
  });
  root.querySelectorAll('[data-selfpick-card]').forEach(b => {
    b.onclick = () => handlePickCard(b.dataset.selfpickCard);
  });
  root.querySelectorAll('[data-inspect-card]').forEach(b => {
    b.onclick = () => {
      const card = AtlasEngine.getCard(b.dataset.inspectCard);
      openQuickInspectSheet(card, {
        mode: 'cast',
        onPrimary: () => openAppPlanner(card, renderApp)
      });
    };
  });
  root.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => openAppPlanner(AtlasEngine.getCard(b.dataset.plan), renderApp));
  root.querySelector('#btn-back').onclick = () => goView('home');
  const gd = root.querySelector('#go-draw-now'); if (gd) gd.onclick = () => goView('draw');
  root.querySelectorAll('[data-lit]').forEach(b => b.onclick = () => {
    const card = AtlasEngine.getCard(b.dataset.cid);
    openLightUpModal({
      uid: b.dataset.lit, card, isBackfill: false,
      onDone: res => { renderApp(); showAwakenCeremony(card, res, false); }
    });
  });
  root.querySelectorAll('[data-more]').forEach(b => b.onclick = () => openSlotMoreDrawer(b.dataset.more));

  // 手机端：为每个有多张契约卡的分殿绑定横滑圆点指示器与点击居中切换
  root.querySelectorAll('.vault-altar-frame').forEach(secEl => {
    const row = secEl.querySelector('.grand-cards-row');
    const dots = [...secEl.querySelectorAll('[data-vault-dots] .ms-dot')];
    if (!row || !dots.length) return;
    const slots = [...row.querySelectorAll('.grand-slot')];
    dots.forEach((d, idx) => {
      d.onclick = () => {
        if (slots[idx]) slots[idx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      };
    });
    let rafId = 0;
    row.addEventListener('scroll', () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const center = row.scrollLeft + row.clientWidth / 2;
        let best = 0, minD = Infinity;
        slots.forEach((sl, i) => {
          const d = Math.abs(sl.offsetLeft + sl.offsetWidth / 2 - center);
          if (d < minD) { minD = d; best = i; }
        });
        dots.forEach((dot, i) => dot.classList.toggle('on', i === best));
      });
    }, { passive: true });
  });
}

/* ==================== 4. 纯净典藏画廊（无小按钮污染，满画幅大卡列阵） ==================== */
function renderAtlasGallery(root) {
  const f = UI.atlasFilter;
  const s = AtlasEngine.getState();
  const all = AtlasEngine.getAllCards();
  const litCnt = Object.values(s.collection).filter(x => x.status === 'lit').length;
  const isMapMode = UI.atlasMode === 'map';

  const filtered = all.filter(c => {
    const isLit = !!(s.collection[c.id] && s.collection[c.id].status === 'lit');
    const isAct = AtlasEngine.isActive(c.id);
    if (!isLit && !isAct && !AtlasEngine.isCardUnlockedByPack(c, f.show3Star)) return false;
    if (f.tier !== 'all' && c.tier !== f.tier) return false;
    if (f.cat !== 'all' && c.category !== f.cat) return false;
    if (f.status === 'lit' && !isLit) return false;
    if (f.status === 'unlit' && isLit) return false;
    if (f.search && !`${c.title} ${c.subtitle} ${c.localName || ''} ${c.gateway || ''} ${c.id}`.toLowerCase().includes(f.search.toLowerCase())) return false;
    return true;
  });

  const TIER_RANK = { diamond: 5, gold: 4, silver: 3, bronze: 2, stone: 1 };
  const getLitDate = id => {
    const col = s.collection[id];
    if (!col || col.status !== 'lit' || !col.logs || !col.logs.length) return '';
    return col.logs[0].date || '';
  };
  const sortKey = f.sort || 'lit_desc';
  filtered.sort((a, b) => {
    const la = getLitDate(a.id), lb = getLitDate(b.id);
    if (sortKey === 'lit_desc') {
      if (la !== lb) return lb.localeCompare(la);
      return (TIER_RANK[b.tier] - TIER_RANK[a.tier]) || (b.stars - a.stars);
    }
    if (sortKey === 'lit_asc') {
      if (!!la !== !!lb) return la ? -1 : 1;
      if (la !== lb) return la.localeCompare(lb);
      return (TIER_RANK[b.tier] - TIER_RANK[a.tier]) || (b.stars - a.stars);
    }
    if (sortKey === 'tier_desc') {
      return (TIER_RANK[b.tier] - TIER_RANK[a.tier]) || (b.stars - a.stars) || lb.localeCompare(la);
    }
    if (sortKey === 'stars_desc') {
      return (b.stars - a.stars) || (TIER_RANK[b.tier] - TIER_RANK[a.tier]) || lb.localeCompare(la);
    }
    if (sortKey === 'region') {
      return (a.regionId || '').localeCompare(b.regionId || '') || (TIER_RANK[b.tier] - TIER_RANK[a.tier]);
    }
    return 0;
  });

  const availTotal = all.filter(c => AtlasEngine.isCardUnlockedByPack(c, f.show3Star)).length;
  const showUnowned = f.status !== 'lit';

  const mapModeBody = `
    <div class="atlas-map-hint">
      ${litCnt ? `共 ${litCnt} 处已点亮足迹 · 悬停跳动照片预览 · 点击放最大并下载原图` : '当前尚无已点亮足迹，前往星盘启程或切回画廊补登过往回忆'}
    </div>`;

  const isCompact = UI.atlasDensity === 'compact';
  const TIER_SHORT = { stone: '石', bronze: '铜', silver: '银', gold: '金', diamond: '钻' };
  const BATCH_SIZE = isCompact ? 36 : 24;

  function renderGalCardHTML(c) {
    const col = AtlasEngine.getCol(c.id);
    const isLit = !!(col && col.status === 'lit');
    const act = AtlasEngine.isActive(c.id);
    const eqChromaId = isLit ? col.equippedChromaId : null;
    const activeRune = eqChromaId
      ? (c.runes || []).find(r => r.id === eqChromaId)
      : (isLit && col.unlockedChromaIds && col.unlockedChromaIds.length
        ? (c.runes || []).find(r => r.id === col.unlockedChromaIds[0]) : null);
    const hasChromaFx = !!(isLit && activeRune);
    const art = isCompact && typeof getThumbArtUrl === 'function'
      ? getThumbArtUrl(c, eqChromaId)
      : getCardArtUrl(c, eqChromaId);
    const pill = isLit
      ? (hasChromaFx
        ? `<span class="gal-pill chroma">${isCompact ? '❖ 炫彩' : `❖ ${activeRune.label}`}</span>`
        : (col.litOrigin === 'memory_backfill' ? `<span class="gal-pill mem">追忆印</span>` : `<span class="gal-pill lit">${isCompact ? '✦' : '✦ 已拥有'}</span>`))
      : (act ? `<span class="gal-pill act">在途</span>` : '');
    const chromaLayer = (!isCompact && hasChromaFx)
      ? `<div class="gal-chroma-atmo atmo-${activeRune.fx || 'gold_dust'}"></div>
         <canvas class="gal-fx-canvas" data-chroma-fx="${activeRune.fx || 'gold_dust'}" data-chroma-label="${(activeRune.label || '').replaceAll('"', '')}"></canvas>` : '';
    const ornamentHtml = isCompact ? '' : renderGalleryFrameOrnament(c.tier, c.stars, isLit);
    const compactTierChip = isCompact
      ? `<span class="gal-compact-tier tier-${c.tier}">${TIER_SHORT[c.tier] || '金'}${c.stars === 5 ? '·5★' : ''}</span>`
      : '';
    const cardPhotos = (!isCompact && isLit) ? AtlasEngine.getCardPhotos(c.id) : [];
    const photoFanHtml = cardPhotos.length
      ? `<div class="gal-photo-fan" data-open-photos="${c.id}" title="展开此行 ${cardPhotos.length} 张实拍照片">
           ${cardPhotos.slice(0, 3).map(u => `<div class="gal-fan-thumb"><img src="${u}" alt="实拍" loading="lazy"/></div>`).join('')}
           <span class="gal-fan-count">📷 ${cardPhotos.length}</span>
         </div>` : '';
    return `
      <article class="gal-card tier-${c.tier} star-${c.stars} ${isLit ? 'is-lit' : ''} ${hasChromaFx ? 'has-chroma' : ''} ${cardPhotos.length ? 'has-photo-fan' : ''}" data-open="${c.id}">
        ${ornamentHtml}
        <div class="gal-inner">
          <img src="${art}" alt="${c.title}" loading="lazy" decoding="async"/>
          ${chromaLayer}
          ${compactTierChip}
          ${pill}
          <div class="gal-veil">
            <div class="gal-title serif">${c.title}</div>
            <div class="gal-sub">${c.subtitle}</div>
            <div class="gal-stars">${'✦'.repeat(c.stars)}</div>
          </div>
        </div>
        ${photoFanHtml}
      </article>`;
  }

  let renderedCount = Math.min(filtered.length, BATCH_SIZE);
  const galleryBody = `
    <section class="gallery-wrap ${isCompact ? 'is-compact' : 'is-showcase'}">
      ${!filtered.length ? `<div style="text-align:center;padding:64px 20px;color:#bfb4a0;font-size:15px">当前尚未拥有符合条件的典藏卡，点击右上角「☰ 工具」可开启显示未拥有或补登过往足迹。</div>` : ''}
      <div class="gallery-grid ${isCompact ? 'mode-compact' : 'mode-showcase'}" id="atlas-gal-grid">
        ${filtered.slice(0, renderedCount).map(renderGalCardHTML).join('')}
      </div>
      ${renderedCount < filtered.length ? `<div class="gal-load-sentinel" id="gal-sentinel">下滑加载更多典藏（${renderedCount} / ${filtered.length}）...</div>` : ''}
    </section>`;

  const modeMeta = isMapMode
    ? { label: '🗺 足迹地图', nextHint: '点击切换为「展柜大卡」' }
    : (isCompact
      ? { label: '▦ 精览小图', nextHint: '点击切换为「足迹地图」' }
      : { label: '✦ 展柜大卡', nextHint: '点击切换为「精览小图」' });

  const SORT_OPTS = [
    { key: 'lit_desc', label: '↓ 最新点亮' },
    { key: 'lit_asc',  label: '↑ 最早点亮' },
    { key: 'tier_desc', label: '◆ 按品级' },
    { key: 'stars_desc', label: '★ 按星级' },
    { key: 'region',   label: '◎ 按大区' }
  ];
  const curSortOpt = SORT_OPTS.find(x => x.key === sortKey) || SORT_OPTS[0];

  root.innerHTML = `
    <header class="sub-topbar atlas-topbar">
      <button class="craft-btn back-btn" id="btn-back">← 返回地图</button>
      <div class="sub-title-center">
        <h2 class="serif" style="${isMapMode ? 'color:#2b1808;text-shadow:0 1px 0 rgba(255,248,226,.85)' : ''}">收藏 · ${isMapMode ? '足迹照片地图' : '星图典藏'}</h2>
        <p style="${isMapMode ? 'color:#4a2e12;font-weight:600' : ''}">已拥有 ${litCnt} / ${availTotal}</p>
      </div>
      <div class="sub-right-tools">
        <button class="seg-pill on mode-cycle-pill" id="btn-mode-cycle" title="${modeMeta.nextHint}">
          <span>${modeMeta.label}</span><span class="mc-loop">↻</span>
        </button>
        ${!isMapMode ? `
          <button type="button" class="atlas-sort-sel atlas-sort-btn" id="atlas-sort-btn" title="切换典藏排序方式" aria-haspopup="listbox">
            <span>${curSortOpt.label}</span><span class="asb-caret">▾</span>
          </button>` : ''}
        ${!isMapMode ? `<button class="craft-round" id="btn-atlas-filter" title="筛选与搜索">${iconSpan('filter')}</button>` : ''}
        <button class="seg-pill" id="btn-atlas-sidebar" title="展开藏品工具侧栏（战报 / 展柜 / 自建足迹 / 勋章墙）">☰ 工具</button>
      </div>
    </header>
    ${isMapMode ? mapModeBody : galleryBody}`;

  if (!isMapMode && !isCompact && typeof ChromaFX !== 'undefined') ChromaFX.mountAll(root);
  root.querySelector('#btn-back').onclick = () => { UI.atlasMode = 'gallery'; goView('home'); };
  root.querySelector('#btn-mode-cycle').onclick = () => {
    if (!isMapMode && !isCompact) {
      UI.atlasMode = 'gallery'; UI.atlasDensity = 'compact';
      try { localStorage.setItem('zhutu_atlas_density', 'compact'); } catch (_) {}
      showToast('已切换为「精览小图」视角');
    } else if (!isMapMode && isCompact) {
      UI.atlasMode = 'map';
      showToast('已切换为「足迹照片地图」视角');
    } else {
      UI.atlasMode = 'gallery'; UI.atlasDensity = 'showcase';
      try { localStorage.setItem('zhutu_atlas_density', 'showcase'); } catch (_) {}
      showToast('已切换为「展柜大卡」视角');
    }
    goView('atlas');
  };
  const sortBtn = root.querySelector('#atlas-sort-btn');
  if (sortBtn) {
    sortBtn.onclick = e => {
      e.stopPropagation();
      const oldMenu = document.getElementById('atlas-sort-menu');
      if (oldMenu) { oldMenu.remove(); return; }
      const rect = sortBtn.getBoundingClientRect();
      const wrap = document.createElement('div');
      wrap.id = 'atlas-sort-menu';
      wrap.className = 'atlas-sort-backdrop';
      const popLeft = Math.max(12, Math.min(rect.left, window.innerWidth - 184));
      const popTop = Math.min(rect.bottom + 8, window.innerHeight - 250);
      wrap.innerHTML = `
        <div class="atlas-sort-popover" role="listbox" style="left:${popLeft}px;top:${popTop}px">
          ${SORT_OPTS.map(opt => `
            <button type="button" class="atlas-sort-opt ${opt.key === sortKey ? 'on' : ''}" data-sort-val="${opt.key}">
              <span>${opt.label}</span>
              ${opt.key === sortKey ? '<span class="aso-chk">✓</span>' : ''}
            </button>`).join('')}
        </div>`;
      wrap.onclick = ev => { if (ev.target === wrap) wrap.remove(); };
      wrap.querySelectorAll('[data-sort-val]').forEach(b => {
        b.onclick = () => {
          UI.atlasFilter.sort = b.dataset.sortVal;
          wrap.remove();
          renderApp();
        };
      });
      document.body.appendChild(wrap);
    };
  }
  const af = root.querySelector('#btn-atlas-filter');
  if (af) af.onclick = openAtlasFilterDrawer;
  root.querySelector('#btn-atlas-sidebar').onclick = () => openAtlasToolsSidebar(showUnowned, isMapMode);

  // 事件委托 + IntersectionObserver 分批懒加载（避免全量挂载百余张卡导致手机卡顿）
  const galGrid = root.querySelector('#atlas-gal-grid');
  if (galGrid) {
    galGrid.onclick = e => {
      const pf = e.target.closest('[data-open-photos]');
      if (pf) {
        e.stopPropagation();
        const card = AtlasEngine.getCard(pf.dataset.openPhotos);
        const col = AtlasEngine.getCol(card.id);
        const photos = AtlasEngine.getCardPhotos(card.id);
        if (photos.length && typeof openPhotoShowcaseLightbox === 'function') {
          openPhotoShowcaseLightbox(card, col, photos, renderApp);
        }
        return;
      }
      const tile = e.target.closest('[data-open]');
      if (tile) openCardDetailModal(AtlasEngine.getCard(tile.dataset.open), renderApp, filtered);
    };
  }
  const sentinel = root.querySelector('#gal-sentinel');
  if (sentinel && galGrid && renderedCount < filtered.length) {
    const appendMore = () => {
      if (renderedCount >= filtered.length || !document.body.contains(galGrid)) return;
      const nextEnd = Math.min(filtered.length, renderedCount + BATCH_SIZE);
      const html = filtered.slice(renderedCount, nextEnd).map(renderGalCardHTML).join('');
      galGrid.insertAdjacentHTML('beforeend', html);
      renderedCount = nextEnd;
      if (!isCompact && typeof ChromaFX !== 'undefined') ChromaFX.mountAll(galGrid);
      if (renderedCount >= filtered.length) {
        sentinel.remove();
        if (io) io.disconnect();
      } else {
        sentinel.textContent = `下滑加载更多典藏（${renderedCount} / ${filtered.length}）...`;
      }
    };
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(entries => {
        if (entries.some(en => en.isIntersecting)) appendMore();
      }, { rootMargin: '420px 0px' });
      io.observe(sentinel);
    } else {
      sentinel.onclick = appendMore;
    }
  }
}

function openAtlasToolsSidebar(showUnowned, isMapMode) {
  const old = document.getElementById('atlas-side-overlay'); if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'atlas-side-overlay';
  ov.className = 'atlas-side-overlay';
  ov.innerHTML = `
    <aside class="atlas-side-drawer">
      <div class="asd-head">
        <h3 class="serif">✦ 藏品工具栏</h3>
        <button type="button" class="pl-close" id="asd-close" title="关闭">×</button>
      </div>
      <button type="button" class="asd-item" id="asd-report">
        <span class="asd-ico">✦</span>
        <span class="asd-txt"><strong>年度远征战报</strong><span>一键生成足迹航线与镇馆藏卡长图</span></span>
      </button>
      <button type="button" class="asd-item" id="asd-binders">
        <span class="asd-ico">❖</span>
        <span class="asd-txt"><strong>自定义主题展柜</strong><span>自选 3–6 张藏卡策展并导出拼图海报</span></span>
      </button>
      <button type="button" class="asd-item" id="asd-medals">
        <span class="asd-ico">◈</span>
        <span class="asd-txt"><strong>星线羁绊勋章墙</strong><span>查看全球连线羁绊进度与浮雕勋章</span></span>
      </button>
      <button type="button" class="asd-item" id="asd-custom">
        <span class="asd-ico">＋</span>
        <span class="asd-txt"><strong>自建库外足迹</strong><span>录入星图之外的城市并在地图落点点亮</span></span>
      </button>
      ${!isMapMode ? `
        <div class="asd-divider"></div>
        <button type="button" class="asd-item ${showUnowned ? 'on' : ''}" id="asd-unowned">
          <span class="asd-ico">${showUnowned ? '◉' : '◎'}</span>
          <span class="asd-txt"><strong>${showUnowned ? '正在显示全部（含未拥有）' : '仅看已拥有藏品'}</strong><span>点此切换是否展示待探索的未点亮卡片</span></span>
        </button>` : ''}
    </aside>`;
  const close = () => ov.remove();
  ov._onEscClose = close;
  ov.onclick = e => { if (e.target === ov) close(); };
  ov.querySelector('#asd-close').onclick = close;
  ov.querySelector('#asd-report').onclick = () => { close(); LazyMod.openReport(); };
  ov.querySelector('#asd-binders').onclick = () => { close(); LazyMod.openBinder('binders'); };
  ov.querySelector('#asd-medals').onclick = () => { close(); LazyMod.openBinder('medals'); };
  ov.querySelector('#asd-custom').onclick = () => { close(); LazyMod.openCustomFootprint({}, () => renderApp()); };
  const unBtn = ov.querySelector('#asd-unowned');
  if (unBtn) unBtn.onclick = () => { close(); UI.atlasFilter.status = UI.atlasFilter.status === 'lit' ? 'all' : 'lit'; renderApp(); };
  document.body.appendChild(ov);
}

/* ==================== 5. 收纳低频项的极简浮层抽屉 ==================== */
function openDrawer(innerHtml, bindFn) {
  const old = document.getElementById('app-modal-overlay'); if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'app-modal-overlay'; ov.className = 'planner-overlay';
  ov.innerHTML = `<div class="drawer-panel">${innerHtml}</div>`;
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
  if (bindFn) bindFn(ov);
}

function openDirectSearchDrawer() {
  const all = AtlasEngine.getAllCards();
  openDrawer(`
    <h3 class="serif">定向寻卡</h3>
    <div class="drawer-row">
      <input type="text" id="ds-input" placeholder="输入城市或特色（如 京都 / 瑞士 / 敦煌 / 海岛）..." autofocus />
    </div>
    <div id="ds-list" style="max-height:46vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px"></div>
    <div class="modal-footer-bar">
      <button class="craft-btn back-btn" id="ds-back">← 返回</button>
      <span style="font-size:12px;color:#a79e8d">点击目的地即可查阅并选卡</span>
    </div>
  `, ov => {
    ov.querySelector('#ds-back').onclick = () => ov.remove();
    const inp = ov.querySelector('#ds-input');
    const listBox = ov.querySelector('#ds-list');

    function updateList() {
      const q = (inp.value || '').trim().toLowerCase();
      const hits = all.filter(c => {
        if (!q) return c.stars === 5 && c.isDefaultActive;
        return `${c.title} ${c.subtitle} ${c.highlight} ${c.id}`.toLowerCase().includes(q);
      }).slice(0, 18);

      if (!hits.length) {
        const rawQ = (inp.value || '').trim();
        listBox.innerHTML = `
          <div style="text-align:center;padding:22px;color:#9c9484;font-size:13.5px">
            <div style="margin-bottom:12px">官方星库中暂未收录「${rawQ}」</div>
            <button type="button" class="craft-btn craft-gold" id="ds-create-custom" style="padding:9px 20px;min-height:42px;font-size:14px">＋ 自建【${rawQ}】足迹并自动定位</button>
          </div>`;
        const cb = listBox.querySelector('#ds-create-custom');
        if (cb) cb.onclick = () => {
          ov.remove();
          LazyMod.openCustomFootprint({ title: rawQ, autoGeocode: true }, () => renderApp());
        };
        return;
      }
      listBox.innerHTML = hits.map(c => {
        const ti = TIER_META[c.tier];
        const act = AtlasEngine.isActive(c.id);
        const lit = AtlasEngine.getCol(c.id)?.status === 'lit';
        const stTag = act ? '浇筑中' : lit ? '已拥有' : `${c.minDays}天 · ¥${c.budgetCNY}`;
        return `
          <div class="direct-res-item" data-pick-id="${c.id}">
            <div>
              <strong class="serif" style="font-size:16px;color:#fff4d6">${c.title}</strong>
              <span style="font-size:12px;color:#e7c475;margin-left:6px">${ti.short} · ${'✦'.repeat(c.stars)}</span>
              <div style="font-size:12px;color:#b5ab96;margin-top:2px">${c.subtitle}</div>
            </div>
            <span style="font-size:12px;color:#9eeeff;white-space:nowrap">${stTag}</span>
          </div>`;
      }).join('');

      listBox.querySelectorAll('[data-pick-id]').forEach(el => {
        el.onclick = () => {
          const card = AtlasEngine.getCard(el.dataset.pickId);
          ov.remove();
          if (AtlasEngine.isActive(card.id)) {
            goView('active'); setTimeout(() => openAppPlanner(card, renderApp), 120);
          } else {
            openMapSpotCard({ card, kind: 'direct' }, { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 });
          }
        };
      });
    }
    inp.oninput = updateList;
    updateList();
    setTimeout(() => inp.focus(), 50);
  });
}

function openDrawFilterDrawer() {
  const f = UI.drawFilter;
  openDrawer(`
    <h3 class="serif">选卡偏好筛选</h3>
    <div class="drawer-row"><span>当季限定目标月份</span>
      <select id="df-m">${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${f.month===i+1?'selected':''}>${i+1} 月</option>`).join('')}</select>
    </div>
    <div class="drawer-row"><span>预算上限</span>
      <select id="df-b">
        <option value="" ${f.maxBudget===''?'selected':''}>不限预算</option>
        <option value="B1" ${f.maxBudget==='B1'?'selected':''}>B1 ≤¥1,500</option>
        <option value="B2" ${f.maxBudget==='B2'?'selected':''}>B2 ≤¥5,000</option>
        <option value="B3" ${f.maxBudget==='B3'?'selected':''}>B3 ≤¥15,000</option>
      </select>
    </div>
    <div class="drawer-row"><span>形态偏好</span>
      <select id="df-c">
        <option value="" ${!f.cats.length?'selected':''}>全部四大形态</option>
        <option value="nature" ${f.cats[0]==='nature'?'selected':''}>▲ 风光</option>
        <option value="resort" ${f.cats[0]==='resort'?'selected':''}>≈ 度假</option>
        <option value="culture" ${f.cats[0]==='culture'?'selected':''}>◈ 人文</option>
        <option value="metropolis" ${f.cats[0]==='metropolis'?'selected':''}>✦ 都市</option>
      </select>
    </div>
    <label style="display:flex;align-items:center;gap:8px;font-size:14px;margin:12px 0 8px;cursor:pointer">
      <input type="checkbox" id="df-5" ${f.prefer5Star?'checked':''}/> ★ 五星优先（优先出现 5★ 典藏）
    </label>
    <label style="display:flex;align-items:center;gap:8px;font-size:14px;margin:0 0 8px;cursor:pointer">
      <input type="checkbox" id="df-rv" ${f.allowRevisitChroma?'checked':''}/> ❖ 当季限定允许重游已点亮地点（刷未解锁炫彩）
    </label>
    <label style="display:flex;align-items:center;gap:8px;font-size:14px;margin:0 0 6px;cursor:pointer">
      <input type="checkbox" id="df-3" ${f.include3Star?'checked':''}/> 纳入 3★ 备选库（扩容至全量 298 城）
    </label>
    <div class="modal-footer-bar">
      <button class="craft-btn back-btn" id="df-back">← 返回</button>
      <button class="craft-btn craft-gold" id="df-ok" style="padding:10px 24px;min-height:44px;font-size:15px">应用筛选</button>
    </div>
  `, ov => {
    ov.querySelector('#df-back').onclick = () => ov.remove();
    ov.querySelector('#df-ok').onclick = () => {
      f.month = Number(ov.querySelector('#df-m').value);
      f.maxBudget = ov.querySelector('#df-b').value;
      const c = ov.querySelector('#df-c').value;
      f.cats = c ? [c] : [];
      f.prefer5Star = ov.querySelector('#df-5').checked;
      f.allowRevisitChroma = ov.querySelector('#df-rv').checked;
      f.include3Star = ov.querySelector('#df-3').checked;
      AtlasEngine.getState().draft = null;
      ov.remove(); renderApp();
    };
  });
}

function openAtlasFilterDrawer() {
  const f = UI.atlasFilter;
  openDrawer(`
    <h3 class="serif">典藏筛选与搜索</h3>
    <div class="drawer-row"><span>搜索城名</span><input type="text" id="af-s" value="${f.search}" placeholder="输入城市名..."/></div>
    <div class="drawer-row"><span>收藏状态</span>
      <select id="af-st">
        <option value="all" ${f.status==='all'?'selected':''}>全部坐标</option>
        <option value="lit" ${f.status==='lit'?'selected':''}>仅看已点亮收藏</option>
        <option value="unlit" ${f.status==='unlit'?'selected':''}>仅看未点亮</option>
      </select>
    </div>
    <div class="drawer-row"><span>假期品阶</span>
      <select id="af-t">
        <option value="all" ${f.tier==='all'?'selected':''}>全部五阶</option>
        <option value="stone" ${f.tier==='stone'?'selected':''}>岩石 · 周末</option>
        <option value="bronze" ${f.tier==='bronze'?'selected':''}>青铜 · 短假</option>
        <option value="silver" ${f.tier==='silver'?'selected':''}>白银 · 长假</option>
        <option value="gold" ${f.tier==='gold'?'selected':''}>黄金 · 超长假</option>
        <option value="diamond" ${f.tier==='diamond'?'selected':''}>💎 钻石 · 人生级</option>
      </select>
    </div>
    <label style="display:flex;align-items:center;gap:8px;font-size:14px;margin:14px 0 6px;cursor:pointer">
      <input type="checkbox" id="af-3" ${f.show3Star?'checked':''}/> 展开全量 298 城（含 3★ 备选层）
    </label>
    <div class="modal-footer-bar">
      <button class="craft-btn back-btn" id="af-back">← 返回</button>
      <button class="craft-btn craft-gold" id="af-ok" style="padding:10px 24px;min-height:44px;font-size:15px">确认筛选</button>
    </div>
  `, ov => {
    ov.querySelector('#af-back').onclick = () => ov.remove();
    ov.querySelector('#af-ok').onclick = () => {
      f.search = ov.querySelector('#af-s').value.trim();
      f.status = ov.querySelector('#af-st').value;
      f.tier = ov.querySelector('#af-t').value;
      f.show3Star = ov.querySelector('#af-3').checked;
      ov.remove(); renderApp();
    };
  });
}

function openSlotMoreDrawer(uid) {
  const slot = AtlasEngine.getState().activeSlots.find(s => s.uid === uid);
  if (!slot) return;
  const ti = TIER_META[slot.tier];
  openDrawer(`
    <h3 class="serif">契约管理 · ${AtlasEngine.getCard(slot.cardId).title}</h3>
    <p style="font-size:14px;color:#bfb4a0;margin-bottom:18px">当前已延期 ${slot.extendedCount}/2 次 · 暂封归匣无惩罚，卡片将柔和退回星池。</p>
    <div style="display:flex;flex-direction:column;gap:12px">
      <button class="craft-btn craft-azure" id="sm-ext">🕯 启用缓期封蜡（延长 +${ti.extendDays} 天）</button>
      <button class="craft-btn" id="sm-sh">暂封归匣（退回卡池）</button>
    </div>
    <div class="modal-footer-bar">
      <button class="craft-btn back-btn" id="sm-back">← 返回</button>
    </div>
  `, ov => {
    ov.querySelector('#sm-back').onclick = () => ov.remove();
    ov.querySelector('#sm-ext').onclick = () => {
      const res = AtlasEngine.extendSlot(uid);
      ov.remove(); showToast(res.ok ? `已延期 +${res.addedDays} 天` : res.msg); renderApp();
    };
    ov.querySelector('#sm-sh').onclick = () => {
      const res = AtlasEngine.shelveSlot(uid);
      ov.remove(); if (res.ok) showToast(`【${res.card.title}】已暂封归匣`); renderApp();
    };
  });
}

function openLinkLinesDrawer() {
  const lines = AtlasEngine.computeLinkLines();
  openDrawer(`
    <h3 class="serif">✦ 15 条星线羁绊</h3>
    <div style="max-height:54vh;overflow-y:auto;display:flex;flex-direction:column;gap:9px;padding-right:4px">
      ${lines.map(ln => `
        <div class="line-card ${ln.done?'done':''}" style="font-size:13.5px;padding:11px 14px">
          <div style="display:flex;justify-content:space-between;color:#fce8bc">
            <strong>${ln.done?'✦ ':''}${ln.name}</strong><span>${ln.current} / ${ln.total}</span>
          </div>
          <div style="color:#aaa08d;margin-top:3px">称号：${ln.title}</div>
        </div>`).join('')}
    </div>
    <div class="modal-footer-bar">
      <button class="craft-btn back-btn" id="ll-back">← 返回</button>
    </div>
  `, ov => {
    ov.querySelector('#ll-back').onclick = () => ov.remove();
  });
}

function applyFontPreset(preset) {
  const p = preset || localStorage.getItem('zhu_tu_font_preset') || 'huiwen';
  document.body.setAttribute('data-font-preset', p);
  try { localStorage.setItem('zhu_tu_font_preset', p); } catch {}
}

function openSettingsDrawer() {
  const curFont = localStorage.getItem('zhu_tu_font_preset') || 'huiwen';
  const curMapStyle = ExpeditionMap.getMapStyle ? ExpeditionMap.getMapStyle() : 'physical';
  const packs = AtlasEngine.getPacks();
  const onPacks = packs.filter(p => AtlasEngine.isPackEnabled(p.id)).length;
  const usedKB = AtlasEngine.getStorageUsageKB ? AtlasEngine.getStorageUsageKB() : 0;

  openDrawer(`
    <h3 class="serif">星图设置与跨端备份</h3>
    <div class="drawer-row">
      <span>8 大全球地域拓展包（已开启 ${onPacks} / ${packs.length}）</span>
      <button type="button" class="craft-btn craft-azure" id="st-packs" style="min-height:44px;padding:9px 16px;font-size:14.5px;margin-top:4px">
        ❖ 打开地域拓展包工坊
      </button>
    </div>
    <div class="drawer-row">
      <span>跨设备存档备份与恢复（本地已用 ${usedKB} KB / 5,120 KB）</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
        <button type="button" class="seg-pill on" id="st-export">⬇ 导出存档 (.json)</button>
        <label class="seg-pill" style="cursor:pointer">⬆ 导入恢复存档<input type="file" id="st-import" accept=".json,application/json" style="display:none"/></label>
      </div>
    </div>
    <div class="drawer-row">
      <span>☁ 星图云端同步（Cloudflare D1 · 换手机/清缓存零丢档）</span>
      ${(() => {
        const sc = typeof CloudSync !== 'undefined' ? CloudSync.getCode() : '';
        const rev = typeof CloudSync !== 'undefined' ? CloudSync.getRev() : 0;
        const lastAt = typeof CloudSync !== 'undefined' ? CloudSync.getLastAt() : 0;
        const tsTxt = lastAt ? new Date(lastAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '未同步';
        return sc ? `
          <div style="font-size:12.5px;color:#9cf5df;margin:4px 0">同步码：<strong style="letter-spacing:.06em;color:#ffe59e">${sc}</strong>（v${rev} · ${tsTxt}）</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
            <button type="button" class="seg-pill on" id="st-sync-copy">📋 复制同步码</button>
            <button type="button" class="seg-pill" id="st-sync-push">⬆ 立即上传</button>
            <button type="button" class="seg-pill" id="st-sync-pull">⬇ 拉取云端</button>
            <button type="button" class="seg-pill" id="st-sync-unbind">解绑</button>
          </div>` : `
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;align-items:center">
            <button type="button" class="seg-pill on" id="st-sync-enable">☁ 一键开启云同步</button>
            <input type="text" id="st-sync-code-inp" class="arc-input" placeholder="输入已有同步码恢复" style="width:158px;padding:5px 8px;font-size:12px"/>
            <button type="button" class="seg-pill" id="st-sync-restore">恢复</button>
          </div>`;
      })()}
    </div>
    <div class="drawer-row">
      <span>地图羊皮纸地形风格与源（国内无代理推荐「国内极速」）</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
        <button class="seg-pill ${curMapStyle==='physical'?'on':''}" data-ms="physical">古羊皮自然地貌</button>
        <button class="seg-pill ${curMapStyle==='relief'?'on':''}" data-ms="relief">纯雕塑山影浮雕</button>
        <button class="seg-pill ${curMapStyle==='amap'?'on':''}" data-ms="amap">⚡ 国内极速羊皮图</button>
      </div>
    </div>
    <div class="drawer-row">
      <span>字体风格切换（实时生效）</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
        <button class="seg-pill ${curFont==='huiwen'?'on':''}" data-fp="huiwen">汇文明朝雕版</button>
        <button class="seg-pill ${curFont==='zhuque'?'on':''}" data-fp="zhuque">朱雀仿宋</button>
        <button class="seg-pill ${curFont==='noto'?'on':''}" data-fp="noto">思源厚宋(离线)</button>
      </div>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">
      <button class="craft-btn craft-bronze" id="st-pwa" style="min-height:46px;padding:10px 18px;font-size:15px">📱 添加到手机主屏幕（PWA 全屏模式）</button>
      <button class="craft-btn" id="st-tut" style="min-height:44px;padding:10px 18px;font-size:14.5px;border-color:rgba(126,242,214,.48);color:#b8fff0">✦ 重温六幕新手教程（模拟点亮）</button>
      <button class="craft-btn craft-azure" id="st-profile" style="min-height:46px;padding:10px 18px;font-size:15px">查看 / 重新建档行者资料</button>
      <button class="craft-btn craft-gold" id="st-demo" style="min-height:46px;padding:10px 18px;font-size:15px">载入四卡标杆示范档</button>
      <button class="craft-btn" id="st-reset" style="min-height:46px;padding:10px 18px;font-size:15px">清空本地存档重新建档</button>
    </div>
    <div class="modal-footer-bar">
      <button class="craft-btn back-btn" id="st-back">← 返回</button>
    </div>
  `, ov => {
    ov.querySelector('#st-back').onclick = () => ov.remove();
    ov.querySelector('#st-packs').onclick = () => { ov.remove(); openPackWorkshopModal(renderApp); };
    const syncEnable = ov.querySelector('#st-sync-enable');
    if (syncEnable) syncEnable.onclick = async () => {
      if (typeof CloudSync === 'undefined') return;
      const code = CloudSync.generateCode();
      CloudSync.setCode(code);
      showToast('⏳ 正在上传存档至 Cloudflare D1…');
      const r = await CloudSync.pushNow(AtlasEngine.getState(), { force: true });
      if (r.ok) {
        try { await navigator.clipboard.writeText(code); } catch (_) {}
        showToast(`☁ 云同步已开启（同步码 ${code} 已复制）`, 3600);
        openSettingsDrawer();
      } else {
        CloudSync.setCode('');
        showToast(`云同步开启失败：${r.msg || '请稍后重试'}`, 3000);
      }
    };
    const syncRestore = ov.querySelector('#st-sync-restore');
    if (syncRestore) syncRestore.onclick = async () => {
      const inp = ov.querySelector('#st-sync-code-inp');
      const code = inp ? inp.value.trim() : '';
      if (!code) return showToast('请先输入同步码');
      const r = await CloudSync.pullNow(code);
      if (r.ok && r.found && r.data) {
        const res = AtlasEngine.importSaveJSON(JSON.stringify({ app: 'zhu_tu_atlas', version: 2, data: r.data }));
        if (res.ok) { ov.remove(); renderApp(); showToast(`☁ 已从云端恢复存档（v${r.rev} · 已点亮 ${res.litCount} 城）`, 3200); }
        else showToast(res.msg || '恢复失败');
      } else showToast(r.found === false ? '未找到该同步码对应的云端存档' : (r.msg || '拉取失败'));
    };
    const syncCopy = ov.querySelector('#st-sync-copy');
    if (syncCopy) syncCopy.onclick = async () => {
      try { await navigator.clipboard.writeText(CloudSync.getCode()); showToast('已复制同步码，在新设备输入即可恢复'); }
      catch (_) { showToast(`同步码：${CloudSync.getCode()}`); }
    };
    const syncPush = ov.querySelector('#st-sync-push');
    if (syncPush) syncPush.onclick = async () => {
      const r = await CloudSync.pushNow(AtlasEngine.getState(), { force: true });
      if (r.ok) { showToast(`☁ 已上传至云端（v${r.rev} · ${r.sizeKB || 0}KB）`); openSettingsDrawer(); }
      else showToast(`上传失败：${r.msg || '网络异常'}`);
    };
    const syncPull = ov.querySelector('#st-sync-pull');
    if (syncPull) syncPull.onclick = async () => {
      const r = await CloudSync.pullNow();
      if (r.ok && r.found && r.data) {
        const res = AtlasEngine.importSaveJSON(JSON.stringify({ app: 'zhu_tu_atlas', version: 2, data: r.data }));
        if (res.ok) { ov.remove(); renderApp(); showToast(`☁ 已同步云端最新存档（v${r.rev}）`); }
      } else showToast(r.msg || '云端暂无存档');
    };
    const syncUnbind = ov.querySelector('#st-sync-unbind');
    if (syncUnbind) syncUnbind.onclick = () => { CloudSync.setCode(''); showToast('已解除本机云同步绑定（本地数据保留）'); openSettingsDrawer(); };
    ov.querySelector('#st-export').onclick = async () => {
      const json = AtlasEngine.exportSaveJSONAsync ? await AtlasEngine.exportSaveJSONAsync() : AtlasEngine.exportSaveJSON();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `铸途星图存档_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('已导出完整星图存档（含自建足迹与实拍照片）');
    };
    ov.querySelector('#st-import').onchange = e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const res = AtlasEngine.importSaveJSON(ev.target.result);
        if (!res.ok) return showToast(res.msg);
        ov.remove();
        ExpeditionMap.refresh();
        renderApp();
        showToast(`✦ 存档恢复成功！已同步 ${res.litCount} 处已点亮足迹`);
      };
      reader.readAsText(f, 'utf-8');
    };
    ov.querySelectorAll('[data-ms]').forEach(b => {
      b.onclick = () => {
        if (ExpeditionMap.setMapStyle) ExpeditionMap.setMapStyle(b.dataset.ms);
        ov.querySelectorAll('[data-ms]').forEach(x => x.classList.toggle('on', x.dataset.ms === b.dataset.ms));
        showToast('地图地形风格已切换');
      };
    });
    ov.querySelectorAll('[data-fp]').forEach(b => {
      b.onclick = () => {
        applyFontPreset(b.dataset.fp);
        ov.querySelectorAll('[data-fp]').forEach(x => x.classList.toggle('on', x.dataset.fp === b.dataset.fp));
        showToast('字体风格已切换');
      };
    });
    ov.querySelector('#st-pwa').onclick = async () => {
      if (UI.pwaPrompt) {
        UI.pwaPrompt.prompt();
        const choice = await UI.pwaPrompt.userChoice.catch(() => null);
        UI.pwaPrompt = null;
        if (choice && choice.outcome === 'accepted') showToast('✦ 已添加《铸途星图》到主屏幕');
        return;
      }
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      showToast(isIOS
        ? 'iPhone：点底部「分享」按钮 → 选择「添加到主屏幕」即可全屏运行'
        : '手机浏览器点右上角菜单 →「添加到主屏幕 / 安装应用」即可全屏运行');
    };
    const tutBtn = ov.querySelector('#st-tut');
    if (tutBtn) tutBtn.onclick = () => { ov.remove(); LazyMod.startTutorial(); };
    ov.querySelector('#st-profile').onclick = () => { ov.remove(); openProfileModal(renderApp); };
    ov.querySelector('#st-demo').onclick = () => { AtlasEngine.seedDemoData(); ov.remove(); showToast('已载入四卡标杆示范档'); renderApp(); };
    ov.querySelector('#st-reset').onclick = () => { AtlasEngine.resetAll(); ov.remove(); showToast('存档已清空，进入行者建档'); renderApp(); openOnboardingModal(renderApp); };
  });
}

/* ==================== 启动：首次无存档弹出两步行者建档（含载入示范档入口） ==================== */
/* 点击首页地图星标：从星标坐标平滑放大浮出一张可选 3D 大卡；点卡面定向选卡，点旁边缩回原位 */
function openMapSpotCard(marker, originPt) {
  const card = marker.card;
  if (marker.kind === 'active') {
    goView('active');
    setTimeout(() => openAppPlanner(card), 120);
    return;
  }
  if (marker.kind === 'lit') {
    openCardDetailModal(card, renderApp);
    return;
  }

  const old = document.getElementById('map-spot-overlay');
  if (old) old.remove();

  const dx = originPt.x - window.innerWidth * 0.5;
  const dy = originPt.y - window.innerHeight * 0.5;
  const curMonth = new Date().getMonth() + 1;

  const ov = document.createElement('div');
  ov.id = 'map-spot-overlay';
  ov.className = 'map-pop-overlay';
  ov.innerHTML = `
    <div class="map-pop-card grand-slot" id="map-pop-box" style="width:min(82vw,316px);padding-top:0;transform:translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(0.14);opacity:0">
      ${renderFullCardHTML(card, { domId: `spot_${card.id}`, state: 'preview', activeMonth: curMonth, pickMode: true })}
      <div class="slot-quick-actions" style="margin-top:4px">
        <button type="button" class="craft-btn back-btn" id="mp-close" style="padding:8px 16px;min-height:38px;font-size:13px">← 返回</button>
        <button type="button" class="seg-pill slot-detail-btn" id="mp-detail">ℹ 详情</button>
      </div>
    </div>`;
  document.body.appendChild(ov);

  function closeWithShrink() {
    const box = ov.querySelector('#map-pop-box');
    ov.classList.remove('open');
    if (box) {
      box.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(0.14)`;
      box.style.opacity = '0';
    }
    setTimeout(() => ov.remove(), 380);
  }
  const mpClose = ov.querySelector('#mp-close');
  if (mpClose) mpClose.onclick = e => { e.stopPropagation(); closeWithShrink(); };
  const mpDet = ov.querySelector('#mp-detail');
  if (mpDet) mpDet.onclick = e => {
    e.stopPropagation();
    openQuickInspectSheet(card, {
      activeMonth: curMonth,
      mode: 'pick',
      onPrimary: () => {
        const res = AtlasEngine.lockCard(card.id);
        if (!res.ok) return showToast(res.msg);
        ov.remove();
        playCastToMapCeremony(card, {
          onDepartNow: c => { goView('active'); setTimeout(() => openAppPlanner(c, renderApp), 120); },
          onWait: c => { showToast(`【${c.title}】已浇筑落位，随时可点击地图上的立体星卡启程`); }
        });
      }
    });
  };

  // 点击卡面直接定向选卡（触发铸模飞落地图过场）
  bind3DCards(ov, cardId => {
    const picked = AtlasEngine.getCard(cardId);
    const res = AtlasEngine.lockCard(picked.id);
    if (!res.ok) return showToast(res.msg);
    ov.remove();
    playCastToMapCeremony(picked, {
      onDepartNow: c => { goView('active'); setTimeout(() => openAppPlanner(c, renderApp), 120); },
      onWait: c => { showToast(`【${c.title}】已浇筑落位，随时可点击地图上的立体星卡启程`); }
    });
  });

  // 点击卡片旁边任意空白处平滑缩回原星标
  ov.addEventListener('click', e => {
    if (e.target === ov) closeWithShrink();
  });

  // 下一帧平滑放大浮现
  requestAnimationFrame(() => {
    ov.classList.add('open');
    const box = ov.querySelector('#map-pop-box');
    if (box) {
      box.style.transform = 'translate(0, 0) scale(1)';
      box.style.opacity = '1';
    }
  });
}

function bindMobileSwipeDots(root) {
  const row = root.querySelector('.grand-cards-row');
  const dots = [...root.querySelectorAll('#swipe-dots .ms-dot')];
  if (!row) return;
  const slots = [...row.querySelectorAll('.grand-slot')];

  // 单张轮换刷新后：立即保持当前槽位居中（不跳回最左第一张）并触发轻闪烁提示
  if (UI.pendingDrawFocusIdx != null && slots[UI.pendingDrawFocusIdx]) {
    const focusIdx = UI.pendingDrawFocusIdx;
    UI.pendingDrawFocusIdx = null;
    const targetSlot = slots[focusIdx];
    requestAnimationFrame(() => {
      const targetLeft = targetSlot.offsetLeft + targetSlot.offsetWidth / 2 - row.clientWidth / 2;
      row.scrollTo({ left: Math.max(0, targetLeft), behavior: 'instant' });
      dots.forEach((dot, i) => dot.classList.toggle('on', i === focusIdx));
      targetSlot.classList.add('slot-just-swapped');
      setTimeout(() => targetSlot.classList.remove('slot-just-swapped'), 900);
    });
  }

  if (!dots.length) return;
  dots.forEach((d, idx) => {
    d.onclick = () => {
      if (slots[idx]) slots[idx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    };
  });
  let rafId = 0;
  row.addEventListener('scroll', () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      const center = row.scrollLeft + row.clientWidth / 2;
      let best = 0, minD = Infinity;
      slots.forEach((sl, i) => {
        const sc = sl.offsetLeft + sl.offsetWidth / 2;
        const d = Math.abs(sc - center);
        if (d < minD) { minD = d; best = i; }
      });
      dots.forEach((dot, i) => dot.classList.toggle('on', i === best));
    });
  }, { passive: true });
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  UI.pwaPrompt = e;
});

applyFontPreset();
ExpeditionMap.init();
ExpeditionMap.setRegionListener(() => { if (UI.view === 'home') renderApp(); });
ExpeditionMap.setActiveCardListener(card => {
  goView('active');
  setTimeout(() => openAppPlanner(card, renderApp), 120);
});
ExpeditionMap.setMarkerListener((marker, pt) => openMapSpotCard(marker, pt));
ExpeditionMap.setPackListener(pack => openPackConfirmModal(pack, renderApp));
ExpeditionMap.setPhotoCardListener((card, col, photos) => openPhotoShowcaseLightbox(card, col, photos, renderApp));

/* 全局统一逐层返回（桌面 Esc 与手机物理/手势返回键共用）：二次确认 → 灯箱 → 弹窗/抽屉 → 地图浮卡 → 收藏地图返画廊 → 子页返地图 → 放大返全球 */
function closeTopLayer() {
  const ot = document.getElementById('ontrip-today-overlay');
  if (ot) { if (typeof ot._onEscClose === 'function') ot._onEscClose(); else ot.remove(); return true; }
  const tut = document.getElementById('tutorial-sandbox-overlay');
  if (tut) { if (typeof tut._onEscClose === 'function') tut._onEscClose(); else tut.remove(); return true; }
  const ai = document.getElementById('ai-planner-overlay');
  if (ai) { if (typeof ai._onEscClose === 'function') ai._onEscClose(); else ai.remove(); return true; }
  const cs = document.getElementById('companion-sheet-overlay');
  if (cs) { if (typeof cs._onEscClose === 'function') cs._onEscClose(); else cs.remove(); return true; }
  const asd = document.getElementById('atlas-side-overlay');
  if (asd) { if (typeof asd._onEscClose === 'function') asd._onEscClose(); else asd.remove(); return true; }
  const poster = document.getElementById('invite-poster-overlay');
  if (poster) { poster.remove(); return true; }
  const pickBar = document.getElementById('map-pick-banner');
  if (pickBar) { const c = pickBar.querySelector('#mp-cancel'); if (c) c.click(); return true; }
  const cf = document.getElementById('app-confirm-overlay');
  if (cf) { cf.remove(); return true; }
  const lb = document.getElementById('photo-lightbox');
  if (lb) { lb.remove(); return true; }
  const modal = document.getElementById('app-modal-overlay');
  if (modal) {
    if (typeof modal._onEscClose === 'function') modal._onEscClose();
    else modal.remove();
    return true;
  }
  const wsOv = document.getElementById('cast-workspace-overlay');
  if (wsOv) {
    if (typeof wsOv._onEscClose === 'function') wsOv._onEscClose();
    else wsOv.remove();
    return true;
  }
  const spot = document.getElementById('map-spot-overlay');
  if (spot) { spot.click(); return true; }
  const waitBtn = document.getElementById('cast-wait');
  if (waitBtn) { waitBtn.click(); return true; }
  if (UI.view === 'atlas' && UI.atlasMode === 'map') { UI.atlasMode = 'gallery'; goView('atlas'); return true; }
  if (UI.view !== 'home') { goView('home'); return true; }
  if (ExpeditionMap.getRegion().id !== 'global') { ExpeditionMap.focusRegion('global'); return true; }
  return false;
}

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeTopLayer();
});

// 手机端侧滑返回拦截：优先逐层关闭弹层或退回地图，避免误退出网页
try {
  history.replaceState({ zhutuGuard: 1 }, '');
  history.pushState({ zhutuGuard: 2 }, '');
  window.addEventListener('popstate', () => {
    const handled = closeTopLayer();
    if (handled) history.pushState({ zhutuGuard: 2 }, '');
  });
} catch (_) {}

renderApp();
if (typeof StarCompanion !== 'undefined') StarCompanion.mount();
if (typeof PhotoVault !== 'undefined') {
  PhotoVault.warmUp().then(n => {
    if (n > 0) renderApp();
    if (typeof window.dismissZhutuSplash === 'function') window.dismissZhutuSplash(false);
  }).catch(() => {
    if (typeof window.dismissZhutuSplash === 'function') window.dismissZhutuSplash(false);
  });
} else if (typeof window.dismissZhutuSplash === 'function') {
  window.dismissZhutuSplash(false);
}
if (typeof CloudSync !== 'undefined' && CloudSync.isEnabled()) {
  CloudSync.bootSyncCheck((cloudData, rev) => {
    const res = AtlasEngine.importSaveJSON(JSON.stringify({ app: 'zhu_tu_atlas', version: 2, data: cloudData }));
    if (res && res.ok) {
      renderApp();
      showToast(`☁ 已静默同步云端最新存档（v${rev}）`, 2200);
    }
  });
}
if (!AtlasEngine.getState().profile.initialized) {
  openOnboardingModal(() => {
    renderApp();
    if (typeof StarCompanion !== 'undefined') setTimeout(() => StarCompanion.maybeShowContextualTip('home'), 600);
  });
} else if (typeof StarCompanion !== 'undefined') {
  setTimeout(() => StarCompanion.maybeShowContextualTip(UI.view), 1200);
}
