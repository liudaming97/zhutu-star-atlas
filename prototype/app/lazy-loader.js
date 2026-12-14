/* 《铸途星图》按需懒加载引擎（Phase 1-A：首页去阻塞 + 非首屏 1MB+ 模块按需加载 + 字体零阻塞异步注入） */
const LazyMod = (() => {
  const loaded = new Map();

  function loadCSS(href) {
    if (loaded.has(href)) return loaded.get(href);
    const p = new Promise(resolve => {
      const el = document.createElement('link');
      el.rel = 'stylesheet';
      el.href = href;
      el.onload = () => resolve(true);
      el.onerror = () => resolve(false);
      document.head.appendChild(el);
    });
    loaded.set(href, p);
    return p;
  }

  function loadScript(src) {
    if (loaded.has(src)) return loaded.get(src);
    const p = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.async = false;
      el.onload = () => resolve(true);
      el.onerror = () => { loaded.delete(src); reject(new Error(`加载模块失败：${src}`)); };
      document.body.appendChild(el);
    });
    loaded.set(src, p);
    return p;
  }

  const cityPoolLoaded = new Set();
  async function loadCityPool(cardId) {
    if (!cardId) return false;
    window.ATLAS_PLACE_POOLS = window.ATLAS_PLACE_POOLS || {};
    if (window.ATLAS_PLACE_POOLS[cardId] || cityPoolLoaded.has(cardId)) return true;
    cityPoolLoaded.add(cardId);
    try {
      const r = await fetch(`./packs/cities/${encodeURIComponent(cardId)}.json`);
      if (r.ok) {
        const arr = await r.json();
        if (Array.isArray(arr)) {
          window.ATLAS_PLACE_POOLS[cardId] = arr;
          return true;
        }
      }
    } catch (_) {}
    // 本地双开 file:// 或未分片环境自动回退整包 place-pools.js
    if (Object.keys(window.ATLAS_PLACE_POOLS).length === 0) {
      try { await loadScript('./place-pools.js'); } catch (_) {}
    }
    return Boolean(window.ATLAS_PLACE_POOLS[cardId]);
  }

  let wsPromise = null;
  function ensureWorkspace(cardId = '') {
    const cityJob = cardId ? loadCityPool(cardId) : Promise.resolve(true);
    if (typeof CastWorkspace !== 'undefined') return cityJob.then(() => true);
    if (wsPromise) return Promise.all([wsPromise, cityJob]).then(() => true);
    const chunks = (typeof window !== 'undefined' && window.__ZHUTU_CHUNKS__) || null;
    wsPromise = (async () => {
      if (chunks && chunks.workspaceJs) {
        loadCSS(chunks.workspaceCss || './workspace.css');
        await Promise.all([cityJob, loadScript(chunks.workspaceJs)]);
        return true;
      }
      loadCSS('./workspace.css');
      await Promise.all([
        cityJob,
        loadScript('./itinerary.js'),
        loadScript('./route-map.js')
      ]);
      await Promise.all([
        loadScript('./ai-planner.js'),
        loadScript('./guide-export.js')
      ]);
      await loadScript('./workspace.js');
      return true;
    })().catch(e => { wsPromise = null; throw e; });
    return wsPromise;
  }

  let aiPromise = null;
  function ensureAI() {
    if (typeof AIPlanner !== 'undefined') return Promise.resolve(true);
    if (aiPromise) return aiPromise;
    aiPromise = (async () => {
      await loadScript('./route-map.js');
      await loadScript('./ai-planner.js');
      return true;
    })().catch(e => { aiPromise = null; throw e; });
    return aiPromise;
  }

  let tutPromise = null;
  function ensureTutorial() {
    if (typeof StarTutorial !== 'undefined') return Promise.resolve(true);
    if (tutPromise) return tutPromise;
    tutPromise = (async () => {
      loadCSS('./vendor/driver.css');
      await loadScript('./vendor/driver.js.iife.js');
      await loadScript('./tutorial.js');
      return true;
    })().catch(e => { tutPromise = null; throw e; });
    return tutPromise;
  }

  async function ensurePoster() {
    if (typeof PosterStudio === 'undefined') await loadScript('./poster-studio.js');
    return true;
  }

  async function ensureBinder() {
    await ensurePoster();
    if (typeof openBinderHallModal === 'undefined') await loadScript('./showcase-binder.js');
    return true;
  }

  async function ensureCustomFootprint() {
    if (typeof openCustomFootprintModal === 'undefined') await loadScript('./custom-footprint.js');
    return true;
  }

  function withLoading(fn, tip) {
    let shown = false;
    const tm = setTimeout(() => {
      shown = true;
      if (typeof showToast === 'function' && tip) showToast(tip, 1800);
    }, 180);
    return Promise.resolve().then(fn).finally(() => { clearTimeout(tm); if (shown) {} }).catch(e => {
      if (typeof showToast === 'function') showToast((e && e.message) || '模块加载失败，请重试', 2600);
    });
  }

  // 接管全局 openAppPlanner：点击进入工作台时仅拉取该城 1.5KB 分片池 + 工作台核心（免解析 269KB 全量池）
  window.openAppPlanner = function (card, onSaved = null) {
    if (!card) return;
    if (typeof CastWorkspace !== 'undefined' && window.ATLAS_PLACE_POOLS && window.ATLAS_PLACE_POOLS[card.id]) {
      return CastWorkspace.open(card, onSaved);
    }
    withLoading(async () => {
      await ensureWorkspace(card.id);
      if (typeof CastWorkspace !== 'undefined') CastWorkspace.open(card, onSaved);
    }, '⏳ 正在展开行前工作台…');
  };

  function openPostcard(card) {
    withLoading(async () => {
      await ensurePoster();
      if (typeof PosterStudio !== 'undefined') PosterStudio.openCardPostcard(card);
    }, '⏳ 正在准备明信片工坊…');
  }

  function openReport() {
    withLoading(async () => {
      await ensurePoster();
      if (typeof PosterStudio !== 'undefined') PosterStudio.openExpeditionReport();
    }, '⏳ 正在准备远征战报…');
  }

  function openBinder(tab = 'binders') {
    withLoading(async () => {
      await ensureBinder();
      if (typeof openBinderHallModal === 'function') openBinderHallModal(tab);
    }, '⏳ 正在打开策展展柜…');
  }

  function openCustomFootprint(preset = {}, onDone = null) {
    withLoading(async () => {
      await ensureCustomFootprint();
      if (typeof openCustomFootprintModal === 'function') openCustomFootprintModal(preset, onDone);
    }, '⏳ 正在打开自建足迹…');
  }

  function startTutorial(onDone) {
    withLoading(async () => {
      await ensureTutorial();
      if (typeof StarTutorial !== 'undefined') StarTutorial.start(onDone);
    }, '⏳ 正在载入新手引导…');
  }

  // 非阻塞异步加载艺术字（彻底告别 fonts.googleapis.com 大陆挂起与 CSS @import 串行阻塞）
  function loadOptionalFontsIdle() {
    const conn = navigator.connection;
    if (conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')) return;
    const inject = () => {
      ['https://fontsapi.zeoseven.com/256/main/result.css', 'https://fontsapi.zeoseven.com/292/main/result.css'].forEach(href => {
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = href;
        l.media = 'print';
        l.onload = function () { this.media = 'all'; };
        document.head.appendChild(l);
      });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(inject, { timeout: 2500 });
    else setTimeout(inject, 900);
  }
  window.addEventListener('load', loadOptionalFontsIdle, { once: true });

  return {
    loadCSS, loadScript, loadCityPool, ensureWorkspace, ensureAI, ensureTutorial,
    ensurePoster, ensureBinder, ensureCustomFootprint,
    openPostcard, openReport, openBinder, openCustomFootprint, startTutorial
  };
})();
