/* 通用 3D 典藏卡面组件：完整复用 11px 雕花厚框 / 5★皇冠 / 正面去编号 / 沿纹路渗染 / 觉醒仪式弹层 */
/* 为悬停详情页提供当地实拍风物切片（优先展示真实实拍图/已有实景图，按目的地气候地形匹配丰富视觉） */
function getLocalPhotosForCard(card) {
  const custom = {
    S01: [{ cap: '太湖石花窗与苏绣团扇', url: '../assets/S01_suzhou.webp' }],
    S02: [{ cap: '西湖青瓷与三潭晨雾', url: '../assets/S02_hangzhou.webp' }],
    S09: [
      { cap: '竹林石阶晨雾', url: '../assets/moganshan_art.webp' },
      { cap: '山居青瓷茶席', url: '../assets/moganshan_v2_bright.webp' }
    ],
    S21: [{ cap: '乌篷暖灯与靛蓝水道', url: '../assets/S21_wuzhen.webp' }],
    B03: [
      { cap: '朱红纸伞与枯山水苔庭', url: '../assets/B03_kyoto.webp' },
      { cap: '绯红秋枫庭院（炫彩）', url: '../assets/B03_kyoto_chroma_maple.webp' }
    ],
    B04: [
      { cap: '浅草夜灯五重塔', url: '../assets/tokyo_art.webp' },
      { cap: '春樱暮色窗景', url: '../assets/tokyo_v2_chroma_sakura.webp' },
      { cap: '目黑川夜樱巷', url: '../assets/tokyo_chroma_sakura.webp' }
    ],
    B05: [{ cap: '港岛雨夜叮叮电车与维港暮色', url: '../assets/B05_hongkong.webp' }],
    B06: [{ cap: '金碧云海迎客古松', url: '../assets/B06_huangshan.webp' }],
    V01: [
      { cap: '大漠断崖石窟', url: '../assets/dunhuang_art.webp' },
      { cap: '盛唐岩彩月牙泉', url: '../assets/dunhuang_v2_bright.webp' }
    ],
    V04: [{ cap: '日光布宫金顶与羊湖绿松石', url: '../assets/V04_lhasa.webp' }],
    V06: [{ cap: '多尼船与珊瑚礁玻璃海', url: '../assets/V06_maldives.webp' }],
    G01: [{ cap: '黑沙滩与冰河湖', url: '../assets/iceland_art.webp' }],
    G02: [{ cap: '红色冰川列车与马特洪峰', url: '../assets/G02_switzerland.webp' }],
    G05: [{ cap: '特卡波鲁冰花与牧羊人教堂', url: '../assets/G05_nz_south.webp' }],
    G09: [{ cap: '塞纳左岸晨光与铁塔露台', url: '../assets/G09_paris.webp' }],
    G16: [{ cap: '爱琴海蓝顶悬崖与三角梅', url: '../assets/G16_santorini.webp' }]
  };
  if (custom[card.id]) return custom[card.id];
  // 其余 246 城使用风格一致的氛围实景卡片预览（后续接实拍图库即自动替换）
  const base = getCardArtUrl(card, null);
  return [
    { cap: `${card.title} · 风貌切片`, url: base },
    { cap: `${card.bestSeason} · 最佳时节`, url: base }
  ];
}

function renderFullCardHTML(card, opts = {}) {
  const {
    domId = card.id,
    state = 'preview',      // 'preview' | 'cast' | 'awakened' | 'chroma'
    chromaId = null,
    activeMonth = null,
    col = null,
    pickMode = false,       // 选卡模式：悬停出高透详情层，点击卡面直接选卡
    castPlanMode = false    // 浇筑模式：悬停出高透详情层（顶部闪动“点击筹备启程”），点击卡面直接进筹备
  } = opts;

  const ti = TIER_META[card.tier];
  const ci = CAT_META[card.category];
  const baseArt = getCardArtUrl(card, null);
  const displayArt = state === 'chroma' && chromaId ? getCardArtUrl(card, chromaId) : baseArt;

  const activeRune = chromaId
    ? (card.runes || []).find(r => r.id === chromaId)
    : (activeMonth ? AtlasEngine.getActiveRuneForMonth(card, activeMonth) : (card.runes && card.runes[0]));

  const runeStyle = activeRune ? `--rune-accent:${activeRune.accent};--rune-glow:${activeRune.glow};` : '';
  const crownHtml = (card.stars === 5 || card.tier === 'diamond') ? renderStarCrownSVG(domId, card.tier) : '';
  const cornerHtml = (card.stars >= 4 || card.tier === 'diamond') ? renderCornerFiligrees(card.tier, card.stars) : '';
  const bezelHtml = renderBezelEngravingSVG(domId, card.tier, card.stars);
  const silverGlint = (card.tier === 'silver' || card.tier === 'diamond') ? `<div class="silver-glint"></div>` : '';
  const atmoFx = activeRune ? (activeRune.fx || 'gold_dust') : 'gold_dust';
  const atmoLbl = activeRune ? (activeRune.label || '').replaceAll('"', '') : '';
  const atmoHtml = ((state === 'chroma' || chromaId) && activeRune)
    ? `<div class="chroma-atmo atmo-${atmoFx}"></div><canvas class="fx-canvas" data-chroma-fx="${atmoFx}" data-chroma-label="${atmoLbl}"></canvas>` : '';

  const runeSlotHtml = activeRune
    ? `<div class="rune-slot has-rune">❖ ${activeRune.label}</div>`
    : `<div class="rune-slot">◎ 常驻</div>`;

  const bleedCardObj = { id: domId, tier: card.tier, art: displayArt };
  const colorSvg = renderColorBleedSVG(bleedCardObj);

  // 选卡 / 浇筑共用高透明悬停注释层（透出原画/铸模 + 支持滚轮下滑看当地实拍风物区）
  const hasHoverLayer = pickMode || castPlanMode;
  const localPhotos = hasHoverLayer ? getLocalPhotosForCard(card) : [];
  const hoverDetailHtml = hasHoverLayer ? `
    <div class="hover-detail-veil">
      ${castPlanMode ? `<div class="hd-fixed-top"><div class="hd-pulse-top serif">✦ 点击筹备启程 ✦</div></div>` : ''}
      <div class="hd-scroll-body">
        <div class="hd-top">
          <span class="serif" style="font-size:20px;color:#fff7e2;font-weight:700">${card.title}</span>
          <span style="font-size:12px;color:#f4d27d">${ti.short} · ${'✦'.repeat(card.stars)}</span>
        </div>
        <div class="hd-grid">
          <div><span>门到门</span><strong>${card.travelHours.toFixed(1)} 小时</strong></div>
          <div><span>建议天数</span><strong>${card.minDays} 天</strong></div>
          <div><span>平季参考</span><strong>¥${card.budgetCNY.toLocaleString()}</strong></div>
          <div><span>最佳航季</span><strong>${card.bestSeason}</strong></div>
        </div>
        <p class="hd-hl">${card.highlight || card.subtitle}</p>
        <div class="hd-ritual"><strong>微仪式：</strong>${card.ritualTask}</div>
        ${card.softTags.length ? `<div class="hd-tags">${card.softTags.slice(0,3).map(t => `<span>${t}</span>`).join('')}</div>` : ''}
        <div class="hd-gallery-block">
          <div class="hd-gal-label">当地风物图集（滚轮下滑查看更多）</div>
          <div class="hd-photo-strip">
            ${localPhotos.map(p => `
              <figure class="hd-photo-card">
                <img src="${p.url}" alt="${p.cap}" class="hd-local-img"/>
                <figcaption>${p.cap}</figcaption>
              </figure>`).join('')}
          </div>
        </div>
        ${pickMode ? `<div class="hd-cta serif">✦ 点击此卡 · 落印浇筑</div>` : ''}
      </div>
    </div>` : '';

  const lastLog = col && col.logs && col.logs[0];
  const logCount = col && col.logs ? col.logs.length : 0;
  const photosHtml = lastLog && lastLog.photos && lastLog.photos.length
    ? `<div class="back-photos">${lastLog.photos.map((src, pi) => {
        const sp = lastLog.photoSpots && lastLog.photoSpots[pi];
        return `<span style="position:relative;display:inline-block"><img src="${AtlasEngine.resolvePhoto(src)}" class="back-photo-img" alt="${sp || '实拍'}" title="${sp || ''}"/>${sp ? `<em style="position:absolute;left:2px;right:2px;bottom:2px;font-style:normal;font-size:9px;line-height:1.2;padding:1px 3px;border-radius:3px;background:rgba(6,10,20,.78);color:#9cf5df;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">📍${sp}</em>` : ''}</span>`;
      }).join('')}</div>` : '';
  const metaBits = lastLog ? [
    lastLog.date,
    lastLog.actualDays ? `${lastLog.actualDays}天` : '',
    lastLog.actualBudgetCNY ? `¥${Number(lastLog.actualBudgetCNY).toLocaleString()}` : '',
    lastLog.companions || '',
    lastLog.stampTag ? `[${lastLog.stampTag}]` : ''
  ].filter(Boolean).join(' · ') : '';
  const noteBlock = lastLog
    ? `<div class="ritual-box" style="margin-top:6px;background:rgba(130,210,255,.08);border-color:rgba(130,210,255,.3)">
         <h4>行者档案${logCount > 1 ? `（共 ${logCount} 次）` : ''} · ${metaBits}</h4>
         ${lastLog.personalNote ? `<p>${lastLog.personalNote}</p>` : '<p style="opacity:.65">尚未补充手记，可在收藏中补充旅行档案</p>'}
         ${photosHtml}
       </div>` : '';

  return `
    <div class="scene">
      <div class="card-3d tier-${card.tier} star-${card.stars} state-${state} ${hasHoverLayer ? 'pick-card' : ''}" id="card-${domId}" data-domid="${domId}" data-cardid="${card.id}" data-state="${state}" data-pick="${hasHoverLayer ? '1' : '0'}" style="${runeStyle}">
        <div class="face face-front">
          ${crownHtml}
          <div class="bezel">
            ${bezelHtml}
            <div class="viewport">
              <div class="art-layer art-cast"><img class="art-img" src="${baseArt}" alt="${card.title}" /></div>
              <div class="art-layer art-color">${colorSvg}</div>
              ${atmoHtml}
              <div class="awaken-ring" id="ring-${domId}"></div>
              ${silverGlint}
              <div class="sheen" id="sheen-${domId}"></div>
              ${cornerHtml}
              <div class="top-hud">
                <div class="medallion"><span>${ci.icon}</span><span>${ci.label}</span></div>
                ${runeSlotHtml}
              </div>
              <div class="bottom-veil">
                <div class="title-main serif">${card.title}</div>
                <div class="title-sub">${card.subtitle}</div>
                <div class="stars-row">${'✦'.repeat(card.stars)}</div>
                <div class="inscription serif">“${card.flavorText}”</div>
              </div>
              ${hoverDetailHtml}
            </div>
          </div>
        </div>
        <div class="face face-back">
          <div class="bezel">
            <div class="back-inner">
              <div>
                <div class="back-head">
                  <span class="serif" style="color:var(--gold);letter-spacing:.12em;font-weight:700">${ti.name}</span>
                  <span style="font-family:monospace;opacity:.7">${card.id} · ${ti.latin}</span>
                </div>
                <div class="kv-grid">
                  <div class="kv"><span>上海门到门</span><strong>${card.travelHours.toFixed(1)} h</strong></div>
                  <div class="kv"><span>最低合理天数</span><strong>${card.minDays} 天</strong></div>
                  <div class="kv"><span>平季参考预算</span><strong>¥${card.budgetCNY.toLocaleString()} (${card.budgetBand})</strong></div>
                  <div class="kv"><span>契约时限</span><strong>${ti.noDeadline ? '不限期 · 人生级' : `${ti.days} 天`}</strong></div>
                </div>
                ${card.gateway ? `<div class="kv" style="margin-top:6px"><span>落地枢纽 / 当地名</span><strong>✈ ${card.gateway}${card.localName ? ` · ${card.localName.split(',')[0]}` : ''}</strong></div>` : ''}
                <div class="kv" style="margin-top:6px">
                  <span>形态赛道 / 最佳航季</span>
                  <strong>${ci.book} (${card.subTrack} · ${card.stars}★) · ${card.bestSeason}</strong>
                </div>
                <div class="ritual-box">
                  <h4>推荐微仪式</h4>
                  <p>${card.ritualTask}</p>
                </div>
                ${noteBlock}
                <div class="tags-wrap">${(card.softTags || []).map(t => `<span class="soft-tag">${t}</span>`).join('')}</div>
              </div>
              <div style="text-align:center;font-size:11px;color:var(--muted);padding-top:5px;border-top:1px solid rgba(255,255,255,.1)">点击翻回正面</div>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}

function bind3DCards(root, onPickCard = null) {
  root.querySelectorAll('.card-3d').forEach(el => {
    const domId = el.dataset.domid;
    const isPick = el.dataset.pick === '1';
    if (el.dataset.state === 'cast') setBleedProgress(domId, 0, 0);
    else setBleedProgress(domId, 1, 0);

    const sheen = el.querySelector('.sheen');
    el.addEventListener('mousemove', e => {
      if (el.classList.contains('flipped')) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (sheen) {
        sheen.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        sheen.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      }
      el.style.setProperty('--ang', `${((x - 0.5) * 180 + 45).toFixed(0)}deg`);
      el.style.transform = `rotateX(${((0.5 - y) * 7).toFixed(1)}deg) rotateY(${((x - 0.5) * 9).toFixed(1)}deg)`;
    });
    el.addEventListener('mouseleave', () => { if (!el.classList.contains('flipped')) el.style.transform = ''; });
    const veil = el.querySelector('.hover-detail-veil');
    if (veil) {
      veil.addEventListener('wheel', e => { e.stopPropagation(); }, { passive: true });
    }
    el.addEventListener('click', e => {
      if (e.target.classList && (e.target.classList.contains('back-photo-img') || e.target.classList.contains('hd-local-img'))) {
        e.stopPropagation();
        openPhotoLightbox(e.target.src);
        return;
      }
      if (isPick && onPickCard) {
        onPickCard(el.dataset.cardid);
      } else {
        el.style.transform = '';
        el.classList.toggle('flipped');
      }
    });
  });
  if (typeof ChromaFX !== 'undefined') ChromaFX.mountAll(root);
}

function openPhotoLightbox(src) {
  const old = document.getElementById('photo-lightbox'); if (old) old.remove();
  const lb = document.createElement('div');
  lb.id = 'photo-lightbox';
  lb.className = 'planner-overlay';
  lb.style.zIndex = '400';
  lb.innerHTML = `<img src="${src}" style="max-width:88vw;max-height:86vh;border-radius:12px;border:2px solid rgba(244,210,125,.5);box-shadow:0 24px 60px rgba(0,0,0,.9)"/>`;
  lb.onclick = () => lb.remove();
  document.body.appendChild(lb);
}

/* 觉醒点亮仪式弹层：分级全屏光效（品阶×星级×炫彩天象）+ 沿矿脉渗染 + 丝滑飞入典藏馆过渡动画 */
function showAwakenCeremony(card, res, isBackfill = false) {
  const old = document.getElementById('app-modal-overlay');
  if (old) old.remove();

  const col = AtlasEngine.getCol(card.id);
  const targetState = res.unlockedRune ? 'chroma' : 'awakened';
  const cid = `cer_${card.id}`;
  const ti = TIER_META[card.tier];

  const badgeLine = [
    `${ti.short}品阶`,
    card.stars === 5 ? '极境 5★ 加冕' : `${card.stars}★ 典藏`,
    res.unlockedRune ? `天时炫彩 · ${res.unlockedRune.label}` : ''
  ].filter(Boolean).join('  ·  ');

  const overlay = document.createElement('div');
  overlay.id = 'app-modal-overlay';
  overlay.className = 'planner-overlay awaken-overlay';
  overlay.innerHTML = `
    <canvas id="awaken-fx-canvas" style="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1"></canvas>
    <div class="grand-slot awaken-stage-inner ${card.stars === 5 ? 'awaken-shake' : ''}" id="awaken-inner" style="position:relative;z-index:3;width:auto;padding-top:10px;gap:18px">
      <div id="awaken-head" style="text-align:center;transition:opacity 0.4s ease">
        <div style="font-size:12.5px;letter-spacing:.2em;color:#f6d57e;margin-bottom:4px">${badgeLine}</div>
        <h2 class="serif" style="color:#fff2cf;letter-spacing:.16em;font-size:28px">${isBackfill ? '追忆补录完成' : '觉醒铭刻 · 真容苏醒'}</h2>
        <p style="font-size:15px;color:#dfd4be;margin-top:6px">
          ${res.unlockedRune ? `恰逢天时！同步永久解锁【${res.unlockedRune.label}】季节炫彩皮肤` : '足迹落定，沉寂褪去——此地判词已永久铭刻'}
          ${res.rewardMsg ? ` · 🎁 ${res.rewardMsg}` : ''}
        </p>
      </div>
      <div id="awaken-card-wrap" style="transition:transform 0.52s cubic-bezier(.22,.88,.28,1), opacity 0.48s ease">
        ${renderFullCardHTML(card, { domId: cid, state: 'cast', chromaId: res.unlockedRune ? res.unlockedRune.id : null, col })}
      </div>
      <button class="craft-btn craft-gold" id="cer-ok" style="min-width:240px;transition:opacity 0.25s ease">收入收藏</button>
    </div>`;

  document.body.appendChild(overlay);
  bind3DCards(overlay);

  const fxCtrl = AwakenFX.start(overlay.querySelector('#awaken-fx-canvas'), {
    tier: card.tier,
    stars: card.stars,
    rune: res.unlockedRune
  });

  // 200ms 后触发真实沿矿脉纹路渗染唤醒全彩！
  setTimeout(() => {
    const cardEl = document.getElementById(`card-${cid}`);
    if (!cardEl) return;
    cardEl.classList.remove('state-cast');
    cardEl.classList.add(`state-${targetState}`);
    animateVeinBleed(cid, true);
    const ring = document.getElementById(`ring-${cid}`);
    if (ring) ring.classList.add('pulse');
  }, 200);

  let closing = false;
  function collectWithTransition() {
    if (closing) return;
    closing = true;
    const head = overlay.querySelector('#awaken-head');
    const btn = overlay.querySelector('#cer-ok');
    const wrap = overlay.querySelector('#awaken-card-wrap');
    if (head) head.style.opacity = '0';
    if (btn) btn.style.opacity = '0';

    // 后台立即切至「收藏」已拥有画廊并定位刚收入的新藏品，让大卡精准飞落进去
    if (typeof UI !== 'undefined') {
      UI.justCollectedId = card.id;
      UI.atlasFilter.status = 'lit';
      if (!card.isDefaultActive) UI.atlasFilter.show3Star = true;
      goView('atlas');
    }

    requestAnimationFrame(() => {
      const targetTile = document.querySelector(`.gal-card[data-open="${card.id}"]`);
      let dx = 0, dy = -120;
      if (targetTile) {
        targetTile.scrollIntoView({ behavior: 'instant', block: 'center' });
        const tr = targetTile.getBoundingClientRect();
        dx = (tr.left + tr.width * 0.5) - window.innerWidth * 0.5;
        dy = (tr.top + tr.height * 0.5) - window.innerHeight * 0.5;
      }
      if (wrap) {
        wrap.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.32) rotateY(360deg)`;
        wrap.style.opacity = '0.12';
      }
      overlay.style.background = 'rgba(4,6,12,0)';
      overlay.style.backdropFilter = 'none';

      setTimeout(() => {
        fxCtrl.stop();
        overlay.remove();
        const tile = document.querySelector(`.gal-card[data-open="${card.id}"]`);
        if (tile) {
          tile.classList.add('just-collected');
          setTimeout(() => tile.classList.remove('just-collected'), 2000);
        }
      }, 520);
    });
  }

  overlay._onEscClose = collectWithTransition;
  overlay.querySelector('#cer-ok').onclick = collectWithTransition;
  overlay.addEventListener('click', e => {
    if (e.target.closest('#awaken-card-wrap') || e.target.closest('#cer-ok')) return;
    collectWithTransition();
  });
}

/* 独立风物详情弹层（由卡下独立「详情」按钮触发，彻底释放卡面本身为直接选卡/筹备交互） */
const REAL_DEST_PHOTO_CACHE = new Map();
async function fetchRealDestPhotos(card) {
  if (!card || !card.id) return [];
  if (REAL_DEST_PHOTO_CACHE.has(card.id)) return REAL_DEST_PHOTO_CACHE.get(card.id);
  try {
    const resp = await fetch('/api/ai-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'dest_photos', destination: card.title, localDest: card.localName || '' })
    });
    const j = await resp.json().catch(() => ({}));
    const list = (resp.ok && j.ok && Array.isArray(j.photos)) ? j.photos : [];
    REAL_DEST_PHOTO_CACHE.set(card.id, list);
    return list;
  } catch (_) {
    return [];
  }
}

function openQuickInspectSheet(card, opts = {}) {
  if (!card) return;
  const { activeMonth = null, mode = 'pick', onPrimary = null } = opts;
  const old = document.getElementById('app-modal-overlay');
  if (old) old.remove();

  const ti = TIER_META[card.tier];
  const ci = CAT_META[card.category];
  const activeRune = activeMonth ? AtlasEngine.getActiveRuneForMonth(card, activeMonth) : (card.runes && card.runes[0]);
  const userPhotos = (typeof AtlasEngine !== 'undefined' && AtlasEngine.getCardPhotos ? AtlasEngine.getCardPhotos(card.id) : [])
    .slice(0, 6).map((url, i) => ({ url, cap: `我的实拍 #${i + 1}` }));

  const ov = document.createElement('div');
  ov.id = 'app-modal-overlay';
  ov.className = 'planner-overlay';
  ov.innerHTML = `
    <div class="planner-modal pl-clean-modal inspect-sheet">
      <div class="pl-head">
        <div>
          <h2 class="serif">${card.title}</h2>
          <p>${ti.short} · ${'✦'.repeat(card.stars)} · ${ci.icon}${ci.label}${activeRune ? ` · ❖ ${activeRune.label}` : ''}</p>
        </div>
        <button class="pl-close" id="qi-x" title="关闭返回">×</button>
      </div>
      <div class="hd-grid" style="margin-top:12px">
        <div><span>上海门到门</span><strong>${card.travelHours.toFixed(1)} 小时</strong></div>
        <div><span>建议天数</span><strong>${card.minDays} 天</strong></div>
        <div><span>平季参考</span><strong>¥${card.budgetCNY.toLocaleString()}</strong></div>
        <div><span>最佳航季</span><strong>${card.bestSeason}</strong></div>
      </div>
      <p class="hd-hl" style="margin-top:12px;font-size:14px;line-height:1.7">${card.highlight || card.subtitle}</p>
      <div class="hd-ritual" style="margin-top:8px;font-size:13px"><strong>推荐微仪式：</strong>${card.ritualTask}</div>
      ${card.softTags && card.softTags.length ? `<div class="hd-tags" style="margin-top:8px">${card.softTags.map(t => `<span>${t}</span>`).join('')}</div>` : ''}
      <div class="hd-gallery-block" style="margin-top:12px">
        <div class="hd-gal-label">${userPhotos.length ? '我的旅途实拍（点击放大）' : '目的地实拍风景（点击放大）'}</div>
        <div class="inspect-photo-grid" id="qi-real-photos">
          ${userPhotos.length
            ? userPhotos.map(p => `<figure class="hd-photo-card"><img src="${p.url}" alt="${p.cap}" class="hd-local-img"/><figcaption>${p.cap}</figcaption></figure>`).join('')
            : `<div style="grid-column:1/-1;padding:24px 0;text-align:center;font-size:12.5px;color:#9fb0c9">✦ 正在拉取【${card.title}】真实高清实拍照片…</div>`}
        </div>
      </div>
      <div class="modal-footer-bar">
        <button class="craft-btn back-btn" id="qi-back">← 返回</button>
        ${onPrimary ? `<button class="craft-btn craft-gold" id="qi-go" style="padding:10px 22px;min-height:44px;font-size:15px">${mode === 'cast' ? '✦ 进入启程筹备' : '✦ 选定此卡 · 落印浇筑'}</button>` : ''}
      </div>
    </div>`;

  const bindZoom = () => {
    ov.querySelectorAll('.hd-local-img').forEach(img => {
      img.onclick = e => { e.stopPropagation(); openPhotoLightbox(img.src); };
    });
  };
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  ov.querySelector('#qi-x').onclick = () => ov.remove();
  ov.querySelector('#qi-back').onclick = () => ov.remove();
  const goBtn = ov.querySelector('#qi-go');
  if (goBtn) goBtn.onclick = () => { ov.remove(); onPrimary(); };
  bindZoom();
  document.body.appendChild(ov);

  if (!userPhotos.length) {
    fetchRealDestPhotos(card).then(list => {
      const box = ov.querySelector('#qi-real-photos');
      if (!box || !document.body.contains(ov)) return;
      if (!list.length) {
        box.innerHTML = `<div style="grid-column:1/-1;padding:16px 0;text-align:center;font-size:12.5px;color:#94a3b8">暂未拉取到公开实拍照片，可点击出发后上传自己的旅途实拍</div>`;
        return;
      }
      box.innerHTML = list.slice(0, 6).map(p => `
        <figure class="hd-photo-card">
          <img src="${p.url}" alt="${p.caption || card.title}" loading="lazy" class="hd-local-img"/>
          <figcaption>${p.caption || card.title}</figcaption>
        </figure>`).join('');
      bindZoom();
    });
  }
}

/* 图鉴大图详情弹窗（电脑端左卡右控博物馆双栏 + 键盘 ←/→/空格逛展 + 手机竖屏常驻返回 & 横屏双栏） */
function openCardDetailModal(card, onUpdate, cardList = null) {
  const old = document.getElementById('app-modal-overlay');
  if (old) {
    if (typeof old._cleanupKeys === 'function') old._cleanupKeys();
    old.remove();
  }

  const col = AtlasEngine.getCol(card.id);
  const isLit = col && col.status === 'lit';
  const curChroma = isLit ? col.equippedChromaId : null;
  const st = !isLit ? 'cast' : (curChroma ? 'chroma' : 'awakened');
  const cid = `det_${card.id}`;
  const ti = TIER_META[card.tier];
  const ci = CAT_META[card.category];

  const list = Array.isArray(cardList) && cardList.length > 1 ? cardList : null;
  const curIdx = list ? list.findIndex(x => x.id === card.id) : -1;
  const navHtml = list && curIdx !== -1
    ? `<div class="detail-nav-group">
         <button type="button" class="mini-btn det-nav-btn" id="det-prev" title="上一张 (←)">‹<span class="det-nav-lbl"> 上一张</span></button>
         <span class="detail-nav-idx">${curIdx + 1}/${list.length}</span>
         <button type="button" class="mini-btn det-nav-btn" id="det-next" title="下一张 (→)"><span class="det-nav-lbl">下一张 </span>›</button>
       </div>`
    : `<span class="detail-flip-tip">轻点卡面翻转看卡背</span>`;

  const chromaBtns = isLit && card.runes.length
    ? `<div class="detail-chroma-bar">
         <button class="pool-tab ${!curChroma ? 'on' : ''}" style="padding:8px 15px;font-size:13px" data-eq="">基础全彩</button>
         ${card.runes.map(r => {
           const own = col.unlockedChromaIds.includes(r.id);
           return own
             ? `<button class="pool-tab seasonal ${curChroma === r.id ? 'on' : ''}" style="padding:8px 15px;font-size:13px" data-eq="${r.id}">
                  ❖ ${r.label} (${r.monthsText})
                </button>`
             : `<button class="pool-tab seasonal is-unlockable" style="padding:8px 15px;font-size:13px" data-unlock-rune="${r.id}" title="点击补充该季旅行档案以解锁此炫彩">
                  🔒 ${r.label} (${r.monthsText}) · 解锁
                </button>`;
         }).join('')}
       </div>` : '';

  const infoPanelHtml = `
    <div class="detail-info-card">
      <div class="detail-info-head">
        <h3 class="serif">${card.title}</h3>
        <span class="detail-info-tier">${ti.short} · ${'✦'.repeat(card.stars)} · ${ci.icon}${ci.label}</span>
      </div>
      <p class="detail-info-sub">${card.highlight || card.subtitle}</p>
      <div class="hd-grid">
        <div><span>上海门到门</span><strong>${card.travelHours.toFixed(1)} 小时</strong></div>
        <div><span>建议天数</span><strong>${card.minDays} 天</strong></div>
        <div><span>平季参考</span><strong>¥${card.budgetCNY.toLocaleString()}</strong></div>
        <div><span>最佳航季</span><strong>${card.bestSeason}</strong></div>
      </div>
      <div class="hd-ritual" style="margin-top:8px;font-size:12.5px"><strong>微仪式：</strong>${card.ritualTask}</div>
      <div class="detail-kbd-hint">快捷键：← / → 切换藏品 · 空格翻转卡背 · Esc 关闭</div>
    </div>`;

  const overlay = document.createElement('div');
  overlay.id = 'app-modal-overlay';
  overlay.className = 'planner-overlay detail-modal-overlay';
  overlay.innerHTML = `
    <div class="detail-top-bar">
      <button class="craft-btn back-btn" id="det-top-close">← <span class="det-btn-txt-full">返回收藏</span><span class="det-btn-txt-short">返回</span></button>
      ${navHtml}
      <button class="pl-close" id="det-x" title="关闭 (Esc)">×</button>
    </div>
    <div class="detail-modal-layout">
      <div class="detail-card-col grand-slot">
        ${renderFullCardHTML(card, { domId: cid, state: st, chromaId: curChroma, col })}
      </div>
      <div class="detail-side-col">
        ${infoPanelHtml}
        ${chromaBtns}
        <div class="modal-footer-bar detail-footer-bar">
          <div class="detail-actions-secondary">
            ${isLit ? `<button type="button" class="mini-btn" id="det-unlight" style="color:#fca5a5;border-color:rgba(248,113,113,.42);padding:7px 11px;font-size:12px" title="误点亮时放归待抽池">放归星池</button>` : '<span style="font-size:12px;color:#a79e8d">未点亮 · 可补登或直接筹备</span>'}
          </div>
          <div class="detail-actions-primary ${isLit ? 'is-triple' : ''}">
            ${isLit ? `<button class="craft-btn" id="det-postcard" style="padding:10px 14px;min-height:42px;font-size:13.5px;border-color:rgba(246,212,128,.55);color:#ffe8a8">✦ 典藏明信片</button>` : ''}
            <button class="craft-btn craft-azure" id="det-plan" style="padding:10px 14px;min-height:42px;font-size:13.5px">${iconSpan('compass')}<span>启程筹备</span></button>
            ${!isLit
              ? `<button class="craft-btn craft-gold" id="det-backfill" style="padding:10px 14px;min-height:42px;font-size:13.5px">${iconSpan('awaken')}<span>补登足迹</span></button>`
              : `<button class="craft-btn craft-gold" id="det-archive" style="padding:10px 14px;min-height:42px;font-size:13.5px">${iconSpan('atlas')}<span>旅行档案</span></button>`}
          </div>
        </div>
      </div>
    </div>`;

  document.body.appendChild(overlay);
  bind3DCards(overlay);

  const onKeyNav = e => {
    if (!document.body.contains(overlay)) { cleanup(); return; }
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft' && list && curIdx !== -1) {
      e.preventDefault();
      openCardDetailModal(list[(curIdx - 1 + list.length) % list.length], onUpdate, list);
    } else if (e.key === 'ArrowRight' && list && curIdx !== -1) {
      e.preventDefault();
      openCardDetailModal(list[(curIdx + 1) % list.length], onUpdate, list);
    } else if (e.key === ' ') {
      e.preventDefault();
      const cardEl = overlay.querySelector('.card-3d');
      if (cardEl) { cardEl.style.transform = ''; cardEl.classList.toggle('flipped'); }
    }
  };
  function cleanup() { window.removeEventListener('keydown', onKeyNav); }
  function closeDetail() { cleanup(); overlay.remove(); }
  overlay._cleanupKeys = cleanup;
  overlay._onEscClose = closeDetail;
  window.addEventListener('keydown', onKeyNav);

  function handleArchiveSaved(res) {
    if (onUpdate) onUpdate();
    if (res && res.unlockedRune) {
      cleanup();
      showAwakenCeremony(card, res, false);
    } else {
      if (typeof showToast === 'function') showToast(`【${card.title}】旅行档案已更新（按空格或点击卡面翻转查阅）`);
      openCardDetailModal(card, onUpdate, list);
    }
  }

  overlay.querySelector('#det-top-close').onclick = closeDetail;
  overlay.querySelector('#det-x').onclick = closeDetail;
  const prevBtn = overlay.querySelector('#det-prev');
  if (prevBtn) prevBtn.onclick = () => openCardDetailModal(list[(curIdx - 1 + list.length) % list.length], onUpdate, list);
  const nextBtn = overlay.querySelector('#det-next');
  if (nextBtn) nextBtn.onclick = () => openCardDetailModal(list[(curIdx + 1) % list.length], onUpdate, list);
  const ul = overlay.querySelector('#det-unlight');
  if (ul) ul.onclick = () => confirmUnlightCard(card, () => { cleanup(); if (onUpdate) onUpdate(); });
  const pcBtn = overlay.querySelector('#det-postcard');
  if (pcBtn) pcBtn.onclick = () => { LazyMod.openPostcard(card); };
  overlay.querySelector('#det-plan').onclick = () => { cleanup(); openAppPlanner(card, onUpdate); };
  const bf = overlay.querySelector('#det-backfill');
  if (bf) bf.onclick = () => { cleanup(); openLightUpModal({ card, isBackfill: true, onDone: res => { showAwakenCeremony(card, res, true); if (onUpdate) onUpdate(); } }); };
  const arc = overlay.querySelector('#det-archive');
  if (arc) arc.onclick = () => {
    cleanup();
    openArchiveModal(card, {
      onSaved: handleArchiveSaved,
      onBack: () => openCardDetailModal(card, onUpdate, list)
    });
  };
  overlay.querySelectorAll('[data-unlock-rune]').forEach(b => {
    b.onclick = () => {
      cleanup();
      const r = (card.runes || []).find(x => x.id === b.dataset.unlockRune);
      openArchiveModal(card, {
        targetRune: r,
        onSaved: handleArchiveSaved,
        onBack: () => openCardDetailModal(card, onUpdate, list)
      });
    };
  });
  overlay.querySelectorAll('[data-eq]').forEach(b => {
    b.onclick = () => {
      AtlasEngine.equipChroma(card.id, b.dataset.eq || null);
      if (onUpdate) onUpdate();
      openCardDetailModal(card, onUpdate, list);
    };
  });
  overlay.addEventListener('click', e => {
    if (e.target.closest('.scene') || e.target.closest('button') || e.target.closest('.detail-info-card')) return;
    closeDetail();
  });
}
