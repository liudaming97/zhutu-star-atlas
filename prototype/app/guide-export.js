/* 《铸途星图》完整旅行攻略导出工坊（真实坐标路线图 + 逐日时间表 + 距离与交通建议）
 * 导出形态：1) 高清 PNG 攻略长图（纯 Canvas 零跨域，手机长按/一键保存）
 *          2) 离线 HTML 路书 / 浏览器打印另存 PDF（内置 SVG 真坐标路线图 + 可点击导航链接）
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
    const allPts = [];
    if (hotelCoord) allPts.push({ lat: hotelCoord.lat, lng: hotelCoord.lng, kind: 'hotel', tag: '🏨', name: (RM ? RM.cleanPlaceName(hotelName) : hotelName).slice(0, 10), color: '#fde68a' });
    if (hubCoord) allPts.push({ lat: hubCoord.lat, lng: hubCoord.lng, kind: 'hub', tag: hubInfo.icon, name: (RM ? RM.cleanPlaceName(hubInfo.name) : hubInfo.name).slice(0, 10), color: '#7dd3fc' });

    const dayList = [];
    for (let d = 1; d <= days; d++) {
      const color = colors[(d - 1) % colors.length];
      const dayISO = ws.startDate ? addDaysISO(ws.startDate, d - 1) : '';
      const dw = wxCached && wxCached.days ? wxCached.days.find(x => x.day === d) : null;
      const dStops = stops.filter(s => s.day === d).map(s => {
        const meta = s.skipGeo ? { coord: null, localName: '' } : lookupMeta(s.clean, s.seedLat, s.seedLng);
        const c = meta.coord;
        if (c) allPts.push({ lat: c.lat, lng: c.lng, kind: 'stop', day: d, tag: `D${d}`, name: s.clean.slice(0, 9), color });
        const navQ = (isOverseas && meta.localName) ? meta.localName : (s.mapQuery || s.clean);
        return {
          title: s.label,
          clean: s.clean,
          localName: meta.localName,
          time: s.time || '',
          coord: c,
          navUrl: RM ? RM.buildNavUrl(card, navQ) : ''
        };
      });

      // 计算当日连线节点与相邻段直线距离 + 推荐交通
      const nodes = [];
      if (d === 1 && hubCoord) nodes.push({ name: hubInfo.name, lat: hubCoord.lat, lng: hubCoord.lng });
      else if (d > 1 && hotelCoord) nodes.push({ name: hotelName, lat: hotelCoord.lat, lng: hotelCoord.lng });
      dStops.forEach(s => { if (s.coord) nodes.push({ name: s.clean, lat: s.coord.lat, lng: s.coord.lng }); });
      if (d === days && hubCoord) nodes.push({ name: hubInfo.name, lat: hubCoord.lat, lng: hubCoord.lng });
      else if (d < days && hotelCoord) nodes.push({ name: hotelName, lat: hotelCoord.lat, lng: hotelCoord.lng });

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
        stops: dStops, legs, routeNodes: nodes
      });
    }

    const zones = RM ? RM.computeZones(allPts, card) : [];
    return {
      card, ws, days, curIsJ, hotelName, hotelCoord, hubInfo, hubCoord,
      dayList, allPts, zones,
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

  /* 在 Canvas 上绘制真实等比经纬度路线图面板（支持全景或指定片区放大图） */
  function drawMapPanel(ctx, x, y, w, h, pts, dayList, titleTxt) {
    ctx.save();
    rRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = '#0c1324';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45,212,191,0.38)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.clip();

    // 淡雅经纬网格背景
    ctx.strokeStyle = 'rgba(148,163,184,0.10)';
    ctx.lineWidth = 1;
    for (let gx = x + 64; gx < x + w; gx += 64) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke(); }
    for (let gy = y + 54; gy < y + h; gy += 54) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }

    // 标题角标与指北针
    ctx.fillStyle = '#9cf5df';
    ctx.font = '700 20px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(titleTxt, x + 22, y + 34);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 16px sans-serif';
    ctx.fillText('N ↑', x + w - 48, y + 32);

    if (!pts.length) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '400 20px sans-serif';
      ctx.fillText('暂未匹配到具体坐标（可在路线地图中自动加载后重新导出）', x + 24, y + h / 2);
      ctx.restore();
      return;
    }

    const lats = pts.map(p => p.lat), lngs = pts.map(p => p.lng);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const midLat = (minLat + maxLat) / 2;
    const cosLat = Math.max(0.25, Math.cos(midLat * Math.PI / 180));
    const spanLng = Math.max(0.012, (maxLng - minLng) * cosLat);
    const spanLat = Math.max(0.012, maxLat - minLat);
    const padL = 56, padR = 128, padT = 62, padB = 46;
    const innerW = w - padL - padR, innerH = h - padT - padB;
    const scale = Math.min(innerW / spanLng, innerH / spanLat);
    const ox = x + padL + (innerW - spanLng * scale) / 2;
    const oy = y + padT + (innerH - spanLat * scale) / 2;
    const proj = (lat, lng) => [ox + (lng - minLng) * cosLat * scale, oy + (maxLat - lat) * scale];

    const inPanel = (lat, lng) => lat >= minLat - 0.002 && lat <= maxLat + 0.002 && lng >= minLng - 0.002 && lng <= maxLng + 0.002;
    const RM = typeof RouteMap !== 'undefined' ? RouteMap : null;

    // 绘制各日虚线与中点距离
    dayList.forEach(dl => {
      const visNodes = dl.routeNodes.filter(n => inPanel(n.lat, n.lng));
      if (visNodes.length < 2) return;
      ctx.save();
      ctx.strokeStyle = dl.color;
      ctx.lineWidth = 3.2;
      ctx.setLineDash([9, 7]);
      ctx.beginPath();
      visNodes.forEach((n, i) => {
        const [px, py] = proj(n.lat, n.lng);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < visNodes.length - 1; i++) {
        const A = visNodes[i], B = visNodes[i + 1];
        const [x1, y1] = proj(A.lat, A.lng), [x2, y2] = proj(B.lat, B.lng);
        if (Math.hypot(x2 - x1, y2 - y1) < 88 || !RM) continue;
        const km = RM.haversineKm(A.lat, A.lng, B.lat, B.lng);
        if (km < 0.3) continue;
        const tr = RM.recommendTransit(km);
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        ctx.font = '700 14px "PingFang SC","Microsoft YaHei",sans-serif';
        const tw = ctx.measureText(tr.short).width + 14;
        rRect(ctx, mx - tw / 2, my - 11, tw, 22, 11);
        ctx.fillStyle = 'rgba(9,13,26,0.92)'; ctx.fill();
        ctx.strokeStyle = dl.color; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(tr.short, mx - tw / 2 + 7, my + 5);
      }
    });

    // 绘制标点 + 防重叠地名标注
    const lblBoxes = [];
    const overlaps = b => lblBoxes.some(o => !(b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]));
    pts.forEach(p => {
      const [px, py] = proj(p.lat, p.lng);
      const isSpecial = p.kind === 'hotel' || p.kind === 'hub';
      const pw = isSpecial ? 32 : 38, ph = 26;
      rRect(ctx, px - pw / 2, py - ph / 2, pw, ph, 13);
      ctx.fillStyle = p.kind === 'hotel' ? '#312e81' : (p.kind === 'hub' ? '#0c4a6e' : p.color);
      ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = isSpecial ? '#ffffff' : '#09101d';
      ctx.font = '800 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.tag, px, py + 5);
      ctx.textAlign = 'left';

      ctx.font = '700 15px "PingFang SC","Microsoft YaHei",sans-serif';
      const lw = ctx.measureText(p.name).width + 14;
      const box = [px + pw / 2 + 5, py - 12, px + pw / 2 + 5 + lw, py + 12];
      if (!overlaps(box)) {
        rRect(ctx, box[0], box[1], lw, 24, 6);
        ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#f8f2e4';
        ctx.fillText(p.name, box[0] + 7, py + 5);
        lblBoxes.push(box);
      }
    });

    // 右下角比例尺
    if (RM) {
      const kmPerPx = (111.32 * (spanLat / Math.max(1, innerH)));
      const barKm = kmPerPx * 110 < 1 ? 0.5 : (kmPerPx * 110 < 5 ? 2 : (kmPerPx * 110 < 20 ? 10 : 25));
      const barPx = Math.min(140, Math.max(36, barKm / Math.max(0.0001, kmPerPx)));
      const bx = x + w - barPx - 22, by = y + h - 18;
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx, by - 5); ctx.lineTo(bx, by); ctx.lineTo(bx + barPx, by); ctx.lineTo(bx + barPx, by - 5); ctx.stroke();
      ctx.fillStyle = '#cbd5e1'; ctx.font = '600 13px sans-serif';
      ctx.fillText(`约 ${barKm} km`, bx, by - 8);
    }
    ctx.restore();
  }

  /* 生成含真实坐标路线图（含分片区放大图）+ 完整逐日时间表的高清 PNG 攻略长图 */
  function renderGuidePNG(data) {
    const W = 1080;
    const pad = 44;
    const mapPanels = [];
    mapPanels.push({ title: `🗺 行程全景路线图（共 ${data.allPts.length} 处坐标）`, pts: data.allPts });
    if (data.zones.length >= 2) {
      mapPanels.push({ title: `🔍 ${data.zones[0].label} 放大图（${data.zones[0].count} 处）`, pts: data.zones[0].pts });
    }

    // 精确预估总高度（海外地点含外语原名子行）
    let totalH = 220 + mapPanels.length * 468 + 30;
    data.dayList.forEach(dl => {
      const stopRows = Math.max(1, dl.stops.length);
      const localCnt = dl.stops.filter(s => s.localName).length;
      const legCnt = dl.legs.filter(Boolean).length;
      totalH += 88 + stopRows * 48 + localCnt * 22 + legCnt * 28 + 24;
    });
    totalH += 100;

    const cv = document.createElement('canvas');
    cv.width = W; cv.height = totalH;
    const ctx = cv.getContext('2d');

    // 背景渐变
    const bg = ctx.createLinearGradient(0, 0, 0, totalH);
    bg.addColorStop(0, '#0d1222'); bg.addColorStop(1, '#070a14');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, totalH);

    // 顶部标题与行程摘要
    ctx.fillStyle = '#ffe59e';
    ctx.font = '700 42px "Songti SC","Noto Serif SC",Georgia,serif';
    ctx.fillText(`《铸途星图》行程路书 · ${data.card.title}`, pad, 76);

    ctx.fillStyle = '#9cf5df';
    ctx.font = '600 22px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(`📅 ${data.dateRange} · ${data.days}天${Math.max(1, data.days - 1)}晚 · ${data.ws.companions.mode}${data.ws.companions.count}人`, pad, 120);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 20px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(`✈ ${data.transportTxt}${data.hotelName ? `   |   🏨 ${data.hotelName}` : ''}`, pad, 158);

    // 每日图例色块
    let lx = pad;
    data.dayList.forEach(dl => {
      rRect(ctx, lx, 176, 52, 24, 12);
      ctx.fillStyle = dl.color; ctx.fill();
      ctx.fillStyle = '#09101d'; ctx.font = '800 14px sans-serif';
      ctx.fillText(`D${dl.day}`, lx + 15, 193);
      lx += 62;
    });

    // 路线图面板（全景 + 主城区放大图）
    let cy = 220;
    mapPanels.forEach(mp => {
      drawMapPanel(ctx, pad, cy, W - pad * 2, 444, mp.pts, data.dayList, mp.title);
      cy += 468;
    });

    // 完整逐日时间表
    cy += 10;
    data.dayList.forEach(dl => {
      const stopRows = Math.max(1, dl.stops.length);
      const localCnt = dl.stops.filter(s => s.localName).length;
      const legCnt = dl.legs.filter(Boolean).length;
      const cardH = 74 + stopRows * 48 + localCnt * 22 + legCnt * 28;
      rRect(ctx, pad, cy, W - pad * 2, cardH, 16);
      ctx.fillStyle = '#12182b'; ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.24)'; ctx.lineWidth = 1.5; ctx.stroke();

      // 左侧日色条
      rRect(ctx, pad, cy, 7, cardH, 4);
      ctx.fillStyle = dl.color; ctx.fill();

      // 日期头行
      ctx.fillStyle = dl.color;
      ctx.font = '800 24px sans-serif';
      ctx.fillText(`Day ${dl.day}`, pad + 26, cy + 40);
      ctx.fillStyle = '#f8f2e4';
      ctx.font = '600 22px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(dl.dateLabel, pad + 110, cy + 40);
      if (dl.weatherTxt) {
        ctx.fillStyle = '#9cf5df';
        ctx.font = '500 19px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText(dl.weatherTxt, pad + 275, cy + 40);
      }

      let ry = cy + 78;
      if (!dl.stops.length) {
        ctx.fillStyle = '#94a3b8'; ctx.font = '400 20px sans-serif';
        ctx.fillText('自由休整 / 随性漫步', pad + 28, ry);
      } else {
        dl.stops.forEach((st, idx) => {
          ctx.beginPath(); ctx.arc(pad + 34, ry - 6, 6, 0, Math.PI * 2);
          ctx.fillStyle = dl.color; ctx.fill();
          ctx.fillStyle = '#ffe59e';
          ctx.font = '700 20px monospace';
          const timeStr = st.time ? `${st.time}  ` : '';
          ctx.fillText(timeStr, pad + 52, ry);
          const txOff = st.time ? 86 : 0;
          ctx.fillStyle = '#f8f2e4';
          ctx.font = '600 21px "PingFang SC","Microsoft YaHei",sans-serif';
          ctx.fillText(st.title.slice(0, 34), pad + 52 + txOff, ry);
          ry += 30;
          if (st.localName) {
            ctx.fillStyle = '#7dd3fc';
            ctx.font = '500 16px -apple-system,"Segoe UI",sans-serif';
            ctx.fillText(st.localName.slice(0, 56), pad + 52 + txOff, ry);
            ry += 22;
          }
          ry += 14;
          const leg = dl.legs[idx];
          if (leg) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '500 16px "PingFang SC","Microsoft YaHei",sans-serif';
            ctx.fillText(`   ┆ 直线约 ${leg.distTxt} · 建议 ${leg.icon} ${leg.mode}`, pad + 48, ry - 12);
            ry += 28;
          }
        });
      }
      cy += cardH + 22;
    });

    ctx.fillStyle = '#64748b';
    ctx.font = '500 18px "Songti SC",serif';
    ctx.textAlign = 'center';
    ctx.fillText(`《铸途星图》自动生成 · 未履之境为素坯，既行之途成星辉`, W / 2, totalH - 36);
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
      lines.push(`▸ Day ${dl.day} ${dl.dateLabel}${dl.weatherTxt ? ` | ${dl.weatherTxt}` : ''}`);
      if (!dl.stops.length) lines.push('  · 自由休整');
      dl.stops.forEach((st, i) => {
        lines.push(`  · ${st.time ? `${st.time} ` : ''}${st.localName ? `${st.localName}（${st.title}）` : st.title}`);
        if (dl.legs[i]) lines.push(`    ↓ 直线约 ${dl.legs[i].distTxt}（建议${dl.legs[i].mode}）`);
      });
    });
    return lines.join('\n');
  }

  function buildPrintableHTML(data, mapPngUrl) {
    const daysHtml = data.dayList.map(dl => `
      <section class="day" style="border-left:4px solid ${dl.color}">
        <h3><span style="color:${dl.color}">Day ${dl.day}</span> ${escHtml(dl.dateLabel)} <small>${escHtml(dl.weatherTxt)}</small></h3>
        <ul>
          ${dl.stops.length ? dl.stops.map((st, i) => `
            <li>
              <div>
                <strong>${st.time ? `<em>${escHtml(st.time)}</em> ` : ''}${escHtml(st.title)}</strong>
                ${st.localName ? `<div style="font-size:12px;color:#0369a1;margin-top:2px">${escHtml(st.localName)}</div>` : ''}
              </div>
              ${st.navUrl ? `<a href="${st.navUrl}" target="_blank" rel="noopener">📍导航</a>` : ''}
            </li>
            ${dl.legs[i] ? `<li class="leg">↓ 直线约 ${dl.legs[i].distTxt} · 建议 ${dl.legs[i].icon} ${dl.legs[i].mode}</li>` : ''}
          `).join('') : '<li class="leg">自由休整 / 随性漫步</li>'}
        </ul>
      </section>`).join('');
    return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escHtml(data.card.title)} · 行程攻略</title>
<style>
body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:820px;margin:0 auto;padding:24px 18px;background:#f8fafc;color:#0f172a;line-height:1.6}
header{border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:18px}
h1{margin:0 0 6px;font-size:24px} .meta{font-size:13.5px;color:#334155}
.map-img{width:100%;border-radius:12px;margin:14px 0;border:1px solid #cbd5e1}
.day{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin-bottom:12px;page-break-inside:avoid}
.day h3{margin:0 0 8px;font-size:16px} .day small{color:#0f766e;font-weight:500;margin-left:8px}
ul{list-style:none;padding:0;margin:0} li{display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px dashed #e2e8f0}
li:last-child{border:none} li em{font-style:normal;color:#0f766e;margin-right:6px;font-family:monospace}
li a{font-size:12px;color:#0284c7;text-decoration:none} li.leg{font-size:12px;color:#64748b;border:none;padding:2px 0 4px 14px}
@media print{body{background:#fff;padding:0} .no-print{display:none}}
</style></head><body>
<header><h1>《铸途星图》行程攻略 · ${escHtml(data.card.title)}</h1>
<div class="meta">📅 ${escHtml(data.dateRange)} · ${data.days}天${Math.max(1, data.days - 1)}晚 · ${escHtml(data.ws.companions.mode)}${data.ws.companions.count}人<br/>✈ ${escHtml(data.transportTxt)}${data.hotelName ? ` ｜ 🏨 ${escHtml(data.hotelName)}` : ''}</div></header>
<img class="map-img" src="${mapPngUrl}" alt="完整行程攻略与路线图"/>
${daysHtml}
</body></html>`;
  }

  function openModal(card, ws, wxCached = null) {
    const old = document.getElementById('guide-export-overlay');
    if (old) old.remove();

    const data = buildGuideData(card, ws, wxCached);
    const pngUrl = renderGuidePNG(data);
    const txtGuide = buildGuideText(data);

    const ov = document.createElement('div');
    ov.id = 'guide-export-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '380';
    ov.innerHTML = `
      <div class="planner-modal pl-clean-modal" style="max-width:560px">
        <div class="pl-head">
          <div>
            <h2 class="serif">📄 导出完整行程攻略</h2>
            <p>已含真实坐标路线图${data.zones.length >= 2 ? '（全景 + 主片区放大图）' : ''}、逐日时间表及区间交通建议</p>
          </div>
          <button type="button" class="pl-close" id="ge-x">×</button>
        </div>
        <div class="ge-preview-box">
          <img src="${pngUrl}" alt="攻略长图预览"/>
        </div>
        <div class="ge-actions-grid">
          <a class="ws-btn-primary" href="${pngUrl}" download="铸途星图-攻略-${card.title}.png" style="text-decoration:none">↓ 保存高清长图 (PNG)</a>
          <button type="button" class="ws-btn-secondary" id="ge-print">🖨 打印 / 存为 PDF</button>
          <button type="button" class="ws-btn-ghost" id="ge-html">📄 下载离线攻略 (.html)</button>
          <button type="button" class="ws-btn-ghost" id="ge-copy">📋 复制纯文本行程</button>
        </div>
      </div>`;

    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.querySelector('#ge-x').onclick = () => ov.remove();
    ov.querySelector('#ge-copy').onclick = () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(txtGuide).then(() => showToast('已复制完整文字行程（含时间表与区间交通）'));
      }
    };
    ov.querySelector('#ge-html').onclick = () => {
      const htmlStr = buildPrintableHTML(data, pngUrl);
      const blob = new Blob([htmlStr], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `铸途星图-路书-${card.title}.html`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('已下载离线 HTML 攻略（含可点击地图导航）');
    };
    ov.querySelector('#ge-print').onclick = () => {
      const htmlStr = buildPrintableHTML(data, pngUrl);
      const w = window.open('', '_blank');
      if (!w) return showToast('浏览器拦截了弹窗，请改用「下载离线攻略」或「保存高清长图」');
      w.document.open(); w.document.write(htmlStr); w.document.close();
      setTimeout(() => { try { w.focus(); w.print(); } catch (_) {} }, 350);
    };
    document.body.appendChild(ov);
  }

  return { openModal };
})();
