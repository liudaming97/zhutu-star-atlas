/* 全屏 Leaflet + Esri 真地形浮雕羊皮地图 & 60fps 同步航线/3D星卡画布层
   原生支持无级滚轮缩放、全球自由拖拽漫游，所有星标/航线/3D小卡经纬度 100% 锁死零漂移。 */
const ExpeditionMap = (() => {
  const ORIGIN = { lat: 31.23, lng: 121.47, name: '上海 · 母港' };
  const GLOBAL_CENTER = [26, 108];
  const GLOBAL_ZOOM = window.innerWidth < 680 ? 1.8 : 2.4;
  let offlineFallback = false;
  let tileErrCount = 0;

  // 古典雕版大区与海洋名称（全球/中距视图优雅浮现，放大近景后自然淡出让位给城市地名）
  const REGION_LABELS = [
    { name: '华 夏 · 东 亚', lat: 36,  lng: 103, kind: 'land' },
    { name: '日 韩 列 岛',   lat: 38,  lng: 141, kind: 'land' },
    { name: '东 南 亚',      lat: 12,  lng: 105, kind: 'land' },
    { name: '欧 洲 · 极 地', lat: 53,  lng: 14,  kind: 'land' },
    { name: '中 东 · 非 洲', lat: 14,  lng: 25,  kind: 'land' },
    { name: '澳 新 · 南 太', lat: -25, lng: 136, kind: 'land' },
    { name: '北 美 洲',      lat: 45,  lng: -102, kind: 'land' },
    { name: '南 美 洲',      lat: -16, lng: -60, kind: 'land' },
    { name: '太 平 洋',      lat: 16,  lng: 185, kind: 'sea' },
    { name: '印 度 洋',      lat: -14, lng: 80,  kind: 'sea' }
  ];

  const TILE_STYLES = {
    physical: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}',
      maxNativeZoom: 8,
      maxZoom: 8
    },
    relief: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}',
      maxNativeZoom: 12,
      maxZoom: 10
    },
    amap: {
      url: 'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
      maxNativeZoom: 14,
      maxZoom: 10
    }
  };

  const TIER_GLOW = {
    stone:  { hi: '#e6dfd0', mid: '#6e675b', glow: 'rgba(92, 82, 66, 0.68)' },
    bronze: { hi: '#8be2c6', mid: '#2b6b5c', glow: 'rgba(34, 118, 98, 0.76)' },
    silver: { hi: '#f4faff', mid: '#5b82ad', glow: 'rgba(66, 128, 196, 0.80)' },
    gold:    { hi: '#fff1b3', mid: '#c4811a', glow: 'rgba(204, 126, 20, 0.88)' },
    diamond: { hi: '#e6fbff', mid: '#48c6f2', glow: 'rgba(116, 224, 255, 0.94)' }
  };

  let wrap = null, mapDiv = null, canvas = null, ctx = null;
  let lmap = null, tileLayer = null;
  let w = 0, h = 0, dpr = 1;
  let isHome = true;
  let collectionMapMode = false; // 收藏「地图视角」模式：仅展示已点亮地点与跳动高光实拍照片
  let pickLocationMode = false;  // 自建足迹「地图点选坐标」模式
  let pickCallback = null;
  let pickPrevState = null;
  let hoverLatLng = null;
  let mapStyle = localStorage.getItem('zhu_tu_map_style') || 'physical';
  let zoomedState = false;
  let highlightedCardId = null;

  let markers = [];
  let hoverPos = null;
  let hoveredActiveCard = null;
  let hoveredMarker = null;
  let hoveredPack = null;
  let hoveredPhotoItem = null;
  let activeCardHitboxes = [];
  let markerHitboxes = [];
  let packHitboxes = [];
  let photoHitboxes = [];
  let ripples = [];
  const imgCache = {}; // { [url]: { img, ready } }
  let rafId = 0;
  let idleTimer = 0;
  let mapMoving = false;

  function requestDraw() {
    if (!ctx || document.hidden) return;
    if (!isHome && !collectionMapMode && !pickLocationMode) return;
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
    if (!rafId) rafId = requestAnimationFrame(draw);
  }

  function stopDrawLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
  }

  let onRegionChange = null;
  let onActiveCardClick = null;
  let onMarkerClick = null;
  let onPackClick = null;
  let onPhotoCardClick = null;

  function getCachedImg(url) {
    if (!url) return null;
    if (!imgCache[url]) {
      const im = new Image();
      const rec = { img: im, ready: false };
      im.onload = () => { rec.ready = true; requestDraw(); };
      im.onerror = () => { rec.ready = false; };
      im.src = url;
      imgCache[url] = rec;
    }
    return imgCache[url].ready ? imgCache[url].img : null;
  }

  function getLitPhotos(col) {
    if (!col || !col.logs) return [];
    const list = [];
    col.logs.forEach(lg => {
      (lg.photos || []).forEach(src => {
        const resolved = AtlasEngine.resolvePhoto(src);
        if (resolved) list.push({ src: resolved, date: lg.date, note: lg.personalNote || '', stamp: lg.stampTag || '' });
      });
    });
    return list;
  }

  function wrapLng(lng, refLng) {
    return lng + 360 * Math.round((refLng - lng) / 360);
  }

  function project(lat, lng, refLng = null) {
    if (lmap) {
      const cLng = refLng !== null ? refLng : lmap.getCenter().lng;
      const wLng = wrapLng(lng, cLng);
      const pt = lmap.latLngToContainerPoint([lat, wLng]);
      return { x: pt.x, y: pt.y, lng: wLng };
    }
    // 离线兜底简化投影
    const u = ((lng + 180) % 360 + 360) % 360 / 360;
    const v = (82 - lat) / 150;
    return { x: u * w, y: v * h, lng };
  }

  function getZoom() {
    return lmap ? lmap.getZoom() : GLOBAL_ZOOM;
  }

  function notifyZoomState() {
    const isZoomed = getZoom() > 3.05 || !!highlightedCardId;
    if (isZoomed !== zoomedState) {
      zoomedState = isZoomed;
      if (onRegionChange) onRegionChange(getRegion());
    }
  }

  function applyMapStyle(styleName) {
    mapStyle = TILE_STYLES[styleName] ? styleName : 'physical';
    try { localStorage.setItem('zhu_tu_map_style', mapStyle); } catch {}
    if (mapDiv) mapDiv.classList.toggle('style-relief', mapStyle === 'relief');
    if (lmap && typeof L !== 'undefined') {
      if (tileLayer) lmap.removeLayer(tileLayer);
      const cfg = TILE_STYLES[mapStyle];
      tileLayer = L.tileLayer(cfg.url, {
        maxNativeZoom: cfg.maxNativeZoom,
        maxZoom: cfg.maxZoom,
        minZoom: 1.5,
        noWrap: false,
        keepBuffer: 4
      }).addTo(lmap);
      tileErrCount = 0;
      tileLayer.on('tileerror', () => {
        tileErrCount++;
        if (tileErrCount >= 4) { offlineFallback = true; requestDraw(); }
      });
      tileLayer.on('tileload', () => { if (offlineFallback) { offlineFallback = false; requestDraw(); } });
    }
    requestDraw();
  }

  function initLeaflet() {
    mapDiv = document.getElementById('leaflet-map');
    if (!mapDiv || typeof L === 'undefined') {
      offlineFallback = true;
      if (canvas) {
        canvas.style.pointerEvents = 'auto';
        canvas.addEventListener('click', e => {
          const rect = canvas.getBoundingClientRect();
          const px = e.clientX - rect.left, py = e.clientY - rect.top;
          if (pickLocationMode) {
            const lng = +((px / w) * 360 - 180).toFixed(4);
            const lat = +(82 - (py / h) * 150).toFixed(4);
            triggerLandingRipple(lat, lng, 'gold');
            const cb = pickCallback;
            stopPickLocation();
            if (cb) cb({ lat, lng });
            return;
          }
          handleCanvasHit(px, py);
        });
      }
      return;
    }
    lmap = L.map(mapDiv, {
      center: GLOBAL_CENTER,
      zoom: GLOBAL_ZOOM,
      minZoom: 1.5,
      maxZoom: 8,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 85,
      zoomControl: false,
      attributionControl: false,
      worldCopyJump: false,
      maxBoundsViscosity: 0.65,
      maxBounds: [[-74, -260], [82, 460]]
    });
    applyMapStyle(mapStyle);

    lmap.on('movestart zoomstart', () => { mapMoving = true; requestDraw(); });
    lmap.on('move zoom viewreset', () => { requestDraw(); });
    lmap.on('zoomend moveend', () => { mapMoving = false; notifyZoomState(); requestDraw(); });
    lmap.on('mousemove', e => {
      if (!isHome && !collectionMapMode && !pickLocationMode) return;
      hoverPos = { x: e.containerPoint.x, y: e.containerPoint.y };
      if (pickLocationMode && e.latlng) {
        let ln = ((e.latlng.lng + 180) % 360 + 360) % 360 - 180;
        hoverLatLng = { lat: e.latlng.lat, lng: ln };
      }
      requestDraw();
    });
    lmap.on('mouseout', () => { hoverPos = null; hoverLatLng = null; requestDraw(); });
    mapDiv.addEventListener('touchend', () => { hoverPos = null; requestDraw(); }, { passive: true });
    mapDiv.addEventListener('touchcancel', () => { hoverPos = null; requestDraw(); }, { passive: true });
    lmap.on('click', e => {
      if (pickLocationMode && e.latlng) {
        let ln = ((e.latlng.lng + 180) % 360 + 360) % 360 - 180;
        const lat = +e.latlng.lat.toFixed(4), lng = +ln.toFixed(4);
        triggerLandingRipple(lat, lng, 'gold');
        const cb = pickCallback;
        stopPickLocation();
        if (cb) cb({ lat, lng });
        return;
      }
      handleCanvasHit(e.containerPoint.x, e.containerPoint.y);
    });
  }

  function handleCanvasHit(px, py) {
    if (!isHome && !collectionMapMode) return;
    const isTouch = window.innerWidth <= 768;
    const pad = isTouch ? 16 : 8;

    // 收藏「地图视角」点击：打开照片大图灯箱与下载
    if (collectionMapMode) {
      const hitPhoto = photoHitboxes.find(b => px >= b.x - pad && px <= b.x + b.w + pad && py >= b.y - pad && py <= b.y + b.h + pad);
      if (hitPhoto && onPhotoCardClick) {
        onPhotoCardClick(hitPhoto.card, hitPhoto.col, hitPhoto.photos);
      }
      return;
    }

    // 1. 优先点击在途 3D 跳跃小卡（含落地高亮闪动卡）
    const hitCard = activeCardHitboxes.find(b => px >= b.x - pad - 2 && px <= b.x + b.w + pad + 2 && py >= b.y - pad - 2 && py <= b.y + b.h + pad + 2);
    if (hitCard && onActiveCardClick) {
      clearHighlight();
      const waitBar = document.getElementById('cast-wait-bar');
      if (waitBar) waitBar.remove();
      onActiveCardClick(hitCard.card);
      return;
    }
    // 2. 点击未开启大区拓展包浮标
    const hitPack = packHitboxes.find(b => px >= b.x - pad / 2 && px <= b.x + b.w + pad / 2 && py >= b.y - pad / 2 && py <= b.y + b.h + pad / 2);
    if (hitPack && onPackClick) {
      onPackClick(hitPack.pack);
      return;
    }
    // 3. 点击任意可见星标（手机端放宽手指命中半径）
    let best = null, bestDist = isTouch ? 30 : 20;
    for (const mk of markerHitboxes) {
      const d = Math.hypot(px - mk.x, py - mk.y);
      if (d < bestDist) { bestDist = d; best = mk; }
    }
    if (best && onMarkerClick) {
      onMarkerClick(best.m, { x: best.x, y: best.y });
    }
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (lmap) lmap.invalidateSize();
  }

  function buildMarkers() {
    if (typeof AtlasEngine === 'undefined') return;
    const s = AtlasEngine.getState();
    const all = AtlasEngine.getAllCards();
    const curMonth = new Date().getMonth() + 1;
    const out = [], seen = new Set();

    // 1. 已收藏（点亮）
    for (const cid of Object.keys(s.collection)) {
      if (s.collection[cid].status !== 'lit') continue;
      const c = AtlasEngine.getCard(cid);
      if (c && !seen.has(c.id)) { out.push({ card: c, kind: 'lit', rune: null, topRare: true }); seen.add(c.id); }
    }
    // 2. 在途（浇筑中）
    for (const slot of s.activeSlots) {
      const c = AtlasEngine.getCard(slot.cardId);
      if (c && !seen.has(c.id)) { out.push({ card: c, kind: 'active', rune: null, topRare: true }); seen.add(c.id); }
    }
    // 3. 当季限定（全球视图精选 6 枚最稀缺，放大后全部展开）
    const seasonalList = [];
    for (const c of all) {
      if (seen.has(c.id)) continue;
      if (!AtlasEngine.isCardUnlockedByPack(c, false)) continue;
      const r = AtlasEngine.getActiveRuneForMonth(c, curMonth);
      if (r && c.stars >= 4) {
        const mLen = (r.activeMonths && r.activeMonths.length) || 6;
        const score = (c.seasonMode === 'exclusive_only' ? 40 : 0) + (12 - mLen) * 4 + c.stars * 3;
        seasonalList.push({ card: c, kind: 'seasonal', rune: r, rarityScore: score, topRare: false });
        seen.add(c.id);
      }
    }
    seasonalList.sort((a, b) => b.rarityScore - a.rarityScore);
    const picked = [];
    for (const item of seasonalList) {
      if (picked.length >= 6) break;
      const tooClose = picked.some(p => Math.hypot(p.card.lat - item.card.lat, p.card.lng - item.card.lng) < 18);
      if (!tooClose) { item.topRare = true; picked.push(item); }
    }
    // 4. 其余已开放 4★+ 地点（含已开启拓展包内目的地；5★ 全球可见，4★ 在放大至 3.2 以上展开）
    const regulars = [];
    for (const c of all) {
      if (seen.has(c.id)) continue;
      if (!AtlasEngine.isCardUnlockedByPack(c, false)) continue;
      const tierWeight = c.tier === 'diamond' ? 5 : c.tier === 'gold' ? 4 : c.tier === 'silver' ? 3 : c.tier === 'bronze' ? 2 : 1;
      regulars.push({ card: c, kind: 'regular', rune: null, topRare: false, prio: c.stars * 10 + tierWeight });
      seen.add(c.id);
    }
    regulars.sort((a, b) => b.prio - a.prio);
    markers = out.concat(seasonalList, regulars);
  }

  /* 绘制带柔和羊皮纸描边光晕的雕版地名，自动防碰撞避免重叠 */
  function drawMapLabel(text, x, y, opts, placedRects) {
    const { font, fill, halo = 'rgba(248, 238, 212, 0.90)', haloW = 3.6, align = 'center', pad = 4 } = opts;
    ctx.font = font;
    const tw = ctx.measureText(text).width;
    const th = parseInt(font.match(/(\d+)px/)?.[1] || '12', 10) + 4;
    const left = align === 'left' ? x : (x - tw / 2);
    const rect = { l: left - pad, r: left + tw + pad, t: y - th + 2 - pad, b: y + 4 + pad };
    if (placedRects) {
      for (const o of placedRects) {
        if (!(rect.r < o.l || rect.l > o.r || rect.b < o.t || rect.t > o.b)) return false;
      }
      placedRects.push(rect);
    }
    ctx.save();
    ctx.textAlign = align;
    ctx.lineJoin = 'round';
    ctx.lineWidth = haloW;
    ctx.strokeStyle = halo;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
    return true;
  }

  function drawDiamondStar(x, y, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.35);
    ctx.lineTo(x + r * 0.48, y - r * 0.48);
    ctx.lineTo(x + r * 1.35, y);
    ctx.lineTo(x + r * 0.48, y + r * 0.48);
    ctx.lineTo(x, y + r * 1.35);
    ctx.lineTo(x - r * 0.48, y + r * 0.48);
    ctx.lineTo(x - r * 1.35, y);
    ctx.lineTo(x - r * 0.48, y - r * 0.48);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.35;
    ctx.stroke();
  }

  /* 首页未开启大区的拓展包轻量浮标（带防碰撞避让与底部安全区保护，点选进入独立确认） */
  function drawPackBadges() {
    packHitboxes = [];
    hoveredPack = null;
    if (!isHome || collectionMapMode || typeof AtlasEngine === 'undefined') return;
    const packs = AtlasEngine.getPacks();
    const bottomSafe = window.innerWidth <= 768 ? 102 : 138;
    const topSafe = window.innerWidth <= 768 ? 128 : 102;
    packs.forEach(pk => {
      if (AtlasEngine.isPackEnabled(pk.id)) return;
      const p = project(pk.anchorLat, pk.anchorLng);
      if (p.x < 56 || p.x > w - 56 || p.y < topSafe || p.y > h - bottomSafe) return;
      const label = `＋ ${pk.short} (+${pk.count})`;
      ctx.font = '600 12px "LXGW WenKai", "Noto Serif SC", serif';
      const tw = ctx.measureText(label).width + 20;
      const th = 26;
      const bx = p.x - tw / 2, by = p.y + 10;
      // 防止多个相邻拓展包在低缩放下文字重叠
      const clash = packHitboxes.some(o => !(bx + tw + 6 < o.x || bx > o.x + o.w + 6 || by + th + 4 < o.y || by > o.y + o.h + 4));
      if (clash) return;
      const isHov = !!(hoverPos && hoverPos.x >= bx && hoverPos.x <= bx + tw && hoverPos.y >= by && hoverPos.y <= by + th);
      if (isHov) hoveredPack = pk;

      ctx.save();
      ctx.fillStyle = isHov ? 'rgba(246, 224, 174, 0.96)' : 'rgba(242, 228, 196, 0.86)';
      ctx.strokeStyle = isHov ? '#b35c12' : 'rgba(138, 90, 38, 0.72)';
      ctx.lineWidth = isHov ? 1.8 : 1.2;
      ctx.beginPath(); ctx.roundRect(bx, by, tw, th, 999); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isHov ? '#3c1b04' : '#4d2e10';
      ctx.fillText(label, bx + 10, by + 17);
      ctx.restore();

      packHitboxes.push({ pack: pk, x: bx, y: by, w: tw, h: th });
    });
  }

  /* 收藏「地图视角」：已点亮地点上跳动的大号高光照片缩略图 + 悬停放大预览 + 点击进大图下载 */
  function drawCollectionPhotoMap(t) {
    photoHitboxes = [];
    hoveredPhotoItem = null;
    const origGlobal = project(ORIGIN.lat, ORIGIN.lng);

    // 1. 淡淡航线与跳动照片卡
    const litMarkers = markers.filter(m => m.kind === 'lit');
    litMarkers.forEach((m, idx) => {
      const p = project(m.card.lat, m.card.lng);
      if (p.x < -80 || p.x > w + 80 || p.y < -80 || p.y > h + 80) return;
      const pOrig = project(ORIGIN.lat, ORIGIN.lng, p.lng);
      drawArc(pOrig, p, 'rgba(186, 62, 24, 0.55)', false, t, idx * 0.21);

      const col = AtlasEngine.getCol(m.card.id);
      const photos = getLitPhotos(col);
      const hasUserPhoto = photos.length > 0;
      const thumbUrl = hasUserPhoto ? photos[0].src : (typeof getThumbArtUrl === 'function' ? getThumbArtUrl(m.card, col?.equippedChromaId) : (typeof getCardArtUrl === 'function' ? getCardArtUrl(m.card, col?.equippedChromaId) : null));
      const imgObj = getCachedImg(thumbUrl);

      const bounce = Math.abs(Math.sin(t * 0.0028 + idx * 1.3)) * 9;
      const cw = hasUserPhoto ? 56 : 44;
      const ch = hasUserPhoto ? 68 : 56;
      const cx = p.x;
      const cy = p.y - ch * 0.5 - 14 - bounce;

      const isHov = !!(hoverPos && hoverPos.x >= cx - cw / 2 - 4 && hoverPos.x <= cx + cw / 2 + 4 && hoverPos.y >= cy - ch / 2 - 4 && hoverPos.y <= cy + ch / 2 + 4);
      if (isHov) hoveredPhotoItem = { card: m.card, col, photos, hasUserPhoto, thumbUrl, imgObj, x: cx, y: cy, p };

      // 坐标底座光点
      ctx.fillStyle = hasUserPhoto ? '#d94c1a' : '#b87a24';
      ctx.strokeStyle = '#fff5dc';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(p.x, p.y, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // 复古拍立得 / 鎏金相框主体（比在途小卡更大更醒目）
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(20, 12, 4, 0.45)';
      ctx.beginPath(); ctx.roundRect(-cw / 2 + 3, -ch / 2 + 5, cw, ch, 6); ctx.fill();

      ctx.fillStyle = hasUserPhoto ? '#fbf2dc' : '#2a2218';
      ctx.strokeStyle = isHov ? '#ffe082' : (hasUserPhoto ? '#c88c2e' : '#a88446');
      ctx.lineWidth = isHov ? 2.4 : 1.6;
      ctx.beginPath(); ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 6); ctx.fill(); ctx.stroke();

      const pad = 4, bottomFoot = hasUserPhoto ? 14 : 12;
      const ix = -cw / 2 + pad, iy = -ch / 2 + pad, iw = cw - pad * 2, ih = ch - pad - bottomFoot;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 3); ctx.clip();
      if (imgObj) {
        const sc = Math.max(iw / imgObj.naturalWidth, ih / imgObj.naturalHeight);
        const dw = imgObj.naturalWidth * sc, dh = imgObj.naturalHeight * sc;
        ctx.drawImage(imgObj, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = '#3a3026';
        ctx.fillRect(ix, iy, iw, ih);
      }
      ctx.restore();

      // 底部精致地名条
      ctx.font = '600 10.5px "LXGW WenKai", "Noto Serif SC", serif';
      ctx.fillStyle = hasUserPhoto ? '#3a220c' : '#f4e4c2';
      ctx.textAlign = 'center';
      ctx.fillText(m.card.title.slice(0, 4), 0, ch / 2 - 3);

      // 实拍张数角标
      if (hasUserPhoto) {
        ctx.fillStyle = '#c43a18';
        ctx.beginPath(); ctx.arc(cw / 2 - 2, -ch / 2 + 2, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff5dc'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '700 9.5px sans-serif';
        ctx.fillText(`${photos.length}`, cw / 2 - 2, -ch / 2 + 5.5);
      }
      ctx.restore();

      photoHitboxes.push({ card: m.card, col, photos, x: cx - cw / 2, y: cy - ch / 2, w: cw, h: ch });
    });

    // 上海母港圆点
    ctx.fillStyle = '#c42c16'; ctx.strokeStyle = '#fff7e0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(origGlobal.x, origGlobal.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // 2. 悬停原地放大预览（高光拍立得大卡，附手记与“点击放最大并下载”提示）
    if (hoveredPhotoItem) {
      const hi = hoveredPhotoItem;
      const pw = 204, ph = 246;
      const px = Math.min(w - pw - 16, Math.max(16, hi.x - pw / 2));
      const py = Math.max(82, hi.y - ph - 16);
      ctx.save();
      ctx.fillStyle = 'rgba(18, 12, 8, 0.94)';
      ctx.strokeStyle = '#f6d57e';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 12); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;

      const ix = px + 9, iy = py + 9, iw = pw - 18, ih = 166;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 7); ctx.clip();
      if (hi.imgObj) {
        const sc = Math.max(iw / hi.imgObj.naturalWidth, ih / hi.imgObj.naturalHeight);
        const dw = hi.imgObj.naturalWidth * sc, dh = hi.imgObj.naturalHeight * sc;
        ctx.drawImage(hi.imgObj, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
      }
      ctx.restore();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff3d4';
      ctx.font = '700 15px "Huiwen-mincho", "Noto Serif SC", serif';
      ctx.fillText(`${hi.card.title}${hi.hasUserPhoto ? ` · ${hi.photos.length}张实拍` : ' · 典藏卡'}`, px + 11, py + 195);

      const noteTxt = (hi.hasUserPhoto && hi.photos[0].note) || (hi.col?.logs?.[0]?.personalNote) || '点击查看大图 / 下载或补充实拍';
      ctx.fillStyle = '#d4c9b2';
      ctx.font = '500 11.5px "LXGW WenKai", "Noto Serif SC", serif';
      ctx.fillText(noteTxt.slice(0, 16) + (noteTxt.length > 16 ? '…' : ''), px + 11, py + 216);

      ctx.fillStyle = '#8beeff';
      ctx.font = '600 11px sans-serif';
      ctx.fillText(hi.hasUserPhoto ? '✦ 点击放最大并下载原图' : '✦ 点击查看或上传高光照片', px + 11, py + 235);
      ctx.restore();
    }

    if (mapDiv) mapDiv.style.cursor = hoveredPhotoItem ? 'pointer' : '';
  }

  function drawArc(p0, p1, color, dashed, t, phase, opts = {}) {
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    if (dist < 6 || dist > w * 2.2) return;
    const widthScale = opts.widthScale || 1;
    const lift = Math.min(180, Math.max(32, dist * 0.30));
    const cx = (p0.x + p1.x) * 0.5;
    const cy = (p0.y + p1.y) * 0.5 - lift;

    if (opts.shadow !== false && widthScale >= 0.85) {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = 'rgba(42, 24, 8, 0.14)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(cx, cy, p1.x, p1.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = (dashed ? 1.7 : 2.0) * widthScale;
    if (dashed) ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (opts.spark !== false) {
      const u = ((t * 0.00028 + phase) % 1);
      const inv = 1 - u;
      const fx = inv * inv * p0.x + 2 * inv * u * cx + u * u * p1.x;
      const fy = inv * inv * p0.y + 2 * inv * u * cy + u * u * p1.y;
      const sr = Math.max(4, 6.8 * widthScale);
      const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, sr);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.42, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(fx, fy, sr, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawFloating3DCard(p, card, t, idx, isHover) {
    const pal = TIER_GLOW[card.tier] || TIER_GLOW.gold;
    const bounce = Math.abs(Math.sin(t * 0.0032 + idx * 1.4)) * 10;
    const spin = Math.cos(t * 0.0024 + idx * 0.9);
    const isFeatured = highlightedCardId === card.id;
    const scale = isFeatured ? 1.54 : (isHover ? 1.32 : 1.16);
    const cw = 21 * scale, ch = 31 * scale;
    const cx = p.x, cy = p.y - 26 * (isFeatured ? 1.15 : 1) - bounce;

    const gCol = ctx.createLinearGradient(cx, p.y, cx, cy + ch * 0.4);
    gCol.addColorStop(0, pal.glow);
    gCol.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gCol;
    ctx.fillRect(cx - 4, cy + ch * 0.35, 8, p.y - (cy + ch * 0.35));

    const auraR = (isFeatured ? 48 : isHover ? 34 : 24) * (isFeatured ? 1 : scale);
    const aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, auraR);
    aura.addColorStop(0, isFeatured ? 'rgba(255, 224, 128, 0.92)' : pal.glow);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(cx, cy, auraR, 0, Math.PI * 2); ctx.fill();

    if (isFeatured) {
      const pr = 22 + ((t * 0.04) % 36);
      ctx.beginPath();
      ctx.arc(cx, cy, pr, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 232, 146, ${(1 - (pr - 22) / 36).toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    const visW = Math.max(3.5, Math.abs(spin) * cw);
    const tilt = Math.sin(t * 0.0024 + idx * 0.9) * 2.6;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(1, tilt * 0.015, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath(); ctx.roundRect(-visW / 2 + 2.5, -ch / 2 + 4, visW, ch, 4); ctx.fill();
    const bodyG = ctx.createLinearGradient(-visW / 2, -ch / 2, visW / 2, ch / 2);
    bodyG.addColorStop(0, pal.hi);
    bodyG.addColorStop(0.5, pal.mid);
    bodyG.addColorStop(1, pal.hi);
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = isFeatured ? '#fff9d6' : pal.hi;
    ctx.lineWidth = isFeatured ? 2.1 : 1.4;
    ctx.beginPath(); ctx.roundRect(-visW / 2, -ch / 2, visW, ch, 4); ctx.fill(); ctx.stroke();

    if (visW > 9) {
      ctx.fillStyle = 'rgba(18, 22, 34, 0.78)';
      ctx.beginPath(); ctx.roundRect(-visW / 2 + 2.5, -ch / 2 + 3, visW - 5, ch - 6, 2); ctx.fill();
      ctx.fillStyle = pal.hi;
      ctx.beginPath();
      ctx.moveTo(0, -5 * scale); ctx.lineTo(3.5 * scale, 0);
      ctx.lineTo(0, 5 * scale); ctx.lineTo(-3.5 * scale, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    if (isFeatured) {
      const tip = '点击卡片立即启程';
      ctx.font = '600 13.5px "LXGW WenKai", "Noto Serif SC", serif';
      const tw = ctx.measureText(tip).width + 20;
      const bx = cx + cw * 0.75 + 10, by = cy - 15;
      ctx.fillStyle = 'rgba(20, 14, 8, 0.88)';
      ctx.strokeStyle = 'rgba(248, 214, 122, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(bx, by, tw, 28, 999); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff3cf';
      ctx.fillText(tip, bx + 10, by + 18.5);
    }

    activeCardHitboxes.push({ card, x: cx - cw / 2 - 4, y: cy - ch / 2 - 4, w: cw + 8, h: ch + 8 });
  }

  function scheduleNextFrame() {
    if (document.hidden || (!isHome && !collectionMapMode && !pickLocationMode)) return;
    const needFast = mapMoving || ripples.length > 0 || Boolean(highlightedCardId);
    if (needFast) {
      if (!rafId) rafId = requestAnimationFrame(draw);
      return;
    }
    const hasGentleAnim = collectionMapMode || markers.some(m => m.kind === 'active');
    if (hasGentleAnim) {
      if (!idleTimer) idleTimer = setTimeout(() => { idleTimer = 0; requestDraw(); }, 66);
    }
  }

  function draw(t) {
    rafId = 0;
    if (!ctx || document.hidden) return;
    if (!isHome && !collectionMapMode && !pickLocationMode) return;
    ctx.clearRect(0, 0, w, h);

    // 断网/离线兜底：自动绘制内置手绘羊皮古海图，绝不白屏
    if (offlineFallback) {
      const bgImg = getCachedImg('../assets/world_map_parchment.webp');
      if (bgImg) {
        const sc = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
        const dw = bgImg.naturalWidth * sc, dh = bgImg.naturalHeight * sc;
        ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = '#cbb68e';
        ctx.fillRect(0, 0, w, h);
      }
    }

    const z = getZoom();
    const showDetailed = z >= 3.2;
    const origGlobal = project(ORIGIN.lat, ORIGIN.lng);

    // 收藏「地图视角」专用渲染通道：仅呈现已点亮地点与跳动的高光照片墙
    if (collectionMapMode) {
      drawCollectionPhotoMap(t);
      scheduleNextFrame();
      return;
    }

    activeCardHitboxes = [];
    markerHitboxes = [];
    const placedLabels = [];
    const labelQueue = [];
    let hovered = null;
    let newHoverActive = null;

    // 0. 古典雕版区域名称与海洋标注（随缩放渐隐，始终保持通透不杂乱）
    if (z < 5.0) {
      const regAlpha = z <= 3.3 ? 1 : Math.max(0, 1 - (z - 3.3) / 1.7);
      REGION_LABELS.forEach(rl => {
        const p = project(rl.lat, rl.lng);
        if (p.x < 40 || p.x > w - 40 || p.y < 85 || p.y > h - 115) return;
        const isSea = rl.kind === 'sea';
        ctx.save();
        ctx.globalAlpha = regAlpha * (isSea ? 0.56 : 0.84);
        drawMapLabel(rl.name, p.x, p.y, {
          font: isSea
            ? 'italic 600 13px "Huiwen-mincho", "Noto Serif SC", serif'
            : '700 15px "Huiwen-mincho", "Noto Serif SC", serif',
          fill: isSea ? '#39555e' : '#4a2b10',
          halo: 'rgba(246, 234, 204, 0.82)',
          haloW: isSea ? 2.5 : 4.2
        }, null);
        ctx.restore();
      });
    }

    // 1. 落地涟漪
    ripples = ripples.filter(rp => t - rp.born < 1800);
    ripples.forEach(rp => {
      const prog = (t - rp.born) / 1800;
      const p = project(rp.lat, rp.lng);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12 + prog * 96, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color.replace('ALPHA', (1 - prog).toFixed(2));
      ctx.lineWidth = 2.6 * (1 - prog);
      ctx.stroke();
    });

    // 2. 航线与分级立体城市星标（已点亮较多时自动按品阶分级减细/仅展示高阶航线，保持画面干净通透）
    const litTotal = markers.reduce((n, x) => n + (x.kind === 'lit' ? 1 : 0), 0);
    let activeIdx = 0;
    markers.forEach((m, idx) => {
      const isHighStar = m.card.stars === 5 && (m.card.tier === 'gold' || m.card.tier === 'silver' || m.card.tier === 'diamond');
      if (m.kind === 'regular' && !showDetailed && !isHighStar) return;
      if (m.kind === 'seasonal' && !showDetailed && !m.topRare) return;

      const p = project(m.card.lat, m.card.lng);
      if (p.x < -80 || p.x > w + 80 || p.y < -80 || p.y > h + 80) return;

      const pOrig = project(ORIGIN.lat, ORIGIN.lng, p.lng);
      const isHov = hoverPos && Math.hypot(hoverPos.x - p.x, hoverPos.y - p.y) < 18;
      if (isHov) hovered = { m, p };
      markerHitboxes.push({ m, x: p.x, y: p.y });

      if (m.kind === 'lit') {
        const tier = m.card.tier;
        const isApex = tier === 'diamond' || tier === 'gold' || m.card.stars === 5;
        const isMid = tier === 'silver';
        // 已点亮 >= 10 个时，仅在放大或悬停时显示普通点航线，全局只突出高阶远征航线
        const showArc = isHov || litTotal <= 6 || isApex || (litTotal < 12 && isMid) || z >= 4.8;
        if (showArc) {
          const arcScale = isHov ? 1.0 : (litTotal >= 14 ? (isApex ? 0.68 : 0.44) : (litTotal >= 7 ? (isApex ? 0.78 : 0.54) : 0.9));
          const arcCol = tier === 'diamond'
            ? (isHov ? 'rgba(56,189,248,0.92)' : 'rgba(56,189,248,0.62)')
            : (tier === 'gold'
              ? (isHov ? 'rgba(217,119,6,0.92)' : 'rgba(202,138,4,0.56)')
              : (isHov ? 'rgba(186,56,20,0.88)' : (isApex ? 'rgba(186,56,20,0.52)' : 'rgba(186,56,20,0.28)')));
          drawArc(pOrig, p, arcCol, false, t, idx * 0.19, { widthScale: arcScale, shadow: isHov, spark: isHov || isApex });
        }
        const baseR = isApex ? 6.8 : (isMid ? 5.6 : 4.6);
        const r = isHov ? baseR + 2.4 : (litTotal >= 14 && !isApex ? baseR * 0.88 : baseR);
        const coreColor = tier === 'diamond' ? '#2563eb' : (tier === 'gold' ? '#b45309' : '#c43614');
        const glowColor = tier === 'diamond' ? 'rgba(56,189,248,0.82)' : (tier === 'gold' ? 'rgba(245,158,11,0.78)' : 'rgba(226,86,32,0.72)');
        if (isApex || isHov || litTotal < 12) {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.9);
          g.addColorStop(0, glowColor);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.9, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = coreColor;
        ctx.strokeStyle = '#fff6dc';
        ctx.lineWidth = isApex || isHov ? 2.0 : 1.4;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = tier === 'diamond' ? '#bae6fd' : '#ffe9a8';
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.36, 0, Math.PI * 2); ctx.fill();
        labelQueue.push({ prio: isApex ? 102 : (isMid ? 94 : 88), text: m.card.title, x: p.x, y: p.y + r + 14, fill: tier === 'diamond' ? '#1e3a8a' : '#6e1c08', bold: isApex, size: isApex ? 13 : 11.5 });
      } else if (m.kind === 'active') {
        drawArc(pOrig, p, 'rgba(18, 126, 156, 0.88)', true, t, idx * 0.27);
        const pulse = 7.5 + Math.sin(t * 0.004 + idx) * 2.6;
        ctx.beginPath(); ctx.arc(p.x, p.y, pulse + 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(20, 134, 164, 0.68)';
        ctx.lineWidth = 1.9; ctx.stroke();
        ctx.fillStyle = '#1488a6';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(p.x, p.y, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        const isCardHov = !!(hoverPos && Math.abs(hoverPos.x - p.x) < 24 && hoverPos.y >= p.y - 76 && hoverPos.y <= p.y - 4);
        if (isCardHov) newHoverActive = { card: m.card, x: p.x, y: p.y - 60 };
        drawFloating3DCard(p, m.card, t, activeIdx++, isCardHov);
        labelQueue.push({ prio: 98, text: m.card.title, x: p.x, y: p.y + 20, fill: '#0b4e64', bold: true, size: 13 });
      } else if (m.kind === 'seasonal') {
        const beat = 0.55 + 0.45 * Math.sin(t * 0.0034 + idx * 0.7);
        const r = isHov ? 8.2 : (5.0 + beat * 1.6);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.6);
        g.addColorStop(0, `rgba(18, 156, 132, ${(0.82 * beat).toFixed(2)})`);
        g.addColorStop(1, 'rgba(18, 156, 132, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.6, 0, Math.PI * 2); ctx.fill();
        drawDiamondStar(p.x, p.y, r * 1.15, '#13947e', '#effffb');
        labelQueue.push({ prio: m.topRare ? 85 : 55, text: m.card.title, x: p.x, y: p.y + r + 15, fill: '#0c594b', bold: m.card.stars === 5, size: 12 });
      } else {
        const is5 = m.card.stars === 5 || m.card.tier === 'diamond';
        const isDiamond = m.card.tier === 'diamond';
        const isGold = m.card.tier === 'gold';
        const isSilver = m.card.tier === 'silver';
        const r = isHov ? 7.4 : (isDiamond ? 5.8 : is5 ? 5.2 : 4.0);
        // 柔和底影让星点从地形上稳稳跳出来
        ctx.fillStyle = 'rgba(32, 18, 6, 0.35)';
        ctx.beginPath(); ctx.arc(p.x + 1, p.y + 1.8, r + 0.8, 0, Math.PI * 2); ctx.fill();
        if (is5) {
          const fill = isHov ? '#d9481e' : (isDiamond ? '#3ecfff' : isGold ? '#e8a828' : isSilver ? '#5698d4' : '#2d8c76');
          drawDiamondStar(p.x, p.y, r * 1.18, fill, isDiamond ? '#f2fdff' : '#fff7df');
          labelQueue.push({
            prio: isDiamond ? 82 : (isGold ? 76 : (isSilver ? 68 : 50)),
            text: m.card.title, x: p.x, y: p.y + r + 15,
            fill: isDiamond ? '#0b4a66' : (isGold ? '#5c3306' : '#2c2218'), bold: isDiamond || isGold, size: (isDiamond || isGold) ? 12.5 : 11.5
          });
        } else {
          ctx.fillStyle = isHov ? '#c43e1c' : (isGold ? '#b87a1a' : isSilver ? '#486c94' : '#734a22');
          ctx.strokeStyle = '#fff5dc';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (z >= 4.0) {
            labelQueue.push({ prio: 30, text: m.card.title, x: p.x, y: p.y + r + 14, fill: '#473420', bold: false, size: 11 });
          }
        }
      }
    });

    hoveredActiveCard = newHoverActive;
    hoveredMarker = hovered;

    // 3. 上海母港灯塔（更大更醒目 + 常驻标注）
    const ob = 12 + Math.sin(t * 0.003) * 4.5;
    const og = ctx.createRadialGradient(origGlobal.x, origGlobal.y, 0, origGlobal.x, origGlobal.y, ob * 3.0);
    og.addColorStop(0, 'rgba(204, 46, 22, 0.92)');
    og.addColorStop(0.5, 'rgba(226, 128, 42, 0.36)');
    og.addColorStop(1, 'rgba(226, 128, 42, 0)');
    ctx.fillStyle = og;
    ctx.beginPath(); ctx.arc(origGlobal.x, origGlobal.y, ob * 3.0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c42c16';
    ctx.strokeStyle = '#fff7e0';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(origGlobal.x, origGlobal.y, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff2c2';
    ctx.beginPath(); ctx.arc(origGlobal.x, origGlobal.y, 2.5, 0, Math.PI * 2); ctx.fill();
    drawMapLabel('上海', origGlobal.x, origGlobal.y + 21, {
      font: '700 13.5px "Huiwen-mincho", "Noto Serif SC", serif',
      fill: '#7d180a', halo: 'rgba(255, 246, 222, 0.94)', haloW: 4.2, pad: 6
    }, placedLabels);

    // 3b. 按优先级防碰撞绘制常驻高品阶与重点地名（绝不叠字）
    labelQueue.sort((a, b) => b.prio - a.prio);
    const maxLabels = z < 3.2 ? 16 : (z < 4.5 ? 28 : 48);
    let shown = 0;
    for (const lb of labelQueue) {
      if (shown >= maxLabels) break;
      if (lb.x < 30 || lb.x > w - 30 || lb.y < 76 || lb.y > h - 108) continue;
      const ok = drawMapLabel(lb.text, lb.x, lb.y, {
        font: `${lb.bold ? '700' : '600'} ${lb.size}px "LXGW WenKai", "Noto Serif SC", serif`,
        fill: lb.fill,
        halo: 'rgba(252, 244, 222, 0.92)',
        haloW: 3.6,
        pad: z < 3.4 ? 10 : 5
      }, placedLabels);
      if (ok) shown++;
    }

    // 3c. 未开启大区的拓展包轻量浮标
    drawPackBadges();

    // 4. 光标反馈（选点模式十字准星；悬停星标/3D小卡/拓展包变手型，其余保持 Leaflet 抓手拖拽光标）
    const origHov = hoverPos && Math.hypot(hoverPos.x - origGlobal.x, hoverPos.y - origGlobal.y) < 15;
    if (mapDiv) {
      if (pickLocationMode) mapDiv.style.cursor = 'crosshair';
      else if (isHome) mapDiv.style.cursor = (hoveredActiveCard || hovered || hoveredPack) ? 'pointer' : '';
    }

    // 4b. 自建足迹选点模式下的经纬度准星浮标
    if (pickLocationMode && hoverPos && hoverLatLng) {
      const tip = `📍 点击落点 (${hoverLatLng.lat.toFixed(2)}°, ${hoverLatLng.lng.toFixed(2)}°)`;
      ctx.font = '600 13px "LXGW WenKai", "Noto Serif SC", serif';
      const tw = ctx.measureText(tip).width + 22;
      const bx = Math.min(w - tw - 12, Math.max(12, hoverPos.x + 14));
      const by = Math.max(18, hoverPos.y - 34);
      ctx.fillStyle = 'rgba(20, 14, 8, 0.92)';
      ctx.strokeStyle = 'rgba(244, 210, 125, 0.88)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(bx, by, tw, 28, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff5d6';
      ctx.fillText(tip, bx + 11, by + 18.5);
    }

    // 5. 悬停极简浮标（仅悬停出现）
    if (isHome && (hoveredActiveCard || hovered || origHov)) {
      const label = hoveredActiveCard
        ? `✦ ${hoveredActiveCard.card.title} · 点击立即筹备启程`
        : hovered
          ? (hovered.m.kind === 'lit' ? `✦ ${hovered.m.card.title} · 已收藏`
            : hovered.m.kind === 'active' ? `◈ ${hovered.m.card.title} · 在途浇筑`
            : hovered.m.kind === 'seasonal' ? `❖ ${hovered.m.card.title} · 当季【${hovered.m.rune.label}】`
            : `· ${hovered.m.card.title} · ${'✦'.repeat(hovered.m.card.stars)}`)
          : '◈ 上海 · 启程母港';
      const pt = hoveredActiveCard ? { x: hoveredActiveCard.x, y: hoveredActiveCard.y } : (hovered ? hovered.p : origGlobal);
      ctx.font = '600 14px "LXGW WenKai", "Noto Serif SC", serif';
      const tw = ctx.measureText(label).width + 24;
      const bx = Math.min(w - tw - 12, Math.max(12, pt.x - tw / 2));
      const by = Math.max(18, pt.y - 34);
      ctx.fillStyle = 'rgba(18, 13, 9, 0.92)';
      ctx.strokeStyle = hoveredActiveCard ? 'rgba(130, 228, 255, 0.88)' : 'rgba(244, 210, 125, 0.78)';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(bx, by, tw, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hoveredActiveCard ? '#e4f9ff' : '#fff5d6';
      ctx.fillText(label, bx + 12, by + 20);
    }

    scheduleNextFrame();
  }

  function init() {
    wrap = document.getElementById('map-bg-wrap');
    canvas = document.getElementById('expedition-map');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    initLeaflet();
    resize();
    buildMarkers();
    window.addEventListener('resize', () => { resize(); requestDraw(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopDrawLoop();
      else requestDraw();
    });
    requestDraw();
  }

  function focusRegion(id) {
    highlightedCardId = null;
    if (lmap && id === 'global') {
      lmap.flyTo(GLOBAL_CENTER, GLOBAL_ZOOM, { duration: 0.9 });
    }
    notifyZoomState();
    requestDraw();
  }

  function focusOnPoint(lat, lng, zoom = 4.5, cardId = null) {
    highlightedCardId = cardId;
    if (lmap) {
      const targetZ = Math.max(3.6, Math.min(7.2, zoom));
      const wLng = wrapLng(lng, lmap.getCenter().lng);
      lmap.flyTo([lat, wLng], targetZ, { duration: 0.85 });
    }
    notifyZoomState();
    requestDraw();
  }

  function clearHighlight() {
    highlightedCardId = null;
    notifyZoomState();
    requestDraw();
  }

  function triggerLandingRipple(lat, lng, tier) {
    const col = tier === 'gold' ? 'rgba(252,216,120,ALPHA)' : tier === 'silver' ? 'rgba(160,218,255,ALPHA)' : tier === 'bronze' ? 'rgba(118,224,192,ALPHA)' : 'rgba(235,226,208,ALPHA)';
    ripples.push({ lat, lng, born: performance.now(), color: col });
    requestDraw();
  }

  function setHomeMode(flag) {
    isHome = flag;
    if (flag) collectionMapMode = false;
    if (!flag) highlightedCardId = null;
    if (wrap) wrap.classList.toggle('dimmed', !flag && !collectionMapMode);
    if (lmap) {
      if (flag || collectionMapMode) { lmap.dragging.enable(); lmap.scrollWheelZoom.enable(); }
      else { lmap.dragging.disable(); lmap.scrollWheelZoom.disable(); }
    }
    if (flag || collectionMapMode) requestDraw();
    else stopDrawLoop();
  }

  function setCollectionMapMode(flag) {
    collectionMapMode = flag;
    if (flag) { isHome = false; highlightedCardId = null; }
    if (wrap) wrap.classList.toggle('dimmed', !flag && !isHome);
    if (lmap) {
      if (flag || isHome) { lmap.dragging.enable(); lmap.scrollWheelZoom.enable(); }
      else { lmap.dragging.disable(); lmap.scrollWheelZoom.disable(); }
      if (flag) lmap.flyTo(GLOBAL_CENTER, GLOBAL_ZOOM, { duration: 0.7 });
    }
    if (flag || isHome) requestDraw();
    else stopDrawLoop();
  }

  function startPickLocation(onPicked) {
    pickPrevState = { isHome, collectionMapMode };
    pickLocationMode = true;
    pickCallback = onPicked;
    if (wrap) wrap.classList.remove('dimmed');
    if (mapDiv) mapDiv.style.cursor = 'crosshair';
    if (lmap) { lmap.dragging.enable(); lmap.scrollWheelZoom.enable(); }
    requestDraw();
  }

  function stopPickLocation() {
    pickLocationMode = false;
    pickCallback = null;
    hoverLatLng = null;
    if (mapDiv) mapDiv.style.cursor = '';
    if (pickPrevState) {
      const prev = pickPrevState;
      pickPrevState = null;
      if (prev.collectionMapMode) setCollectionMapMode(true);
      else setHomeMode(prev.isHome);
    }
    requestDraw();
  }

  function getRegion() {
    if (zoomedState) return { id: 'zoomed', name: '探索视界' };
    return { id: 'global', name: '全球全景' };
  }

  return {
    init,
    refresh: () => { buildMarkers(); requestDraw(); },
    setHomeMode,
    setCollectionMapMode,
    startPickLocation,
    stopPickLocation,
    isPickingLocation: () => pickLocationMode,
    focusRegion,
    focusOnPoint,
    clearHighlight,
    triggerLandingRipple,
    getRegion,
    getMapStyle: () => mapStyle,
    setMapStyle: applyMapStyle,
    setRegionListener: fn => { onRegionChange = fn; },
    setActiveCardListener: fn => { onActiveCardClick = fn; },
    setMarkerListener: fn => { onMarkerClick = fn; },
    setPackListener: fn => { onPackClick = fn; },
    setPhotoCardListener: fn => { onPhotoCardClick = fn; }
  };
})();
