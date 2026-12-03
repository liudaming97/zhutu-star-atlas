/* 《铸途星图》浇筑独立筹备工作台（P人轻版先行 · 预留J人双模式）
   核心：智能拼假推荐 / 分品阶倒数时间轴与铸造进度 / 同行人分摊 / 轻锚点路线 / .ics 系统日历 / 微信邀约海报 */
const CastWorkspace = (() => {
  function addDaysISO(isoStr, delta) {
    const d = new Date(isoStr + 'T00:00:00');
    d.setDate(d.getDate() + delta);
    return fmtISO(d);
  }

  function formatCNDate(isoStr) {
    if (!isoStr) return '待定';
    const [, m, d] = isoStr.split('-');
    return `${Number(m)}/${Number(d)}`;
  }

  function formatCNDateWithWeekday(isoStr) {
    if (!isoStr) return '日期待定';
    const dt = new Date(isoStr + 'T00:00:00');
    if (Number.isNaN(dt.getTime())) return formatCNDate(isoStr);
    const wds = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `${dt.getMonth() + 1}月${dt.getDate()}日 ${wds[dt.getDay()]}`;
  }

  function inferOriginRoute(card, ws) {
    if (ws.bookings && ws.bookings.transport) return ws.bookings.transport;
    const isDom = card.regionId === 'china';
    const isHSR = isDom && card.travelHours <= 4.5 && card.tier === 'stone';
    const hub = isHSR ? '上海虹桥站' : (isDom ? '上海浦东/虹桥机场' : '上海浦东国际机场');
    const dst = isHSR ? `${card.title}高铁站` : `${card.title}机场`;
    const dep = ws.departTime ? `（${ws.departTime} 出发）` : '';
    return `${hub} → ${dst}${dep}`;
  }

  function renderDayLogisticsBar(card, ws, di) {
    const isFirst = di === 0;
    const isLast = di === (ws.days - 1);
    const transTxt = (ws.bookings && ws.bookings.transport) ? ws.bookings.transport : '';
    const hotelTxt = (ws.bookings && ws.bookings.hotel) ? ws.bookings.hotel : '';
    const chips = [];
    if (isFirst) {
      chips.push(`<span class="ws-trip-anchor-chip">✈ 启程：${inferOriginRoute(card, ws)}</span>`);
      if (hotelTxt) chips.push(`<span class="ws-trip-anchor-chip is-hotel">🏨 入住：${hotelTxt}</span>`);
    } else if (isLast) {
      if (hotelTxt) chips.push(`<span class="ws-trip-anchor-chip is-hotel">🏨 退房：${hotelTxt}</span>`);
      chips.push(`<span class="ws-trip-anchor-chip">✈ 返程：${transTxt ? `按行程返回上海（${transTxt.slice(0, 18)}）` : `${card.title} → 返回上海`}</span>`);
    } else if (hotelTxt) {
      chips.push(`<span class="ws-trip-anchor-chip is-hotel">🏨 当晚下榻：${hotelTxt}</span>`);
    }
    return chips.length ? `<div class="ws-trip-anchor-bar" style="margin:0 0 8px">${chips.join('')}</div>` : '';
  }

  /* 0. Open-Meteo 免密钥实时逐日天气预报 + 远期去年同期气象实测（按目的地经纬度与行程日期精准查询） */
  const weatherCache = new Map();
  function decodeWMO(code) {
    const c = Number(code);
    if (c === 0) return { ico: '☀️', text: '晴朗', wet: false };
    if (c <= 2) return { ico: '🌤', text: '晴间多云', wet: false };
    if (c === 3) return { ico: '☁️', text: '阴天', wet: false };
    if (c === 45 || c === 48) return { ico: '🌫', text: '薄雾', wet: false };
    if (c >= 51 && c <= 57) return { ico: '🌦', text: '细雨', wet: true };
    if (c >= 61 && c <= 67) return { ico: '🌧', text: '降雨', wet: true };
    if (c >= 71 && c <= 77) return { ico: '❄️', text: '降雪', wet: true };
    if (c >= 80 && c <= 82) return { ico: '🌦', text: '阵雨', wet: true };
    if (c >= 85 && c <= 86) return { ico: '🌨', text: '阵雪', wet: true };
    if (c >= 95) return { ico: '⛈', text: '雷雨', wet: true };
    return { ico: '⛅', text: '多云', wet: false };
  }

  function shiftYearISO(isoStr, dy) {
    const [y, m, d] = isoStr.split('-').map(Number);
    const ny = y + dy;
    const nd = (m === 2 && d === 29 && ny % 4 !== 0) ? 28 : d;
    return `${ny}-${String(m).padStart(2, '0')}-${String(nd).padStart(2, '0')}`;
  }

  function buildLiveGearTip(daysList) {
    if (!daysList || !daysList.length) return '';
    const minT = Math.min(...daysList.map(x => x.tMin));
    const maxT = Math.max(...daysList.map(x => x.tMax));
    const hasWet = daysList.some(x => x.wet || (x.rainProb != null && x.rainProb >= 40) || (x.rainMm != null && x.rainMm >= 2));
    const hasSnow = daysList.some(x => x.ico === '❄️' || x.ico === '🌨');
    const tips = [];
    if (minT <= 4) tips.push('防风羽绒/抓绒保暖层');
    else if (minT <= 13) tips.push('早晚偏凉备防风外套');
    if (maxT >= 28) tips.push('透气夏装与高倍防晒');
    else if (maxT >= 20 && minT > 13) tips.push('舒适春秋季叠穿');
    if (hasSnow) tips.push('防滑防水靴与手套');
    else if (hasWet) tips.push('携带折叠伞/防雨冲锋衣');
    if (maxT - minT >= 11) tips.push('昼夜温差大建议洋葱穿法');
    return tips.join(' · ') || '体感舒适，常规轻便出行即可';
  }

  async function fetchTripWeather(card, startDate, days) {
    if (!card || !startDate || !Number.isFinite(card.lat) || !Number.isFinite(card.lng)) return null;
    const key = `${card.id}_${startDate}_${days}`;
    if (weatherCache.has(key)) return weatherCache.get(key);

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const startMs = new Date(startDate + 'T00:00:00').getTime();
    const diffDays = Math.ceil((startMs - today.getTime()) / 86400000);
    const useForecast = diffDays >= -1 && diffDays <= 14;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 5500) : null;

    try {
      let url = '';
      if (useForecast) {
        url = `https://api.open-meteo.com/v1/forecast?latitude=${card.lat}&longitude=${card.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16`;
      } else {
        const endDate = addDaysISO(startDate, Math.max(0, days - 1));
        const shiftY = diffDays > 14 ? -1 : 0;
        const qStart = shiftYearISO(startDate, shiftY);
        const qEnd = shiftYearISO(endDate, shiftY);
        url = `https://archive-api.open-meteo.com/v1/archive?latitude=${card.lat}&longitude=${card.lng}&start_date=${qStart}&end_date=${qEnd}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
      }
      const resp = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      if (timer) clearTimeout(timer);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      const d = data && data.daily;
      if (!d || !Array.isArray(d.time)) throw new Error('Empty daily');

      const byDate = new Map();
      d.time.forEach((dt, i) => {
        const wmo = decodeWMO(d.weather_code[i]);
        byDate.set(dt, {
          tMin: Math.round(d.temperature_2m_min[i]),
          tMax: Math.round(d.temperature_2m_max[i]),
          ico: wmo.ico,
          text: wmo.text,
          wet: wmo.wet,
          rainProb: d.precipitation_probability_max ? d.precipitation_probability_max[i] : null,
          rainMm: d.precipitation_sum ? Number((d.precipitation_sum[i] || 0).toFixed(1)) : null
        });
      });

      const list = [];
      for (let i = 0; i < days; i++) {
        const tripISO = addDaysISO(startDate, i);
        const lookupISO = useForecast ? tripISO : shiftYearISO(tripISO, diffDays > 14 ? -1 : 0);
        const hit = byDate.get(lookupISO);
        if (hit) list.push({ day: i + 1, date: tripISO, ...hit });
      }
      if (!list.length) return null;
      const result = {
        mode: useForecast ? 'forecast' : 'archive',
        badge: useForecast ? '✦ 实时逐日天气预报' : '◎ 去年同期实测气象（临近15天自动切实时预报）',
        days: list,
        gearTip: buildLiveGearTip(list)
      };
      weatherCache.set(key, result);
      return result;
    } catch {
      if (timer) clearTimeout(timer);
      return null;
    }
  }

  /* 推算“现在购买该时间段机票/高铁”的往返参考价格区间（综合航程、淡旺季、法定假溢价与提前订票周期） */
  function estimateWindowFare(card, w) {
    const h = card.travelHours || 3;
    const isRail = h <= 3.5 && card.regionId === 'china';
    if (isRail) {
      let lo = Math.max(80, Math.round((h * 105) / 20) * 20);
      let hi = Math.max(lo + 60, Math.round((h * 185) / 20) * 20);
      if (w.holHits >= 2) hi = Math.round((hi * 1.15) / 20) * 20;
      return { icon: '🚄', label: `现订往返交通约 ¥${lo}–¥${hi}`, tag: w.holHits >= 2 ? '假期需抢票' : '票价平稳' };
    }
    let mult = 1.0;
    let tag = '平季常规';
    if (w.holHits >= 3) { mult *= 1.48; tag = '长假高峰'; }
    else if (w.holHits >= 1) { mult *= 1.24; tag = '假期微涨'; }
    if (w.hitRune) { mult *= 1.14; if (tag === '平季常规') tag = '热门赏季'; }
    if (w.offset < 14) { mult *= 1.26; tag = '临近偏贵'; }
    else if (w.offset >= 30 && w.offset <= 95 && w.holHits === 0) { mult *= 0.88; tag = '早鸟低位'; }
    else if (w.offset > 95 && w.holHits === 0) { mult *= 0.94; tag = '远期可锁'; }
    const baseLo = Math.max(500, card.budgetCNY * 0.27);
    const baseHi = Math.max(baseLo + 400, card.budgetCNY * 0.43);
    const step = baseLo >= 2000 ? 100 : 50;
    const lo = Math.round((baseLo * mult) / step) * step;
    const hi = Math.round((baseHi * mult) / step) * step;
    return { icon: '✈', label: `现订往返机票 ¥${lo.toLocaleString()}–¥${hi.toLocaleString()}`, tag };
  }

  /* 按目的地特征生成订票、签证、住宿、流量与攻略直达入口 */
  function getPrepLinks(card) {
    const q = encodeURIComponent(`Flights from Shanghai to ${card.title}`);
    const xhsQ = encodeURIComponent(`${card.title} 旅游攻略`);
    const isIntl = card.regionId && card.regionId !== 'china';
    const isRail = (card.travelHours || 3) <= 3.5 && !isIntl;
    const links = [];
    if (isRail) {
      links.push(
        { cat: '订票', label: '12306 高铁订票', url: 'https://www.12306.cn/index/' },
        { cat: '住宿', label: '携程民宿/酒店', url: 'https://hotels.ctrip.com/' }
      );
    } else if (isIntl) {
      links.push(
        { cat: '机票', label: 'Google Flights 查低价', url: `https://www.google.com/travel/flights?q=${q}` },
        { cat: '机票', label: '携程国际机票', url: 'https://flights.ctrip.com/' },
        { cat: '签证', label: '携程签证代办', url: 'https://vacations.ctrip.com/visa' },
        { cat: '政策', label: '领事网查免签/入境', url: 'https://cs.mfa.gov.cn/' },
        { cat: '住宿', label: 'Booking 国际酒店', url: 'https://www.booking.com/' },
        { cat: '流量', label: 'Airalo 境外 eSIM', url: 'https://www.airalo.com/' }
      );
    } else {
      links.push(
        { cat: '机票', label: '携程机票比价', url: 'https://flights.ctrip.com/' },
        { cat: '机票', label: '去哪儿机票', url: 'https://flight.qunar.com/' },
        { cat: '高铁', label: '12306 铁路', url: 'https://www.12306.cn/index/' },
        { cat: '住宿', label: '携程酒店', url: 'https://hotels.ctrip.com/' }
      );
    }
    links.push(
      { cat: '天气', label: '和风实时天气', url: 'https://www.qweather.com/' },
      { cat: '攻略', label: '小红书看最新攻略', url: `https://www.xiaohongshu.com/search_result?keyword=${xhsQ}` }
    );
    return links;
  }

  function getMilestoneQuickLink(card, title) {
    const q = encodeURIComponent(`Flights from Shanghai to ${card.title}`);
    const isIntl = card.regionId && card.regionId !== 'china';
    if (/签证|护照/.test(title)) return { label: '办签证↗', url: 'https://vacations.ctrip.com/visa' };
    if (/机票/.test(title)) return { label: '查机票↗', url: isIntl ? `https://www.google.com/travel/flights?q=${q}` : 'https://flights.ctrip.com/' };
    if (/高铁|自驾/.test(title)) return { label: '12306↗', url: 'https://www.12306.cn/index/' };
    if (/酒店|民宿|宿/.test(title)) return { label: '订住宿↗', url: isIntl ? 'https://www.booking.com/' : 'https://hotels.ctrip.com/' };
    if (/eSIM|流量|保险/.test(title)) return { label: '购eSIM↗', url: 'https://www.airalo.com/' };
    if (/天气/.test(title)) return { label: '查天气↗', url: 'https://www.qweather.com/' };
    return null;
  }

  /* 1. 扫描未来 180 天，自动推荐 Top 3 最划算拼假窗口（优先免请假 / 高请休比 / 命中季节炫彩，附现订票价区间） */
  function findBestLeaveWindows(card, days) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() + 3);
    const candidates = [];
    for (let i = 0; i < 180; i++) {
      const cur = new Date(start);
      cur.setDate(start.getDate() + i);
      const iso = fmtISO(cur);
      const info = calcLeaveRange(iso, days);
      const hitRune = AtlasEngine.getActiveRuneForMonth(card, info.month);
      const ratio = days / (info.leaveCount + 0.65);
      let score = ratio * 18 + info.holHits * 10 - info.leaveCount * 4.5;
      if (hitRune) score += 28;
      if (info.leaveCount === 0) score += 22;
      if (i < 12 && (card.tier === 'gold' || card.tier === 'silver')) score -= 18;
      candidates.push({
        startDate: iso,
        endDate: addDaysISO(iso, days - 1),
        days,
        leaveCount: info.leaveCount,
        holHits: info.holHits,
        month: info.month,
        hitRune,
        score,
        offset: i
      });
    }
    candidates.sort((a, b) => b.score - a.score);
    const picked = [];
    for (const c of candidates) {
      if (picked.every(p => Math.abs(p.offset - c.offset) >= 16)) {
        c.fare = estimateWindowFare(card, c);
        picked.push(c);
        if (picked.length >= 3) break;
      }
    }
    return picked;
  }

  /* 2. 一键生成并导出 RFC 5545 .ics 系统日历提醒文件（iPhone/安卓/飞书/Outlook 通用） */
  function exportTripICS(card, ws) {
    if (!ws.startDate) {
      if (typeof showToast === 'function') showToast('请先在「拼假与同行」中设定出发日期');
      return;
    }
    const ymd = iso => iso.replaceAll('-', '');
    const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Zhutu Star Atlas//Trip Workspace//ZH',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];

    // 行程主事件（若用户填写了具体起飞/发车时间，额外生成带精确点位闹钟的启程待办）
    const endExcl = addDaysISO(ws.startDate, ws.days);
    const isJ = (AtlasEngine.getProfileStats().profile.planStyle || 'P') === 'J';
    const jSchedText = isJ && Array.isArray(ws.jSchedule) && ws.jSchedule.length
      ? ws.jSchedule.slice().sort((a, b) => (a.day - b.day) || String(a.time || '').localeCompare(String(b.time || '')))
          .map(it => `D${it.day} ${it.time || '--:--'} ${it.title}${it.note ? `（${it.note}）` : ''}`).join('\n')
      : '';
    const anchorsText = (ws.dayItems || []).map(d => `D${d.day}: ${(d.anchors || []).join(' / ')}`).join('\n');
    const desc = [
      `目的地：${card.title}（${card.subtitle}）`,
      ws.departTime ? `出发时间：${ws.startDate} ${ws.departTime}` : '',
      `同行：${ws.companions.mode} ${ws.companions.count}人（${(ws.companions.members || []).join('、')}）`,
      ws.bookings.transport ? `大交通：${ws.bookings.transport}` : '',
      ws.bookings.hotel ? `住宿：${ws.bookings.hotel}` : '',
      jSchedText ? `\n精密时刻表：\n${jSchedText}` : (anchorsText ? `\n每日轻锚点：\n${anchorsText}` : '')
    ].filter(Boolean).join('\n');

    if (ws.departTime && /^\d{2}:\d{2}$/.test(ws.departTime)) {
      const hm = ws.departTime.replace(':', '') + '00';
      const [hh, mm] = ws.departTime.split(':').map(Number);
      const endH = String(Math.min(23, hh + 1)).padStart(2, '0');
      const endHM = `${endH}${String(mm).padStart(2, '0')}00`;
      lines.push(
        'BEGIN:VEVENT',
        `UID:depart-${card.id}-${ymd(ws.startDate)}-${hm}@zhutu-atlas`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${ymd(ws.startDate)}T${hm}`,
        `DTEND:${ymd(ws.startDate)}T${endHM}`,
        `SUMMARY:${esc(`✈ 启程待办：前往【${card.title}】`)}`,
        `DESCRIPTION:${esc(desc)}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT2H',
        'ACTION:DISPLAY',
        `DESCRIPTION:${esc(`距出发前往【${card.title}】还有 2 小时，请带好证件与行李！`)}`,
        'END:VALARM',
        'BEGIN:VALARM',
        'TRIGGER:-P1D',
        'ACTION:DISPLAY',
        `DESCRIPTION:${esc(`明日 ${ws.departTime} 启程前往【${card.title}】！`)}`,
        'END:VALARM',
        'END:VEVENT'
      );
    }

    lines.push(
      'BEGIN:VEVENT',
      `UID:trip-${card.id}-${ymd(ws.startDate)}@zhutu-atlas`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(ws.startDate)}`,
      `DTEND;VALUE=DATE:${ymd(endExcl)}`,
      `SUMMARY:${esc(`✦ 启程：${card.title}（${ws.days}天）`)}`,
      `DESCRIPTION:${esc(desc)}`,
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(`明日启程前往【${card.title}】，请核对证件与行李！`)}`,
      'END:VALARM',
      'END:VEVENT'
    );

    // 筹备时间轴关键节点提醒（写入未完成节点）
    const todayISO = fmtISO(new Date());
    (ws.milestones || []).filter(m => !m.done && m.offsetDays > 0).forEach(m => {
      const targetISO = addDaysISO(ws.startDate, -m.offsetDays);
      if (targetISO < todayISO) return;
      lines.push(
        'BEGIN:VEVENT',
        `UID:ms-${card.id}-${m.id}-${ymd(targetISO)}@zhutu-atlas`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${ymd(targetISO)}T093000`,
        `DTEND:${ymd(targetISO)}T100000`,
        `SUMMARY:${esc(`【${card.title} 筹备】${m.title}`)}`,
        `DESCRIPTION:${esc(`距出发还有 ${m.offsetDays} 天 · 负责人：${m.owner || '我'}`)}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${esc(`铸途星图提醒：${m.title}`)}`,
        'END:VALARM',
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `铸途星图-${card.title}-行程提醒.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    if (typeof showToast === 'function') showToast('已导出 .ics 日历文件，点开即可一键写入手机日历提醒');
  }

  function loadImgSafe(src) {
    return new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  /* 3. Canvas 一键生成「暗夜星图高精灵风」微信邀约同行海报（900×1440 高清竖图） */
  async function openInvitePosterModal(card, ws) {
    const old = document.getElementById('invite-poster-overlay');
    if (old) old.remove();

    const cv = document.createElement('canvas');
    cv.width = 900; cv.height = 1440;
    const ctx = cv.getContext('2d');

    // 暗夜星空底色 + 暖金星晕
    const bg = ctx.createLinearGradient(0, 0, 0, 1440);
    bg.addColorStop(0, '#0a0d1a'); bg.addColorStop(0.45, '#13172c'); bg.addColorStop(1, '#070912');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 900, 1440);
    const halo = ctx.createRadialGradient(450, 440, 40, 450, 440, 460);
    halo.addColorStop(0, 'rgba(246, 212, 128, 0.22)');
    halo.addColorStop(0.55, 'rgba(84, 198, 224, 0.08)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, 900, 1000);

    // 外细金双框
    ctx.strokeStyle = 'rgba(242, 212, 138, 0.45)'; ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, 844, 1384);
    ctx.strokeStyle = 'rgba(242, 212, 138, 0.18)'; ctx.lineWidth = 1;
    ctx.strokeRect(38, 38, 824, 1364);

    // 顶部星图徽题
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e7c980'; ctx.font = '600 22px Georgia, "Noto Serif SC", serif';
    ctx.fillText('✦  铸 途 星 图  ·  远 征 邀 约 帖  ✦', 450, 94);

    // 绘制居中实绘大卡 + 神性边框 + 5★星冠
    const cw = 390, ch = 608, cx = (900 - cw) / 2, cy = 178;
    const artUrl = getCardArtUrl(card, null);
    const [artImg, frmImg, crnImg] = await Promise.all([
      loadImgSafe(artUrl),
      loadImgSafe(`../assets/craft_frame_${card.tier}.webp`),
      card.stars === 5 ? loadImgSafe(`../assets/craft_crown_${card.tier}.webp`) : Promise.resolve(null)
    ]);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#0d0f18'; ctx.fillRect(cx, cy, cw, ch);
    ctx.restore();
    if (artImg) {
      const rSrc = artImg.width / artImg.height, rDst = cw / ch;
      let sx = 0, sy = 0, sw = artImg.width, sh = artImg.height;
      if (rSrc > rDst) { sw = sh * rDst; sx = (artImg.width - sw) / 2; }
      else { sh = sw / rDst; sy = (artImg.height - sh) / 2; }
      ctx.drawImage(artImg, sx, sy, sw, sh, cx + 6, cy + 6, cw - 12, ch - 12);
    }
    // 底部渐暗标题
    const vg = ctx.createLinearGradient(0, cy + ch - 170, 0, cy + ch);
    vg.addColorStop(0, 'rgba(6,6,12,0)'); vg.addColorStop(1, 'rgba(6,6,12,0.94)');
    ctx.fillStyle = vg; ctx.fillRect(cx + 6, cy + ch - 170, cw - 12, 164);
    ctx.fillStyle = '#fff8ea'; ctx.font = '700 36px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText(card.title, 450, cy + ch - 78);
    ctx.fillStyle = '#dfd4be'; ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(card.subtitle, 450, cy + ch - 42);

    if (frmImg) {
      const cfg = {
        stone:  [-0.005, -0.005, 1.01,  1.01],
        bronze: [-0.145, -0.080, 1.29,  1.16],
        silver: [-0.078, -0.050, 1.156, 1.10],
        gold:   [-0.105, -0.072, 1.21,  1.144]
      }[card.tier] || [-0.005, -0.005, 1.01, 1.01];
      ctx.drawImage(frmImg, cx + cw * cfg[0], cy + ch * cfg[1], cw * cfg[2], ch * cfg[3]);
    }
    if (crnImg) {
      const scale = { stone: 0.36, bronze: 0.45, silver: 0.55, gold: 0.64 }[card.tier] || 0.5;
      const kw = cw * scale, kh = kw * (crnImg.height / crnImg.width);
      ctx.drawImage(crnImg, 450 - kw / 2, cy - kh * 0.64, kw, kh);
    }

    // 下半区核心行程简报卡片
    const py = 842;
    ctx.fillStyle = 'rgba(20, 24, 42, 0.84)';
    ctx.strokeStyle = 'rgba(242, 212, 138, 0.36)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(76, py, 748, 466, 20); ctx.fill(); ctx.stroke();

    const dateRange = ws.startDate ? `${ws.startDate} 出发 · ${ws.days}天${Math.max(1, ws.days - 1)}晚` : `建议 ${ws.days} 天 · 日期待定`;
    const leaveTxt = ws.startDate
      ? (ws.leaveCount === 0 ? '免请假（纯周末/法定假）' : `仅需请 ${ws.leaveCount} 天年假`)
      : `最佳航季：${card.bestSeason}`;
    const perBudget = ws.companions.budgetPerPerson || card.budgetCNY;
    const totalBudget = perBudget * (ws.companions.count || 1);

    ctx.fillStyle = '#ffe59e'; ctx.font = '700 28px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText(`✈ ${dateRange}`, 450, py + 58);
    ctx.fillStyle = '#8ef5dc'; ctx.font = '600 21px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${leaveTxt}${ws.hitRuneLabel ? `  ·  ❖ 命中【${ws.hitRuneLabel}】` : ''}`, 450, py + 98);

    // 三项指标横排
    const cols = [
      { k: '同行规模', v: `${ws.companions.mode} ${ws.companions.count}人` },
      { k: '人均参考', v: `¥${Number(perBudget).toLocaleString()}` },
      { k: '总预算估算', v: `¥${Number(totalBudget).toLocaleString()}` }
    ];
    cols.forEach((col, i) => {
      const bx = 112 + i * 234;
      ctx.fillStyle = 'rgba(255, 240, 200, 0.06)';
      ctx.beginPath(); ctx.roundRect(bx, py + 126, 208, 86, 12); ctx.fill();
      ctx.fillStyle = '#bfb4a0'; ctx.font = '500 17px "PingFang SC", sans-serif';
      ctx.fillText(col.k, bx + 104, py + 158);
      ctx.fillStyle = '#fff5d8'; ctx.font = '700 24px "PingFang SC", sans-serif';
      ctx.fillText(col.v, bx + 104, py + 194);
    });

    // 轻锚点路线精选（前 3 天）
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8cc84'; ctx.font = '600 19px "Songti SC", serif';
    ctx.fillText('❖ 行程灵感锚点', 112, py + 258);
    const previewDays = (ws.dayItems || []).slice(0, 3);
    ctx.fillStyle = '#e8dfd0'; ctx.font = '400 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    previewDays.forEach((d, idx) => {
      const line = `D${d.day} · ${(d.anchors || []).join(' / ')}`.slice(0, 32);
      ctx.fillText(line, 112, py + 298 + idx * 38);
    });
    if (!previewDays.length) {
      ctx.fillText((card.highlight || card.subtitle).slice(0, 32), 112, py + 298);
    }

    // 底部行者署名
    ctx.textAlign = 'center';
    const pf = AtlasEngine.getProfileStats().profile;
    ctx.fillStyle = '#b4a992'; ctx.font = '500 19px "Songti SC", serif';
    ctx.fillText(`发起行者：${pf.name}（${pf.originCity || '上海'}出发） · 问问朋友这趟一起去吗？`, 450, 1368);

    const dataUrl = cv.toDataURL('image/png');
    const inviteText = `【铸途星图 · 远征邀约】\n目的地：${card.title}（${card.subtitle}）\n时间：${dateRange}（${leaveTxt}）\n人数与预算：${ws.companions.mode} ${ws.companions.count}人，人均约 ¥${Number(perBudget).toLocaleString()}\n亮点：${card.highlight || card.subtitle}\n一起走吗？`;

    const ov = document.createElement('div');
    ov.id = 'invite-poster-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '340';
    ov.innerHTML = `
      <div class="planner-modal pl-clean-modal" style="max-width:480px;text-align:center">
        <div class="pl-head">
          <div><h2 class="serif">微信邀约同行海报</h2><p>长按或点击保存高清长图，直接发微信群拉人</p></div>
          <button class="pl-close" id="ip-x">×</button>
        </div>
        <img src="${dataUrl}" alt="邀约海报" style="width:100%;max-height:58vh;object-fit:contain;border-radius:12px;margin:10px 0;border:1px solid rgba(242,212,138,.3)"/>
        <div class="modal-footer-bar">
          <button class="craft-btn back-btn" id="ip-copy">复制文字邀约</button>
          <a class="craft-btn craft-gold" href="${dataUrl}" download="铸途星图-邀约-${card.title}.png" style="text-decoration:none;padding:10px 22px;min-height:44px;font-size:15px">↓ 保存高清海报</a>
        </div>
      </div>`;
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.querySelector('#ip-x').onclick = () => ov.remove();
    ov.querySelector('#ip-copy').onclick = () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(inviteText).then(() => showToast('已复制文字邀约，直接粘贴发微信群')).catch(() => showToast('请长按上方海报保存发送'));
      }
    };
    document.body.appendChild(ov);
  }

  function ensureDayItems(card, ws) {
    const targetDays = Math.max(1, ws.days || card.minDays || 2);
    if (!ws.dayLocked || typeof ws.dayLocked !== 'object') ws.dayLocked = {};
    if (!Array.isArray(ws.placeDeck)) ws.placeDeck = [];
    if (Array.isArray(ws.dayItems) && ws.dayItems.length === targetDays) {
      return ws.dayItems.map((d, i) => ({
        day: i + 1,
        anchors: Array.isArray(d.anchors) ? d.anchors.filter(x => String(x || '').trim()) : []
      }));
    }
    const existing = Array.isArray(ws.dayItems) ? ws.dayItems : [];
    // 真实 > 完善 > 丰富：不再塞入泛指空洞套话，也不按逗号粗暴拆句；仅保留已有条目或清空待玩家从「地点卡片篮子」拖入
    const custom = (typeof CUSTOM_ITINERARIES !== 'undefined' && CUSTOM_ITINERARIES[card.id]) ? CUSTOM_ITINERARIES[card.id] : null;
    return Array.from({ length: targetDays }, (_, idx) => {
      if (existing[idx] && Array.isArray(existing[idx].anchors) && existing[idx].anchors.length) {
        return { day: idx + 1, anchors: [...existing[idx].anchors] };
      }
      if (custom && custom[idx]) return { day: idx + 1, anchors: [custom[idx]] };
      return { day: idx + 1, anchors: [] };
    });
  }

  function buildPlaceNavUrl(card, query) {
    const q = String(query || card.title).trim();
    if (card.regionId === 'china') return `https://uri.amap.com/search?keyword=${encodeURIComponent(q)}&callnative=1`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  function addPlaceToDay(ws, place, dayNum) {
    const di = Math.max(0, Math.min(ws.dayItems.length - 1, Number(dayNum) - 1));
    const label = place.area ? `${place.name}（${place.area}）` : place.name;
    if (!ws.dayItems[di].anchors.includes(label)) {
      ws.dayItems[di].anchors.push(label);
    }
    ws.jSchedule = ws.jSchedule || [];
    const dayRows = ws.jSchedule.filter(x => Number(x.day) === Number(dayNum));
    const slots = ['09:30', '13:30', '16:30', '19:00', '20:30'];
    ws.jSchedule.push({
      id: 'js_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      day: Number(dayNum),
      time: slots[dayRows.length] || '15:00',
      title: place.name,
      note: [place.area, place.duration, place.bookTip].filter(Boolean).join(' · ')
    });
    ws.dayLocked = ws.dayLocked || {};
    ws.dayLocked[Number(dayNum)] = false; // 新加入点位时自动解锁以便确认
  }

  function ensureJSchedule(ws) {
    if (!Array.isArray(ws.jExpenses)) ws.jExpenses = [];
    if (Array.isArray(ws.jSchedule) && ws.jSchedule.length) return ws.jSchedule;
    const slots = ['09:00', '14:00', '18:30', '20:30', '21:30'];
    const out = [];
    (ws.dayItems || []).forEach(d => {
      (d.anchors || []).forEach((a, idx) => {
        out.push({
          id: `js_${d.day}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          day: d.day,
          time: slots[idx] || '10:00',
          title: String(a || '').trim() || '自由活动',
          note: ''
        });
      });
    });
    ws.jSchedule = out;
    return out;
  }

  /* 4. 独立全屏「浇筑筹备工作台」（桌面双栏 / 手机竖屏与横屏全适配） */
  function open(card, onChanged = null) {
    if (!card) return;
    const old = document.getElementById('cast-workspace-overlay');
    if (old) old.remove();
    const oldModal = document.getElementById('app-modal-overlay');
    if (oldModal) oldModal.remove();

    const isInActive = AtlasEngine.isActive(card.id);
    const activeSlot = AtlasEngine.getState().activeSlots.find(s => s.cardId === card.id) || null;
    const ws = AtlasEngine.getSlotWorkspace(card.id);
    if (!ws.startDate) {
      const topWin = findBestLeaveWindows(card, ws.days)[0];
      ws.startDate = topWin ? topWin.startDate : defaultNextSat();
    }
    ws.dayItems = ensureDayItems(card, ws);

    let activeTab = 'route'; // 'route'（默认首屏：行程规划）| 'timeline' | 'leave'
    let showReadyBanner = false;
    const pf = AtlasEngine.getProfileStats().profile;

    const ov = document.createElement('div');
    ov.id = 'cast-workspace-overlay';
    ov.className = 'ws-fullscreen';
    document.body.appendChild(ov);

    function persist() {
      const info = calcLeaveRange(ws.startDate, ws.days);
      const hitRune = AtlasEngine.getActiveRuneForMonth(card, info.month);
      ws.leaveCount = info.leaveCount;
      ws.hitRuneLabel = hitRune ? hitRune.label : null;
      if (isInActive) AtlasEngine.updateSlotWorkspace(card.id, ws);
    }
    if (isInActive && !(activeSlot && activeSlot.plan && activeSlot.plan.milestones)) persist();

    function openReadyDepartPrompt() {
      const oldP = document.getElementById('app-confirm-overlay');
      if (oldP) oldP.remove();
      const pop = document.createElement('div');
      pop.id = 'app-confirm-overlay';
      pop.className = 'planner-overlay';
      pop.style.zIndex = '360';
      pop.innerHTML = `
        <div class="drawer-panel" style="max-width:460px">
          <h3 class="serif" style="color:#ffe49c">✦ 万事俱备，只待出行</h3>
          <p style="font-size:13.5px;color:#dfd4be;line-height:1.7;margin-bottom:14px">
            筹备清单已全部完成！是否填写具体出发日期与时间，生成一条精确的<strong>手机出行待办提醒（.ics）</strong>？
          </p>
          <div class="ws-form-row" style="margin-bottom:14px">
            <label class="pl-field" style="flex:1"><span>出发日期</span><input type="date" id="rd-date" value="${ws.startDate || defaultNextSat()}"/></label>
            <label class="pl-field" style="width:130px"><span>起飞/发车时间</span><input type="time" id="rd-time" value="${ws.departTime || '08:30'}"/></label>
          </div>
          <div class="modal-footer-bar">
            <button type="button" class="craft-btn back-btn" id="rd-skip">暂不填写，直接待出行</button>
            <button type="button" class="craft-btn craft-gold" id="rd-save" style="padding:10px 20px;min-height:44px;font-size:14.5px">📅 填写并生成手机待办</button>
          </div>
        </div>`;
      pop.onclick = e => { if (e.target === pop) pop.remove(); };
      document.body.appendChild(pop);

      function finishToVault(withICS) {
        if (withICS) {
          const dVal = pop.querySelector('#rd-date').value;
          const tVal = pop.querySelector('#rd-time').value;
          if (dVal) ws.startDate = dVal;
          if (tVal) ws.departTime = tVal;
        }
        ws.readyToDepart = true;
        persist();
        if (withICS) exportTripICS(card, ws);
        pop.remove();
        ov.remove();
        if (typeof showToast === 'function') {
          showToast(`【${card.title}】已切换为「${ws.startDate || '万事俱备'} · 待出行」状态`);
        }
        if (onChanged) onChanged();
      }
      pop.querySelector('#rd-skip').onclick = () => finishToVault(false);
      pop.querySelector('#rd-save').onclick = () => finishToVault(true);
    }

  function renderWeatherStripHTML(wx, cli, month, card) {
    if (!wx || !wx.days || !wx.days.length) {
      return `
        <div class="ws-tip-grid">
          <div><span>${month} 月常年气候</span><strong>${cli.temp} · ${cli.sky}</strong></div>
          <div><span>建议装备</span><strong>${cli.gear}</strong></div>
          <div><span>推荐微仪式</span><strong>${card.ritualTask}</strong></div>
        </div>`;
    }
    return `
      <div class="ws-wx-strip">
        ${wx.days.map(d => `
          <div class="ws-wx-day">
            <div class="ws-wx-dt">D${d.day} · ${formatCNDate(d.date)}</div>
            <div class="ws-wx-ico">${d.ico}</div>
            <div class="ws-wx-temp">${d.tMin}° ~ ${d.tMax}°</div>
            <div class="ws-wx-desc">${d.text}${d.rainProb != null ? ` · ${d.rainProb}%💧` : (d.rainMm > 0 ? ` · ${d.rainMm}mm` : '')}</div>
          </div>`).join('')}
      </div>
      <div class="ws-tip-grid" style="margin-top:12px">
        <div><span>气象智能穿衣与装备</span><strong style="color:#9cf5df">${wx.gearTip}</strong></div>
        <div><span>行程气温跨度</span><strong>${Math.min(...wx.days.map(x => x.tMin))}°C – ${Math.max(...wx.days.map(x => x.tMax))}°C</strong></div>
        <div><span>推荐微仪式</span><strong>${card.ritualTask}</strong></div>
      </div>`;
  }

  function render() {
      const prevScrollTop = ov.scrollTop || 0;
      const info = calcLeaveRange(ws.startDate, ws.days);
      const hitRune = AtlasEngine.getActiveRuneForMonth(card, info.month);
      const cli = estimateClimate(card, info.month);
      const trans = estimateTransport(card);
      const prepLinks = getPrepLinks(card);
      const wxKey = `${card.id}_${ws.startDate}_${ws.days}`;
      const wxCached = weatherCache.get(wxKey) || null;
      const ms = ws.milestones || [];
      const doneCnt = ms.filter(m => m.done).length;
      if (!ws.dayLocked || typeof ws.dayLocked !== 'object') ws.dayLocked = {};
      if (!Array.isArray(ws.placeDeck)) ws.placeDeck = [];
      let lockedDaysCnt = 0;
      for (let d = 1; d <= ws.days; d++) {
        if (ws.dayLocked[d] || ws.dayLocked[String(d)]) lockedDaysCnt++;
      }
      const allDone = ms.length > 0 && doneCnt === ms.length && lockedDaysCnt === ws.days;
      const pct = Math.round(((doneCnt + lockedDaysCnt) / Math.max(1, ms.length + ws.days)) * 100);
      const nextMs = ms.find(m => !m.done) || (lockedDaysCnt < ws.days ? { title: `敲定第 ${Array.from({ length: ws.days }, (_, i) => i + 1).find(d => !(ws.dayLocked[d] || ws.dayLocked[String(d)])) || 1} 天日程` } : null);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const daysUntil = Math.ceil((new Date(ws.startDate + 'T00:00:00').getTime() - today.getTime()) / 86400000);
      const countdownTxt = daysUntil > 0 ? `距出发 ${daysUntil} 天` : (daysUntil === 0 ? '今日启程！' : `行程进行中 / 已过 ${Math.abs(daysUntil)} 天`);
      const perBudget = Number(ws.companions.budgetPerPerson) || card.budgetCNY;
      const totalBudget = perBudget * (ws.companions.count || 1);
      const members = (ws.companions.members && ws.companions.members.length) ? ws.companions.members : ['我'];
      const readyBannerHtml = (showReadyBanner || (allDone && !ws.readyToDepart)) ? `
        <button type="button" class="ws-ready-banner" id="ws-ready-btn">
          <div class="ws-ready-title serif">✦ 万事俱备，只待出行 ✦</div>
          <div class="ws-ready-sub">全部 ${ws.days} 天日程已敲定且 ${ms.length} 项筹备清单已勾完！点击确认出发状态并生成手机待办 →</div>
        </button>` : '';

      let tabBodyHtml = '';
      if (activeTab === 'timeline') {
        const shownUrls = new Set(ms.map(m => getMilestoneQuickLink(card, m.title)).filter(Boolean).map(q => q.url));
        const extraLinks = prepLinks.filter(lk => !shownUrls.has(lk.url));
        tabBodyHtml = `
          ${readyBannerHtml}
          <div class="ws-card">
            <div class="ws-sec-head">
              <div>
                <h3 class="serif">筹备清单</h3>
                <p>逐项勾选推进铸造进度 · 与每日行程敲定共同构成总完成度（${pct}%）</p>
              </div>
              <button type="button" class="seg-pill on" id="ws-ics-btn">📅 导出手机日历提醒</button>
            </div>
            <div class="ws-ms-list">
              ${ms.map((m, idx) => {
                const targetDate = m.offsetDays > 0 ? formatCNDate(addDaysISO(ws.startDate, -m.offsetDays)) : formatCNDate(ws.startDate);
                const qLink = getMilestoneQuickLink(card, m.title);
                return `
                  <div class="ws-ms-row ${m.done ? 'is-done' : ''}">
                    <label class="ws-ms-check">
                      <input type="checkbox" data-ms-toggle="${idx}" ${m.done ? 'checked' : ''}/>
                      <span class="ws-ms-tag">${m.offsetDays > 0 ? `T-${m.offsetDays}天` : '出发日'} · ${targetDate}</span>
                      <span class="ws-ms-title">${m.title}</span>
                    </label>
                    <div class="ws-ms-right">
                      ${qLink ? `<a class="ws-ms-link" href="${qLink.url}" target="_blank" rel="noopener">${qLink.label}</a>` : ''}
                      <select class="ws-owner-sel" data-ms-owner="${idx}" title="指派负责人">
                        ${members.map(mb => `<option value="${mb.replaceAll('"', '')}" ${m.owner === mb ? 'selected' : ''}>${mb}</option>`).join('')}
                      </select>
                      <button type="button" class="ws-del-btn" data-ms-del="${idx}" title="移除">×</button>
                    </div>
                  </div>`;
              }).join('')}
            </div>
            <div class="ws-add-row">
              <input type="number" id="ws-new-off" min="0" max="180" value="7" class="ws-inp-sm" title="提前几天提醒"/>
              <input type="text" id="ws-new-txt" maxlength="40" placeholder="新增筹备项（如：换日元 / 约米其林 / 租相机）..." class="ws-inp-flex"/>
              <button type="button" class="seg-pill" id="ws-add-ms">＋ 添加</button>
            </div>
            ${extraLinks.length ? `
              <details class="ws-more-links">
                <summary>↗ 更多行前补充入口（${extraLinks.length} 项未在上方清单列出的官网）</summary>
                <div class="ws-prep-links">
                  ${extraLinks.map(lk => `<a class="ws-prep-chip" href="${lk.url}" target="_blank" rel="noopener"><span>${lk.cat}</span><strong>${lk.label} ↗</strong></a>`).join('')}
                </div>
              </details>` : ''}
          </div>
          <div class="ws-card" id="ws-live-weather-box">
            <div class="ws-sec-head" style="margin-bottom:10px">
              <div>
                <h3 class="serif">行程逐日天气 · ${card.title}</h3>
                <p id="ws-wx-badge">${wxCached ? wxCached.badge : `正在按坐标 (${card.lat.toFixed(1)}, ${card.lng.toFixed(1)}) 查询 ${ws.startDate} 实况气象...`}</p>
              </div>
              <a class="ws-ms-link" href="https://www.qweather.com/" target="_blank" rel="noopener">和风天气↗</a>
            </div>
            <div id="ws-wx-body">${renderWeatherStripHTML(wxCached, cli, info.month, card)}</div>
          </div>`;
      } else if (activeTab === 'leave') {
        const bestWins = findBestLeaveWindows(card, ws.days);
        const modes = ['独行', '双人', '好友', '家人'];
        tabBodyHtml = `
          <div class="ws-card">
            <div class="ws-sec-head">
              <div>
                <h3 class="serif">未来 6 个月 · 智能拼假窗口 Top 3</h3>
                <p>综合法定假、季节炫彩与当前购票周期估算往返票价区间，点击一键套用</p>
              </div>
            </div>
            <div class="ws-win-grid">
              ${bestWins.map(w => {
                const isCur = w.startDate === ws.startDate;
                return `
                  <button type="button" class="ws-win-card ${isCur ? 'on' : ''}" data-pick-win="${w.startDate}">
                    <div class="ws-win-date">${formatCNDate(w.startDate)} – ${formatCNDate(w.endDate)}</div>
                    <div class="ws-win-leave">${w.leaveCount === 0 ? '✦ 免请假（纯假期）' : `请 ${w.leaveCount} 休 ${w.days}`}</div>
                    ${w.fare ? `<div class="ws-win-fare">${w.fare.icon} ${w.fare.label} <em>${w.fare.tag}</em></div>` : ''}
                    ${w.hitRune ? `<div class="ws-win-rune">❖ 命中【${w.hitRune.label}】</div>` : `<div class="ws-win-muted">${w.month}月常规窗口</div>`}
                  </button>`;
              }).join('')}
            </div>
            <div class="ws-form-row">
              <label class="pl-field"><span>出发日期</span><input type="date" id="ws-date" value="${ws.startDate}"/></label>
              <div class="pl-field"><span>行程天数（建议 ≥${card.minDays}天）</span>
                <div class="pl-stepper"><button type="button" id="ws-dm">−</button><strong>${ws.days}天${Math.max(1, ws.days - 1)}晚</strong><button type="button" id="ws-dp">＋</button></div>
              </div>
              <div class="ws-leave-summary">
                <span>${info.startLabel} → ${info.endLabel}</span>
                <strong>${info.leaveCount === 0 ? '免请假' : `需请 ${info.leaveCount} 天年假`}${hitRune ? ` · ❖ 命中【${hitRune.label}】` : ''}</strong>
              </div>
            </div>
          </div>
          <div class="ws-card">
            <div class="ws-sec-head">
              <div><h3 class="serif">同行人与预算分摊</h3><p>设定几人一起去，自动折算总预算并支持生成微信邀约海报</p></div>
              <button type="button" class="seg-pill on" id="ws-poster-btn">✦ 生成微信邀约海报</button>
            </div>
            <div class="ws-mode-bar">
              ${modes.map(md => `<button type="button" class="mini-btn ${ws.companions.mode === md ? 'on' : ''}" data-comp-mode="${md}">${md}</button>`).join('')}
              <div class="pl-stepper" style="margin-left:auto"><button type="button" id="ws-cm">−</button><strong>${ws.companions.count} 人</strong><button type="button" id="ws-cp">＋</button></div>
            </div>
            <div class="ws-form-row" style="margin-top:12px">
              <label class="pl-field" style="flex:1"><span>同行成员昵称（逗号分隔，可指派给时间轴待办）</span>
                <input type="text" id="ws-members" value="${members.join('、').replaceAll('"', '')}" placeholder="我、阿远"/>
              </label>
              <label class="pl-field"><span>人均预算参考 ¥</span>
                <input type="number" id="ws-budget" value="${perBudget}" min="200" step="100"/>
              </label>
            </div>
            <div class="ws-budget-strip">
              <span>人均约 <strong>¥${perBudget.toLocaleString()}</strong></span>
              <span>团队总预算（${ws.companions.count}人）<strong>¥${totalBudget.toLocaleString()}</strong></span>
              <span>往返大交通参考 <strong>${trans.price.split('（')[0]}</strong></span>
            </div>
          </div>`;
      } else {
        const curStyle = AtlasEngine.getProfileStats().profile.planStyle || 'P';
        const isJMode = curStyle === 'J';
        if (isJMode) ensureJSchedule(ws);
        const endDateISO = addDaysISO(ws.startDate, Math.max(0, ws.days - 1));
        const placedText = [
          ...(ws.dayItems || []).flatMap(d => d.anchors || []),
          ...(ws.jSchedule || []).map(x => x.title || '')
        ].join(' | ');
        const deckHtml = `
          <div class="ws-card ws-deck-card">
            <div class="ws-sec-head">
              <div>
                <h3 class="serif">必去真实地点篮子（${ws.placeDeck.length} 张）</h3>
                <p>先装一篮子真实可搜的具体地点，直接拖进或点「放入」下面对应天数 · 绝不凑数</p>
              </div>
              <div style="display:flex;gap:7px;flex-wrap:wrap">
                <button type="button" class="seg-pill on" id="ws-deck-ai-btn">✦ AI 推荐真实地点卡</button>
                <button type="button" class="mini-btn" id="ws-ai-plan-btn" title="如不想自己拖放，也可让 AI 整套按日生成">按日整套生成</button>
              </div>
            </div>
            ${ws.placeDeck.length ? `
              <div class="ws-deck-grid">
                ${ws.placeDeck.map((p, pi) => {
                  const used = placedText.includes(p.name);
                  return `
                    <div class="ws-place-card ${used ? 'is-used' : ''}" draggable="true" data-drag-place="${pi}">
                      <div class="ws-pc-top">
                        <span class="ws-pc-cat">${p.cat || '地点'}${p.duration ? ` · ${p.duration}` : ''}</span>
                        <div style="display:flex;gap:5px;align-items:center">
                          <a class="ws-ms-link" href="${buildPlaceNavUrl(card, p.mapQuery || `${card.title} ${p.name}`)}" target="_blank" rel="noopener" title="在地图查看位置">📍</a>
                          <button type="button" class="ws-del-btn" data-del-place="${pi}" title="移出篮子">×</button>
                        </div>
                      </div>
                      <strong class="ws-pc-name">${p.name}</strong>
                      <div class="ws-pc-meta">${p.area || card.title}${p.bookTip ? ` · ${p.bookTip}` : ''}</div>
                      <div class="ws-pc-days">
                        ${Array.from({ length: ws.days }, (_, di) => `<button type="button" class="ws-pc-put" data-put-place="${pi}:${di + 1}" title="放入第 ${di + 1} 天">＋D${di + 1}</button>`).join('')}
                      </div>
                    </div>`;
                }).join('')}
              </div>`
              : `<div class="ws-deck-empty">篮子还是空的——点右上角 <strong>「✦ AI 推荐真实地点卡」</strong> 拉取一批当地必去具体地点，或在下方手动添加你想去的店/地标。</div>`}
            <div class="ws-deck-add">
              <input type="text" id="ws-pl-name" maxlength="24" placeholder="手动加地点（如：清水寺 / 某某拉面店）"/>
              <input type="text" id="ws-pl-area" maxlength="20" placeholder="片区/街道（选填）"/>
              <button type="button" class="mini-btn on" id="ws-pl-add">＋ 放进篮子</button>
            </div>
          </div>`;

        const tripSummaryBar = `
          <div class="ws-trip-anchor-bar">
            <span class="ws-trip-anchor-chip">📅 ${formatCNDateWithWeekday(ws.startDate)} – ${formatCNDateWithWeekday(endDateISO)} · ${ws.days}天${Math.max(1, ws.days - 1)}晚</span>
            <span class="ws-trip-anchor-chip">✈ ${inferOriginRoute(card, ws)}</span>
            ${ws.bookings && ws.bookings.hotel ? `<span class="ws-trip-anchor-chip is-hotel">🏨 ${ws.bookings.hotel}</span>` : ''}
          </div>
          ${ws.aiSummary ? `<div style="font-size:12.5px;color:#9cf5df;margin:-4px 0 10px;padding:7px 11px;border-radius:9px;background:rgba(126,242,214,0.08);border:1px solid rgba(126,242,214,0.25)">✦ 行程总思路：${ws.aiSummary}</div>` : ''}`;
        const modeSwitchHtml = `
          <div class="ws-mode-switch" role="group" aria-label="行程模式切换">
            <button type="button" class="${!isJMode ? 'on' : ''}" data-set-pstyle="P">✦ P人 · 随性锚点</button>
            <button type="button" class="${isJMode ? 'on' : ''}" data-set-pstyle="J">◈ J人 · 精密时刻表与账单</button>
          </div>`;

        if (!isJMode) {
          tabBodyHtml = `
            ${readyBannerHtml}
            ${deckHtml}
            <div class="ws-card">
              <div class="ws-sec-head">
                <div>
                  <h3 class="serif">行程规划 · 逐日敲定（已敲定 ${lockedDaysCnt} / ${ws.days} 天）</h3>
                  <p>把上方地点卡拖入或点「＋D1」放入，满意后点「敲定本日」推进总筹备度</p>
                </div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  ${modeSwitchHtml}
                </div>
              </div>
              ${tripSummaryBar}
              <div class="ws-days-list">
                ${ws.dayItems.map((d, di) => {
                  const dayNum = d.day;
                  const isLocked = !!(ws.dayLocked[dayNum] || ws.dayLocked[String(dayNum)]);
                  const dw = wxCached && wxCached.days ? wxCached.days.find(x => x.day === dayNum) : null;
                  const dayISO = addDaysISO(ws.startDate, di);
                  return `
                  <div class="ws-day-card ${isLocked ? 'is-locked' : ''}" data-drop-day="${dayNum}">
                    <div class="ws-day-hd">
                      <strong>Day ${dayNum}</strong>
                      <span>${formatCNDateWithWeekday(dayISO)}</span>
                      <span class="ws-day-wx-pill" data-day-wx="${dayNum}">${dw ? `${dw.ico} ${dw.tMin}°~${dw.tMax}° ${dw.text}` : ''}</span>
                      <div class="ws-day-hd-acts">
                        ${!isLocked ? `<button type="button" class="ws-day-subbtn" data-day-ai="${dayNum}" title="按今天已有片区用 AI 再补几张顺路地点卡">✦ 补卡</button>` : ''}
                        ${!isLocked ? `<button type="button" class="ws-add-anc" data-add-anc="${di}">＋ 手动加</button>` : ''}
                        <button type="button" class="ws-lock-btn ${isLocked ? 'is-locked' : ''}" data-lock-day="${dayNum}">
                          ${isLocked ? '✓ 已敲定 · 修改' : '○ 敲定本日'}
                        </button>
                      </div>
                    </div>
                    ${renderDayLogisticsBar(card, ws, di)}
                    ${isLocked ? `
                      <div class="ws-locked-list">
                        ${d.anchors.length ? d.anchors.map((a, ai) => `
                          <div class="ws-locked-row">
                            <span class="ws-locked-idx">${ai + 1}</span>
                            <span class="ws-locked-txt">${String(a)}</span>
                            <a class="ws-ms-link" href="${buildPlaceNavUrl(card, `${card.title} ${a}`)}" target="_blank" rel="noopener">📍 地图</a>
                          </div>`).join('') : `<div style="font-size:12.5px;color:#9cf5df;padding:4px 2px">✓ 本日已敲定为自由漫游留白日</div>`}
                      </div>` : `
                      <div class="ws-anc-list">
                        ${d.anchors.map((a, ai) => `
                          <div class="ws-anc-item">
                            <input type="text" class="ws-anc-inp" data-anc-d="${di}" data-anc-i="${ai}" value="${String(a).replaceAll('"', '&quot;')}" placeholder="输入具体地点名或店名..."/>
                            <a class="ws-ms-link" href="${buildPlaceNavUrl(card, `${card.title} ${a}`)}" target="_blank" rel="noopener" title="地图核实">📍</a>
                            <button type="button" class="ws-del-btn" data-del-anc="${di}:${ai}">×</button>
                          </div>`).join('') || `<div class="ws-drop-hint">从上方篮子拖入地点卡，或点右上角「✦ 补卡 / ＋ 手动加」安排这一天</div>`}
                      </div>`}
                  </div>`;
                }).join('')}
              </div>
            </div>`;
        } else {
          const exps = ws.jExpenses || [];
          const spentSum = exps.reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
          const remain = totalBudget - spentSum;
          const perSpent = Math.round(spentSum / Math.max(1, ws.companions.count || 1));
          const cats = ['交通', '住宿', '餐饮', '门票', '购物'];
          tabBodyHtml = `
            ${readyBannerHtml}
            ${deckHtml}
            <div class="ws-card">
              <div class="ws-sec-head">
                <div>
                  <h3 class="serif">行程规划 · J人精密时刻表（已敲定 ${lockedDaysCnt} / ${ws.days} 天）</h3>
                  <p>已同步日期、周几与已订机酒 · 支持拖入地点卡，满意后点「敲定本日」</p>
                </div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  ${modeSwitchHtml}
                </div>
              </div>
              ${tripSummaryBar}
              <div class="ws-days-list">
                ${Array.from({ length: ws.days }, (_, di) => {
                  const dayNum = di + 1;
                  const isLocked = !!(ws.dayLocked[dayNum] || ws.dayLocked[String(dayNum)]);
                  const dayISO = addDaysISO(ws.startDate, di);
                  const dw = wxCached && wxCached.days ? wxCached.days.find(x => x.day === dayNum) : null;
                  const rows = (ws.jSchedule || []).filter(x => x.day === dayNum).sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
                  return `
                  <div class="ws-day-card ${isLocked ? 'is-locked' : ''}" data-drop-day="${dayNum}">
                    <div class="ws-day-hd">
                      <strong>Day ${dayNum}</strong>
                      <span>${formatCNDateWithWeekday(dayISO)}</span>
                      <span class="ws-day-wx-pill" data-day-wx="${dayNum}">${dw ? `${dw.ico} ${dw.tMin}°~${dw.tMax}° ${dw.text}` : ''}</span>
                      <div class="ws-day-hd-acts">
                        ${!isLocked ? `<button type="button" class="ws-day-subbtn" data-day-ai="${dayNum}">✦ 补卡</button>` : ''}
                        ${!isLocked ? `<button type="button" class="ws-add-anc" data-j-add="${dayNum}">＋ 加时段</button>` : ''}
                        <button type="button" class="ws-lock-btn ${isLocked ? 'is-locked' : ''}" data-lock-day="${dayNum}">
                          ${isLocked ? '✓ 已敲定 · 修改' : '○ 敲定本日'}
                        </button>
                      </div>
                    </div>
                    ${renderDayLogisticsBar(card, ws, di)}
                    ${isLocked ? `
                      <div class="ws-locked-list">
                        ${rows.length ? rows.map(r => `
                          <div class="ws-locked-row">
                            <span class="tut-time-tag">${r.time || '--:--'}</span>
                            <span class="ws-locked-txt"><strong>${r.title}</strong>${r.note ? ` <em style="color:#a79e8d;font-style:normal;font-size:11.5px">· ${r.note}</em>` : ''}</span>
                            <a class="ws-ms-link" href="${buildPlaceNavUrl(card, `${card.title} ${r.title}`)}" target="_blank" rel="noopener">📍 地图</a>
                          </div>`).join('') : `<div style="font-size:12.5px;color:#9cf5df;padding:4px 2px">✓ 本日已敲定为自由漫游留白日</div>`}
                      </div>` : `
                      <div class="ws-anc-list">
                        ${rows.map(r => `
                          <div class="ws-j-row">
                            <input type="time" data-j-time="${r.id}" value="${r.time || '09:00'}"/>
                            <input type="text" data-j-title="${r.id}" value="${String(r.title || '').replaceAll('"', '&quot;')}" placeholder="具体地点 / 店名"/>
                            <input type="text" class="ws-j-note" data-j-note="${r.id}" value="${String(r.note || '').replaceAll('"', '&quot;')}" placeholder="片区/交通/预约备注"/>
                            <button type="button" class="ws-del-btn" data-j-del="${r.id}">×</button>
                          </div>`).join('') || `<div class="ws-drop-hint">从上方篮子拖入地点卡，或点右上角「✦ 补卡 / ＋ 加时段」安排这一天</div>`}
                      </div>`}
                  </div>`;
                }).join('')}
              </div>
            </div>
            <div class="ws-card">
              <div class="ws-sec-head">
                <div><h3 class="serif">逐笔预算账单（实时对账）</h3><p>逐项记录已付/预计开支，自动对照团队总预算 ¥${totalBudget.toLocaleString()}</p></div>
              </div>
              <div class="ws-exp-summary">
                <div class="ws-exp-kpi"><span>已记账总额</span><strong>¥${spentSum.toLocaleString()}</strong></div>
                <div class="ws-exp-kpi ${remain < 0 ? 'is-over' : ''}"><span>${remain < 0 ? '超出预算' : '剩余预算'}</span><strong>${remain < 0 ? '-' : ''}¥${Math.abs(remain).toLocaleString()}</strong></div>
                <div class="ws-exp-kpi"><span>人均已记（${ws.companions.count}人）</span><strong>¥${perSpent.toLocaleString()}</strong></div>
              </div>
              <div class="ws-exp-list">
                ${exps.map(x => `
                  <div class="ws-exp-row">
                    <span class="ws-exp-cat">${x.cat}</span>
                    <span>${x.title}</span>
                    <span style="font-size:11.5px;color:#a79e8d">· ${x.payer || '我'}</span>
                    <span class="ws-exp-amt">¥${Number(x.amount || 0).toLocaleString()}</span>
                    <button type="button" class="ws-del-btn" data-exp-del="${x.id}">×</button>
                  </div>`).join('') || `<div style="font-size:12.5px;color:#9c927e;text-align:center;padding:8px 0">尚无记账条目，在下方添加机票、酒店或门票开销</div>`}
              </div>
              <div class="ws-exp-add">
                <select id="ws-exp-cat">${cats.map(c => `<option value="${c}">${c}</option>`).join('')}</select>
                <input type="text" id="ws-exp-title" maxlength="30" placeholder="项目名（如：往返机票 / 温泉旅馆）"/>
                <input type="number" id="ws-exp-amt" min="1" step="10" placeholder="金额 ¥"/>
                <select id="ws-exp-payer">${members.map(mb => `<option value="${mb.replaceAll('"', '')}">${mb}</option>`).join('')}</select>
                <button type="button" class="seg-pill on" id="ws-exp-add-btn">＋ 记一笔</button>
              </div>
            </div>`;
        }

        tabBodyHtml += `
          <div class="ws-card">
            <div class="ws-sec-head">
              <div><h3 class="serif">已订票务与住宿备忘</h3><p>填写后将自动同步至上方每日行程（Day 1 抵达 / 中途下榻 / 末日返程）及日历导出</p></div>
              <button type="button" class="mini-btn on" id="ws-parse-sms" style="padding:6px 12px;font-size:12px">✦ 粘贴订单短信识别</button>
            </div>
            <div class="ws-book-grid">
              <label class="pl-field"><span>航班 / 高铁车次</span><input type="text" id="ws-bk-trans" value="${(ws.bookings.transport || '').replaceAll('"', '&quot;')}" placeholder="如：MU523 09:20 浦东T1 → 关西"/></label>
              <label class="pl-field"><span>核心住宿 / 民宿</span><input type="text" id="ws-bk-hotel" value="${(ws.bookings.hotel || '').replaceAll('"', '&quot;')}" placeholder="如：京都祇园某町屋（已付可退）"/></label>
            </div>
          </div>`;
      }

      ov.innerHTML = `
        <header class="ws-topbar">
          <button class="craft-btn back-btn" id="ws-close">← 返回</button>
          <div class="ws-top-title">
            <h2 class="serif">浇筑筹备 · ${card.title}</h2>
            <span>${TIER_META[card.tier].short} · ${'✦'.repeat(card.stars)} · ${countdownTxt}</span>
          </div>
          <div class="ws-top-actions">
            <button type="button" class="seg-pill on" id="ws-top-ontrip" title="打开单手「旅途中今日随行卡」：打卡、直达导航、随手拍直通归档">📍 今日随行</button>
            <button type="button" class="seg-pill" id="ws-top-poster">✦ 邀约海报</button>
            ${isInActive ? `<button type="button" class="craft-btn craft-gold ws-lit-btn" id="ws-lit-now">${iconSpan('awaken')}<span>归来点亮</span></button>` : ''}
          </div>
        </header>
        <div class="ws-body">
          <aside class="ws-left-col">
            <div class="ws-card-stage">
              ${renderFullCardHTML(card, { domId: `ws_${card.id}`, state: isInActive ? 'cast' : 'preview', activeMonth: info.month })}
            </div>
            <div class="ws-forge-box">
              <div class="ws-forge-top">
                <span class="serif" style="color:#ffe49c;font-weight:700">铸造筹备度</span>
                <strong style="color:#8ef5dc;font-size:18px">${pct}%</strong>
              </div>
              <div class="ws-forge-track"><div class="ws-forge-fill" style="width:${pct}%"></div></div>
              <div class="ws-forge-meta">
                <span>日程已敲定 ${lockedDaysCnt}/${ws.days}天 · 清单 ${doneCnt}/${ms.length}项</span>
                <span>${nextMs ? `下一步：${nextMs.title}` : '✦ 日程与清单全部就绪，随时启程！'}</span>
              </div>
            </div>
            ${!isInActive ? `<button type="button" class="craft-btn craft-gold" id="ws-lock-card" style="width:100%">✦ 选定此卡加入在途浇筑</button>` : ''}
          </aside>
          <section class="ws-right-col">
            <nav class="ws-tabs">
              <button type="button" class="pool-tab ${activeTab === 'route' ? 'on' : ''}" data-ws-tab="route">◈ 行程规划 (${lockedDaysCnt}/${ws.days}天)</button>
              <button type="button" class="pool-tab ${activeTab === 'timeline' ? 'on' : ''}" data-ws-tab="timeline">✦ 筹备清单 (${doneCnt}/${ms.length})</button>
              <button type="button" class="pool-tab ${activeTab === 'leave' ? 'on' : ''}" data-ws-tab="leave">✈ 拼假与同行 (${ws.companions.count}人)</button>
            </nav>
            <div class="ws-tab-panel">${tabBodyHtml}</div>
          </section>
        </div>`;

      bind3DCards(ov);
      const closeAll = () => { persist(); ov.remove(); if (onChanged) onChanged(); };
      ov._onEscClose = closeAll;
      ov.querySelector('#ws-close').onclick = closeAll;
      const otTop = ov.querySelector('#ws-top-ontrip');
      if (otTop) otTop.onclick = () => {
        persist();
        if (typeof OnTripToday !== 'undefined') {
          OnTripToday.open(card, () => { render(); if (onChanged) onChanged(); });
        }
      };
      ov.querySelector('#ws-top-poster').onclick = () => { persist(); openInvitePosterModal(card, ws); };
      const litBtn = ov.querySelector('#ws-lit-now');
      if (litBtn && activeSlot) {
        litBtn.onclick = () => {
          persist(); ov.remove();
          openLightUpModal({
            uid: activeSlot.uid, card, isBackfill: false,
            onDone: res => { if (onChanged) onChanged(); showAwakenCeremony(card, res, false); }
          });
        };
      }
      const lockBtn = ov.querySelector('#ws-lock-card');
      if (lockBtn) {
        lockBtn.onclick = () => {
          const r = AtlasEngine.lockCard(card.id);
          if (!r.ok) return showToast(r.msg);
          AtlasEngine.updateSlotWorkspace(card.id, ws);
          showToast(`【${card.title}】已加入在途浇筑并同步筹备方案`);
          ov.remove();
          open(card, onChanged);
        };
      }
      ov.querySelectorAll('[data-ws-tab]').forEach(b => {
        b.onclick = () => { activeTab = b.dataset.wsTab; render(); };
      });

      // Tab 1 bindings
      const readyBtn = ov.querySelector('#ws-ready-btn');
      if (readyBtn) readyBtn.onclick = openReadyDepartPrompt;
      const icsBtn = ov.querySelector('#ws-ics-btn');
      if (icsBtn) icsBtn.onclick = () => { persist(); exportTripICS(card, ws); };
      ov.querySelectorAll('[data-ms-toggle]').forEach(cb => {
        cb.onchange = () => {
          const prevReady = allDone;
          ws.milestones[Number(cb.dataset.msToggle)].done = cb.checked;
          const nowAllReady = ws.milestones.length > 0 && ws.milestones.every(m => m.done) && lockedDaysCnt === ws.days;
          if (nowAllReady && !prevReady) showReadyBanner = true;
          else if (!nowAllReady) { showReadyBanner = false; ws.readyToDepart = false; }
          persist();
          render();
        };
      });
      ov.querySelectorAll('[data-ms-owner]').forEach(sel => {
        sel.onchange = () => { ws.milestones[Number(sel.dataset.msOwner)].owner = sel.value; persist(); };
      });
      ov.querySelectorAll('[data-ms-del]').forEach(btn => {
        btn.onclick = () => { ws.milestones.splice(Number(btn.dataset.msDel), 1); persist(); render(); };
      });
      const addMs = ov.querySelector('#ws-add-ms');
      if (addMs) addMs.onclick = () => {
        const txt = (ov.querySelector('#ws-new-txt').value || '').trim();
        const off = Math.max(0, Number(ov.querySelector('#ws-new-off').value) || 0);
        if (!txt) return showToast('请输入待办内容');
        ws.milestones.push({ id: 'ms_' + Date.now().toString(36), offsetDays: off, title: txt, owner: members[0] || '我', done: false });
        ws.milestones.sort((a, b) => b.offsetDays - a.offsetDays);
        persist(); render();
      };

      // Tab 2 bindings
      ov.querySelectorAll('[data-pick-win]').forEach(btn => {
        btn.onclick = () => { ws.startDate = btn.dataset.pickWin; persist(); render(); };
      });
      const dtIn = ov.querySelector('#ws-date');
      if (dtIn) dtIn.onchange = () => { if (dtIn.value) { ws.startDate = dtIn.value; persist(); render(); } };
      const dm = ov.querySelector('#ws-dm'), dp = ov.querySelector('#ws-dp');
      if (dm) dm.onclick = () => { ws.days = Math.max(1, ws.days - 1); ws.dayItems = ensureDayItems(card, ws); persist(); render(); };
      if (dp) dp.onclick = () => { ws.days = Math.min(21, ws.days + 1); ws.dayItems = ensureDayItems(card, ws); persist(); render(); };
      const posterBtn = ov.querySelector('#ws-poster-btn');
      if (posterBtn) posterBtn.onclick = () => { persist(); openInvitePosterModal(card, ws); };
      ov.querySelectorAll('[data-comp-mode]').forEach(btn => {
        btn.onclick = () => {
          ws.companions.mode = btn.dataset.compMode;
          if (ws.companions.mode === '独行') ws.companions.count = 1;
          else if (ws.companions.mode === '双人' && ws.companions.count < 2) ws.companions.count = 2;
          persist(); render();
        };
      });
      const cm = ov.querySelector('#ws-cm'), cp = ov.querySelector('#ws-cp');
      if (cm) cm.onclick = () => { ws.companions.count = Math.max(1, (ws.companions.count || 1) - 1); persist(); render(); };
      if (cp) cp.onclick = () => { ws.companions.count = Math.min(12, (ws.companions.count || 1) + 1); persist(); render(); };
      const memIn = ov.querySelector('#ws-members');
      if (memIn) memIn.onchange = () => {
        const arr = memIn.value.split(/[、,，\s]+/).map(s => s.trim()).filter(Boolean);
        ws.companions.members = arr.length ? arr.slice(0, 8) : ['我'];
        persist();
      };
      const budIn = ov.querySelector('#ws-budget');
      if (budIn) budIn.onchange = () => { ws.companions.budgetPerPerson = Math.max(100, Number(budIn.value) || card.budgetCNY); persist(); render(); };

      // Tab 3 bindings (必去地点卡片篮子 + 拖拽/放入 + 逐日敲定 + P/J双模式 + AI每日候选)
      const mergePlaces = (newPlaces, targetDay) => {
        ws.placeDeck = ws.placeDeck || [];
        const existingNames = new Set(ws.placeDeck.map(x => x.name));
        newPlaces.forEach(p => {
          if (!existingNames.has(p.name)) {
            ws.placeDeck.push(p);
            existingNames.add(p.name);
          }
          if (targetDay) addPlaceToDay(ws, p, targetDay);
        });
        persist();
        render();
        showToast(targetDay ? `已将 ${newPlaces.length} 个地点加入篮子并排入 Day ${targetDay}` : `已装入 ${newPlaces.length} 张真实地点卡到篮子`);
      };

      const deckAiBtn = ov.querySelector('#ws-deck-ai-btn');
      if (deckAiBtn) deckAiBtn.onclick = () => {
        if (typeof AIPlanner !== 'undefined' && AIPlanner.openPlaceDeckModal) {
          AIPlanner.openPlaceDeckModal({ card, ws, onAddPlaces: mergePlaces });
        }
      };
      const aiPlanBtn = ov.querySelector('#ws-ai-plan-btn');
      if (aiPlanBtn) aiPlanBtn.onclick = () => {
        if (typeof AIPlanner !== 'undefined') {
          AIPlanner.openModal({ card, ws, weather: wxCached, onApply: () => { persist(); render(); } });
        }
      };
      const plAddBtn = ov.querySelector('#ws-pl-add');
      if (plAddBtn) plAddBtn.onclick = () => {
        const nm = (ov.querySelector('#ws-pl-name').value || '').trim();
        const ar = (ov.querySelector('#ws-pl-area').value || '').trim();
        if (!nm) return showToast('请输入具体地点名称');
        ws.placeDeck.push({ id: 'pl_' + Date.now().toString(36), name: nm, area: ar, mapQuery: `${card.title} ${nm}`, cat: '自选', duration: '', bookTip: '' });
        persist(); render();
      };
      ov.querySelectorAll('[data-del-place]').forEach(b => {
        b.onclick = () => { ws.placeDeck.splice(Number(b.dataset.delPlace), 1); persist(); render(); };
      });
      ov.querySelectorAll('[data-put-place]').forEach(b => {
        b.onclick = () => {
          const [pi, dayNum] = b.dataset.putPlace.split(':').map(Number);
          const p = ws.placeDeck[pi];
          if (!p) return;
          addPlaceToDay(ws, p, dayNum);
          persist(); render();
          showToast(`已将「${p.name}」放入 Day ${dayNum}`);
        };
      });
      // 桌面端 HTML5 拖拽：从地点篮子直接拖进任意 Day 卡片
      ov.querySelectorAll('[data-drag-place]').forEach(el => {
        el.ondragstart = e => {
          e.dataTransfer.setData('text/plain', el.dataset.dragPlace);
          el.classList.add('is-dragging');
        };
        el.ondragend = () => el.classList.remove('is-dragging');
      });
      ov.querySelectorAll('[data-drop-day]').forEach(dayEl => {
        dayEl.ondragover = e => { e.preventDefault(); dayEl.classList.add('is-drop-over'); };
        dayEl.ondragleave = () => dayEl.classList.remove('is-drop-over');
        dayEl.ondrop = e => {
          e.preventDefault();
          dayEl.classList.remove('is-drop-over');
          const pi = Number(e.dataTransfer.getData('text/plain'));
          const p = ws.placeDeck[pi];
          const dayNum = Number(dayEl.dataset.dropDay);
          if (!p || !dayNum) return;
          addPlaceToDay(ws, p, dayNum);
          persist(); render();
          showToast(`已拖入 Day ${dayNum}：${p.name}`);
        };
      });
      // 逐日「按本日片区补卡」
      ov.querySelectorAll('[data-day-ai]').forEach(b => {
        b.onclick = () => {
          const dayNum = Number(b.dataset.dayAi);
          const dObj = ws.dayItems[dayNum - 1];
          const hint = (dObj && dObj.anchors && dObj.anchors.length)
            ? dObj.anchors.slice(0, 2).join(' / ')
            : ((ws.bookings && ws.bookings.hotel) || '');
          if (typeof AIPlanner !== 'undefined' && AIPlanner.openPlaceDeckModal) {
            AIPlanner.openPlaceDeckModal({ card, ws, focusArea: hint, targetDay: dayNum, onAddPlaces: mergePlaces });
          }
        };
      });
      // 逐日「敲定本日 / 修改」联动总完成度
      ov.querySelectorAll('[data-lock-day]').forEach(b => {
        b.onclick = () => {
          const dayNum = Number(b.dataset.lockDay);
          const prevLocked = !!(ws.dayLocked[dayNum] || ws.dayLocked[String(dayNum)]);
          ws.dayLocked[dayNum] = !prevLocked;
          let newLockedCnt = 0;
          for (let d = 1; d <= ws.days; d++) if (ws.dayLocked[d] || ws.dayLocked[String(d)]) newLockedCnt++;
          const nowAllReady = ws.milestones.length > 0 && ws.milestones.every(m => m.done) && newLockedCnt === ws.days;
          if (nowAllReady) showReadyBanner = true;
          else { showReadyBanner = false; ws.readyToDepart = false; }
          persist(); render();
          showToast(!prevLocked ? `✓ Day ${dayNum} 已敲定（总筹备度已同步提升）` : `Day ${dayNum} 已解锁，可继续修改`);
        };
      });
      ov.querySelectorAll('[data-set-pstyle]').forEach(btn => {
        btn.onclick = () => {
          const ps = btn.dataset.setPstyle;
          AtlasEngine.updateProfile({ planStyle: ps });
          if (ps === 'J') ensureJSchedule(ws);
          persist();
          if (typeof showToast === 'function') showToast(ps === 'J' ? '已切换为 J人精密时刻表与逐笔账单' : '已切换为 P人随性轻锚点模式');
          render();
        };
      });
      const resetDays = ov.querySelector('#ws-reset-days');
      if (resetDays) resetDays.onclick = () => { ws.dayItems = null; ws.dayItems = ensureDayItems(card, ws); persist(); render(); };
      const jSync = ov.querySelector('#ws-j-sync');
      if (jSync) jSync.onclick = () => { ws.jSchedule = null; ensureJSchedule(ws); persist(); render(); };
      ov.querySelectorAll('[data-j-add]').forEach(btn => {
        btn.onclick = () => {
          ensureJSchedule(ws);
          ws.jSchedule.push({
            id: 'js_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
            day: Number(btn.dataset.jAdd),
            time: '12:00',
            title: '',
            note: ''
          });
          persist(); render();
        };
      });
      ov.querySelectorAll('[data-j-time]').forEach(inp => {
        inp.onchange = () => {
          const item = (ws.jSchedule || []).find(x => x.id === inp.dataset.jTime);
          if (item) { item.time = inp.value; persist(); render(); }
        };
      });
      ov.querySelectorAll('[data-j-title]').forEach(inp => {
        inp.onchange = () => {
          const item = (ws.jSchedule || []).find(x => x.id === inp.dataset.jTitle);
          if (item) { item.title = inp.value.trim(); persist(); }
        };
      });
      ov.querySelectorAll('[data-j-note]').forEach(inp => {
        inp.onchange = () => {
          const item = (ws.jSchedule || []).find(x => x.id === inp.dataset.jNote);
          if (item) { item.note = inp.value.trim(); persist(); }
        };
      });
      ov.querySelectorAll('[data-j-del]').forEach(btn => {
        btn.onclick = () => {
          ws.jSchedule = (ws.jSchedule || []).filter(x => x.id !== btn.dataset.jDel);
          persist(); render();
        };
      });
      const expAdd = ov.querySelector('#ws-exp-add-btn');
      if (expAdd) expAdd.onclick = () => {
        const title = (ov.querySelector('#ws-exp-title').value || '').trim();
        const amount = Number(ov.querySelector('#ws-exp-amt').value) || 0;
        if (!title || amount <= 0) return showToast('请填写项目名称和有效金额');
        ws.jExpenses = ws.jExpenses || [];
        ws.jExpenses.push({
          id: 'ex_' + Date.now().toString(36),
          cat: ov.querySelector('#ws-exp-cat').value,
          title,
          amount,
          payer: ov.querySelector('#ws-exp-payer').value || members[0] || '我'
        });
        persist(); render();
      };
      ov.querySelectorAll('[data-exp-del]').forEach(btn => {
        btn.onclick = () => {
          ws.jExpenses = (ws.jExpenses || []).filter(x => x.id !== btn.dataset.expDel);
          persist(); render();
        };
      });
      ov.querySelectorAll('.ws-anc-inp').forEach(inp => {
        inp.onchange = () => {
          ws.dayItems[Number(inp.dataset.ancD)].anchors[Number(inp.dataset.ancI)] = inp.value.trim();
          persist();
        };
      });
      ov.querySelectorAll('[data-add-anc]').forEach(btn => {
        btn.onclick = () => {
          const di = Number(btn.dataset.addAnc);
          if (ws.dayItems[di].anchors.length >= 8) return showToast('单日最多添加 8 个具体地点');
          ws.dayItems[di].anchors.push('');
          persist(); render();
          const inputs = ov.querySelectorAll(`[data-anc-d="${di}"]`);
          if (inputs.length) inputs[inputs.length - 1].focus();
        };
      });
      ov.querySelectorAll('[data-del-anc]').forEach(btn => {
        btn.onclick = () => {
          const [di, ai] = btn.dataset.delAnc.split(':').map(Number);
          ws.dayItems[di].anchors.splice(ai, 1);
          persist(); render();
        };
      });
      const smsBtn = ov.querySelector('#ws-parse-sms');
      if (smsBtn) smsBtn.onclick = () => {
        if (typeof AIPlanner !== 'undefined' && AIPlanner.openBookingParserModal) {
          AIPlanner.openBookingParserModal({
            card, ws,
            onApplied: () => {
              ws.dayItems = ensureDayItems(card, ws);
              persist();
              render();
            }
          });
        }
      };
      const bkT = ov.querySelector('#ws-bk-trans'), bkH = ov.querySelector('#ws-bk-hotel');
      if (bkT) bkT.onchange = () => { ws.bookings.transport = bkT.value.trim(); persist(); render(); };
      if (bkH) bkH.onchange = () => { ws.bookings.hotel = bkH.value.trim(); persist(); render(); };

      // 保持滚动位置，避免点击敲定本日、放入地点卡或勾选待办时跳回顶部
      if (prevScrollTop > 0) ov.scrollTop = prevScrollTop;

      // 异步拉取 Open-Meteo 实时预报 / 去年同期实测气象并原地无刷新回填
      if (!wxCached && ws.startDate) {
        const reqDate = ws.startDate, reqDays = ws.days;
        fetchTripWeather(card, reqDate, reqDays).then(wx => {
          if (!document.body.contains(ov) || ws.startDate !== reqDate || ws.days !== reqDays) return;
          const badgeEl = ov.querySelector('#ws-wx-badge');
          const bodyEl = ov.querySelector('#ws-wx-body');
          if (wx) {
            if (badgeEl) badgeEl.textContent = wx.badge;
            if (bodyEl) bodyEl.innerHTML = renderWeatherStripHTML(wx, cli, info.month, card);
            ov.querySelectorAll('[data-day-wx]').forEach(sp => {
              const dw = wx.days.find(x => x.day === Number(sp.dataset.dayWx));
              if (dw) sp.textContent = `${dw.ico} ${dw.tMin}°~${dw.tMax}° ${dw.text}`;
            });
          } else if (badgeEl) {
            badgeEl.textContent = '当前离线或接口超时，已自动展示季节常年气候参考';
          }
        });
      }
    }

    render();
  }

  return { open, findBestLeaveWindows, exportTripICS, openInvitePosterModal };
})();

/* 全站统一接管旧 openAppPlanner 入口，直接进入独立全屏浇筑工作台 */
window.openAppPlanner = function (card, onSaved = null) {
  CastWorkspace.open(card, onSaved);
};
