/* 选卡确认后的三幕仪式：1.沿纹路褪色浇筑 → 2.地图将落地坐标拉至视野正中央、铸模飞落 → 3.卡片在视野中央高亮闪动，旁边小字「点击卡片立即启程」，下方轻浮「再等等」 */
function playCastToMapCeremony(card, { onDepartNow, onWait }) {
  const old = document.getElementById('cast-ceremony-layer');
  if (old) old.remove();
  const oldBar = document.getElementById('cast-wait-bar');
  if (oldBar) oldBar.remove();

  const cid = `cast_${card.id}_${Date.now()}`;
  const layer = document.createElement('div');
  layer.id = 'cast-ceremony-layer';
  layer.className = 'cast-stage';
  layer.innerHTML = `
    <div class="cast-backdrop" id="cast-bg"></div>
    <div class="cast-title serif" id="cast-title">落印浇筑 · ${card.title}</div>
    <div class="cast-card-flyer grand-slot" id="cast-flyer" style="width:316px;padding-top:0">
      ${renderFullCardHTML(card, { domId: cid, state: 'preview' })}
    </div>`;

  document.body.appendChild(layer);
  setBleedProgress(cid, 1, 0);

  // 第 1 幕（180ms）：全彩沿矿脉纹路褪色凝固为纯材质铸模
  setTimeout(() => {
    const cardEl = document.getElementById(`card-${cid}`);
    if (cardEl) {
      cardEl.classList.remove('state-preview');
      cardEl.classList.add('state-cast');
      animateVeinBleed(cid, false);
    }
  }, 180);

  // 第 2 幕（1120ms）：切回手绘羊皮地图并将该目的地居中拉到视野正中央，铸模精准飞落中心
  setTimeout(() => {
    const bg = document.getElementById('cast-bg');
    const title = document.getElementById('cast-title');
    if (bg) bg.style.opacity = '0';
    if (title) title.style.opacity = '0';

    const zoom = card.tier === 'stone' ? 5.6 : 3.3;
    UI.view = 'home';
    ExpeditionMap.setHomeMode(true);
    ExpeditionMap.focusOnPoint(card.lat, card.lng, zoom, card.id);
    renderApp();

    // 铸模优雅缩小飞落到屏幕正中央（地图镜头已将目标拉至视野中央）
    setTimeout(() => {
      const flyer = document.getElementById('cast-flyer');
      if (flyer) {
        flyer.style.transition = 'transform 0.78s cubic-bezier(0.22, 0.86, 0.28, 1), opacity 0.78s ease';
        flyer.style.transform = 'translate(0px, -26px) scale(0.085) rotateY(360deg)';
        flyer.style.opacity = '0.08';
      }

      // 第 3 幕：落地瞬间移掉遮罩（让玩家能直接点击地图中央高亮闪动的小卡片！），并在下方轻浮「再等等」小字
      setTimeout(() => {
        layer.remove();
        ExpeditionMap.refresh();
        ExpeditionMap.triggerLandingRipple(card.lat, card.lng, card.tier);

        const waitBar = document.createElement('div');
        waitBar.id = 'cast-wait-bar';
        waitBar.style.cssText = 'position:fixed;bottom:145px;left:50%;transform:translateX(-50%);z-index:220;text-align:center;';
        waitBar.innerHTML = `<button class="cast-wait-link" id="cast-btn-wait" style="background:rgba(28,18,9,.76);border:1px solid rgba(244,210,125,.38);border-radius:999px;padding:7px 20px;font-size:13.5px;color:#f6ebd2">再等等</button>`;
        document.body.appendChild(waitBar);

        waitBar.querySelector('#cast-btn-wait').onclick = () => {
          waitBar.remove();
          ExpeditionMap.clearHighlight();
          if (onWait) onWait(card);
        };
      }, 760);
    }, 120);
  }, 1120);
}
