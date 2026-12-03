/* 《铸途星图》逐日行程规划地图（Leaflet 1.9.4 + AI/Photon 双源坐标 + 国内 GCJ-02 自动纠偏）
 * 支持：按天分色轨迹与顺序标点、酒店大本营坐标、天数筛选聚焦、点击行程项联动飞跃、全屏放大查看
 */
const RouteMap = (() => {
  const DAY_COLORS = ['#2dd4bf', '#f59e0b', '#38bdf8', '#a78bfa', '#fb7185', '#4ade80', '#fb923c', '#e879f9'];
  const SKIP_RE = /^(躺平|休息|放空|随机应变|留白|自由活动|周边街区\s*Citywalk|本地夜市\s*\/\s*深夜食堂)/i;

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function cleanPlaceName(raw) {
    return String(raw || '')
      .replace(/^\d{1,2}:\d{2}\s*/g, '')
      .replace(/（[^）]*）/g, '')
      .replace(/\([^)]*\)/g, '')
      .trim();
  }

  /* 标准开源 WGS-84 -> GCJ-02 火星坐标纠偏（仅对中国大陆高德底图生效，确保标点零偏移） */
  function outOfChina(lat, lng) {
    return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
  }
  function _tLat(x, y) {
    let r = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    r += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
    r += (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3;
    r += (160 * Math.sin(y / 12 * Math.PI) + 320 * Math.sin(y * Math.PI / 30)) * 2 / 3;
    return r;
  }
  function _tLng(x, y) {
    let r = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    r += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
    r += (20 * Math.sin(x * Math.PI) + 40 * Math.sin(x / 3 * Math.PI)) * 2 / 3;
    r += (150 * Math.sin(x / 12 * Math.PI) + 300 * Math.sin(x / 30 * Math.PI)) * 2 / 3;
    return r;
  }
  function toDisplayCoord(lat, lng, useGcj02, coordSys = 'wgs84') {
    if (!useGcj02 || coordSys === 'gcj02' || outOfChina(lat, lng)) return [lat, lng];
    const a = 6378245.0, ee = 0.00669342162296594323;
    let dLat = _tLat(lng - 105.0, lat - 35.0);
    let dLng = _tLng(lng - 105.0, lat - 35.0);
    const radLat = lat / 180.0 * Math.PI;
    let magic = Math.sin(radLat);
    magic = 1 - ee * magic * magic;
    const sqrtMagic = Math.sqrt(magic);
    dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI);
    dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI);
    return [lat + dLat, lng + dLng];
  }

  function isReasonableCoord(lat, lng, card) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    if (Math.abs(lat) < 0.001 && Math.abs(lng) < 0.001) return false;
    if (Math.abs(lat) > 85 || Math.abs(lng) > 180) return false;
    if (card && Number.isFinite(card.lat) && Number.isFinite(card.lng)) {
      const distDeg = Math.hypot(lat - card.lat, lng - card.lng);
      if (distDeg > 5.5) return false; // 过滤跨洲同名跑偏点
    }
    return true;
  }

  function buildNavUrl(card, query) {
    const q = `${card.title} ${query || ''}`.trim();
    if (card.regionId === 'china') {
      return `https://uri.amap.com/search?keyword=${encodeURIComponent(q)}&callnative=1`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  /* 球面直线距离（km）与按距离推荐的交通方式 */
  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = d => d * Math.PI / 180;
    const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function recommendTransit(km) {
    if (!Number.isFinite(km) || km < 0.12) return { icon: '📍', mode: '同片区', short: '同片区', distTxt: '<0.1km' };
    const distTxt = km < 10 ? `${km.toFixed(1)}km` : `${Math.round(km)}km`;
    if (km < 1.2)  return { icon: '🚶', mode: '步行',       short: `🚶 ${distTxt}`, distTxt };
    if (km < 3.5)  return { icon: '🚕', mode: '打车/骑行',  short: `🚕 ${distTxt}`, distTxt };
    if (km < 18)   return { icon: '🚇', mode: '地铁/打车',  short: `🚇 ${distTxt}`, distTxt };
    if (km < 85)   return { icon: '🚗', mode: '包车/城际',  short: `🚗 ${distTxt}`, distTxt };
    return { icon: '🚄', mode: '高铁/城际', short: `🚄 ${distTxt}`, distTxt };
  }

  /* 空间聚类：行程跨多片区时自动切出“市区核心 / 远郊片区”视角，避免大视野下市区标点挤成一团 */
  function computeZones(geoPts, card) {
    if (!Array.isArray(geoPts) || geoPts.length < 2) return [];
    let maxSpan = 0;
    for (let i = 0; i < geoPts.length; i++) {
      for (let j = i + 1; j < geoPts.length; j++) {
        const d = haversineKm(geoPts[i].lat, geoPts[i].lng, geoPts[j].lat, geoPts[j].lng);
        if (d > maxSpan) maxSpan = d;
      }
    }
    if (maxSpan < 11) return []; // 全部都在同一紧凑城区内，无需切区域
    const radiusKm = maxSpan > 90 ? 15 : 7.5;
    const visited = new Array(geoPts.length).fill(false);
    const clusters = [];
    for (let i = 0; i < geoPts.length; i++) {
      if (visited[i]) continue;
      const queue = [i];
      visited[i] = true;
      const members = [];
      while (queue.length) {
        const cur = queue.shift();
        members.push(geoPts[cur]);
        for (let j = 0; j < geoPts.length; j++) {
          if (!visited[j] && haversineKm(geoPts[cur].lat, geoPts[cur].lng, geoPts[j].lat, geoPts[j].lng) <= radiusKm) {
            visited[j] = true;
            queue.push(j);
          }
        }
      }
      clusters.push(members);
    }
    if (clusters.length < 2) return [];
    clusters.sort((a, b) => b.length - a.length);
    const baseCity = String((card && card.title) || '').split(/[与和·\-/]/)[0].trim();
    return clusters.map((mems, idx) => {
      const stopMem = mems.find(m => m.kind === 'stop') || mems[0];
      const rawName = (stopMem && stopMem.name) ? stopMem.name.slice(0, 6) : `片区${idx + 1}`;
      const label = idx === 0 && mems.length >= 3 && baseCity ? `${baseCity}主区` : `${rawName}片区`;
      return { id: idx + 1, label, count: mems.length, pts: mems };
    });
  }

  async function geocodeBatchViaAI(names, card) {
    if (!names || !names.length) return {};
    let savedKey = '';
    try { savedKey = localStorage.getItem('zhutu_user_gemini_key_v1') || ''; } catch (_) {}
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 16000) : null;
    try {
      const resp = await fetch('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({
          mode: 'geocode_batch',
          destination: card.title,
          isOverseas: card.regionId !== 'china',
          centerLat: card.lat,
          centerLng: card.lng,
          places: names,
          apiKey: savedKey || undefined
        })
      });
      const data = await resp.json().catch(() => ({}));
      const out = {};
      if (resp.ok && data.ok && Array.isArray(data.coords)) {
        data.coords.forEach(it => {
          if (!it || !it.name) return;
          const lat = Number(it.lat), lng = Number(it.lng);
          const localName = String(it.localName || '').trim();
          const coordSys = it.coordSys === 'gcj02' ? 'gcj02' : 'wgs84';
          const src = String(it.src || 'ai_geo');
          if (isReasonableCoord(lat, lng, card)) {
            out[String(it.name).trim()] = { lat, lng, localName, coordSys, localChecked: true, gisChecked: true, src };
          }
        });
      }
      return { map: out, hasAmap: Boolean(data && data.hasAmap) };
    } catch (_) {
      return { map: {}, hasAmap: false };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function geocodePlace(query, card) {
    const clean = cleanPlaceName(query);
    if (!clean || SKIP_RE.test(clean)) return null;
    const baseCity = String(card.title || '').split(/[与和·\-/]/)[0].trim() || card.title;
    const fullQ = clean.includes(baseCity) ? clean : `${baseCity} ${clean}`;

    // 源 1：开源 Photon (OSM, 带城市中心坐标偏置，CORS 友好且免 Key)
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(fullQ)}&lat=${card.lat}&lon=${card.lng}&limit=4`;
      const resp = await fetch(url);
      if (resp.ok) {
        const data = await resp.json();
        const feats = Array.isArray(data && data.features) ? data.features : [];
        for (const f of feats) {
          const c = f && f.geometry && f.geometry.coordinates;
          if (c && c.length >= 2) {
            const lng = Number(c[0]), lat = Number(c[1]);
            if (isReasonableCoord(lat, lng, card)) return { lat, lng, src: 'photon' };
          }
        }
      }
    } catch (_) {}

    // 源 2：OpenStreetMap Nominatim 兜底（限定视口附近优先）
    try {
      const d = 1.8;
      const vb = `${(card.lng - d).toFixed(3)},${(card.lat + d).toFixed(3)},${(card.lng + d).toFixed(3)},${(card.lat - d).toFixed(3)}`;
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=2&viewbox=${vb}&q=${encodeURIComponent(fullQ)}`;
      const resp = await fetch(url, { headers: { 'Accept-Language': 'zh-CN,zh,en' } });
      if (resp.ok) {
        const arr = await resp.json();
        for (const it of (Array.isArray(arr) ? arr : [])) {
          const lat = Number(it.lat), lng = Number(it.lon);
          if (isReasonableCoord(lat, lng, card)) return { lat, lng, src: 'osm' };
        }
      }
    } catch (_) {}

    return null;
  }

  function extractStops(card, ws, isJMode) {
    const out = [];
    const days = Math.max(1, Number(ws.days) || 1);
    const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
    const findDeckMeta = name => {
      const cl = cleanPlaceName(name);
      return deck.find(p => p && (p.name === cl || String(name || '').includes(p.name))) || null;
    };

    for (let d = 1; d <= days; d++) {
      let list = [];
      if (isJMode) {
        list = (ws.jSchedule || [])
          .filter(x => Number(x.day) === d && String(x.title || '').trim())
          .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))
          .map(r => ({ raw: r.title, time: r.time || '', lat: r.lat, lng: r.lng }));
      } else {
        const dObj = (ws.dayItems || []).find(x => Number(x.day) === d) || (ws.dayItems && ws.dayItems[d - 1]);
        list = ((dObj && Array.isArray(dObj.anchors)) ? dObj.anchors : [])
          .filter(a => String(a || '').trim())
          .map(a => ({ raw: String(a).trim(), time: '' }));
      }
      list.forEach((it, idx) => {
        const clean = cleanPlaceName(it.raw);
        const dm = findDeckMeta(it.raw);
        const lat = Number.isFinite(Number(it.lat)) ? Number(it.lat) : (dm && Number.isFinite(Number(dm.lat)) ? Number(dm.lat) : null);
        const lng = Number.isFinite(Number(it.lng)) ? Number(it.lng) : (dm && Number.isFinite(Number(dm.lng)) ? Number(dm.lng) : null);
        out.push({
          key: `${d}:${idx}`,
          day: d,
          idx,
          label: it.raw,
          clean,
          time: it.time || '',
          mapQuery: (dm && dm.mapQuery) || clean,
          skipGeo: SKIP_RE.test(clean),
          seedLat: isReasonableCoord(lat, lng, card) ? lat : null,
          seedLng: isReasonableCoord(lat, lng, card) ? lng : null
        });
      });
    }
    return out;
  }

  function extractHubInfo(card, ws, stops) {
    const rawTrans = (ws.bookings && ws.bookings.transport) ? String(ws.bookings.transport).trim() : '';
    const baseCity = String(card.title || '').split(/[与和·\-/]/)[0].trim() || card.title;
    const isRailDefault = card.regionId === 'china' && (card.travelHours || 3) <= 4.5 && card.tier === 'stone';
    const isRailText = s => /高铁|动车|火车|列车|车站|站$|^[GDZTKC]\d{1,4}/i.test(String(s || ''));

    if (rawTrans) {
      const parts = rawTrans.split(/→|->|至|到/);
      const tail = (parts.length > 1 ? parts[parts.length - 1] : rawTrans)
        .replace(/\b\d{1,2}:\d{2}\b/g, '')
        .replace(/（[^）]*）|\([^)]*\)/g, '')
        .trim();
      if (tail && tail.length >= 2) {
        const rail = isRailText(rawTrans);
        return { name: tail, icon: rail ? '🚄' : '✈', label: rail ? '抵离车站' : '抵离机场' };
      }
    }

    // 若未填大交通，优先识别首日/末日行程里已出现的真实车站或机场
    const hubStop = (stops || []).find(s => (s.day === 1 || s.day === (ws.days || 1)) && /机场|高铁站|火车站|客运站|码头|港口|站$|Airport|Station/i.test(s.clean));
    if (hubStop) {
      const rail = isRailText(hubStop.clean);
      return { name: hubStop.clean, icon: rail ? '🚄' : '✈', label: rail ? '抵离车站' : '抵离交通枢纽' };
    }

    const fallbackName = `${baseCity}${isRailDefault ? '高铁站' : '机场'}`;
    return { name: fallbackName, icon: isRailDefault ? '🚄' : '✈', label: isRailDefault ? '抵离车站' : '抵离机场' };
  }

  /* 挂载交互式逐日规划地图到指定容器（编辑态支持 showDeck=true 在地图上直接查看未分配活动池并点击/顺序多选分入日期） */
  function mount(hostEl, { card, ws, isJMode = false, showDeck = false, onPersist = null, onDayFilter = null, onAssignPlace = null, onAssignBatch = null, onMoveStop = null }) {
    if (!hostEl || typeof L === 'undefined') return null;
    if (!ws.geoCache || typeof ws.geoCache !== 'object') ws.geoCache = {};

    const days = Math.max(1, Number(ws.days) || 1);
    const useGcj02 = card.regionId === 'china';
    let stops = extractStops(card, ws, isJMode);
    let hotelName = (ws.bookings && ws.bookings.hotel) ? String(ws.bookings.hotel).trim() : '';
    let hubInfo = extractHubInfo(card, ws, stops);

    let activeDay = 0; // 0 = 全部, -1 = 仅看未分配活动池, 1..N = 指定天
    let multiMode = false;
    let selectedPoolIdx = [];
    let isFullscreen = false;
    let destroyed = false;
    const markersByKey = new Map();
    let labelEntries = [];
    let segEntries = [];

    hostEl.innerHTML = `
      <div class="rm-wrap">
        <div class="rm-toolbar">
          <div class="rm-day-pills">
            <button type="button" class="rm-pill on" data-rm-day="0">全部</button>
            ${showDeck ? `<button type="button" class="rm-pill is-pool-tab" data-rm-day="-1" id="rm-pool-pill">○ 活动池</button>` : ''}
            ${Array.from({ length: days }, (_, i) => {
              const c = DAY_COLORS[i % DAY_COLORS.length];
              return `<button type="button" class="rm-pill" data-rm-day="${i + 1}"><i style="background:${c}"></i>D${i + 1}</button>`;
            }).join('')}
          </div>
          <div class="rm-tb-acts">
            ${showDeck ? `<button type="button" class="rm-expand-btn is-multi" id="rm-multi">☑ 多选</button>` : ''}
            <button type="button" class="rm-expand-btn" id="rm-regeo" title="重新精确定位全部地点">↻</button>
            <button type="button" class="rm-expand-btn" id="rm-expand">⤢ 放大</button>
          </div>
        </div>
        <div class="rm-canvas"></div>
        <div class="rm-batch-bar" id="rm-batch-bar" hidden></div>
        <div class="rm-stay-alert" id="rm-stay-alert" hidden></div>
        <div class="rm-status">正在初始化路线地图…</div>
      </div>`;

    const wrapEl = hostEl.querySelector('.rm-wrap');
    const batchBarEl = hostEl.querySelector('#rm-batch-bar');
    const stayAlertEl = hostEl.querySelector('#rm-stay-alert');
    const mapDiv = hostEl.querySelector('.rm-canvas');
    const statusEl = hostEl.querySelector('.rm-status');
    const multiBtn = hostEl.querySelector('#rm-multi');
    const regeoBtn = hostEl.querySelector('#rm-regeo');
    const expBtn = hostEl.querySelector('#rm-expand');

    const centerDisp = toDisplayCoord(card.lat, card.lng, useGcj02);
    const map = L.map(mapDiv, {
      center: centerDisp,
      zoom: 11,
      zoomControl: true,
      attributionControl: false
    });

    if (useGcj02) {
      L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
        subdomains: ['1', '2', '3', '4'],
        maxZoom: 18
      }).addTo(map);
    } else {
      // Esri ArcGIS World Street Map：全球清晰路网底图，免 API Key，国内与海外均可稳定加载
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18
      }).addTo(map);
    }

    const layerGroup = L.layerGroup().addTo(map);

    function getCachedCoord(name, seedLat, seedLng) {
      const hit = ws.geoCache[name];
      if (hit && hit !== 'miss' && isReasonableCoord(hit.lat, hit.lng, card)) return hit;
      if (seedLat != null && seedLng != null) return { lat: seedLat, lng: seedLng, coordSys: 'wgs84', src: 'ai' };
      return null;
    }

    /* 屏幕像素防重叠裁剪：缩小时自动避让重叠地名与短距离标牌，切到区域视角或放大时全量清晰展示 */
    function refreshLabelVisibility() {
      if (destroyed) return;
      const boxes = [];
      const overlaps = (b) => boxes.some(o => !(b.x2 < o.x1 || b.x1 > o.x2 || b.y2 < o.y1 || b.y1 > o.y2));

      labelEntries.forEach(ent => {
        const el = ent.marker.getElement();
        if (!el) return;
        const lbl = el.querySelector('.rm-pin-lbl');
        if (!lbl) return;
        const p = map.latLngToContainerPoint(ent.pt);
        const w = Math.min(116, Math.max(48, ent.nameLen * 11 + 14));
        const box = { x1: p.x + 14, y1: p.y - 12, x2: p.x + 14 + w, y2: p.y + 12 };
        if (overlaps(box)) {
          lbl.style.display = 'none';
        } else {
          lbl.style.display = 'inline-block';
          boxes.push(box);
        }
      });

      segEntries.forEach(se => {
        const el = se.marker.getElement();
        if (!el) return;
        const pA = map.latLngToContainerPoint(se.ptA);
        const pB = map.latLngToContainerPoint(se.ptB);
        const pxLen = Math.hypot(pA.x - pB.x, pA.y - pB.y);
        const minLen = activeDay === 0 ? 64 : 44;
        if (pxLen < minLen) { el.style.display = 'none'; return; }
        const mp = map.latLngToContainerPoint(se.midPt);
        const box = { x1: mp.x - 32, y1: mp.y - 11, x2: mp.x + 32, y2: mp.y + 11 };
        if (overlaps(box)) {
          el.style.display = 'none';
        } else {
          el.style.display = '';
          boxes.push(box);
        }
      });
    }
    map.on('zoomend moveend', () => { if (!destroyed) refreshLabelVisibility(); });

    let lastAllBoundsPts = [];
    function fitActiveView() {
      if (destroyed) return;
      if (lastAllBoundsPts.length >= 2) {
        map.fitBounds(L.latLngBounds(lastAllBoundsPts), { padding: [42, 42], maxZoom: 15 });
      } else if (lastAllBoundsPts.length === 1) {
        map.setView(lastAllBoundsPts[0], 14);
      } else {
        map.setView(centerDisp, 11);
      }
      setTimeout(refreshLabelVisibility, 120);
    }

    function redrawLayers(shouldFit = true) {
      if (destroyed) return;
      layerGroup.clearLayers();
      markersByKey.clear();
      labelEntries = [];
      segEntries = [];

      const boundsPts = [];
      const dayHotels = (ws.dayHotels && typeof ws.dayHotels === 'object') ? ws.dayHotels : {};
      const farStayDays = [];
      let locatedCnt = 0, unlocatedCnt = 0, relaxCnt = 0, approxCnt = 0;

      // 1. 主住宿坐标 + 分日独立住宿坐标 + 抵离交通枢纽坐标
      const hClean = cleanPlaceName(hotelName);
      const hCoord = hClean ? getCachedCoord(hClean, null, null) : null;
      let mainHotelNode = null;
      const drawnHotels = new Set();
      const addHotelMarker = (rawNm, c, tagLabel, zOff = 300) => {
        const cl = cleanPlaceName(rawNm);
        const pt = toDisplayCoord(c.lat, c.lng, useGcj02, c.coordSys);
        const key = `${cl}_${Math.round(c.lat * 100)}_${Math.round(c.lng * 100)}`;
        if (!drawnHotels.has(key)) {
          drawnHotels.add(key);
          const shortH = cl.slice(0, 8);
          const hIcon = L.divIcon({
            className: 'rm-pin-host',
            html: `<div class="rm-pin-wrap"><div class="rm-pin is-hotel">🏨</div><span class="rm-pin-lbl is-hotel">${escHtml(shortH)}</span></div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });
          const hm = L.marker(pt, { icon: hIcon, zIndexOffset: zOff })
            .bindPopup(`<div class="rm-pop"><strong>🏨 ${escHtml(tagLabel)}</strong><span>${escHtml(rawNm)}</span><a href="${buildNavUrl(card, rawNm)}" target="_blank" rel="noopener">📍 打开导航</a></div>`);
          hm.addTo(layerGroup);
          boundsPts.push(pt);
          labelEntries.push({ marker: hm, pt, nameLen: shortH.length });
        }
        return { pt, rawLat: c.lat, rawLng: c.lng, name: cl };
      };
      if (hCoord) mainHotelNode = addHotelMarker(hotelName, hCoord, '主下榻酒店', 300);

      const hubClean = hubInfo ? cleanPlaceName(hubInfo.name) : '';
      const hubCoord = hubClean ? getCachedCoord(hubClean, null, null) : null;
      const showHub = activeDay === 0 || activeDay === 1 || activeDay === days;
      let hubNode = null;
      if (hubCoord && showHub) {
        const hubPt = toDisplayCoord(hubCoord.lat, hubCoord.lng, useGcj02, hubCoord.coordSys);
        const shortHub = hubClean.slice(0, 8);
        const hubIcon = L.divIcon({
          className: 'rm-pin-host',
          html: `<div class="rm-pin-wrap"><div class="rm-pin is-hub">${hubInfo.icon}</div><span class="rm-pin-lbl is-hub">${escHtml(shortHub)}</span></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });
        const hubM = L.marker(hubPt, { icon: hubIcon, zIndexOffset: 280 })
          .bindPopup(`<div class="rm-pop"><strong>${hubInfo.icon} ${hubInfo.label}</strong><span>${escHtml(hubInfo.name)}</span><a href="${buildNavUrl(card, hubInfo.name)}" target="_blank" rel="noopener">📍 打开导航</a></div>`);
        hubM.addTo(layerGroup);
        boundsPts.push(hubPt);
        labelEntries.push({ marker: hubM, pt: hubPt, nameLen: shortHub.length });
        hubNode = { pt: hubPt, rawLat: hubCoord.lat, rawLng: hubCoord.lng, name: hubClean };
      }

      const nearPt = (a, b) => a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.0025;

      // 2. 按天绘制标点（D1/D2… + 清洗后的地名）并检测跨区远距换宿需求
      for (let d = 1; d <= days; d++) {
        const color = DAY_COLORS[(d - 1) % DAY_COLORS.length];
        const dayStops = stops.filter(s => s.day === d);
        const customH = String(dayHotels[d] || dayHotels[String(d)] || '').trim();
        const customHCoord = customH ? getCachedCoord(cleanPlaceName(customH), null, null) : null;

        // 先计算当天所有已定位点（用于跨区换宿检测，即使当前过滤了其他天也能准确汇总提醒）
        const resolvedStops = [];
        dayStops.forEach(s => {
          if (s.skipGeo) return;
          const c = getCachedCoord(s.clean, s.seedLat, s.seedLng);
          if (c) resolvedStops.push({ s, c });
        });

        let dayIsFarFromMain = false;
        const hMode = (ws.tripPrefs && ws.tripPrefs.hotelMode) || '';
        const farThreshKm = hMode === 'single' ? 35 : 45;
        if (!customH && mainHotelNode && resolvedStops.length) {
          const minKm = Math.min(...resolvedStops.map(x => haversineKm(mainHotelNode.rawLat, mainHotelNode.rawLng, x.c.lat, x.c.lng)));
          if (minKm > farThreshKm) {
            dayIsFarFromMain = true;
            farStayDays.push({ day: d, km: Math.round(minKm), areaHint: resolvedStops[0].s.clean.slice(0, 8) });
          }
        }

        if (activeDay !== 0 && activeDay !== d) continue;

        let dayHotelNode = null;
        if (customHCoord) dayHotelNode = addHotelMarker(customH, customHCoord, `Day ${d} 当晚住宿`, 295);
        else if (!dayIsFarFromMain && mainHotelNode) dayHotelNode = mainHotelNode;

        const lineNodes = [];
        dayStops.forEach((s) => {
          if (s.skipGeo) { relaxCnt++; return; }
          const c = getCachedCoord(s.clean, s.seedLat, s.seedLng);
          if (!c) { unlocatedCnt++; return; }
          locatedCnt++;
          if (c.src === 'ai' || c.src === 'ai_geo') approxCnt++;
          const pt = toDisplayCoord(c.lat, c.lng, useGcj02, c.coordSys);
          const shortNm = s.clean.slice(0, 8);
          lineNodes.push({ pt, rawLat: c.lat, rawLng: c.lng, name: s.clean });
          boundsPts.push(pt);
          const pinIcon = L.divIcon({
            className: 'rm-pin-host',
            html: `<div class="rm-pin-wrap"><div class="rm-pin" style="background:${color}">D${d}</div><span class="rm-pin-lbl">${escHtml(shortNm)}</span></div>`,
            iconSize: [30, 22],
            iconAnchor: [15, 11]
          });
          const locNm = (c && c.localName) || '';
          const navQ = (card.regionId !== 'china' && locNm) ? locNm : (s.mapQuery || s.clean);
          const moveBarHtml = onMoveStop ? `
            <div class="rm-pop-assign">
              <span>改到：</span>
              ${Array.from({ length: days }, (_, di) => {
                const dn = di + 1;
                if (dn === d) return '';
                const lk = !!(ws.dayLocked && (ws.dayLocked[dn] || ws.dayLocked[String(dn)]));
                const dc = DAY_COLORS[di % DAY_COLORS.length];
                return `<button type="button" class="rm-pop-day-btn ${lk ? 'is-lk' : 'is-fill'}" data-rm-move="${d}:${s.idx}:${dn}" style="border-color:${dc};background:${lk ? '' : dc}" ${lk ? 'disabled' : ''}>${lk ? '🔒' : ''}D${dn}</button>`;
              }).join('')}
            </div>` : '';
          const mk = L.marker(pt, { icon: pinIcon })
            .bindPopup(`<div class="rm-pop"><strong style="color:${color}">Day ${d}${s.time ? ` · ${escHtml(s.time)}` : ''}</strong><span>${escHtml(s.label)}</span>${locNm ? `<div class="rm-pop-local">${escHtml(locNm)}</div>` : ''}${moveBarHtml}<a href="${buildNavUrl(card, navQ)}" target="_blank" rel="noopener">📍 打开导航</a></div>`);
          mk.addTo(layerGroup);
          markersByKey.set(s.key, { marker: mk, pt });
          labelEntries.push({ marker: mk, pt, nameLen: shortNm.length });
        });

        if (lineNodes.length || (hubNode && dayHotelNode && (d === 1 || d === days))) {
          const routeNodes = [];
          const pushNode = n => { if (n && (!routeNodes.length || !nearPt(routeNodes[routeNodes.length - 1].pt, n.pt))) routeNodes.push(n); };
          if (d === 1) {
            pushNode(hubNode);
            lineNodes.forEach(pushNode);
            pushNode(dayHotelNode);
            if (days === 1) pushNode(hubNode);
          } else if (d === days) {
            pushNode(dayHotelNode);
            lineNodes.forEach(pushNode);
            pushNode(hubNode);
          } else {
            pushNode(dayHotelNode);
            lineNodes.forEach(pushNode);
            pushNode(dayHotelNode);
          }
          if (routeNodes.length >= 2) {
            L.polyline(routeNodes.map(n => n.pt), { color, weight: 3.2, opacity: 0.86, dashArray: '7 6' }).addTo(layerGroup);
            for (let k = 0; k < routeNodes.length - 1; k++) {
              const A = routeNodes[k], B = routeNodes[k + 1];
              const km = haversineKm(A.rawLat, A.rawLng, B.rawLat, B.rawLng);
              if (km < 0.25) continue;
              const tr = recommendTransit(km);
              const midPt = [(A.pt[0] + B.pt[0]) / 2, (A.pt[1] + B.pt[1]) / 2];
              const segIcon = L.divIcon({
                className: 'rm-seg-host',
                html: `<div class="rm-seg-badge" style="border-color:${color}">${tr.short}</div>`,
                iconSize: [70, 20],
                iconAnchor: [35, 10]
              });
              const sm = L.marker(midPt, { icon: segIcon, zIndexOffset: 120 })
                .bindPopup(`<div class="rm-pop"><strong style="color:${color}">Day ${d} 区间交通参考</strong><span>${escHtml(A.name)} → ${escHtml(B.name)}</span><div>直线约 <b>${tr.distTxt}</b> · 推荐 <b>${tr.icon} ${tr.mode}</b></div></div>`);
              sm.addTo(layerGroup);
              segEntries.push({ marker: sm, ptA: A.pt, ptB: B.pt, midPt });
            }
          }
        }
      }

      // 3. 编辑态活动池（尚未分配到日期的地点：单选点「＋」弹气泡分日；多选模式按顺序编号 1/2/3 连线批量归日）
      let poolUnassignedCnt = 0;
      const poolPtByIdx = new Map();
      if (showDeck) {
        const placedNames = new Set(stops.map(s => s.clean));
        const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
        selectedPoolIdx = selectedPoolIdx.filter(idx => {
          const it = deck[idx];
          if (!it || !it.name) return false;
          const cl = cleanPlaceName(it.name);
          return Boolean(cl && !SKIP_RE.test(cl) && !placedNames.has(cl));
        });

        deck.forEach((p, pi) => {
          if (!p || !p.name) return;
          const cl = cleanPlaceName(p.name);
          if (!cl || SKIP_RE.test(cl) || placedNames.has(cl)) return;
          poolUnassignedCnt++;
          if (activeDay !== 0 && activeDay !== -1) return;
          const sLat = Number.isFinite(Number(p.lat)) ? Number(p.lat) : null;
          const sLng = Number.isFinite(Number(p.lng)) ? Number(p.lng) : null;
          const c = getCachedCoord(cl, isReasonableCoord(sLat, sLng, card) ? sLat : null, isReasonableCoord(sLat, sLng, card) ? sLng : null);
          if (!c) { unlocatedCnt++; return; }
          locatedCnt++;
          if (c.src === 'ai' || c.src === 'ai_geo') approxCnt++;
          const pt = toDisplayCoord(c.lat, c.lng, useGcj02, c.coordSys);
          poolPtByIdx.set(pi, pt);
          const shortNm = cl.slice(0, 8);
          boundsPts.push(pt);
          const selOrder = selectedPoolIdx.indexOf(pi);
          const isSel = selOrder >= 0;
          const poolIcon = L.divIcon({
            className: 'rm-pin-host',
            html: `<div class="rm-pin-wrap"><div class="rm-pin ${isSel ? 'is-pool-sel' : 'is-pool'}">${isSel ? (selOrder + 1) : '＋'}</div><span class="rm-pin-lbl ${isSel ? 'is-pool-sel' : 'is-pool'}">${escHtml(shortNm)}</span></div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13]
          });
          const pmk = L.marker(pt, { icon: poolIcon, zIndexOffset: isSel ? 340 : 220 });
          if (multiMode) {
            pmk.on('click', () => { togglePoolSelect(pi); });
          } else {
            const locNm = (c && c.localName) || p.localName || '';
            const navQ = (card.regionId !== 'china' && locNm) ? locNm : (p.mapQuery || cl);
            const assignBtns = onAssignPlace ? `
              <div class="rm-pop-assign">
                <span>分配到：</span>
                ${Array.from({ length: days }, (_, di) => {
                  const dn = di + 1;
                  const lk = !!(ws.dayLocked && (ws.dayLocked[dn] || ws.dayLocked[String(dn)]));
                  const dc = DAY_COLORS[di % DAY_COLORS.length];
                  return `<button type="button" class="rm-pop-day-btn ${lk ? 'is-lk' : 'is-fill'}" data-rm-assign="${pi}:${dn}" style="border-color:${dc};background:${lk ? '' : dc}" ${lk ? 'disabled' : ''}>${lk ? '🔒' : ''}D${dn}</button>`;
                }).join('')}
                <button type="button" class="rm-pop-day-btn is-multi-add" data-rm-addsel="${pi}">☑ 连选</button>
              </div>` : '';
            pmk.bindPopup(`<div class="rm-pop"><strong>○ 活动池${Number.isFinite(Number(p.stamina)) ? ` · ⚡${p.stamina}` : ''}${p.isRemote ? ' · ⚠远郊' : ''}</strong><span>${escHtml(p.name)}</span>${locNm ? `<div class="rm-pop-local">${escHtml(locNm)}</div>` : ''}${p.area ? `<div style="font-size:11.5px;color:#475569">📍 ${escHtml(p.area)}</div>` : ''}${assignBtns}<a href="${buildNavUrl(card, navQ)}" target="_blank" rel="noopener">📍 地图核实</a></div>`);
          }
          pmk.addTo(layerGroup);
          labelEntries.push({ marker: pmk, pt, nameLen: shortNm.length });
        });

        // 已按序多选 ≥2 处时，在地图上实时绘出顺路预览虚线
        if (selectedPoolIdx.length >= 2) {
          const selPts = selectedPoolIdx.map(idx => poolPtByIdx.get(idx)).filter(Boolean);
          if (selPts.length >= 2) {
            L.polyline(selPts, { color: '#7ef2d6', weight: 3.4, opacity: 0.92, dashArray: '6 5' }).addTo(layerGroup);
          }
        }
        const poolPill = wrapEl.querySelector('#rm-pool-pill');
        if (poolPill) poolPill.textContent = `○ 活动池 (${poolUnassignedCnt})`;
        renderBatchBar();
      }

      lastAllBoundsPts = boundsPts;
      if (shouldFit) fitActiveView();
      else setTimeout(refreshLabelVisibility, 60);

      // 跨区远距换宿自动预警条
      if (farStayDays.length) {
        stayAlertEl.hidden = false;
        const txtList = farStayDays.map(x => `D${x.day}(距主住宿约${x.km}km)`).join('、');
        stayAlertEl.innerHTML = `🏨 <strong>跨区换宿提醒：</strong>${txtList} 跨度较远，已自动断开折返连线，建议在当地单独预订住宿`;
      } else if (ws.multiStayAlert && !Object.values(dayHotels).some(Boolean)) {
        stayAlertEl.hidden = false;
        stayAlertEl.innerHTML = `🏨 <strong>换宿提示：</strong>${escHtml(ws.multiStayAlert)}`;
      } else {
        stayAlertEl.hidden = true;
      }

      const parts = [`已定位 ${locatedCnt} 处`];
      if (showDeck && poolUnassignedCnt > 0) parts.push(`待分配 ${poolUnassignedCnt} 处`);
      if (hubNode) parts.push(`含${hubInfo.icon}枢纽`);
      if (mainHotelNode || Object.values(dayHotels).some(Boolean)) parts.push('含🏨住宿');
      if (approxCnt > 0) parts.push(`⚠ ${approxCnt} 处为估算坐标${useGcj02 ? '（配 AMAP_KEY 可精确到门口）' : ''}`);
      if (unlocatedCnt > 0) parts.push(`未定位 ${unlocatedCnt} 处`);
      if (relaxCnt > 0) parts.push(`休整 ${relaxCnt} 项`);
      statusEl.textContent = parts.join(' · ');
    }

    function togglePoolSelect(pi) {
      const pos = selectedPoolIdx.indexOf(pi);
      if (pos >= 0) selectedPoolIdx.splice(pos, 1);
      else selectedPoolIdx.push(pi);
      redrawLayers(false);
    }

    function renderBatchBar() {
      if (!batchBarEl || !showDeck) return;
      if (multiBtn) {
        multiBtn.classList.toggle('on', multiMode);
        multiBtn.textContent = multiMode ? `☑ 多选(${selectedPoolIdx.length})` : '☑ 多选';
      }
      if (!multiMode && !selectedPoolIdx.length) {
        batchBarEl.hidden = true;
        return;
      }
      batchBarEl.hidden = false;
      const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
      const seqNames = selectedPoolIdx.map((pi, k) => {
        const p = deck[pi];
        return p ? `${k + 1}.${escHtml(cleanPlaceName(p.name).slice(0, 8))}` : '';
      }).filter(Boolean);
      batchBarEl.innerHTML = `
        <div class="rm-batch-top">
          <div class="rm-batch-seq">${seqNames.length ? seqNames.join(' → ') : '按顺序点击地图「＋」连选'}</div>
          <div class="rm-batch-tools">
            ${seqNames.length ? `<button type="button" class="rm-batch-clr" id="rm-batch-undo">撤回</button><button type="button" class="rm-batch-clr" id="rm-batch-clr">清空</button>` : ''}
            <button type="button" class="rm-batch-clr" id="rm-batch-exit">退出</button>
          </div>
        </div>
        ${seqNames.length ? `
          <div class="rm-batch-days">
            <span>按序放入：</span>
            ${Array.from({ length: days }, (_, di) => {
              const dn = di + 1;
              const lk = !!(ws.dayLocked && (ws.dayLocked[dn] || ws.dayLocked[String(dn)]));
              const dc = DAY_COLORS[di % DAY_COLORS.length];
              return `<button type="button" class="rm-pop-day-btn ${lk ? 'is-lk' : 'is-fill'}" data-rm-batch-day="${dn}" style="border-color:${dc};background:${lk ? '' : dc}" ${lk ? 'disabled' : ''}>${lk ? '🔒' : ''}D${dn}</button>`;
            }).join('')}
          </div>` : ''}`;

      const undoBtn = batchBarEl.querySelector('#rm-batch-undo');
      if (undoBtn) undoBtn.onclick = () => { selectedPoolIdx.pop(); redrawLayers(false); };
      const clrBtn = batchBarEl.querySelector('#rm-batch-clr');
      if (clrBtn) clrBtn.onclick = () => { selectedPoolIdx = []; redrawLayers(false); };
      const exitBtn = batchBarEl.querySelector('#rm-batch-exit');
      if (exitBtn) exitBtn.onclick = () => { multiMode = false; selectedPoolIdx = []; redrawLayers(false); };
      batchBarEl.querySelectorAll('[data-rm-batch-day]').forEach(btn => {
        btn.onclick = () => {
          const dn = Number(btn.dataset.rmBatchDay);
          const batch = selectedPoolIdx.map(i => deck[i]).filter(Boolean);
          if (!batch.length) return;
          selectedPoolIdx = [];
          if (onAssignBatch) onAssignBatch(batch, dn);
          else if (onAssignPlace) batch.forEach(p => onAssignPlace(p, dn));
        };
      });
    }

    // 绑定弹窗内「分配到 D1/D2…」「连选」与「改到 D1/D2…」点击事件
    map.on('popupopen', e => {
      const popEl = e.popup && e.popup.getElement();
      if (!popEl) return;
      popEl.querySelectorAll('[data-rm-assign]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          const [pi, dn] = btn.dataset.rmAssign.split(':').map(Number);
          const place = ws.placeDeck && ws.placeDeck[pi];
          if (place && onAssignPlace) {
            map.closePopup();
            onAssignPlace(place, dn);
          }
        };
      });
      popEl.querySelectorAll('[data-rm-addsel]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          const pi = Number(btn.dataset.rmAddsel);
          map.closePopup();
          multiMode = true;
          if (!selectedPoolIdx.includes(pi)) selectedPoolIdx.push(pi);
          redrawLayers(false);
        };
      });
      popEl.querySelectorAll('[data-rm-move]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          const [fromD, stopIdx, toD] = btn.dataset.rmMove.split(':').map(Number);
          if (onMoveStop) {
            map.closePopup();
            onMoveStop(fromD, stopIdx, toD);
          }
        };
      });
    });

    // 绑定天数切换、多选开关与全屏按钮（全屏时将容器临时挂载至 document.body，彻底规避 iOS Safari 滚动区 fixed 裁切）
    wrapEl.querySelectorAll('[data-rm-day]').forEach(btn => {
      btn.onclick = () => {
        activeDay = Number(btn.dataset.rmDay);
        wrapEl.querySelectorAll('[data-rm-day]').forEach(b => b.classList.toggle('on', Number(b.dataset.rmDay) === activeDay));
        redrawLayers(true);
        if (onDayFilter) onDayFilter(activeDay);
      };
    });
    if (multiBtn) {
      multiBtn.onclick = () => {
        multiMode = !multiMode;
        if (multiMode) {
          map.closePopup();
          if (activeDay > 0) {
            activeDay = 0;
            wrapEl.querySelectorAll('[data-rm-day]').forEach(b => b.classList.toggle('on', Number(b.dataset.rmDay) === 0));
          }
        } else {
          selectedPoolIdx = [];
        }
        redrawLayers(false);
      };
    }
    const restoreWrapHome = () => {
      if (wrapEl.parentNode !== hostEl && hostEl.isConnected) {
        hostEl.appendChild(wrapEl);
      }
    };
    if (regeoBtn) {
      regeoBtn.onclick = () => {
        if (geocoding) return;
        // 清除当前行程的估算/旧缓存，强制重新向服务端高德/OSM 精确定位
        Object.keys(ws.geoCache || {}).forEach(k => {
          const v = ws.geoCache[k];
          if (v && typeof v === 'object') v.gisChecked = false;
        });
        geocodeMissing(true, true);
      };
    }
    expBtn.onclick = () => {
      isFullscreen = !isFullscreen;
      if (isFullscreen) {
        document.body.appendChild(wrapEl);
        wrapEl.classList.add('is-full');
      } else {
        wrapEl.classList.remove('is-full');
        restoreWrapHome();
      }
      expBtn.textContent = isFullscreen ? '✕ 收起' : '⤢ 放大';
      setTimeout(() => { map.invalidateSize(); fitActiveView(); }, 80);
    };

    // 先立刻用已有坐标 / 缓存渲染一遍，再后台用高德 POI / OSM 真实地理库精校升级
    setTimeout(() => { if (!destroyed) { map.invalidateSize(); redrawLayers(true); } }, 80);

    let geocoding = false;
    async function geocodeMissing(fitAfter, forceRegeo = false) {
      if (destroyed || geocoding) return;
      const queue = [];
      const isOverseas = card.regionId !== 'china';
      const needsLookup = name => {
        const hit = ws.geoCache[name];
        if (!(hit && typeof hit === 'object' && isReasonableCoord(hit.lat, hit.lng, card))) return true;
        if (forceRegeo && hit.src !== 'amap') return true;
        // 尚未经真实地理库（高德/OSM）校验过的 AI 估算坐标，自动送服务端升级精校
        if ((hit.src === 'ai' || hit.src === 'ai_geo' || !hit.src) && !hit.gisChecked) return true;
        return isOverseas && !hit.localName && !hit.localChecked;
      };
      if (hotelName && needsLookup(cleanPlaceName(hotelName))) {
        queue.push({ clean: cleanPlaceName(hotelName), query: hotelName });
      }
      Object.values(ws.dayHotels || {}).forEach(dh => {
        const cl = cleanPlaceName(dh);
        if (cl && needsLookup(cl) && !queue.some(q => q.clean === cl)) {
          queue.push({ clean: cl, query: dh });
        }
      });
      if (hubInfo && needsLookup(cleanPlaceName(hubInfo.name)) && !queue.some(q => q.clean === cleanPlaceName(hubInfo.name))) {
        queue.push({ clean: cleanPlaceName(hubInfo.name), query: hubInfo.name });
      }
      stops.forEach(s => {
        if (s.skipGeo) return;
        if (s.seedLat != null && s.seedLng != null && !ws.geoCache[s.clean]) {
          ws.geoCache[s.clean] = { lat: s.seedLat, lng: s.seedLng, coordSys: 'wgs84', src: 'ai' };
        }
        if (needsLookup(s.clean) && !queue.some(q => q.clean === s.clean)) {
          queue.push({ clean: s.clean, query: s.mapQuery || s.clean });
        }
      });
      if (showDeck && Array.isArray(ws.placeDeck)) {
        ws.placeDeck.forEach(p => {
          if (!p || !p.name || p.isBuiltin) return;
          const cl = cleanPlaceName(p.name);
          if (!cl || SKIP_RE.test(cl)) return;
          if (p.lat != null && p.lng != null && isReasonableCoord(Number(p.lat), Number(p.lng), card) && !ws.geoCache[cl]) {
            ws.geoCache[cl] = { lat: Number(p.lat), lng: Number(p.lng), coordSys: 'wgs84', src: 'ai', localName: p.localName || '' };
          }
          if (needsLookup(cl) && !queue.some(q => q.clean === cl)) {
            queue.push({ clean: cl, query: p.mapQuery || cl });
          }
        });
      }
      if (!queue.length) return;
      geocoding = true;
      statusEl.textContent = `正在为 ${queue.length} 处地点校验精确坐标…`;

      // 第一步：批量走服务端精准定位（国内优先高德真实 POI，海外先翻外语再走 OSM/Photon 精校）
      let changed = false;
      try {
        const resBatch = await geocodeBatchViaAI(queue.map(q => q.clean), card);
        const aiMap = (resBatch && resBatch.map) || {};
        if (destroyed) return;
        const remain = [];
        queue.forEach(item => {
          if (aiMap[item.clean]) {
            ws.geoCache[item.clean] = aiMap[item.clean];
            changed = true;
          } else {
            // 标记已尝试过真实地理库校验，避免重复死循环请求
            if (ws.geoCache[item.clean] && typeof ws.geoCache[item.clean] === 'object') {
              ws.geoCache[item.clean].gisChecked = true;
            }
            remain.push(item);
          }
        });
        if (changed && !destroyed) {
          if (onPersist) onPersist();
          redrawLayers(fitAfter);
        }

        // 第二步：仅对未命中项走浏览器端 Photon/OSM 兜底
        for (const item of remain.slice(0, 6)) {
          if (destroyed) return;
          const hit = await geocodePlace(item.query, card);
          if (hit) {
            ws.geoCache[item.clean] = { ...hit, coordSys: 'wgs84', gisChecked: true };
            changed = true;
            if (!destroyed) redrawLayers(fitAfter);
          }
          await new Promise(r => setTimeout(r, 200));
        }
        if (changed && onPersist) onPersist();
        if (!destroyed) redrawLayers(fitAfter);
      } finally {
        geocoding = false;
      }
    }
    geocodeMissing(true);

    return {
      refreshData() {
        if (destroyed) return;
        stops = extractStops(card, ws, isJMode);
        hotelName = (ws.bookings && ws.bookings.hotel) ? String(ws.bookings.hotel).trim() : '';
        hubInfo = extractHubInfo(card, ws, stops);
        map.invalidateSize();
        redrawLayers(false);
        geocodeMissing(false);
      },
      focusStop(dayNum, idx) {
        if (destroyed) return;
        if (activeDay !== 0 && activeDay !== dayNum) {
          activeDay = dayNum;
          wrapEl.querySelectorAll('[data-rm-day]').forEach(b => b.classList.toggle('on', Number(b.dataset.rmDay) === activeDay));
          redrawLayers(false);
        }
        const entry = markersByKey.get(`${dayNum}:${idx}`);
        if (entry) {
          map.flyTo(entry.pt, Math.max(map.getZoom(), 14), { duration: 0.45 });
          entry.marker.openPopup();
        }
      },
      destroy() {
        destroyed = true;
        wrapEl.classList.remove('is-full');
        if (wrapEl.parentNode === document.body) wrapEl.remove();
        try { map.remove(); } catch (_) {}
      }
    };
  }

  return {
    mount,
    DAY_COLORS,
    haversineKm,
    recommendTransit,
    computeZones,
    extractStops,
    extractHubInfo,
    cleanPlaceName,
    buildNavUrl,
    isReasonableCoord
  };
})();
