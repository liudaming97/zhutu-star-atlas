/* 《铸途星图》跨端弹窗与移动端视口守护层（Phase 2-C：iOS 滚穿锁死 + 虚拟键盘高度同步） */
(() => {
  const MODAL_SEL = '.planner-overlay, .detail-overlay, .drawer-overlay, #cast-workspace-overlay';

  function syncBodyLock() {
    const hasOpen = Boolean(document.querySelector(MODAL_SEL));
    document.documentElement.classList.toggle('zhutu-modal-open', hasOpen);
    document.body.style.overflow = hasOpen ? 'hidden' : '';
  }

  if (typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(syncBodyLock);
    const startObserve = () => {
      if (document.body) mo.observe(document.body, { childList: true });
    };
    if (document.body) startObserve();
    else window.addEventListener('DOMContentLoaded', startObserve, { once: true });
  }

  // 同步移动端虚拟键盘弹出后的真实可视视口高度，避免底部按钮/输入框被遮挡
  if (window.visualViewport) {
    const syncVV = () => {
      document.documentElement.style.setProperty('--vv-height', `${Math.round(window.visualViewport.height)}px`);
    };
    window.visualViewport.addEventListener('resize', syncVV, { passive: true });
    syncVV();
  }
})();
