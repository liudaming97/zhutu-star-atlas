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
    return String(raw || '').replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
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
  function toDisplayCoord(lat, lng, useGcj02) {
    if (!useGcj02 || outOfChina(lat, lng)) return [lat, lng];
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

  async function geocodeBatchViaAI(names, card) {
    if (!names || !names.length) return {};
    let savedKey = '';
    try { savedKey = localStorage.getItem('zhutu_user_gemini_key_v1') || ''; } catch (_) {}
    try {
      const resp = await fetch('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'geocode_batch',
          destination: card.title,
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
          if (isReasonableCoord(lat, lng, card)) {
            out[String(it.name).trim()] = { lat, lng, src: 'ai_geo' };
          }
        });
      }
      return out;
    } catch (_) {
      return {};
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

  /* 挂载交互式逐日规划地图到指定容器 */
  function mount(hostEl, { card, ws, isJMode = false, onPersist = null, onDayFilter = null }) {
    if (!hostEl || typeof L === 'undefined') return null;
    if (!ws.geoCache || typeof ws.geoCache !== 'object') ws.geoCache = {};

    const days = Math.max(1, Number(ws.days) || 1);
    const useGcj02 = card.regionId === 'china';
    const stops = extractStops(card, ws, isJMode);
    const hotelName = (ws.bookings && ws.bookings.hotel) ? String(ws.bookings.hotel).trim() : '';
    const hubInfo = extractHubInfo(card, ws, stops);

    let activeDay = 0; // 0 = 全部
    let isFullscreen = false;
    let destroyed = false;
    const markersByKey = new Map();

    hostEl.innerHTML = `
      <div class="rm-wrap">
        <div class="rm-toolbar">
          <div class="rm-day-pills">
            <button type="button" class="rm-pill on" data-rm-day="0">全部</button>
            ${Array.from({ length: days }, (_, i) => {
              const c = DAY_COLORS[i % DAY_COLORS.length];
              return `<button type="button" class="rm-pill" data-rm-day="${i + 1}"><i style="background:${c}"></i>D${i + 1}</button>`;
            }).join('')}
          </div>
          <button type="button" class="rm-expand-btn" id="rm-expand">⤢ 放大</button>
        </div>
        <div class="rm-canvas"></div>
        <div class="rm-status">正在初始化路线地图…</div>
      </div>`;

    const wrapEl = hostEl.querySelector('.rm-wrap');
    const mapDiv = hostEl.querySelector('.rm-canvas');
    const statusEl = hostEl.querySelector('.rm-status');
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
      if (seedLat != null && seedLng != null) return { lat: seedLat, lng: seedLng };
      const hit = ws.geoCache[name];
      if (hit && hit !== 'miss' && isReasonableCoord(hit.lat, hit.lng, card)) return hit;
      return null;
    }

    function redrawLayers(shouldFit = true) {
      if (destroyed) return;
      layerGroup.clearLayers();
      markersByKey.clear();

      const boundsPts = [];
      let locatedCnt = 0, unlocatedCnt = 0, relaxCnt = 0;

      // 1. 酒店大本营坐标 + 抵离交通枢纽坐标（首日/末日/全部视图展示并连线）
      const hClean = cleanPlaceName(hotelName);
      const hCoord = hClean ? getCachedCoord(hClean, null, null) : null;
      let hotelPt = null;
      if (hCoord) {
        hotelPt = toDisplayCoord(hCoord.lat, hCoord.lng, useGcj02);
        const hIcon = L.divIcon({
          className: 'rm-pin-host',
          html: `<div class="rm-pin is-hotel">🏨</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });
        const hm = L.marker(hotelPt, { icon: hIcon, zIndexOffset: 300 })
          .bindPopup(`<div class="rm-pop"><strong>🏨 下榻酒店</strong><span>${escHtml(hotelName)}</span><a href="${buildNavUrl(card, hotelName)}" target="_blank" rel="noopener">📍 打开导航</a></div>`);
        hm.addTo(layerGroup);
        boundsPts.push(hotelPt);
      }

      const hubClean = hubInfo ? cleanPlaceName(hubInfo.name) : '';
      const hubCoord = hubClean ? getCachedCoord(hubClean, null, null) : null;
      const showHub = activeDay === 0 || activeDay === 1 || activeDay === days;
      let hubPt = null;
      if (hubCoord && showHub) {
        hubPt = toDisplayCoord(hubCoord.lat, hubCoord.lng, useGcj02);
        const hubIcon = L.divIcon({
          className: 'rm-pin-host',
          html: `<div class="rm-pin is-hub">${hubInfo.icon}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });
        const hubM = L.marker(hubPt, { icon: hubIcon, zIndexOffset: 280 })
          .bindPopup(`<div class="rm-pop"><strong>${hubInfo.icon} ${hubInfo.label}</strong><span>${escHtml(hubInfo.name)}</span><a href="${buildNavUrl(card, hubInfo.name)}" target="_blank" rel="noopener">📍 打开导航</a></div>`);
        hubM.addTo(layerGroup);
        boundsPts.push(hubPt);
      }

      const nearPt = (a, b) => a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.0025;

      // 2. 按天绘制标点（按日期标 D1/D2… 不重复标次序）并串联交通枢纽、酒店与当日动线
      for (let d = 1; d <= days; d++) {
        if (activeDay !== 0 && activeDay !== d) continue;
        const color = DAY_COLORS[(d - 1) % DAY_COLORS.length];
        const dayStops = stops.filter(s => s.day === d);
        const linePts = [];
        dayStops.forEach((s, idx) => {
          if (s.skipGeo) { relaxCnt++; return; }
          const c = getCachedCoord(s.clean, s.seedLat, s.seedLng);
          if (!c) { unlocatedCnt++; return; }
          locatedCnt++;
          const pt = toDisplayCoord(c.lat, c.lng, useGcj02);
          linePts.push(pt);
          boundsPts.push(pt);
          const pinIcon = L.divIcon({
            className: 'rm-pin-host',
            html: `<div class="rm-pin" style="background:${color}">D${d}</div>`,
            iconSize: [30, 22],
            iconAnchor: [15, 11]
          });
          const mk = L.marker(pt, { icon: pinIcon })
            .bindPopup(`<div class="rm-pop"><strong style="color:${color}">Day ${d}${s.time ? ` · ${escHtml(s.time)}` : ''}</strong><span>${escHtml(s.label)}</span><a href="${buildNavUrl(card, s.mapQuery || s.clean)}" target="_blank" rel="noopener">📍 打开导航</a></div>`);
          mk.addTo(layerGroup);
          markersByKey.set(s.key, { marker: mk, pt });
        });
        if (linePts.length || (hubPt && hotelPt && (d === 1 || d === days))) {
          const routePts = [];
          const pushPt = p => { if (p && (!routePts.length || !nearPt(routePts[routePts.length - 1], p))) routePts.push(p); };
          if (d === 1) {
            pushPt(hubPt);
            linePts.forEach(pushPt);
            pushPt(hotelPt);
            if (days === 1) pushPt(hubPt);
          } else if (d === days) {
            pushPt(hotelPt);
            linePts.forEach(pushPt);
            pushPt(hubPt);
          } else {
            pushPt(hotelPt);
            linePts.forEach(pushPt);
            pushPt(hotelPt);
          }
          if (routePts.length >= 2) {
            L.polyline(routePts, { color, weight: 3.2, opacity: 0.86, dashArray: '7 6' }).addTo(layerGroup);
          }
        }
      }

      if (shouldFit) {
        if (boundsPts.length >= 2) {
          map.fitBounds(L.latLngBounds(boundsPts), { padding: [34, 34], maxZoom: 14 });
        } else if (boundsPts.length === 1) {
          map.setView(boundsPts[0], 13);
        } else {
          map.setView(centerDisp, 11);
        }
      }

      const parts = [`已定位 ${locatedCnt} 处地点`];
      if (hubPt) parts.push(`含${hubInfo.icon}枢纽`);
      if (hCoord) parts.push('含🏨酒店');
      if (unlocatedCnt > 0) parts.push(`未定位 ${unlocatedCnt} 处`);
      if (relaxCnt > 0) parts.push(`休整 ${relaxCnt} 项`);
      statusEl.textContent = parts.join(' · ') + '（点标点看详情与导航）';
    }

    // 绑定天数切换与全屏按钮
    hostEl.querySelectorAll('[data-rm-day]').forEach(btn => {
      btn.onclick = () => {
        activeDay = Number(btn.dataset.rmDay);
        hostEl.querySelectorAll('[data-rm-day]').forEach(b => b.classList.toggle('on', Number(b.dataset.rmDay) === activeDay));
        redrawLayers(true);
        if (onDayFilter) onDayFilter(activeDay);
      };
    });
    expBtn.onclick = () => {
      isFullscreen = !isFullscreen;
      wrapEl.classList.toggle('is-full', isFullscreen);
      expBtn.textContent = isFullscreen ? '✕ 收起' : '⤢ 放大';
      setTimeout(() => { map.invalidateSize(); redrawLayers(true); }, 60);
    };

    // 先立刻用已有 AI 坐标 / 缓存渲染一遍，再后台温和补齐缺失坐标（限速防封）
    setTimeout(() => { if (!destroyed) { map.invalidateSize(); redrawLayers(true); } }, 80);

    (async () => {
      const queue = [];
      const needsLookup = name => {
        const hit = ws.geoCache[name];
        return !(hit && typeof hit === 'object' && isReasonableCoord(hit.lat, hit.lng, card));
      };
      if (hotelName && needsLookup(cleanPlaceName(hotelName))) {
        queue.push({ clean: cleanPlaceName(hotelName), query: hotelName });
      }
      if (hubInfo && needsLookup(cleanPlaceName(hubInfo.name)) && !queue.some(q => q.clean === cleanPlaceName(hubInfo.name))) {
        queue.push({ clean: cleanPlaceName(hubInfo.name), query: hubInfo.name });
      }
      stops.forEach(s => {
        if (s.skipGeo) return;
        if (s.seedLat != null && s.seedLng != null) {
          ws.geoCache[s.clean] = { lat: s.seedLat, lng: s.seedLng, src: 'ai' };
          return;
        }
        if (needsLookup(s.clean) && !queue.some(q => q.clean === s.clean)) {
          queue.push({ clean: s.clean, query: s.mapQuery || s.clean });
        }
      });
      if (!queue.length) return;
      statusEl.textContent = `正在为 ${queue.length} 处地点智能解析真实坐标…`;

      // 第一步：一次批量走 Gemini 坐标解析（精准识别俄/日/欧/中译地名，如“喀山站”“鲍曼步行街”）
      let changed = false;
      const aiMap = await geocodeBatchViaAI(queue.map(q => q.clean), card);
      if (destroyed) return;
      const remain = [];
      queue.forEach(item => {
        if (aiMap[item.clean]) {
          ws.geoCache[item.clean] = aiMap[item.clean];
          changed = true;
        } else {
          remain.push(item);
        }
      });
      if (changed && !destroyed) {
        if (onPersist) onPersist();
        redrawLayers(true);
      }

      // 第二步：仅对 AI 未命中的极少数项走 Photon/OSM 免费兜底
      for (const item of remain.slice(0, 8)) {
        if (destroyed) return;
        const hit = await geocodePlace(item.query, card);
        if (hit) {
          ws.geoCache[item.clean] = hit;
          changed = true;
          if (!destroyed) redrawLayers(true);
        }
        await new Promise(r => setTimeout(r, 200));
      }
      if (changed && onPersist) onPersist();
      if (!destroyed) redrawLayers(true);
    })();

    return {
      focusStop(dayNum, idx) {
        if (destroyed) return;
        if (activeDay !== 0 && activeDay !== dayNum) {
          activeDay = dayNum;
          hostEl.querySelectorAll('[data-rm-day]').forEach(b => b.classList.toggle('on', Number(b.dataset.rmDay) === activeDay));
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
        try { map.remove(); } catch (_) {}
      }
    };
  }

  return { mount, DAY_COLORS };
})();
