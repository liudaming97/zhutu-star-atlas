/* 《铸途星图》完整旅行攻略导出工坊（每日左图右文对照 + 真实坐标单日路线图 + 距离与交通建议）
 * 导出形态：1) 高清 PNG 攻略长图（每一天一排、左图右文双列对照，纯 Canvas 零跨域）
 *          2) 离线 HTML 路书 / 浏览器打印另存 PDF（每日左图右文双列 + 可点击导航链接）
 *          3) 一键复制纯文本时间表（直接贴微信群）
 */
const TripGuideExport = (() => {
  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function addDaysISO(isoStr, delta) {
    const d = new Date(isoStr + 'T00:00:00');
    d.setDate(d.getDate() + delta);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function fmtDateWD(isoStr) {
    if (!isoStr) return '待定';
    const dt = new Date(isoStr + 'T00:00:00');
    const wds = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `${dt.getMonth() + 1}/${dt.getDate()}(${wds[dt.getDay()]})`;
  }

  function buildGuideData(card, ws, wxCached) {
    const RM = typeof RouteMap !== 'undefined' ? RouteMap : null;
    const colors = RM ? RM.DAY_COLORS : ['#2dd4bf', '#f59e0b', '#38bdf8', '#a78bfa', '#fb7185'];
    const curIsJ = (AtlasEngine.getProfileStats().profile.planStyle || 'P') === 'J';
    const days = Math.max(1, Number(ws.days) || 1);
    const cache = (ws.geoCache && typeof ws.geoCache === 'object') ? ws.geoCache : {};
    const stops = RM ? RM.extractStops(card, ws, curIsJ) : [];
    const hubInfo = RM ? RM.extractHubInfo(card, ws, stops) : null;
    const hotelName = (ws.bookings && ws.bookings.hotel) ? String(ws.bookings.hotel).trim() : '';
    const dayHotels = (ws.dayHotels && typeof ws.dayHotels === 'object') ? ws.dayHotels : {};
    const hMode = (ws.tripPrefs && ws.tripPrefs.hotelMode) || '';
    const farStayKm = hMode === 'single' ? 35 : 45;
    const farHubKm = 55;

    const isOverseas = card.regionId !== 'china';
    const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
    const lookupMeta = (name, sLat, sLng) => {
      const cl = RM ? RM.cleanPlaceName(name) : String(name || '').trim();
      const h = cache[cl];
      const dm = deck.find(p => p && (p.name === cl || String(name || '').includes(p.name)));
      const localName = isOverseas ? String((h && h.localName) || (dm && dm.localName) || '').trim() : '';
      let coord = null;
      if (sLat != null && sLng != null) coord = { lat: sLat, lng: sLng };
      else if (h && typeof h === 'object' && RM && RM.isReasonableCoord(h.lat, h.lng, card)) coord = h;
      return { coord, localName };
    };

    const hotelMeta = hotelName ? lookupMeta(hotelName) : { coord: null, localName: '' };
    const hubMeta = hubInfo ? lookupMeta(hubInfo.name) : { coord: null, localName: '' };
    const hotelCoord = hotelMeta.coord;
    const hubCoord = hubMeta.coord;
    const nearCoord = (a, b) => RM && a && b && RM.haversineKm(a.lat, a.lng, b.lat, b.lng) < 0.12;

    const dayList = [];
    for (let d = 1; d <= days; d++) {
      const color = colors[(d - 1) % colors.length];
      const dayISO = ws.startDate ? addDaysISO(ws.startDate, d - 1) : '';
      const dw = wxCached && wxCached.days ? wxCached.days.find(x => x.day === d) : null;

      let seqNo = 0;
      const dStops = stops.filter(s => s.day === d).map(s => {
        const meta = s.skipGeo ? { coord: null, localName: '' } : lookupMeta(s.clean, s.seedLat, s.seedLng);
        const ent = (RM && RM.getNavEntry) ? RM.getNavEntry(ws, s.clean) : null;
        const entDisp = ent ? (isOverseas ? (ent.entryLocalName || ent.entryQuery) : ent.entryQuery) : '';
        const c = (ent && ent.lat != null && ent.lng != null && RM && RM.isReasonableCoord(Number(ent.lat), Number(ent.lng), card, true))
          ? { lat: Number(ent.lat), lng: Number(ent.lng), coordSys: ent.coordSys || 'wgs84' }
          : meta.coord;
        const seq = c ? (++seqNo) : 0;
        const navQ = entDisp || ((isOverseas && meta.localName) ? meta.localName : (s.mapQuery || s.clean));
        return {
          seq, title: s.label, clean: s.clean, localName: meta.localName,
          entryQuery: entDisp,
          time: s.time || '', coord: c, skipGeo: Boolean(s.skipGeo),
          navUrl: RM ? RM.buildNavUrl(card, navQ) : ''
        };
      });

      const locatedStops = dStops.filter(s => s.coord);
      const customH = String(dayHotels[d] || dayHotels[String(d)] || '').trim();
      const customHCoord = customH ? lookupMeta(customH).coord : null;
      const day1Flow = (ws.tripPrefs && ws.tripPrefs.day1Flow) || '';

      let dayHotelName = customH || hotelName;
      let dayHotelCoord = customH ? customHCoord : hotelCoord;
      let farStayNote = '';
      if (!customH && hotelCoord && locatedStops.length && RM) {
        const minKm = Math.min(...locatedStops.map(s => RM.haversineKm(hotelCoord.lat, hotelCoord.lng, s.coord.lat, s.coord.lng)));
        if (minKm > farStayKm) {
          dayHotelCoord = null;
          dayHotelName = '';
          farStayNote = `距主住宿约${Math.round(minKm)}km，建议当地换宿`;
        }
      }

      // 早晨出发酒店（D2..Dn 优先前一晚自定义住宿，避免换宿日/末日错配）
      let startHotelName = dayHotelName;
      let startHotelCoord = dayHotelCoord;
      if (d > 1) {
        const prevCustom = String(dayHotels[d - 1] || dayHotels[String(d - 1)] || '').trim();
        if (prevCustom) {
          startHotelName = prevCustom;
          startHotelCoord = lookupMeta(prevCustom).coord;
        }
      }
      // 末日出发酒店若距当日景点过远，不硬画入小地图但保留右侧文字
      let useStartHotelOnMap = Boolean(startHotelCoord && startHotelName);
      if (useStartHotelOnMap && locatedStops.length && RM) {
        const minStartKm = Math.min(...locatedStops.map(s => RM.haversineKm(startHotelCoord.lat, startHotelCoord.lng, s.coord.lat, s.coord.lng)));
        if (minStartKm > farStayKm) useStartHotelOnMap = false;
      }

      let useHubOnMap = false;
      let farHubNote = '';
      let farHubEdge = null;
      if ((d === 1 || d === days) && hubCoord && hubInfo) {
        if (!locatedStops.length || !RM) {
          useHubOnMap = true;
        } else {
          const refPt = d === 1 ? locatedStops[0].coord : locatedStops[locatedStops.length - 1].coord;
          const minHubKm = Math.min(...locatedStops.map(s => RM.haversineKm(hubCoord.lat, hubCoord.lng, s.coord.lat, s.coord.lng)));
          if (minHubKm <= farHubKm) {
            useHubOnMap = true;
          } else {
            const distKm = Math.round(RM.haversineKm(hubCoord.lat, hubCoord.lng, refPt.lat, refPt.lng));
            const dLat = hubCoord.lat - refPt.lat, dLng = hubCoord.lng - refPt.lng;
            const arrow = dLat >= 0 ? (dLng >= 0 ? '↗' : '↖') : (dLng >= 0 ? '↘' : '↙');
            farHubNote = `${hubInfo.icon} ${hubInfo.name}（距约${distKm}km）`;
            farHubEdge = { arrow, corner: (dLat >= 0 ? 'T' : 'B') + (dLng >= 0 ? 'R' : 'L'), label: `${arrow} ${d === 1 ? '来自' : '往'} ${hubInfo.name.slice(0, 8)} · ${distKm}km` };
          }
        }
      }

      const dayPts = [];
      const addDayPtOnce = ptObj => {
        if (!dayPts.some(x => x.kind === ptObj.kind && nearCoord(x, ptObj))) dayPts.push(ptObj);
      };
      if (useHubOnMap && hubCoord && hubInfo) {
        const hn = (RM ? RM.cleanPlaceName(hubInfo.name) : hubInfo.name).slice(0, 9);
        addDayPtOnce({ lat: hubCoord.lat, lng: hubCoord.lng, kind: 'hub', tag: hubInfo.icon, name: hn, color: '#7dd3fc' });
      }
      if (d > 1 && useStartHotelOnMap && startHotelCoord && startHotelName) {
        const sn = (RM ? RM.cleanPlaceName(startHotelName) : startHotelName).slice(0, 9);
        addDayPtOnce({ lat: startHotelCoord.lat, lng: startHotelCoord.lng, kind: 'hotel', tag: '🏨', name: sn, color: '#fde68a' });
      }
      if (dayHotelCoord && dayHotelName && d < days) {
        const sn = (RM ? RM.cleanPlaceName(dayHotelName) : dayHotelName).slice(0, 9);
        addDayPtOnce({ lat: dayHotelCoord.lat, lng: dayHotelCoord.lng, kind: 'hotel', tag: '🏨', name: sn, color: '#fde68a' });
      }
      locatedStops.forEach(s => {
        dayPts.push({ lat: s.coord.lat, lng: s.coord.lng, kind: 'stop', day: d, tag: String(s.seq), name: s.clean.slice(0, 9), color });
      });

      const routeNodes = [];
      const pushNode = n => {
        if (n && (!routeNodes.length || !nearCoord(routeNodes[routeNodes.length - 1], n))) routeNodes.push(n);
      };
      const hubNode = (useHubOnMap && hubCoord && hubInfo) ? { name: hubInfo.name, lat: hubCoord.lat, lng: hubCoord.lng } : null;
      const startHNode = (useStartHotelOnMap && startHotelCoord && startHotelName) ? { name: startHotelName, lat: startHotelCoord.lat, lng: startHotelCoord.lng } : null;
      const nightHNode = (dayHotelCoord && dayHotelName) ? { name: dayHotelName, lat: dayHotelCoord.lat, lng: dayHotelCoord.lng } : null;
      if (d === 1) {
        pushNode(hubNode);
        if (day1Flow === 'hotel_first') {
          pushNode(nightHNode);
          locatedStops.forEach(s => pushNode({ name: s.clean, lat: s.coord.lat, lng: s.coord.lng }));
        } else {
          locatedStops.forEach(s => pushNode({ name: s.clean, lat: s.coord.lat, lng: s.coord.lng }));
          pushNode(nightHNode);
        }
        if (days === 1) pushNode(hubNode);
      } else if (d === days) {
        pushNode(startHNode);
        locatedStops.forEach(s => pushNode({ name: s.clean, lat: s.coord.lat, lng: s.coord.lng }));
        pushNode(hubNode);
      } else {
        pushNode(startHNode);
        locatedStops.forEach(s => pushNode({ name: s.clean, lat: s.coord.lat, lng: s.coord.lng }));
        if (nightHNode && startHNode && !nearCoord(nightHNode, startHNode)) pushNode(nightHNode);
      }

      // 构建右侧起止衔接提示行（让首日落地先住/先玩、末日酒店出发去机场一目了然）
      const preNotes = [];
      const postNotes = [];
      if (d === 1) {
        if (hubInfo && hubInfo.name) preNotes.push({ icon: hubInfo.icon, tone: 'hub', text: `抵达 ${hubInfo.name}${day1Flow === 'hotel_first' ? ' · 先赴酒店放行李' : (day1Flow === 'play_first' ? ' · 直接开始游玩' : '')}` });
        if (day1Flow === 'hotel_first') {
          preNotes.push({ icon: '🏨', tone: 'stay', text: `先入住/寄存：${dayHotelName || '待定当晚住宿'}` });
        } else if (days > 1) {
          postNotes.push({ icon: '🏨', tone: 'stay', text: `晚间入住：${dayHotelName || '待定当晚住宿'}` });
        }
      } else if (d === days) {
        if (startHotelName || hotelName) preNotes.push({ icon: '🏨', tone: 'stay', text: `酒店出发：${startHotelName || hotelName}` });
        if (hubInfo && hubInfo.name) postNotes.push({ icon: hubInfo.icon, tone: 'hub', text: `返程前往：${hubInfo.name}${farHubEdge ? `（${farHubEdge.label.replace(/^[↗↖↘↙]\s*往\s*/, '')}）` : ''}` });
      } else {
        if (startHotelName) preNotes.push({ icon: '🏨', tone: 'stay', text: `酒店出发：${startHotelName}` });
        if (dayHotelName && startHotelName && dayHotelName !== startHotelName) {
          postNotes.push({ icon: '🏨', tone: 'stay', text: `晚间换宿：${dayHotelName}` });
        }
      }

      const legs = [];
      for (let i = 0; i < dStops.length - 1; i++) {
        const a = dStops[i].coord, b = dStops[i + 1].coord;
        if (a && b && RM) {
          const km = RM.haversineKm(a.lat, a.lng, b.lat, b.lng);
          legs.push(km >= 0.15 ? RM.recommendTransit(km) : null);
        } else {
          legs.push(null);
        }
      }

      dayList.push({
        day: d, color, dateLabel: fmtDateWD(dayISO),
        weatherTxt: dw ? `${dw.ico} ${dw.tMin}°~${dw.tMax}° ${dw.text}` : '',
        dayHotelName: d === days ? (startHotelName || dayHotelName) : dayHotelName,
        farStayNote, farHubNote, farHubEdge,
        preNotes, postNotes,
        hasHubOnMap: useHubOnMap, hasHotelOnMap: Boolean(nightHNode || startHNode),
        stops: dStops, legs, dayPts, routeNodes
      });
    }

    return {
      card, ws, days, curIsJ, hotelName, hotelCoord, hubInfo, hubCoord, dayList,
      dateRange: ws.startDate ? `${fmtDateWD(ws.startDate)} – ${fmtDateWD(addDaysISO(ws.startDate, days - 1))}` : `${days}天`,
      transportTxt: (ws.bookings && ws.bookings.transport) || `${(AtlasEngine.getProfileStats().profile.originCity) || '上海'}出发 → ${card.title}`
    };
  }

  function rRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function clipText(ctx, text, maxW) {
    const s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    let out = '';
    for (const ch of s) {
      if (ctx.measureText(out + ch + '…').width > maxW) break;
      out += ch;
    }
    return out + '…';
  }

  function wrapTextLines(ctx, text, maxW, maxLines = 3) {
    const s = String(text || '').trim();
    if (!s) return [''];
    const lines = [];
    let cur = '';
    for (const ch of s) {
      if (cur && ctx.measureText(cur + ch).width > maxW) {
        lines.push(cur);
        cur = ch;
        if (lines.length >= maxLines - 1) break;
      } else {
        cur += ch;
      }
    }
    if (lines.length < maxLines && cur) {
      const restStart = lines.join('').length;
      const remain = s.slice(restStart);
      lines.push(lines.length === maxLines - 1 ? clipText(ctx, remain, maxW) : remain);
    }
    return lines.length ? lines : [''];
  }

  /* 经纬度 -> Web Mercator 像素坐标，并并发拉取同源真实地图瓦片（国内高德中文街道 / 海外 Esri 街道地形），彻底告别黑底 */
  function mercX(lng, z) { return ((lng + 180) / 360) * 256 * Math.pow(2, z); }
  function mercY(lat, z) {
    const cl = Math.max(-85.05, Math.min(85.05, lat));
    const r = cl * Math.PI / 180;
    return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 256 * Math.pow(2, z);
  }
  function loadTileImg(url) {
    return new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const tm = setTimeout(() => resolve(null), 4200);
      img.onload = () => { clearTimeout(tm); resolve(img); };
      img.onerror = () => { clearTimeout(tm); resolve(null); };
      img.src = url;
    });
  }

  async function drawRealMapTiles(ctx, x, y, w, h, pts, isOverseas) {
    const padL = 44, padR = 44, padT = 56, padB = 46;
    const innerW = Math.max(80, w - padL - padR);
    const innerH = Math.max(80, h - padT - padB);
    const lats = pts.map(p => p.lat), lngs = pts.map(p => p.lng);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const midLat = (minLat + maxLat) / 2, midLng = (minLng + maxLng) / 2;

    let z = isOverseas ? 12 : 13;
    if (pts.length >= 2) {
      for (let cand = 15; cand >= 3; cand--) {
        const dx = Math.abs(mercX(maxLng, cand) - mercX(minLng, cand));
        const dy = Math.abs(mercY(minLat, cand) - mercY(maxLat, cand));
        if (dx <= innerW * 0.88 && dy <= innerH * 0.88) { z = cand; break; }
        z = cand;
      }
    }
    const cxWorld = mercX(midLng, z);
    const cyWorld = mercY(midLat, z);
    const cx0 = x + padL + innerW / 2;
    const cy0 = y + padT + innerH / 2;
    const proj = (lat, lng) => [cx0 + (mercX(lng, z) - cxWorld), cy0 + (mercY(lat, z) - cyWorld)];

    const maxTile = Math.pow(2, z);
    const leftW = cxWorld - (cx0 - x);
    const topW = cyWorld - (cy0 - y);
    const tx0 = Math.floor(leftW / 256);
    const tx1 = Math.floor((leftW + w) / 256);
    const ty0 = Math.max(0, Math.floor(topW / 256));
    const ty1 = Math.min(maxTile - 1, Math.floor((topW + h) / 256));
    const src = isOverseas ? 'esri' : 'amap';
    const jobs = [];
    for (let tx = tx0; tx <= tx1; tx++) {
      for (let ty = ty0; ty <= ty1; ty++) {
        const wx = ((tx % maxTile) + maxTile) % maxTile;
        const dx = x + (tx * 256 - leftW);
        const dy = y + (ty * 256 - topW);
        jobs.push({ url: `/api/map-tile?s=${src}&z=${z}&x=${wx}&y=${ty}`, dx, dy });
      }
    }
    const imgs = await Promise.all(jobs.slice(0, 20).map(j => loadTileImg(j.url).then(img => ({ img, dx: j.dx, dy: j.dy }))));
    let drawn = 0;
    imgs.forEach(({ img, dx, dy }) => {
      if (!img) return;
      try { ctx.drawImage(img, dx, dy, 256, 256); drawn++; } catch (_) {}
    });
    if (drawn > 0) {
      // 轻叠柔和遮罩层 + 顶部标题暗条，确保彩色轨迹和地名气泡高对比清晰
      ctx.fillStyle = 'rgba(8, 13, 24, 0.16)';
      ctx.fillRect(x, y, w, h);
      const tg = ctx.createLinearGradient(0, y, 0, y + 48);
      tg.addColorStop(0, 'rgba(8, 13, 24, 0.78)');
      tg.addColorStop(1, 'rgba(8, 13, 24, 0)');
      ctx.fillStyle = tg;
      ctx.fillRect(x, y, w, 48);
      const bg = ctx.createLinearGradient(0, y + h - 38, 0, y + h);
      bg.addColorStop(0, 'rgba(8, 13, 24, 0)');
      bg.addColorStop(1, 'rgba(8, 13, 24, 0.76)');
      ctx.fillStyle = bg;
      ctx.fillRect(x, y + h - 38, w, 38);
    } else {
      ctx.strokeStyle = 'rgba(148,163,184,0.10)';
      ctx.lineWidth = 1;
      for (let gx = x + 52; gx < x + w; gx += 52) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke(); }
      for (let gy = y + 48; gy < y + h; gy += 48) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }
    }
    const spanLat = Math.max(0.005, (h * 360 * Math.cos(midLat * Math.PI / 180)) / (256 * Math.pow(2, z) * 2));
    return { proj, innerH, spanLat, hasTiles: drawn > 0 };
  }

  /* 在 Canvas 上绘制单日专属真实底图路线面板 */
  async function drawDayMapPanel(ctx, x, y, w, h, dl, data) {
    ctx.save();
    rRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.32)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.clip();

    const pts = dl.dayPts || [];
    const locStopCnt = dl.stops.filter(s => s.coord).length;

    if (!pts.length) {
      ctx.fillStyle = dl.color;
      ctx.font = '700 16px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(`🗺 Day ${dl.day} 路线图`, x + 16, y + 28);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 16px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(dl.stops.length ? '暂未匹配到精确坐标' : '本日自由活动 · 无固定打卡点', x + w / 2, y + h / 2 - 4);
      ctx.font = '400 13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(dl.stops.length ? '可在路线地图加载坐标后重新导出' : '随性漫步 · 自由安排', x + w / 2, y + h / 2 + 22);
      ctx.textAlign = 'left';
      ctx.restore();
      return;
    }

    const isOverseas = Boolean(data && data.card && data.card.regionId && data.card.regionId !== 'china');
    const { proj, innerH, spanLat } = await drawRealMapTiles(ctx, x, y, w, h, pts, isOverseas);

    // 顶栏标题与指北针（叠于真实地图顶栏暗带之上）
    ctx.fillStyle = dl.color;
    ctx.font = '700 16px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(`🗺 Day ${dl.day} 路线图${locStopCnt ? `（${locStopCnt}处）` : ''}`, x + 16, y + 28);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 13px sans-serif';
    ctx.fillText('N ↑', x + w - 38, y + 26);

    const RM = typeof RouteMap !== 'undefined' ? RouteMap : null;

    const boxes = [];
    const overlaps = b => boxes.some(o => !(b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]));
    const inBounds = b => b[0] >= x + 8 && b[2] <= x + w - 8 && b[1] >= y + 36 && b[3] <= y + h - 32;

    // 预登记所有标点碰撞框，避免标签与交通徽章压住圆点
    const projPts = pts.map(p => {
      const [px, py] = proj(p.lat, p.lng);
      boxes.push([px - 16, py - 15, px + 16, py + 15]);
      return { p, px, py };
    });

    // 1. 绘制当日路线虚线、方向箭头与段中点距离胶囊
    const nodes = dl.routeNodes || [];
    if (nodes.length >= 2) {
      ctx.save();
      ctx.strokeStyle = dl.color;
      ctx.lineWidth = 2.8;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      nodes.forEach((n, i) => {
        const [px, py] = proj(n.lat, n.lng);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < nodes.length - 1; i++) {
        const A = nodes[i], B = nodes[i + 1];
        const [x1, y1] = proj(A.lat, A.lng), [x2, y2] = proj(B.lat, B.lng);
        const segLen = Math.hypot(x2 - x1, y2 - y1);
        if (segLen >= 42) {
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const ax = x1 + (x2 - x1) * 0.66, ay = y1 + (y2 - y1) * 0.66;
          ctx.save();
          ctx.translate(ax, ay); ctx.rotate(ang);
          ctx.fillStyle = dl.color;
          ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -4); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        if (segLen < 72 || !RM) continue;
        const km = RM.haversineKm(A.lat, A.lng, B.lat, B.lng);
        if (km < 0.25) continue;
        const tr = RM.recommendTransit(km);
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        ctx.font = '700 12px "PingFang SC","Microsoft YaHei",sans-serif';
        const tw = ctx.measureText(tr.short).width + 12;
        const sb = [mx - tw / 2, my - 10, mx + tw / 2, my + 10];
        if (inBounds(sb) && !overlaps(sb)) {
          rRect(ctx, sb[0], sb[1], tw, 20, 10);
          ctx.fillStyle = 'rgba(9,13,26,0.92)'; ctx.fill();
          ctx.strokeStyle = dl.color; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(tr.short, sb[0] + 6, my + 4);
          boxes.push(sb);
        }
      }
    }

    // 2. 绘制标点（景点用数字序号圆章，酒店/枢纽用专属圆章）+ 8 向智能防重叠地名标签
    projPts.forEach(({ p, px, py }) => {
      const isSpecial = p.kind === 'hotel' || p.kind === 'hub';
      const r = isSpecial ? 14 : 13;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = p.kind === 'hotel' ? '#312e81' : (p.kind === 'hub' ? '#0c4a6e' : p.color);
      ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = isSpecial ? '#ffffff' : '#09101d';
      ctx.font = isSpecial ? '700 13px sans-serif' : '800 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.tag, px, py + 4.5);
      ctx.textAlign = 'left';

      ctx.font = '700 13.5px "PingFang SC","Microsoft YaHei",sans-serif';
      const lw = ctx.measureText(p.name).width + 12;
      const lh = 22;
      const cands = [
        [px + r + 5, py - lh / 2],
        [px - r - 5 - lw, py - lh / 2],
        [px - lw / 2, py - r - lh - 4],
        [px - lw / 2, py + r + 4],
        [px + r + 4, py - r - lh],
        [px - r - 4 - lw, py - r - lh],
        [px + r + 4, py + r + 2],
        [px - r - 4 - lw, py + r + 2]
      ];
      let chosen = null;
      for (const [cx, cy] of cands) {
        const b = [cx, cy, cx + lw, cy + lh];
        if (inBounds(b) && !overlaps(b)) { chosen = b; break; }
      }
      if (!chosen) {
        const cx = Math.min(Math.max(px + r + 5, x + 8), x + w - 8 - lw);
        const cy = Math.min(Math.max(py - lh / 2, y + 36), y + h - 32 - lh);
        const fb = [cx, cy, cx + lw, cy + lh];
        if (!overlaps(fb)) chosen = fb;
      }
      if (chosen) {
        rRect(ctx, chosen[0], chosen[1], lw, lh, 6);
        ctx.fillStyle = 'rgba(8,12,24,0.90)'; ctx.fill();
        ctx.strokeStyle = isSpecial ? 'rgba(253,230,138,0.42)' : 'rgba(255,255,255,0.24)';
        ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#f8f2e4';
        ctx.fillText(p.name, chosen[0] + 6, chosen[1] + 15);
        boxes.push(chosen);
      }
    });

    // 3. 远距机场/枢纽方向角边缘提示标（保持城区比例尺清晰，同时交待离抵方向）
    if (dl.farHubEdge) {
      ctx.font = '700 12px "PingFang SC","Microsoft YaHei",sans-serif';
      const eTxt = dl.farHubEdge.label;
      const ew = Math.min(w - 36, ctx.measureText(eTxt).width + 18);
      const isRight = dl.farHubEdge.corner.includes('R');
      const isTop = dl.farHubEdge.corner.includes('T');
      const ex = isRight ? (x + w - ew - 14) : (x + 14);
      const ey = isTop ? (y + 38) : (y + h - 56);
      rRect(ctx, ex, ey, ew, 24, 12);
      ctx.fillStyle = 'rgba(12,74,110,0.88)'; ctx.fill();
      ctx.strokeStyle = 'rgba(125,211,252,0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText(clipText(ctx, eTxt, ew - 14), ex + 9, ey + 16);
    }

    // 4. 左下角微图例 + 右下角比例尺
    const legendParts = [];
    if (dl.hasHotelOnMap) legendParts.push('🏨住宿');
    if (dl.hasHubOnMap && data.hubInfo) legendParts.push(`${data.hubInfo.icon}枢纽`);
    if (legendParts.length) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(clipText(ctx, legendParts.join(' · '), w - 150), x + 14, y + h - 13);
    }
    if (RM) {
      const kmPerPx = (111.32 * (spanLat / Math.max(1, innerH)));
      const rawKm = kmPerPx * 86;
      const barKm = rawKm < 0.8 ? 0.5 : (rawKm < 2 ? 1 : (rawKm < 5 ? 2 : (rawKm < 12 ? 5 : (rawKm < 28 ? 10 : 25))));
      const barPx = Math.min(110, Math.max(32, barKm / Math.max(0.0001, kmPerPx)));
      const bx = x + w - barPx - 16, by = y + h - 14;
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by); ctx.lineTo(bx + barPx, by); ctx.lineTo(bx + barPx, by - 4); ctx.stroke();
      ctx.fillStyle = '#cbd5e1'; ctx.font = '600 11.5px sans-serif';
      ctx.fillText(`约 ${barKm} km`, bx, by - 7);
    }
    ctx.restore();
  }

  async function renderSingleDayMapPNG(dl, data) {
    const cv = document.createElement('canvas');
    cv.width = 760; cv.height = 500;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#070a14';
    ctx.fillRect(0, 0, cv.width, cv.height);
    await drawDayMapPanel(ctx, 0, 0, cv.width, cv.height, dl, data);
    return cv.toDataURL('image/png');
  }

  /* 预测量单日右侧文字日程排版，确保地图列与文字列严格等高且绝不裁切 */
  function measureDayRow(ctx, dl, textColW) {
    const headerH = 54;
    const bodyPad = 18;
    const minBodyH = 360;
    const items = [];
    let textH = 14 + (dl.preNotes ? dl.preNotes.length * 34 : 0);

    if (!dl.stops.length) {
      textH += 44;
    } else {
      dl.stops.forEach((st, idx) => {
        const timeW = st.time ? 72 : 0;
        const availW = Math.max(180, textColW - 44 - timeW);
        ctx.font = '600 19px "PingFang SC","Microsoft YaHei",sans-serif';
        const titleLines = wrapTextLines(ctx, st.title, availW, 3);
        let localLines = [];
        if (st.entryQuery) {
          ctx.font = '500 14.5px "PingFang SC","Microsoft YaHei",sans-serif';
          localLines = wrapTextLines(ctx, `🚪 打车定位：${st.entryQuery}`, availW, 2);
        } else if (st.localName) {
          ctx.font = '500 14.5px -apple-system,"Segoe UI",sans-serif';
          localLines = wrapTextLines(ctx, st.localName, availW, 2);
        }
        const leg = dl.legs[idx] || null;
        const itemH = titleLines.length * 26 + (localLines.length ? localLines.length * 20 + 2 : 0) + (leg ? 28 : 12);
        items.push({ st, titleLines, localLines, leg, timeW, itemH });
        textH += itemH;
      });
    }
    if (dl.postNotes && dl.postNotes.length) textH += dl.postNotes.length * 34 + 4;
    if (dl.farStayNote) textH += 34;

    const bodyH = Math.max(minBodyH, textH + 14);
    const cardH = headerH + bodyPad * 2 + bodyH;
    return { headerH, bodyPad, bodyH, cardH, items };
  }

  /* 生成「每日左图右文双列对照」高清 PNG 攻略长图（含真实底图瓦片） */
  async function renderGuidePNG(data) {
    const W = 1280;
    const pad = 36;
    const cardW = W - pad * 2; // 1208
    const innerPad = 18;
    const colGap = 22;
    const mapColW = 540;
    const textColW = cardW - innerPad * 2 - colGap - mapColW; // 610

    const probe = document.createElement('canvas').getContext('2d');
    const layouts = data.dayList.map(dl => measureDayRow(probe, dl, textColW));

    const headerTopH = 158;
    const rowGap = 22;
    const footerH = 66;
    const totalH = headerTopH + layouts.reduce((acc, lo) => acc + lo.cardH + rowGap, 0) + footerH;

    const cv = document.createElement('canvas');
    cv.width = W; cv.height = totalH;
    const ctx = cv.getContext('2d');

    // 背景渐变
    const bg = ctx.createLinearGradient(0, 0, 0, totalH);
    bg.addColorStop(0, '#0d1222'); bg.addColorStop(1, '#070a14');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, totalH);

    // 顶部精简标题与摘要（无大合图）
    ctx.fillStyle = '#ffe59e';
    ctx.font = '700 38px "Songti SC","Noto Serif SC",Georgia,serif';
    ctx.fillText(clipText(ctx, `《铸途星图》定稿图纸 · ${data.card.title}`, cardW), pad, 66);

    ctx.fillStyle = '#9cf5df';
    ctx.font = '600 20px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(`📅 ${data.dateRange} · ${data.days}天${Math.max(1, data.days - 1)}晚 · ${data.ws.companions.mode}${data.ws.companions.count}人`, pad, 104);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 18px "PingFang SC","Microsoft YaHei",sans-serif';
    const metaLine = `✈ ${data.transportTxt}${data.hotelName ? `   ｜   🏨 ${data.hotelName}` : ''}`;
    ctx.fillText(clipText(ctx, metaLine, cardW), pad, 136);

    // 逐日两列对照行：D1、D2、D3...
    let cy = headerTopH;
    for (let dIdx = 0; dIdx < data.dayList.length; dIdx++) {
      const dl = data.dayList[dIdx];
      const lo = layouts[dIdx];
      rRect(ctx, pad, cy, cardW, lo.cardH, 16);
      ctx.fillStyle = '#11182a'; ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.24)'; ctx.lineWidth = 1.5; ctx.stroke();

      // 左侧日色强调竖条
      rRect(ctx, pad, cy, 6, lo.cardH, 3);
      ctx.fillStyle = dl.color; ctx.fill();

      // 顶部全宽日栏头条
      rRect(ctx, pad + 6, cy, cardW - 6, lo.headerH, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.14)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad + 16, cy + lo.headerH); ctx.lineTo(pad + cardW - 16, cy + lo.headerH); ctx.stroke();

      // 日期胶囊 + 天气 + 当晚住宿
      rRect(ctx, pad + 20, cy + 13, 84, 28, 14);
      ctx.fillStyle = dl.color; ctx.fill();
      ctx.fillStyle = '#09101d';
      ctx.font = '800 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Day ${dl.day}`, pad + 62, cy + 32.5);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#f8f2e4';
      ctx.font = '700 20px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(dl.dateLabel, pad + 116, cy + 34);

      if (dl.weatherTxt) {
        ctx.fillStyle = '#9cf5df';
        ctx.font = '500 16.5px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText(dl.weatherTxt, pad + 258, cy + 33);
      }

      const rightTag = dl.dayHotelName ? `🏨 ${dl.dayHotelName}` : (dl.stops.length ? `共 ${dl.stops.length} 项安排` : '自由活动');
      ctx.fillStyle = dl.dayHotelName ? '#fde68a' : '#94a3b8';
      ctx.font = '500 15.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(clipText(ctx, rightTag, 380), pad + cardW - 22, cy + 33);
      ctx.textAlign = 'left';

      // 左列：该日专属真实底图路线面板
      const bodyY = cy + lo.headerH + lo.bodyPad;
      const mapX = pad + innerPad;
      await drawDayMapPanel(ctx, mapX, bodyY, mapColW, lo.bodyH, dl, data);

      // 右列：该日文字日程面板
      const textX = mapX + mapColW + colGap;
      rRect(ctx, textX, bodyY, textColW, lo.bodyH, 14);
      ctx.fillStyle = 'rgba(15,23,42,0.52)'; ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.15)'; ctx.lineWidth = 1; ctx.stroke();

      let ry = bodyY + 24;
      const drawAnchorPill = note => {
        const isHub = note.tone === 'hub';
        rRect(ctx, textX + 14, ry - 14, textColW - 28, 26, 8);
        ctx.fillStyle = isHub ? 'rgba(12,74,110,0.42)' : 'rgba(49,46,129,0.42)';
        ctx.fill();
        ctx.strokeStyle = isHub ? 'rgba(125,211,252,0.36)' : 'rgba(253,230,138,0.34)';
        ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = isHub ? '#bae6fd' : '#fde68a';
        ctx.font = '600 14px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText(clipText(ctx, `${note.icon} ${note.text}`, textColW - 48), textX + 24, ry + 3);
        ry += 34;
      };
      (dl.preNotes || []).forEach(drawAnchorPill);
      if (dl.preNotes && dl.preNotes.length) ry += 4;

      if (!dl.stops.length) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 18px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText('自由活动 · 随性漫步，不设固定打卡点', textX + 20, ry + 12);
        ry += 42;
      } else {
        lo.items.forEach(({ st, titleLines, localLines, leg, timeW }) => {
          const badgeCx = textX + 24;
          const badgeCy = ry - 6;
          if (st.seq > 0) {
            ctx.beginPath(); ctx.arc(badgeCx, badgeCy, 11, 0, Math.PI * 2);
            ctx.fillStyle = dl.color; ctx.fill();
            ctx.fillStyle = '#09101d';
            ctx.font = '800 12.5px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(st.seq), badgeCx, badgeCy + 4.5);
            ctx.textAlign = 'left';
          } else {
            ctx.beginPath(); ctx.arc(badgeCx, badgeCy, 5, 0, Math.PI * 2);
            ctx.strokeStyle = dl.color; ctx.lineWidth = 2; ctx.stroke();
          }

          if (st.time) {
            ctx.fillStyle = '#ffe59e';
            ctx.font = '700 17px monospace';
            ctx.fillText(st.time, textX + 44, ry);
          }

          ctx.fillStyle = '#f8f2e4';
          ctx.font = '600 19px "PingFang SC","Microsoft YaHei",sans-serif';
          const txStart = textX + 44 + timeW;
          titleLines.forEach((line, li) => {
            ctx.fillText(line, txStart, ry + li * 26);
          });
          ry += titleLines.length * 26;

          if (localLines.length) {
            ctx.fillStyle = st.entryQuery ? '#5eead4' : '#7dd3fc';
            ctx.font = st.entryQuery ? '500 14.5px "PingFang SC","Microsoft YaHei",sans-serif' : '500 14.5px -apple-system,"Segoe UI",sans-serif';
            localLines.forEach((line, li) => {
              ctx.fillText(line, txStart, ry + li * 20 - 2);
            });
            ry += localLines.length * 20 + 2;
          }

          if (leg) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '500 14px "PingFang SC","Microsoft YaHei",sans-serif';
            ctx.fillText(`↓ 直线约 ${leg.distTxt} · 建议 ${leg.icon} ${leg.mode}`, textX + 44, ry + 4);
            ry += 28;
          } else {
            ry += 12;
          }
        });
      }

      if (dl.postNotes && dl.postNotes.length) {
        ry += 4;
        dl.postNotes.forEach(drawAnchorPill);
      }
      if (dl.farStayNote) {
        ctx.fillStyle = '#fcd34d';
        ctx.font = '500 14px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText(`🏨 换宿提示：${dl.farStayNote}`, textX + 20, ry + 4);
      }

      cy += lo.cardH + rowGap;
    }

    ctx.fillStyle = '#64748b';
    ctx.font = '500 16px "Songti SC",serif';
    ctx.textAlign = 'center';
    ctx.fillText(`《铸途星图》自动生成 · 未履之境为素坯，既行之途成星辉`, W / 2, totalH - 26);
    return cv.toDataURL('image/png');
  }

  function buildGuideText(data) {
    const lines = [
      `【${data.card.title} · 完整行程攻略】`,
      `📅 ${data.dateRange}（${data.days}天${Math.max(1, data.days - 1)}晚 · ${data.ws.companions.mode}${data.ws.companions.count}人）`,
      `✈ ${data.transportTxt}`
    ];
    if (data.hotelName) lines.push(`🏨 下榻：${data.hotelName}`);
    lines.push('');
    data.dayList.forEach(dl => {
      const stayTip = dl.dayHotelName && dl.dayHotelName !== data.hotelName ? ` | 🏨 ${dl.dayHotelName}` : '';
      lines.push(`▸ Day ${dl.day} ${dl.dateLabel}${dl.weatherTxt ? ` | ${dl.weatherTxt}` : ''}${stayTip}`);
      if (!dl.stops.length) lines.push('  · 自由活动');
      dl.stops.forEach((st, i) => {
        const prefix = st.seq > 0 ? `${st.seq}. ` : '· ';
        lines.push(`  ${prefix}${st.time ? `${st.time} ` : ''}${st.localName ? `${st.localName}（${st.title}）` : st.title}`);
        if (st.entryQuery) lines.push(`    🚪 打车定位：${st.entryQuery}`);
        if (dl.legs[i]) lines.push(`    ↓ 直线约 ${dl.legs[i].distTxt}（建议${dl.legs[i].mode}）`);
      });
      if (dl.farStayNote) lines.push(`  🏨 换宿提示：${dl.farStayNote}`);
    });
    return lines.join('\n');
  }

  async function buildPrintableHTML(data) {
    const dayMapUrls = await Promise.all(data.dayList.map(dl => renderSingleDayMapPNG(dl, data)));
    const daysHtml = data.dayList.map((dl, di) => {
      const dayMapUrl = dayMapUrls[di];
      const hotelPill = dl.dayHotelName ? `<span class="stay">🏨 ${escHtml(dl.dayHotelName)}</span>` : '';
      return `
      <section class="day" style="border-left:4px solid ${dl.color}">
        <div class="day-head">
          <h3><span class="day-tag" style="background:${dl.color}">Day ${dl.day}</span> ${escHtml(dl.dateLabel)} <small>${escHtml(dl.weatherTxt)}</small></h3>
          ${hotelPill}
        </div>
        <div class="day-grid">
          <div class="day-map">
            <img src="${dayMapUrl}" alt="Day ${dl.day} 目的地路线图"/>
          </div>
          <div class="day-text">
            ${(dl.preNotes || []).map(n => `<div class="flow-pill ${n.tone}">${n.icon} ${escHtml(n.text)}</div>`).join('')}
            <ul>
              ${dl.stops.length ? dl.stops.map((st, i) => `
                <li>
                  <div class="st-main">
                    ${st.seq > 0 ? `<span class="st-seq" style="background:${dl.color}">${st.seq}</span>` : `<span class="st-dot" style="border-color:${dl.color}"></span>`}
                    <div>
                      <strong>${st.time ? `<em>${escHtml(st.time)}</em> ` : ''}${escHtml(st.title)}</strong>
                      ${st.entryQuery ? `<div class="st-loc" style="color:#0f766e;font-weight:600">🚪 打车定位：${escHtml(st.entryQuery)}</div>` : ''}
                      ${st.localName && st.localName !== st.entryQuery ? `<div class="st-loc">${escHtml(st.localName)}</div>` : ''}
                    </div>
                  </div>
                  ${st.navUrl ? `<a href="${st.navUrl}" target="_blank" rel="noopener">📍导航</a>` : ''}
                </li>
                ${dl.legs[i] ? `<li class="leg">↓ 直线约 ${dl.legs[i].distTxt} · 建议 ${dl.legs[i].icon} ${dl.legs[i].mode}</li>` : ''}
              `).join('') : '<li class="leg">自由活动 · 随性漫步</li>'}
            </ul>
            ${(dl.postNotes || []).map(n => `<div class="flow-pill ${n.tone}" style="margin-top:6px">${n.icon} ${escHtml(n.text)}</div>`).join('')}
            ${dl.farStayNote ? `<div class="stay-warn">🏨 换宿提示：${escHtml(dl.farStayNote)}</div>` : ''}
          </div>
        </div>
      </section>`;
    }).join('');
    return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escHtml(data.card.title)} · 行程攻略</title>
<style>
body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:1040px;margin:0 auto;padding:24px 18px;background:#f8fafc;color:#0f172a;line-height:1.55}
header{border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:18px}
h1{margin:0 0 6px;font-size:23px} .meta{font-size:13.5px;color:#334155}
.day{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin-bottom:16px;page-break-inside:avoid;break-inside:avoid}
.day-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid #e2e8f0}
.day h3{margin:0;font-size:16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.day-tag{display:inline-block;padding:2px 10px;border-radius:999px;font-size:13px;font-weight:800;color:#09101d}
.day small{color:#0f766e;font-weight:500} .stay{font-size:12.5px;color:#92400e;background:#fef3c7;padding:2px 9px;border-radius:999px}
.day-grid{display:grid;grid-template-columns:46% 1fr;gap:16px;align-items:start}
.day-map img{width:100%;display:block;border-radius:10px;border:1px solid #cbd5e1}
ul{list-style:none;padding:0;margin:0} li{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:6px 0;border-bottom:1px dashed #e2e8f0}
li:last-child{border:none} .st-main{display:flex;align-items:flex-start;gap:8px}
.st-seq{flex:0 0 20px;height:20px;line-height:20px;text-align:center;border-radius:50%;font-size:11.5px;font-weight:800;color:#09101d;margin-top:2px}
.st-dot{flex:0 0 10px;height:10px;border-radius:50%;border:2px solid #2dd4bf;margin:7px 5px 0}
.st-loc{font-size:12px;color:#0369a1;margin-top:2px}
li em{font-style:normal;color:#0f766e;margin-right:5px;font-family:monospace;font-weight:700}
li a{flex-shrink:0;font-size:12px;color:#0284c7;text-decoration:none} li.leg{font-size:12px;color:#64748b;border:none;padding:2px 0 4px 28px}
.stay-warn{margin-top:8px;font-size:12px;color:#92400e;background:#fffbeb;border:1px dashed #f59e0b;border-radius:8px;padding:6px 10px}
.flow-pill{font-size:12px;font-weight:600;border-radius:7px;padding:5px 9px;margin-bottom:5px}
.flow-pill.hub{background:#e0f2fe;color:#075985;border:1px solid #bae6fd}
.flow-pill.stay{background:#fef3c7;color:#92400e;border:1px solid #fde68a}
@media (max-width:720px){.day-grid{grid-template-columns:1fr}}
@media print{body{background:#fff;padding:0;max-width:none} .day-grid{grid-template-columns:45% 1fr !important} .no-print{display:none}}
</style></head><body>
<header><h1>《铸途星图》行程攻略 · ${escHtml(data.card.title)}</h1>
<div class="meta">📅 ${escHtml(data.dateRange)} · ${data.days}天${Math.max(1, data.days - 1)}晚 · ${escHtml(data.ws.companions.mode)}${data.ws.companions.count}人<br/>✈ ${escHtml(data.transportTxt)}${data.hotelName ? ` ｜ 🏨 ${escHtml(data.hotelName)}` : ''}</div></header>
${daysHtml}
</body></html>`;
  }

  async function openModal(card, ws, wxCached = null) {
    const old = document.getElementById('guide-export-overlay');
    if (old) old.remove();

    const data = buildGuideData(card, ws, wxCached);
    const txtGuide = buildGuideText(data);

    const ov = document.createElement('div');
    ov.id = 'guide-export-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '380';
    ov.innerHTML = `
      <div class="planner-modal pl-clean-modal ge-modal">
        <div class="pl-head">
          <div><h2 class="serif">📄 导出定稿图纸</h2></div>
          <button type="button" class="pl-close" id="ge-x">×</button>
        </div>
        <div class="ge-preview-box" style="min-height:220px;display:flex;align-items:center;justify-content:center;color:#fde68a;font-size:14px">
          ✦ 正在渲染真实地图底图与高清图纸…
        </div>
      </div>`;
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.querySelector('#ge-x').onclick = () => ov.remove();
    document.body.appendChild(ov);

    const pngUrl = await renderGuidePNG(data);
    if (!document.body.contains(ov)) return;

    ov.innerHTML = `
      <div class="planner-modal pl-clean-modal ge-modal">
        <div class="pl-head">
          <div>
            <h2 class="serif">📄 导出定稿图纸</h2>
          </div>
          <button type="button" class="pl-close" id="ge-x">×</button>
        </div>
        <div class="ge-preview-box">
          <img src="${pngUrl}" alt="定稿图纸长图预览"/>
        </div>
        <div class="ge-actions-grid">
          <a class="ws-btn-primary" href="${pngUrl}" download="铸途星图-定稿图纸-${card.title}.png" style="text-decoration:none">↓ 保存高清长图 (PNG)</a>
          <button type="button" class="ws-btn-secondary" id="ge-print">🖨 打印 / 存为 PDF</button>
          <button type="button" class="ws-btn-ghost" id="ge-html">📄 下载离线图纸 (.html)</button>
          <button type="button" class="ws-btn-ghost" id="ge-copy">📋 复制纯文本行程</button>
        </div>
      </div>`;

    ov.querySelector('#ge-x').onclick = () => ov.remove();
    ov.querySelector('#ge-copy').onclick = () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(txtGuide).then(() => showToast('已复制完整文字行程（含时间表与区间交通）'));
      }
    };
    ov.querySelector('#ge-html').onclick = async () => {
      const htmlStr = await buildPrintableHTML(data);
      const blob = new Blob([htmlStr], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `铸途星图-定稿图纸-${card.title}.html`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('已下载离线 HTML 图纸（含真实地图与可点击导航）');
    };
    ov.querySelector('#ge-print').onclick = async () => {
      const htmlStr = await buildPrintableHTML(data);
      const w = window.open('', '_blank');
      if (!w) return showToast('浏览器拦截了弹窗，请改用「下载离线图纸」或「保存高清长图」');
      w.document.open(); w.document.write(htmlStr); w.document.close();
      setTimeout(() => { try { w.focus(); w.print(); } catch (_) {} }, 350);
    };
  }

  return { openModal };
})();
