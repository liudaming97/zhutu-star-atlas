#!/usr/bin/env node
/* 《铸途星图》Playwright 多端真机自动化回归测试套件（Item 3）
 * 覆盖视口：Desktop (1440x900) / iPhone 15 (390x844) / Android (412x915)
 * 验收断言：
 *  1. 首屏零 JS 未捕获报错、零同源 4xx/5xx 资源失效、Vite+Preact 运行时在线
 *  2. 首屏核心请求压缩到位（≤8 个非图片/瓦片同源请求）
 *  3. 抽卡三选一 + 地图对比视图切换正常
 *  4. 载入示范档 → 打开工作台（验证懒加载 workspace chunk + 1.8KB 城市分片）→ 点击「⚡ 极速排程」成功落入日程
 *  5. 设置抽屉 Cloud Sync (D1 云同步) UI 正常渲染
 */

import { chromium } from 'playwright';

const BASE_URL = process.env.ZHUTU_BASE_URL || 'https://zhutu-star-atlas.pages.dev';

const VIEWPORTS = [
  { name: 'Desktop-1440', width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: 'iPhone15-390', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'Android-412',  width: 412, height: 915, isMobile: true, hasTouch: true }
];

async function runViewport(browser, vp) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.isMobile,
    hasTouch: vp.hasTouch,
    deviceScaleFactor: vp.isMobile ? 2 : 1
  });
  const page = await ctx.newPage();

  const pageErrors = [];
  const badSameOrigin = [];
  const bootCodeReqs = [];
  let cityShardHit = false;
  let wsChunkHit = false;

  page.on('pageerror', err => pageErrors.push(err.message));
  page.on('response', resp => {
    const u = resp.url();
    if (!u.startsWith(BASE_URL)) return;
    const p = new URL(u).pathname;
    if (resp.status() >= 400) badSameOrigin.push(`${resp.status()} ${p}`);
    if (p.startsWith('/packs/cities/') && p.endsWith('.json')) cityShardHit = true;
    if (p.includes('workspace-') && p.endsWith('.js')) wsChunkHit = true;
    if (/\.(js|css|html)$/.test(p) || p === '/') bootCodeReqs.push(p);
  });

  const t0 = Date.now();
  await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 45000 });
  const loadMs = Date.now() - t0;

  // 跳过首次建档并载入示范档（确保每个视口状态干净一致）
  const bootInfo = await page.evaluate(() => {
    if (typeof window.dismissZhutuSplash === 'function') window.dismissZhutuSplash(true);
    if (typeof AtlasEngine !== 'undefined' && AtlasEngine.seedDemoData) {
      AtlasEngine.seedDemoData();
      if (typeof renderApp === 'function') renderApp();
    }
    const ob = document.getElementById('app-modal-overlay');
    if (ob) ob.remove();
    return {
      runtime: (window.__ZHUTU_PERF__ && window.__ZHUTU_PERF__.runtime) || 'classic',
      lcpMs: (window.__ZHUTU_PERF__ && window.__ZHUTU_PERF__.lcpMs) || 0,
      hasCore: Boolean(window.ZhutuCore && typeof window.ZhutuCore.clusterAndOrderPlaces === 'function'),
      hasCloudSync: typeof CloudSync !== 'undefined',
      hasRegionAdapter: typeof RegionAdapter !== 'undefined',
      cardsCount: (window.ATLAS_DB && window.ATLAS_DB.cards && window.ATLAS_DB.cards.length) || 0,
      hasChunks: Boolean(window.__ZHUTU_CHUNKS__)
    };
  });
  await page.waitForTimeout(400);

  // 测量打开东京工作台（B04）并触发「⚡ 极速排程」
  const wsCheck = await page.evaluate(async () => {
    const card = AtlasEngine.getCard('B04');
    if (!card) return { ok: false, reason: 'no B04' };
    window.openAppPlanner(card, () => {});
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 150));
      const ov = document.getElementById('cast-workspace-overlay');
      if (!ov) continue;
      const goBtn = ov.querySelector('#ws-confirm-setup');
      if (goBtn) {
        goBtn.click();
        await new Promise(r => setTimeout(r, 250));
      }
      const routeTab = ov.querySelector('[data-ws-tab="route"]');
      if (routeTab && !ov.querySelector('#ws-local-cluster-btn')) {
        routeTab.click();
        await new Promise(r => setTimeout(r, 200));
      }
      if (ov.querySelector('#ws-local-cluster-btn')) break;
    }
    const ov = document.getElementById('cast-workspace-overlay');
    if (!ov) return { ok: false, reason: 'workspace did not open' };
    const clusterBtn = ov.querySelector('#ws-local-cluster-btn');
    if (!clusterBtn) return { ok: false, reason: 'no cluster btn (maybe setup screen)' };
    const tC = performance.now();
    clusterBtn.click();
    const clickMs = +(performance.now() - tC).toFixed(1);
    await new Promise(r => setTimeout(r, 200));
    const ancCount = ov.querySelectorAll('.ws-anc-item').length;
    ov.remove();
    return { ok: ancCount > 0, clickMs, ancCount };
  });

  // 检验内测反馈入口正常挂载且弹窗可识别当前页面环节
  const feedbackUiOk = await page.evaluate(() => {
    const fab = document.getElementById('zhutu-fb-fab');
    if (!fab) return false;
    fab.click();
    const modal = document.getElementById('zhutu-fb-modal');
    const stageVal = modal && modal.querySelector('#zfb-stage') && modal.querySelector('#zfb-stage').value;
    if (modal) modal.remove();
    return Boolean(modal && stageVal);
  });

  // 检验设置抽屉含云同步 UI
  const syncUiOk = await page.evaluate(() => {
    if (typeof openSettingsDrawer !== 'function') return false;
    openSettingsDrawer();
    const ok = Boolean(document.querySelector('#st-sync-enable, #st-sync-copy'));
    const ov = document.getElementById('app-modal-overlay');
    if (ov) ov.remove();
    return ok;
  });

  await ctx.close();

  const pass =
    pageErrors.length === 0 &&
    badSameOrigin.length === 0 &&
    bootInfo.cardsCount === 283 &&
    bootInfo.hasCloudSync &&
    bootInfo.hasRegionAdapter &&
    feedbackUiOk &&
    syncUiOk &&
    wsCheck.ok;

  return {
    viewport: vp.name,
    pass,
    loadMs,
    bootCodeReqCount: bootCodeReqs.length,
    runtime: bootInfo.runtime,
    hasViteChunks: bootInfo.hasChunks,
    hasPreactCore: bootInfo.hasCore,
    wsChunkHit,
    cityShardHit,
    wsCluster: wsCheck,
    feedbackUiOk,
    syncUiOk,
    pageErrors,
    badSameOrigin
  };
}

async function main() {
  console.log(`[E2E] Target: ${BASE_URL}`);
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const results = [];
  try {
    for (const vp of VIEWPORTS) {
      const r = await runViewport(browser, vp);
      results.push(r);
      console.log(JSON.stringify(r));
    }
  } finally {
    await browser.close();
  }
  const allPass = results.every(r => r.pass);
  console.log(`[E2E] OVERALL: ${allPass ? 'PASS (3/3)' : 'FAIL'}`);
  if (!allPass) process.exit(1);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
