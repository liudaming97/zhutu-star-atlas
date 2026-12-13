/* 《铸途星图》浇筑独立筹备工作台（P人轻版先行 · 预留J人双模式）
   核心：智能拼假推荐 / 分品阶倒数时间轴与铸造进度 / 同行人分摊 / 轻锚点路线 / .ics 系统日历 / 微信邀约海报 */
const CastWorkspace = (() => {
  const escHtml = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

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
    const origin = (AtlasEngine.getProfileStats().profile.originCity) || '上海';
    const dep = ws.departTime ? `（${ws.departTime} 出发）` : '';
    return `${origin}出发 → ${card.title}${dep}`;
  }

  function renderDayLogisticsBar(card, ws, di) {
    const dayNum = di + 1;
    const isFirst = di === 0;
    const isLast = di === (ws.days - 1);
    const transTxt = (ws.bookings && ws.bookings.transport) ? ws.bookings.transport : '';
    const mainHotel = (ws.bookings && ws.bookings.hotel) ? ws.bookings.hotel : '';
    const dayHotels = (ws.dayHotels && typeof ws.dayHotels === 'object') ? ws.dayHotels : {};
    const dayStayTips = (ws.dayStayTips && typeof ws.dayStayTips === 'object') ? ws.dayStayTips : {};
    const customHotel = String(dayHotels[dayNum] || dayHotels[String(dayNum)] || '').trim();
    const prevCustom = di > 0 ? String(dayHotels[dayNum - 1] || dayHotels[String(dayNum - 1)] || '').trim() : '';
    const stayTip = String(dayStayTips[dayNum] || dayStayTips[String(dayNum)] || '').trim();
    const tonightHotel = customHotel || mainHotel;
    const checkoutHotel = prevCustom || mainHotel;
    const day1Flow = (ws.tripPrefs && ws.tripPrefs.day1Flow) || '';
    const chips = [];
    if (isFirst) {
      chips.push(`<span class="ws-trip-anchor-chip">✈ 启程：${inferOriginRoute(card, ws)}</span>`);
      if (tonightHotel) chips.push(`<span class="ws-trip-anchor-chip is-hotel">🏨 入住：${tonightHotel}</span>`);
      else if (stayTip) chips.push(`<span class="ws-trip-anchor-chip is-hotel">🏨 建议宿：${stayTip}</span>`);
      chips.push(`<span class="ws-d1-flow-grp" title="选择首日落地后先去酒店还是直接游玩"><button type="button" class="ws-d1-flow-btn ${day1Flow === 'hotel_first' ? 'on' : ''}" data-day1-flow="hotel_first">🏨 先放行李</button><button type="button" class="ws-d1-flow-btn ${day1Flow === 'play_first' ? 'on' : ''}" data-day1-flow="play_first">🗺 直接开玩</button></span>`);
    } else if (isLast) {
      if (checkoutHotel) chips.push(`<span class="ws-trip-anchor-chip is-hotel">🏨 出发：${checkoutHotel}</span>`);
      chips.push(`<span class="ws-trip-anchor-chip">✈ 返程：${transTxt ? `前往枢纽（${transTxt.slice(0, 18)}）` : `${card.title} → 返程`}</span>`);
    } else {
      if (customHotel) chips.push(`<span class="ws-trip-anchor-chip is-hotel">🏨 当晚换宿：${customHotel}</span>`);
      else if (stayTip) chips.push(`<span class="ws-trip-anchor-chip is-hotel">🏨 建议宿：${stayTip}</span>`);
      else if (mainHotel) chips.push(`<span class="ws-trip-anchor-chip is-hotel">🏨 当晚下榻：${mainHotel}</span>`);
    }
    return chips.length ? `<div class="ws-trip-anchor-bar" style="margin:0 0 8px">${chips.join('')}</div>` : '';
  }

  function compressVoucherImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('解析图片失败'));
        img.onload = () => {
          const maxSide = 1080;
          let w = img.width, h = img.height;
          if (w > maxSide || h > maxSide) {
            const sc = maxSide / Math.max(w, h);
            w = Math.round(w * sc); h = Math.round(h * sc);
          }
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', 0.72));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function openVoucherModal(item, onUpdate) {
    const old = document.getElementById('ws-voucher-overlay');
    if (old) old.remove();
    const pop = document.createElement('div');
    pop.id = 'ws-voucher-overlay';
    pop.className = 'planner-overlay';
    pop.style.zIndex = '390';
    let imgData = item.voucherImg || '';
    const renderPop = () => {
      pop.innerHTML = `
        <div class="drawer-panel" style="max-width:480px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <h3 class="serif" style="color:#ffe49c;margin:0">📎 预订凭证 · ${escHtml(item.title).slice(0, 22)}</h3>
            <button type="button" class="pl-close" id="vc-x">×</button>
          </div>
          <p style="font-size:12px;color:#b8ae9a;margin:6px 0 10px">截图压缩保存在本机离线缓存，机场或前台无网也能秒开出示。</p>
          ${imgData ? `
            <div class="ws-vc-preview">
              <img src="${imgData}" alt="预订凭证"/>
            </div>` : `<div class="ws-vc-empty">暂未上传凭证截图，可点下方选择相册截图或只填确认号</div>`}
          <label class="pl-field" style="margin-top:10px">
            <span>订单号 / 确认码 / 联系人备注（选填）</span>
            <input type="text" id="vc-note" maxlength="80" value="${escHtml(item.voucherNote || '')}" placeholder="如：订单号 892013 / 向导李师傅 138xxxx"/>
          </label>
          <input type="file" id="vc-file" accept="image/*" hidden/>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
            <button type="button" class="ws-btn-secondary" id="vc-pick" style="flex:1">${imgData ? '📷 更换凭证图' : '📷 上传凭证截图'}</button>
            ${imgData ? `<button type="button" class="ws-btn-ghost" id="vc-clear">清空图片</button>` : ''}
            <button type="button" class="ws-btn-primary" id="vc-save" style="flex:1">✓ 保存凭证</button>
          </div>
        </div>`;
      pop.querySelector('#vc-x').onclick = () => pop.remove();
      const fIn = pop.querySelector('#vc-file');
      pop.querySelector('#vc-pick').onclick = () => fIn && fIn.click();
      if (fIn) fIn.onchange = async () => {
        const f = fIn.files && fIn.files[0];
        if (!f) return;
        try {
          imgData = await compressVoucherImage(f);
          renderPop();
        } catch (err) {
          showToast(err.message || '图片处理失败');
        }
      };
      const clr = pop.querySelector('#vc-clear');
      if (clr) clr.onclick = () => { imgData = ''; renderPop(); };
      pop.querySelector('#vc-save').onclick = () => {
        const note = (pop.querySelector('#vc-note').value || '').trim();
        item.voucherImg = imgData;
        item.voucherNote = note;
        if (imgData || note) item.done = true;
        pop.remove();
        if (onUpdate) onUpdate();
      };
    };
    pop.onclick = e => { if (e.target === pop) pop.remove(); };
    renderPop();
    document.body.appendChild(pop);
  }

  function renderDayHotelInput(card, ws, dayNum) {
    if (dayNum >= ws.days) return '';
    const dayHotels = (ws.dayHotels && typeof ws.dayHotels === 'object') ? ws.dayHotels : {};
    const dayStayTips = (ws.dayStayTips && typeof ws.dayStayTips === 'object') ? ws.dayStayTips : {};
    const val = String(dayHotels[dayNum] || dayHotels[String(dayNum)] || '').trim();
    const tip = String(dayStayTips[dayNum] || dayStayTips[String(dayNum)] || '').trim();
    const hMode = (ws.tripPrefs && ws.tripPrefs.hotelMode) || '';
    const isCompound = /[、与和]/.test(card.title || '');
    if (hMode === 'single' && !val && !tip) return '';
    if (!val && !tip && !isCompound && hMode !== 'flex' && hMode !== 'loop') return '';
    return `
      <div class="ws-day-hotel-row">
        <span>🏨 当晚住宿</span>
        <input type="text" data-day-hotel="${dayNum}" value="${val.replaceAll('"', '&quot;')}"
          placeholder="${tip ? `建议住「${tip}」（留空沿用主住宿）` : '跨城换宿可单独填当地酒店（留空沿用主住宿）'}"/>
      </div>`;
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

  /* 1. 扫描未来出发窗口，自动推荐 Top 3 拼假方案（短假优先近期周末/就近窗口，长假兼顾高请休比与季节炫彩） */
  function findBestLeaveWindows(card, days) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const isShort = days <= 3;
    const isMid = days >= 4 && days <= 5;
    start.setDate(start.getDate() + (isShort ? 2 : 5));
    const horizon = isShort ? 75 : (isMid ? 120 : 180);
    const minGap = isShort ? 6 : (isMid ? 12 : 16);
    const candidates = [];
    for (let i = 0; i < horizon; i++) {
      const cur = new Date(start);
      cur.setDate(start.getDate() + i);
      const iso = fmtISO(cur);
      const info = calcLeaveRange(iso, days);
      const hitRune = AtlasEngine.getActiveRuneForMonth(card, info.month);
      const ratio = days / (info.leaveCount + 0.65);
      // 近期优先衰减：短途行程重近期，不把周末游挤到明年；中长途适度偏好较近窗口
      const nearDecay = isShort ? (i * 0.42) : (isMid ? (i * 0.16) : (i * 0.08));
      const nearBonus = isShort && i <= 21 ? 18 : (isShort && i <= 42 ? 8 : (!isShort && i <= 45 ? 6 : 0));
      let score = ratio * 18 + info.holHits * (isShort ? 5 : 10) - info.leaveCount * (isShort ? 9.5 : 4.5) + nearBonus - nearDecay;
      if (hitRune) score += (isShort ? 12 : 24);
      if (info.leaveCount === 0) score += (isShort ? 28 : 22);
      if (i < 10 && (card.tier === 'gold' || card.tier === 'silver' || card.tier === 'diamond')) score -= 18;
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
    // 短途行程第 1 位强保底为未来 32 天内最省假的近期窗口，避免一打开就推到几个月后
    if (isShort) {
      const nearBest = candidates.find(c => c.offset <= 32);
      if (nearBest) {
        nearBest.fare = estimateWindowFare(card, nearBest);
        picked.push(nearBest);
      }
    }
    for (const c of candidates) {
      if (picked.every(p => Math.abs(p.offset - c.offset) >= minGap)) {
        c.fare = estimateWindowFare(card, c);
        picked.push(c);
        if (picked.length >= 3) break;
      }
    }
    return picked;
  }

  /* 2. 一键生成并导出 RFC 5545 .ics 系统日历提醒文件（按天独立日程 + 极简可复制导航地名 + 跨端零 \n 乱码） */
  function exportTripICS(card, ws) {
    if (!ws.startDate) {
      if (typeof showToast === 'function') showToast('请先在「拼假与同行」中设定出发日期');
      return;
    }
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
    const isAndroid = /Android|HarmonyOS|OpenHarmony/i.test(ua);
    const ymd = iso => iso.replaceAll('-', '');
    const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const isJ = (AtlasEngine.getProfileStats().profile.planStyle || 'P') === 'J';
    const isOverseas = card.regionId !== 'china';
    const RM = (typeof RouteMap !== 'undefined') ? RouteMap : null;
    const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
    const geoCache = (ws && ws.geoCache) || {};

    const cleanName = raw => (RM && RM.cleanPlaceName) ? (RM.cleanPlaceName(raw) || String(raw || '').trim()) : String(raw || '').trim();
    const resolveCopyName = raw => {
      const cl = cleanName(raw);
      const ent = (RM && RM.getNavEntry) ? RM.getNavEntry(ws, raw) : null;
      const dm = deck.find(p => p && (p.name === cl || cleanName(p.name) === cl || String(raw || '').includes(p.name))) || null;
      const gc = geoCache[cl] || geoCache[String(raw || '').trim()] || null;
      const locNm = String((ent && ent.entryLocalName) || (gc && gc.localName) || (dm && dm.localName) || '').trim();
      const entQ = ent && String(ent.entryQuery || '').trim();
      const navCopy = isOverseas
        ? (locNm || entQ || (dm && dm.mapQuery) || cl)
        : (entQ ? (entQ.includes(card.title) ? entQ : `${card.title} ${entQ}`) : (cl.includes(card.title) ? cl : `${card.title} ${cl}`));
      return { cl, navCopy };
    };

    const joinDescLines = arr => {
      const cleanArr = arr.filter(Boolean);
      // 部分国产安卓系统日历（如 ColorOS）解析 .ics 时不反转义 \n 会直接印出字面 \n；安卓用清爽视觉分隔防乱码，iOS/桌面端用标准 \n 真换行
      return isAndroid ? cleanArr.join('   ｜   ') : cleanArr.join('\n');
    };

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Zhutu Star Atlas//Trip Workspace//ZH',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];
    const pushEvent = ({ uid, dtStart, dtEnd, summary, location, descLines, alarmTrigger, alarmText }) => {
      const plain = joinDescLines(descLines);
      lines.push(
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${stamp}`,
        dtStart,
        dtEnd,
        `SUMMARY:${esc(summary)}`,
        location ? `LOCATION:${esc(location)}` : '',
        `DESCRIPTION:${esc(plain)}`,
        ...(alarmTrigger ? [
          'BEGIN:VALARM',
          `TRIGGER:${alarmTrigger}`,
          'ACTION:DISPLAY',
          `DESCRIPTION:${esc(alarmText || summary)}`,
          'END:VALARM'
        ] : []),
        'END:VEVENT'
      );
    };

    const totalDays = Math.max(1, Number(ws.days) || 1);
    const mainHotel = String((ws.bookings && ws.bookings.hotel) || '').trim();
    const mainTrans = String((ws.bookings && ws.bookings.transport) || '').trim();
    const mainHotelCopy = mainHotel ? resolveCopyName(mainHotel).navCopy : '';

    // 1. 启程精准闹钟待办（若填写了出发时刻）
    if (ws.departTime && /^\d{2}:\d{2}$/.test(ws.departTime)) {
      const hm = ws.departTime.replace(':', '') + '00';
      const [hh, mm] = ws.departTime.split(':').map(Number);
      const endHM = `${String(Math.min(23, hh + 1)).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
      pushEvent({
        uid: `depart-${card.id}-${ymd(ws.startDate)}-${hm}@zhutu-atlas`,
        dtStart: `DTSTART:${ymd(ws.startDate)}T${hm}`,
        dtEnd: `DTEND:${ymd(ws.startDate)}T${endHM}`,
        summary: `✈ 启程：前往【${card.title}】（${totalDays}天）`,
        location: mainTrans || card.gateway || card.title,
        descLines: [
          mainTrans ? `大交通：${mainTrans}` : '',
          mainHotelCopy ? `住宿：${mainHotelCopy}` : ''
        ],
        alarmTrigger: '-PT2H',
        alarmText: `距出发前往【${card.title}】还有 2 小时，请带好证件与行李！`
      });
    }

    // 2. 按天生成独立每日日程事件：备注极简清爽，仅保留用于复制的导航地名与住宿名
    for (let d = 1; d <= totalDays; d++) {
      const dayISO = addDaysISO(ws.startDate, d - 1);
      const dayHotel = String((ws.dayHotels && (ws.dayHotels[d] || ws.dayHotels[String(d)])) || mainHotel || '').trim();
      const dayHotelCopy = dayHotel ? resolveCopyName(dayHotel).navCopy : '';
      let rawStops = [];
      if (isJ) {
        rawStops = (ws.jSchedule || [])
          .filter(x => Number(x.day) === d && String(x.title || '').trim())
          .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))
          .map(r => ({ text: r.title, time: r.time || '' }));
      } else {
        const dObj = (ws.dayItems || []).find(x => Number(x.day) === d) || (ws.dayItems && ws.dayItems[d - 1]);
        rawStops = ((dObj && Array.isArray(dObj.anchors)) ? dObj.anchors : [])
          .filter(a => String(a || '').trim())
          .map(a => ({ text: String(a).trim(), time: '' }));
      }

      const stopItems = rawStops.map(s => ({ ...s, ...resolveCopyName(s.text) }));
      const briefRoute = stopItems.length
        ? stopItems.map(s => s.cl).slice(0, 4).join(' → ')
        : '自由休整';
      const firstLoc = stopItems.length
        ? stopItems[0].navCopy
        : (dayHotelCopy || card.localName || card.title);

      const dayLines = [];
      if (!stopItems.length) {
        dayLines.push('自由休整');
      } else {
        stopItems.forEach((s, idx) => {
          const prefix = s.time ? `${idx + 1}. ${s.time} ` : `${idx + 1}. `;
          dayLines.push(`${prefix}${s.navCopy}`);
        });
      }
      if (dayHotelCopy && d < totalDays) {
        dayLines.push(`住宿：${dayHotelCopy}`);
      }

      pushEvent({
        uid: `trip-${card.id}-d${d}-${ymd(dayISO)}@zhutu-atlas`,
        dtStart: `DTSTART:${ymd(dayISO)}T090000`,
        dtEnd: `DTEND:${ymd(dayISO)}T210000`,
        summary: `✦ D${d} ${card.title}：${briefRoute}`,
        location: firstLoc,
        descLines: dayLines,
        alarmTrigger: d === 1 ? '-P1D' : '-PT30M',
        alarmText: d === 1 ? `明日启程前往【${card.title}】，请核对证件与行李！` : `今日 Day ${d} 行程：${briefRoute}`
      });
    }

    // 3. 筹备时间轴关键节点提醒（写入未完成节点）
    const todayISO = fmtISO(new Date());
    (ws.milestones || []).filter(m => !m.done && m.offsetDays > 0).forEach(m => {
      const targetISO = addDaysISO(ws.startDate, -m.offsetDays);
      if (targetISO < todayISO) return;
      pushEvent({
        uid: `ms-${card.id}-${m.id}-${ymd(targetISO)}@zhutu-atlas`,
        dtStart: `DTSTART:${ymd(targetISO)}T093000`,
        dtEnd: `DTEND:${ymd(targetISO)}T100000`,
        summary: `【${card.title} 筹备】${m.title}`,
        location: '',
        descLines: [`距出发 ${m.offsetDays} 天`, `负责人：${m.owner || '我'}`],
        alarmTrigger: '-PT15M',
        alarmText: `铸途星图提醒：${m.title}`
      });
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.filter(Boolean).join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `铸途星图-${card.title}-逐日行程日历.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    if (typeof showToast === 'function') showToast(`已导出 ${totalDays} 天极简逐日日历（仅保留可复制导航地名）`);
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
    ctx.fillText('✦  铸 途 星 图  ·  邀 请 同 伴 一 起 规 划  ✦', 450, 90);

    // 绘制居中实绘大卡 + 神性边框 + 5★星冠（先画卡框再画文字到框内安全区，彻底避免金属卡框遮挡文字）
    const cw = 368, ch = 574, cx = (900 - cw) / 2, cy = 188;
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
    // 底部渐暗蒙层（托起框内标题）
    const vg = ctx.createLinearGradient(0, cy + ch - 210, 0, cy + ch);
    vg.addColorStop(0, 'rgba(6,6,12,0)');
    vg.addColorStop(0.55, 'rgba(6,6,12,0.72)');
    vg.addColorStop(1, 'rgba(6,6,12,0.95)');
    ctx.fillStyle = vg; ctx.fillRect(cx + 6, cy + ch - 210, cw - 12, 204);

    if (frmImg) {
      const cfg = {
        stone:   [-0.005, -0.005, 1.01,  1.01],
        bronze:  [-0.145, -0.080, 1.29,  1.16],
        silver:  [-0.078, -0.050, 1.156, 1.10],
        gold:    [-0.105, -0.072, 1.21,  1.144],
        diamond: [-0.082, -0.054, 1.164, 1.108]
      }[card.tier] || [-0.005, -0.005, 1.01, 1.01];
      ctx.drawImage(frmImg, cx + cw * cfg[0], cy + ch * cfg[1], cw * cfg[2], ch * cfg[3]);
    }
    if (crnImg) {
      const scale = { stone: 0.36, bronze: 0.45, silver: 0.55, gold: 0.62, diamond: 0.64 }[card.tier] || 0.5;
      const kw = cw * scale, kh = kw * (crnImg.height / crnImg.width);
      ctx.drawImage(crnImg, 450 - kw / 2, cy - kh * 0.62, kw, kh);
    }

    // 文字最后绘制于卡框内安全区（避开底部与左右浮雕边框，加柔和暗影确保极高可读性）
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.92)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 2;
    const safeTextW = cw - 76;
    ctx.fillStyle = '#fff8ea'; ctx.font = '700 34px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText(card.title, 450, cy + ch - 102, safeTextW);
    ctx.fillStyle = '#e7decb'; ctx.font = '500 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(card.subtitle, 450, cy + ch - 64, safeTextW);
    ctx.restore();

    // 下半区核心行程简报卡片
    const py = 846;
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
          <div><h2 class="serif">邀请同伴一起规划</h2></div>
          <button class="pl-close" id="ip-x">×</button>
        </div>
        <img src="${dataUrl}" alt="邀请同伴一起规划" style="width:100%;max-height:58vh;object-fit:contain;border-radius:12px;margin:10px 0;border:1px solid rgba(242,212,138,.3)"/>
        <div class="modal-footer-bar">
          <button class="craft-btn back-btn" id="ip-copy">复制文字邀请</button>
          <a class="craft-btn craft-gold" href="${dataUrl}" download="铸途星图-邀请同伴-${card.title}.png" style="text-decoration:none;padding:10px 22px;min-height:44px;font-size:15px">↓ 保存邀请海报</a>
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
    // 真实 > 完善 > 丰富：不再把长叙事参考路线直接塞进日程锚点污染地图标点；仅保留用户已有条目或留空待从「地点卡片篮子」选入
    return Array.from({ length: targetDays }, (_, idx) => {
      if (existing[idx] && Array.isArray(existing[idx].anchors) && existing[idx].anchors.length) {
        return { day: idx + 1, anchors: [...existing[idx].anchors] };
      }
      return { day: idx + 1, anchors: [] };
    });
  }

  function buildPlaceNavUrl(card, query) {
    const raw = String(query || '').trim();
    if (card.regionId === 'china') {
      const q = raw || card.title;
      return `https://uri.amap.com/search?keyword=${encodeURIComponent(q)}&callnative=1`;
    }
    const baseLocal = card.localName || card.title;
    const q = raw ? (/[\u4e00-\u9fa5]/.test(raw) ? `${raw} ${baseLocal}` : raw) : baseLocal;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  const BUILTIN_RELAX_CARDS = [
    { id: 'base_rest',  name: '躺平休息 · 酒店放空', area: '下榻酒店/茶室', cat: '休整', stamina: 0, isRemote: false, duration: '半日/随时', isBuiltin: true },
    { id: 'base_flex',  name: '随机应变 · 随性留白', area: '不限片区',     cat: '留白', stamina: 1, isRemote: false, duration: '弹性时段', isBuiltin: true },
    { id: 'base_walk',  name: '周边街区 Citywalk',   area: '下榻片区',     cat: 'Citywalk', stamina: 1, isRemote: false, duration: '1.5小时', isBuiltin: true },
    { id: 'base_night', name: '本地夜市 / 深夜食堂', area: '城区食街',     cat: '夜市美食', stamina: 2, isRemote: false, duration: '2小时', isBuiltin: true }
  ];

  function getStaminaProfile(ws = null) {
    const lv = (AtlasEngine.getProfileStats().profile.staminaLevel) || 'mid';
    const isFamily = Boolean(ws && ws.companions && /家庭|亲子|长辈|家人/.test(ws.companions.mode || ''));
    const base = lv === 'low'
      ? { level: 'low', max: 6, recMin: 2, recMax: 6, label: '悠闲党' }
      : (lv === 'high'
        ? { level: 'high', max: 10, recMin: 4, recMax: 10, label: '高能探索' }
        : { level: 'mid', max: 8, recMin: 3, recMax: 8, label: '常规适中' });
    if (isFamily) {
      const m = Math.max(5, base.max - 1);
      return { ...base, max: m, recMax: m, label: `${base.label}·家庭缓和` };
    }
    return base;
  }

  function inferQuickStamina(text) {
    const t = String(text || '');
    if (/躺平|休息|放空|发呆|SPA|泡汤|温泉/.test(t)) return { stamina: 0, isRemote: false };
    if (/随机应变|留白|咖啡|早茶|漫步|Citywalk/i.test(t)) return { stamina: 1, isRemote: false };
    if (/远郊|跳岛|跨市|出海|一日游|全日|大峡谷|冰川|雪山|环岛/.test(t)) return { stamina: 5, isRemote: true };
    if (/半日|徒步|登山|乐园|迪士尼|环球影城/.test(t)) return { stamina: 4, isRemote: false };
    if (/博物馆|故宫|古城|网球|潜水|滑雪/.test(t)) return { stamina: 3, isRemote: false };
    return { stamina: 2, isRemote: false };
  }

  function findItemMeta(ws, titleStr, rawObj = null) {
    if (rawObj && Number.isFinite(Number(rawObj.stamina))) {
      return { stamina: Number(rawObj.stamina), isRemote: !!rawObj.isRemote, cat: rawObj.cat || '', area: rawObj.area || '' };
    }
    const clean = String(titleStr || '').replace(/（[^）]*）/g, '').trim();
    const pool = [...(ws.placeDeck || []), ...BUILTIN_RELAX_CARDS];
    const hit = pool.find(p => p && (p.name === clean || String(titleStr || '').includes(p.name)));
    if (hit) {
      return {
        stamina: Number.isFinite(Number(hit.stamina)) ? Number(hit.stamina) : inferQuickStamina(hit.name).stamina,
        isRemote: !!hit.isRemote,
        cat: hit.cat || '',
        area: hit.area || ''
      };
    }
    const inf = inferQuickStamina(titleStr);
    return { stamina: inf.stamina, isRemote: inf.isRemote, cat: '', area: '' };
  }

  function calcDayLoad(ws, dayNum, isJMode) {
    let totalStamina = 0, remoteCount = 0;
    if (isJMode) {
      const rows = (ws.jSchedule || []).filter(x => Number(x.day) === Number(dayNum));
      rows.forEach(r => {
        const m = findItemMeta(ws, `${r.title || ''} ${r.note || ''}`, r);
        totalStamina += m.stamina;
        if (m.isRemote) remoteCount++;
      });
      return { totalStamina, remoteCount, count: rows.length };
    }
    const dObj = (ws.dayItems || []).find(x => Number(x.day) === Number(dayNum));
    const list = (dObj && Array.isArray(dObj.anchors)) ? dObj.anchors.filter(x => String(x || '').trim()) : [];
    list.forEach(a => {
      const m = findItemMeta(ws, a);
      totalStamina += m.stamina;
      if (m.isRemote) remoteCount++;
    });
    return { totalStamina, remoteCount, count: list.length };
  }

  function renderDayStaminaBar(load, stProf) {
    const over = load.totalStamina > stProf.max;
    const empty = load.count === 0;
    const light = !empty && !over && load.totalStamina <= Math.max(2, stProf.recMin - 1);
    const fillPct = Math.min(100, Math.round((load.totalStamina / Math.max(1, stProf.max)) * 100));
    const cls = over ? 'is-over' : (empty ? 'is-empty' : 'is-ok');
    const txt = over
      ? `⚡ 精力 ${load.totalStamina} / ${stProf.max} · 超出推荐负荷，建议拆到较空日期`
      : (empty
        ? `☕ 自由活动 · 精力 0 / ${stProf.max}`
        : (light
          ? `☕ 含自由活动时段 · 精力 ${load.totalStamina} / ${stProf.max}`
          : `⚡ 精力 ${load.totalStamina} / ${stProf.max} · 舒适区间（${stProf.label}）`));
    const remoteAlert = load.remoteCount >= 2
      ? `<div class="ws-remote-alert is-danger">🚨 本日含 ${load.remoteCount} 个远郊/跳岛/跨市行程！往返交通耗时极高，通常一天只能去 1 个</div>`
      : (load.remoteCount === 1
        ? `<div class="ws-remote-alert">⚠ 含远郊/跳岛/跨市行程：单日通常仅建议排 1 个远途点</div>`
        : '');
    return `
      <div class="ws-stamina-wrap ${cls}">
        <div class="ws-stamina-top"><span>${txt}</span><strong>${load.totalStamina} / ${stProf.max}</strong></div>
        <div class="ws-stamina-track"><i style="width:${fillPct}%"></i></div>
      </div>
      ${remoteAlert}`;
  }

  function addPlaceToDay(ws, place, dayNum, insertIdx = null) {
    const di = Math.max(0, Math.min(ws.dayItems.length - 1, Number(dayNum) - 1));
    const label = (place.area && !place.isBuiltin) ? `${place.name}（${place.area}）` : place.name;
    const arr = ws.dayItems[di].anchors;
    if (insertIdx != null && insertIdx >= 0 && insertIdx <= arr.length) arr.splice(insertIdx, 0, label);
    else arr.push(label);

    ws.jSchedule = ws.jSchedule || [];
    const dayRows = ws.jSchedule.filter(x => Number(x.day) === Number(dayNum));
    const slots = ['09:30', '13:30', '16:30', '19:00', '20:30'];
    const st = Number.isFinite(Number(place.stamina)) ? Number(place.stamina) : inferQuickStamina(place.name).stamina;
    ws.jSchedule.push({
      id: 'js_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      day: Number(dayNum),
      time: slots[dayRows.length] || '15:00',
      title: place.name,
      note: [place.area, place.duration, place.bookTip].filter(Boolean).join(' · '),
      stamina: st,
      isRemote: !!place.isRemote,
      cat: place.cat || ''
    });
    ws.dayLocked = ws.dayLocked || {};
    ws.dayLocked[Number(dayNum)] = false;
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

    if (!ws.setupConfirmed) {
      const hasProgress = Boolean(
        ws.readyToDepart
        || (ws.placeDeck && ws.placeDeck.some(p => p && !p.isPool))
        || Object.values(ws.dayLocked || {}).some(Boolean)
        || (ws.milestones || []).some(m => m.done)
      );
      if (hasProgress) ws.setupConfirmed = true;
    }

    // 若该卡具备预置多源 GIS 精校常规池，首次进入自动预装进活动池与坐标缓存（秒开无需从头生成）
    function seedDefaultPlacePool(forceRestore = false) {
      const pool = (typeof window !== 'undefined' && window.ATLAS_PLACE_POOLS && Array.isArray(window.ATLAS_PLACE_POOLS[card.id]))
        ? window.ATLAS_PLACE_POOLS[card.id] : [];
      if (!pool.length) return 0;
      if (!ws.geoCache || typeof ws.geoCache !== 'object') ws.geoCache = {};
      // 同步升级：若老存档已有同名点且未被用户手动点图校准，自动升级为常规池最新高德/GIS精校坐标
      if (!forceRestore && Array.isArray(ws.placeDeck) && ws.placeDeck.length > 0) {
        const poolByNm = new Map(pool.filter(x => x && x.name).map(x => [String(x.name).trim(), x]));
        let upgraded = false;
        ws.placeDeck.forEach(item => {
          if (!item || !item.name) return;
          const fresh = poolByNm.get(String(item.name).trim());
          if (!fresh || fresh.lat == null || fresh.lng == null) return;
          const fSrc = String(fresh.geoSrc || '');
          const isHigher = fSrc === 'amap' || (['wiki', 'osm'].includes(fSrc) && !['amap', 'wiki', 'osm', 'manual'].includes(String(item.geoSrc || '')));
          const cleanNm = (typeof RouteMap !== 'undefined' && RouteMap.cleanPlaceName) ? (RouteMap.cleanPlaceName(item.name) || item.name) : item.name;
          const curGeo = ws.geoCache[cleanNm];
          if (curGeo && curGeo.src === 'manual') return;
          if (isHigher || !curGeo || curGeo.src !== fSrc) {
            if (isHigher) {
              item.lat = Number(fresh.lat);
              item.lng = Number(fresh.lng);
              item.coordSys = fresh.coordSys === 'gcj02' ? 'gcj02' : 'wgs84';
              item.geoSrc = fSrc;
              ws.geoCache[cleanNm] = {
                lat: Number(fresh.lat),
                lng: Number(fresh.lng),
                localName: fresh.localName || item.localName || '',
                coordSys: item.coordSys,
                src: fSrc,
                gisChecked: true,
                localChecked: Boolean(fresh.localName || item.localName)
              };
              upgraded = true;
            }
          }
        });
        if (upgraded) AtlasEngine.updateSlotWorkspace(card.id, ws);
      }
      if (!forceRestore && (ws.poolSeeded || (ws.placeDeck && ws.placeDeck.length > 0))) return 0;
      if (!Array.isArray(ws.placeDeck)) ws.placeDeck = [];
      if (!ws.geoCache || typeof ws.geoCache !== 'object') ws.geoCache = {};
      const isOv = card.regionId !== 'china';
      const existNames = new Set(ws.placeDeck.map(p => String((p && p.name) || '').trim()));
      let added = 0;
      pool.forEach((p, idx) => {
        if (!p || !p.name) return;
        const nm = String(p.name).trim();
        if (existNames.has(nm)) return;
        existNames.add(nm);
        const locNm = String(p.localName || '').trim();
        ws.placeDeck.push({
          id: `pool_${card.id}_${idx}`,
          name: nm,
          localName: locNm,
          area: String(p.area || '').trim(),
          mapQuery: isOv ? (locNm || nm) : `${card.title} ${nm}`,
          lat: p.lat != null ? Number(p.lat) : null,
          lng: p.lng != null ? Number(p.lng) : null,
          coordSys: p.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
          geoSrc: String(p.geoSrc || 'pool'),
          duration: String(p.duration || '2小时').trim(),
          cat: String(p.cat || '观光参观').trim(),
          stamina: Number.isFinite(Number(p.stamina)) ? Number(p.stamina) : 3,
          isRemote: Boolean(p.isRemote),
          remoteTip: String(p.remoteTip || '').trim(),
          bookTip: String(p.bookTip || '').trim(),
          isPool: true
        });
        const cleanNm = (typeof RouteMap !== 'undefined' && RouteMap.cleanPlaceName) ? (RouteMap.cleanPlaceName(nm) || nm) : nm;
        if (p.lat != null && p.lng != null && (!ws.geoCache[cleanNm] || ws.geoCache[cleanNm].src !== 'manual')) {
          const isVer = ['amap', 'wiki', 'osm', 'pool'].includes(String(p.geoSrc || ''));
          ws.geoCache[cleanNm] = {
            lat: Number(p.lat),
            lng: Number(p.lng),
            localName: locNm,
            coordSys: p.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
            src: String(p.geoSrc || 'pool'),
            gisChecked: isVer,
            localChecked: Boolean(locNm)
          };
        }
        added++;
      });
      ws.poolSeeded = true;
      if (added > 0) AtlasEngine.updateSlotWorkspace(card.id, ws);
      return added;
    }
    seedDefaultPlacePool(false);

    let activeTab = 'route'; // 常态仅两页：'route'（行程规划）| 'timeline'（筹备清单）
    let readyMode = !!ws.readyToDepart; // 正式待出行态默认进纯净路书 + 规划地图视图
    let editingSetup = !ws.setupConfirmed && !readyMode; // 首次必经「定档期与同行」，确认后收起
    let deckViewMode = 'map'; // 'map' | 'list'：地图视角与列表视角二选一，默认地图视角
    let forceFullCards = false; // 列表视角 >6 项默认自动转简版标签
    let activeMapCtrl = null;
    let showMoreMenu = false;
    let showManualAdd = false;
    let showMultiStay = Boolean(ws.dayHotels && Object.values(ws.dayHotels).some(Boolean));
    let deckCollapsed = false;
    const collapsedDays = {};
    let showReadyBanner = false;
    let pickedPlace = null; // 触屏/点选放入态：先点篮子卡或日程卡拿起，再点目标日期放入

    const ov = document.createElement('div');
    ov.id = 'cast-workspace-overlay';
    ov.className = 'ws-fullscreen';
    document.body.classList.add('ws-open');
    document.body.appendChild(ov);
    const destroyMap = () => { if (activeMapCtrl) { activeMapCtrl.destroy(); activeMapCtrl = null; } };
    const removeOv = () => { destroyMap(); document.body.classList.remove('ws-open'); ov.remove(); };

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
        <div class="drawer-panel" style="max-width:440px">
          <h3 class="serif" style="color:#ffe49c">✦ 万事俱备，只待出行</h3>
          <p style="font-size:13.5px;color:#dfd4be;line-height:1.65;margin:8px 0 16px">
            图纸已定稿，是否现在导出<strong>规划地图攻略</strong>及<strong>日程提醒</strong>？
          </p>
          <div style="display:flex;flex-direction:column;gap:8px">
            <button type="button" class="craft-btn craft-gold" id="rd-export-all" style="width:100%;padding:11px 18px;min-height:44px;font-size:14.5px">🗺 导出规划地图及日程提醒</button>
            <div style="display:flex;gap:8px">
              <button type="button" class="ws-btn-secondary" id="rd-guide-only" style="flex:1;padding:10px 12px">🗺 仅导出地图攻略</button>
              <button type="button" class="craft-btn back-btn" id="rd-skip" style="flex:1;padding:10px 12px">暂不导出，待出行</button>
            </div>
          </div>
        </div>`;
      pop.onclick = e => { if (e.target === pop) pop.remove(); };
      document.body.appendChild(pop);

      function finishReady(withGuide, withICS) {
        ws.readyToDepart = true;
        persist();
        pop.remove();
        if (withICS) exportTripICS(card, ws);
        if (withGuide && typeof TripGuideExport !== 'undefined') {
          const wxKey = `${card.id}_${ws.startDate}_${ws.days}`;
          const wxRaw = weatherCache.get(wxKey) || null;
          const wxOk = (wxRaw && !wxRaw.failed) ? wxRaw : null;
          readyMode = true;
          editingSetup = false;
          render(true);
          if (onChanged) onChanged();
          TripGuideExport.openModal(card, ws, wxOk);
          return;
        }
        removeOv();
        if (typeof showToast === 'function') {
          showToast(`【${card.title}】已定稿待出行`);
        }
        if (onChanged) onChanged();
      }
      pop.querySelector('#rd-export-all').onclick = () => finishReady(true, true);
      pop.querySelector('#rd-guide-only').onclick = () => finishReady(true, false);
      pop.querySelector('#rd-skip').onclick = () => finishReady(false, false);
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

  let lastMapReadyMode = null;

  function render(resetScroll = false, preserveMap = true) {
      let liveMapNode = null;
      const wantKeep = preserveMap && activeMapCtrl && lastMapReadyMode === readyMode && !editingSetup;
      if (wantKeep) {
        liveMapNode = ov.querySelector('#ws-route-map-host');
        if (liveMapNode) liveMapNode.remove();
      } else {
        destroyMap();
      }
      const oldPane = ov.querySelector('.ws-scroll-pane');
      const prevScrollTop = resetScroll ? 0 : (oldPane ? oldPane.scrollTop : 0);
      const info = calcLeaveRange(ws.startDate, ws.days);
      const hitRune = AtlasEngine.getActiveRuneForMonth(card, info.month);
      const cli = estimateClimate(card, info.month);
      const trans = estimateTransport(card);
      const prepLinks = getPrepLinks(card);
      const wxKey = `${card.id}_${ws.startDate}_${ws.days}`;
      const wxRaw = weatherCache.get(wxKey) || null;
      const wxCached = (wxRaw && !wxRaw.failed) ? wxRaw : null;
      const ms = ws.milestones || [];
      const doneCnt = ms.filter(m => m.done).length;
      if (!ws.dayLocked || typeof ws.dayLocked !== 'object') ws.dayLocked = {};
      if (!Array.isArray(ws.placeDeck)) ws.placeDeck = [];
      let lockedDaysCnt = 0;
      for (let d = 1; d <= ws.days; d++) {
        if (ws.dayLocked[d] || ws.dayLocked[String(d)]) lockedDaysCnt++;
      }
      const hasTrans = Boolean(ws.bookings && String(ws.bookings.transport || '').trim());
      const hasHotel = Boolean(ws.bookings && String(ws.bookings.hotel || '').trim());
      const bookTotal = ws.days >= 2 ? 2 : 1;
      const bookDone = (hasTrans ? 1 : 0) + (ws.days >= 2 && hasHotel ? 1 : 0);
      const allDone = ms.length > 0 && doneCnt === ms.length && lockedDaysCnt === ws.days;
      const pct = Math.round(((doneCnt + lockedDaysCnt) / Math.max(1, ms.length + ws.days)) * 100);
      const nextMs = ms.find(m => !m.done)
        || (lockedDaysCnt < ws.days ? { title: `敲定第 ${Array.from({ length: ws.days }, (_, i) => i + 1).find(d => !(ws.dayLocked[d] || ws.dayLocked[String(d)])) || 1} 天日程` } : null);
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
      if (editingSetup) {
        const bestWins = findBestLeaveWindows(card, ws.days);
        const modes = ['独行', '双人', '好友', '家庭亲子', '家庭长辈'];
        const isFirstSetup = !ws.setupConfirmed;
        if (!ws.tripPrefs || typeof ws.tripPrefs !== 'object') ws.tripPrefs = { hotelMode: '', stayOrder: '', focusTags: [], note: '' };
        if (!ws.tripPrefs.hotelMode) {
          ws.tripPrefs.hotelMode = /[、与和]/.test(card.title || '') ? 'flex' : 'single';
        }
        if (!ws.tripPrefs.stayOrder) {
          ws.tripPrefs.stayOrder = (ws.bookings && String(ws.bookings.hotel || '').trim()) ? 'hotel_first' : 'itinerary_first';
        }
        const hModes = [
          { id: 'single', label: '🏠 全程住一家（少折腾）' },
          { id: 'flex',   label: '⚖ 可换 1–2 次酒店' },
          { id: 'loop',   label: '🧭 接受跨城多地换宿' }
        ];
        const stayOrders = [
          { id: 'hotel_first',     label: '🏨 先定住宿（围绕酒店辐射排行程）' },
          { id: 'itinerary_first', label: '🗺 先定行程（排完按路线推荐住宿位置）' }
        ];
        tabBodyHtml = `
          <div class="ws-setup-hero">
            <div class="ws-step-hd">
              <span class="ws-step-badge is-gold">${isFirstSetup ? 'STEP 1' : '修改'}</span>
              <div>
                <h3 class="serif">${isFirstSetup ? '设定本次行程边界' : '调整档期与单次偏好'}</h3>
              </div>
            </div>
          </div>
          <div class="ws-sec-block is-step1">
            <div class="ws-sec-block-hd">
              <span class="ws-step-badge">1</span>
              <div class="ws-sec-block-t">
                <h3 class="serif">出发窗口与天数</h3>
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
              <div class="pl-field"><span>行程天数</span>
                <div class="pl-stepper"><button type="button" id="ws-dm">−</button><strong>${ws.days}天${Math.max(1, ws.days - 1)}晚</strong><button type="button" id="ws-dp">＋</button></div>
              </div>
              <div class="ws-leave-summary">
                <span>${info.startLabel} → ${info.endLabel}</span>
                <strong>${info.leaveCount === 0 ? '免请假' : `需请 ${info.leaveCount} 天年假`}${hitRune ? ` · ❖ 命中【${hitRune.label}】` : ''}</strong>
              </div>
            </div>
          </div>
          <div class="ws-sec-block is-step2">
            <div class="ws-sec-block-hd">
              <span class="ws-step-badge is-gold">2</span>
              <div class="ws-sec-block-t">
                <h3 class="serif">同行、住宿与本次偏好</h3>
              </div>
            </div>
            <div class="ws-mode-bar">
              ${modes.map(md => `<button type="button" class="ws-chip-btn ${ws.companions.mode === md ? 'on' : ''}" data-comp-mode="${md}">${md}</button>`).join('')}
              <div class="pl-stepper" style="margin-left:auto"><button type="button" id="ws-cm">−</button><strong>${ws.companions.count} 人</strong><button type="button" id="ws-cp">＋</button></div>
            </div>
            <div style="margin-top:8px">
              <div style="font-size:12px;color:#b8ae9a;margin-bottom:6px">住宿顺序</div>
              <div class="ws-mode-bar">
                ${stayOrders.map(so => `<button type="button" class="ws-chip-btn ${ws.tripPrefs.stayOrder === so.id ? 'on' : ''}" data-stay-order="${so.id}">${so.label}</button>`).join('')}
              </div>
              ${ws.tripPrefs.stayOrder === 'hotel_first' ? `
                <div class="ws-form-row" style="margin-top:8px">
                  <label class="pl-field" style="flex:1"><span>🏨 已定 / 心仪酒店或片区</span>
                    <input type="text" id="ws-setup-hotel" maxlength="40" value="${(ws.bookings.hotel || '').replaceAll('"', '&quot;')}" placeholder="如：丽江喜来登 / 京都四条河原町"/>
                  </label>
                </div>` : ''}
            </div>
            <div style="margin-top:8px">
              <div style="font-size:12px;color:#b8ae9a;margin-bottom:6px">换宿接受度</div>
              <div class="ws-mode-bar">
                ${hModes.map(hm => `<button type="button" class="ws-chip-btn ${ws.tripPrefs.hotelMode === hm.id ? 'on' : ''}" data-hotel-mode="${hm.id}">${hm.label}</button>`).join('')}
              </div>
            </div>
            <div class="ws-form-row" style="margin-top:10px">
              <label class="pl-field" style="flex:1"><span>特别备注（AI 自动识别需求）</span>
                <input type="text" id="ws-trip-note" maxlength="80" value="${(ws.tripPrefs.note || '').replaceAll('"', '&quot;')}" placeholder="选填，如：想看日照金山 / 少爬坡 / 偏爱咖啡按摩与网球"/>
              </label>
              <label class="pl-field"><span>人均预算 ¥</span>
                <input type="number" id="ws-budget" value="${perBudget}" min="200" step="100"/>
              </label>
            </div>
            <div class="ws-form-row" style="margin-top:6px">
              <label class="pl-field" style="flex:1"><span>同行成员</span>
                <input type="text" id="ws-members" value="${members.join('、').replaceAll('"', '')}" placeholder="我、阿远"/>
              </label>
            </div>
            <div class="ws-budget-strip">
              <span>人均 <strong>¥${perBudget.toLocaleString()}</strong></span>
              <span>团队总计（${ws.companions.count}人）<strong>¥${totalBudget.toLocaleString()}</strong></span>
            </div>
          </div>
          <div class="ws-setup-footer">
            <button type="button" class="ws-btn-ghost" id="ws-poster-btn">✦ 邀请同伴一起规划</button>
            <button type="button" class="ws-btn-primary" id="ws-confirm-setup">${isFirstSetup ? '确认边界，开始图纸设计 →' : '✓ 保存边界并收起'}</button>
          </div>`;
      } else if (activeTab === 'timeline') {
        const shownUrls = new Set(ms.map(m => getMilestoneQuickLink(card, m.title)).filter(Boolean).map(q => q.url));
        const extraLinks = prepLinks.filter(lk => !shownUrls.has(lk.url));
        const voucherCnt = ms.filter(m => m.voucherImg || m.voucherNote).length;
        tabBodyHtml = `
          <div class="ws-sec-block is-step2">
            <div class="ws-sec-block-hd">
              <span class="ws-step-badge is-gold">✓</span>
              <div class="ws-sec-block-t">
                <h3 class="serif">行前筹备清单（${doneCnt}/${ms.length}${voucherCnt ? ` · 凭证${voucherCnt}` : ''}）</h3>
                ${ws.checklistSummary ? `<p style="margin:2px 0 0;font-size:12px;color:#9cf5df">${escHtml(ws.checklistSummary)}</p>` : `<p style="margin:2px 0 0;font-size:12px;color:#b8ae9a">规划页的机酒仅作方向参考，在此核验正式预订凭证、门票、向导与装备</p>`}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;flex-shrink:0">
                <button type="button" class="ws-btn-primary" id="ws-smart-checklist" style="padding:6px 12px;font-size:12.5px">✦ 按行程智能匹配</button>
                <button type="button" class="ws-btn-ghost" id="ws-ics-btn">📅 导日历</button>
              </div>
            </div>
            <div class="ws-ms-list">
              ${ms.map((m, idx) => {
                const targetDate = m.offsetDays > 0 ? formatCNDate(addDaysISO(ws.startDate, -m.offsetDays)) : formatCNDate(ws.startDate);
                const qLink = getMilestoneQuickLink(card, m.title);
                const hasVc = Boolean(m.voucherImg || m.voucherNote);
                const showVcBtn = Boolean(hasVc || m.needVoucher || /机票|高铁|大交通|航班|车票|酒店|民宿|住宿|门票|预约|索道|餐厅|租车|包车|向导|船票/.test(m.title));
                return `
                  <div class="ws-ms-row ${m.done ? 'is-done' : ''}">
                    <label class="ws-ms-check">
                      <input type="checkbox" data-ms-toggle="${idx}" ${m.done ? 'checked' : ''}/>
                      ${m.cat ? `<span class="ws-ms-cat">${escHtml(m.cat)}</span>` : ''}
                      <span class="ws-ms-tag">${m.offsetDays > 0 ? `T-${m.offsetDays}天` : '出发日'} · ${targetDate}</span>
                      <span class="ws-ms-title-wrap">
                        <span class="ws-ms-title">${escHtml(m.title)}</span>
                        ${m.hint ? `<em class="ws-ms-hint">${escHtml(m.hint)}</em>` : ''}
                        ${m.voucherNote ? `<em class="ws-ms-vnote">🔖 ${escHtml(m.voucherNote)}</em>` : ''}
                      </span>
                    </label>
                    <div class="ws-ms-right">
                      ${showVcBtn ? `<button type="button" class="ws-vc-btn ${hasVc ? 'is-has' : ''}" data-ms-voucher="${idx}" title="${hasVc ? '查看或修改凭证' : '上传预订截图或填写订单号'}">${hasVc ? (m.voucherImg ? '🖼 查凭证' : '🔖 已记单号') : '📎 传凭证'}</button>` : ''}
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
              <input type="text" id="ws-new-txt" maxlength="40" placeholder="新增待办（如：预约餐厅 / 氧气瓶 / 租车联系）..." class="ws-inp-flex"/>
              <button type="button" class="ws-btn-secondary" id="ws-add-ms">＋ 添加</button>
            </div>
            ${extraLinks.length ? `
              <details class="ws-more-links">
                <summary>↗ 更多行前实用入口（${extraLinks.length} 项）</summary>
                <div class="ws-prep-links">
                  ${extraLinks.map(lk => `<a class="ws-prep-chip" href="${lk.url}" target="_blank" rel="noopener"><span>${lk.cat}</span><strong>${lk.label} ↗</strong></a>`).join('')}
                </div>
              </details>` : ''}
          </div>
          <div class="ws-sec-block" id="ws-live-weather-box">
            <div class="ws-sec-block-hd">
              <div class="ws-sec-block-t">
                <h3 class="serif">行程逐日天气 · ${card.title}</h3>
                <p id="ws-wx-badge">${wxCached ? wxCached.badge : (wxRaw && wxRaw.failed ? '离线或暂未获取到实况气象，以下为季节常年气候参考' : `正在查询 ${ws.startDate} 气象参考...`)}</p>
              </div>
              <a class="ws-ms-link" href="https://www.qweather.com/" target="_blank" rel="noopener">和风天气↗</a>
            </div>
            <div id="ws-wx-body">${renderWeatherStripHTML(wxCached, cli, info.month, card)}</div>
          </div>
          ${allDone ? `
            <button type="button" class="ws-ready-banner" id="ws-ready-btn">
              <div class="ws-ready-title serif">✦ 万事俱备，只待出行 ✦</div>
              <div class="ws-ready-sub">${ws.readyToDepart ? '图纸已定稿 · 点击导出规划地图及日程提醒 →' : '点击完成图纸定稿，导出规划地图及日程提醒 →'}</div>
            </button>` : ''}`;
      } else {
        const curProf = AtlasEngine.getProfileStats().profile;
        const isJMode = (curProf.planStyle || 'P') === 'J';
        const stProf = getStaminaProfile(ws);
        if (isJMode) ensureJSchedule(ws);
        const endDateISO = addDaysISO(ws.startDate, Math.max(0, ws.days - 1));
        const placedText = [
          ...(ws.dayItems || []).flatMap(d => d.anchors || []),
          ...(ws.jSchedule || []).map(x => x.title || '')
        ].join(' | ');
        const renderBasketCard = (p, srcKey) => {
          const used = !p.isBuiltin && placedText.includes(p.name);
          const isPicked = pickedPlace && pickedPlace._srcKey === srcKey;
          const st = Number.isFinite(Number(p.stamina)) ? Number(p.stamina) : inferQuickStamina(p.name).stamina;
          return `
            <div class="ws-place-card ${used ? 'is-used' : ''} ${p.isBuiltin ? 'is-relax' : ''} ${isPicked ? 'is-picked' : ''}" draggable="true" data-drag-key="${srcKey}">
              <div class="ws-pc-top">
                <span class="ws-pc-cat">${p.cat || '地点'}</span>
                <span class="ws-pc-st ${st === 0 ? 'is-zero' : (st >= 5 ? 'is-high' : '')}">⚡${st}</span>
                ${p.isRemote ? `<span class="ws-pc-rem" title="${p.remoteTip || '远郊/跳岛/跨市，建议单日仅排1个'}">⚠远郊</span>` : ''}
                <div style="margin-left:auto;display:flex;gap:4px;align-items:center">
                  ${!p.isBuiltin ? `<a class="ws-ms-link" href="${buildPlaceNavUrl(card, p.mapQuery || `${card.title} ${p.name}`)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="地图核实">📍</a>` : ''}
                  ${!p.isBuiltin ? `<button type="button" class="ws-del-btn" data-del-place="${srcKey.replace('u:', '')}" title="移出篮子">×</button>` : ''}
                </div>
              </div>
              <strong class="ws-pc-name">${escHtml(p.name)}</strong>
              <div class="ws-pc-meta">${escHtml(p.area || card.title)}${p.duration ? ` · ${escHtml(p.duration)}` : ''}${p.bookTip ? ` · ${escHtml(p.bookTip)}` : ''}</div>
            </div>`;
        };
        const renderCompactChip = (p, srcKey) => {
          const used = !p.isBuiltin && placedText.includes(p.name);
          const isPicked = pickedPlace && pickedPlace._srcKey === srcKey;
          const st = Number.isFinite(Number(p.stamina)) ? Number(p.stamina) : inferQuickStamina(p.name).stamina;
          return `
            <div class="ws-place-chip ${used ? 'is-used' : ''} ${isPicked ? 'is-picked' : ''}" draggable="true" data-drag-key="${srcKey}" title="${escHtml(p.area || card.title)}${p.duration ? ` · ${escHtml(p.duration)}` : ''}">
              <span class="ws-pch-nm">${used ? '✓ ' : ''}${escHtml(p.name)}</span>
              <em class="ws-pch-st ${st >= 5 ? 'is-high' : ''}">⚡${st}</em>
              ${p.isRemote ? `<em class="ws-pch-rem">远</em>` : ''}
              <button type="button" class="ws-pch-del" data-del-place="${srcKey.replace('u:', '')}" title="移出">×</button>
            </div>`;
        };
        const renderRelaxChip = (p, srcKey) => {
          const isPicked = pickedPlace && pickedPlace._srcKey === srcKey;
          const shortName = p.name.replace(/（[^）]*）/g, '').slice(0, 6);
          return `<button type="button" class="ws-relax-chip ${isPicked ? 'is-picked' : ''}" draggable="true" data-drag-key="${srcKey}" title="${p.name}">${shortName} <em>⚡${p.stamina}</em></button>`;
        };
        const deckEmpty = ws.placeDeck.length === 0;
        const isCompactList = ws.placeDeck.length > 6 && !forceFullCards;
        const stayCands = Array.isArray(ws.stayCandidates) ? ws.stayCandidates : [];
        const stayCandStripHtml = stayCands.length ? `
          <div class="ws-stay-cand-bar">
            <div class="ws-stay-cand-hd">
              <span>🟣 <strong>地图已标注 ${stayCands.length} 处推荐住宿</strong>${ws.stayRecSummary ? ` · ${escHtml(ws.stayRecSummary)}` : '（点击地图标点或下方按钮直接敲定）'}</span>
              <button type="button" class="ws-compact-btn" id="ws-clear-stay-cands">收起推荐</button>
            </div>
            <div class="ws-stay-cand-chips">
              ${stayCands.map((sc, si) => {
                const recDays = Array.isArray(sc.dayNums) ? sc.dayNums.map(Number).filter(n => n >= 1 && n <= ws.days) : [];
                return `
                  <div class="ws-stay-cand-chip">
                    <span class="ws-scc-badge">荐${si + 1}</span>
                    <div class="ws-scc-info">
                      <strong>${escHtml(sc.area)}</strong>
                      <em>${escHtml(sc.days || '全程')}${sc.budgetTip ? ` · ${escHtml(sc.budgetTip)}` : ''}</em>
                    </div>
                    ${recDays.length ? `<button type="button" class="ws-scc-pick" data-pick-stay="${si}:days:${recDays.join(',')}">设 ${recDays.map(n => `D${n}`).join('/')}</button>` : ''}
                    <button type="button" class="ws-scc-pick is-main" data-pick-stay="${si}:main:">设主宿</button>
                  </div>`;
              }).join('')}
            </div>
          </div>` : '';
        const deckHtml = `
          <div class="ws-sec-block is-step1 ws-deck-col ${deckCollapsed ? 'is-collapsed' : ''}">
            <div class="ws-step-banner">
              <div class="ws-step-banner-title"><span class="ws-step-banner-badge">STEP 2</span><span class="serif">第二步：筛选意向地点池（${ws.placeDeck.length}）</span></div>
              <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">
                <div class="ws-view-switch" role="tablist">
                  <button type="button" class="ws-vs-btn ${deckViewMode === 'map' ? 'on' : ''}" data-deck-view="map">🗺 地图</button>
                  <button type="button" class="ws-vs-btn ${deckViewMode === 'list' ? 'on' : ''}" data-deck-view="list">☰ 列表</button>
                </div>
                <button type="button" class="ws-collapse-btn" id="ws-toggle-deck">${deckCollapsed ? '展开 ▾' : '收起 ▴'}</button>
              </div>
            </div>
            ${!deckCollapsed ? `
              <div class="ws-deck-actions">
                <button type="button" class="ws-btn-primary ws-deck-main-btn" id="ws-deck-ai-btn" style="flex:1">✦ AI 补点 / 搜游记</button>
                <button type="button" class="ws-btn-gold-outline ws-deck-main-btn" id="ws-route-exp-btn">🗺 专题路线</button>
                <button type="button" class="ws-btn-gold-outline ws-deck-main-btn" id="ws-import-guide-btn">📥 导入</button>
                ${(() => {
                  const pool = (typeof window !== 'undefined' && window.ATLAS_PLACE_POOLS && Array.isArray(window.ATLAS_PLACE_POOLS[card.id])) ? window.ATLAS_PLACE_POOLS[card.id] : [];
                  if (!pool.length) return '';
                  const curSet = new Set((ws.placeDeck || []).map(x => String((x && x.name) || '').trim()));
                  const miss = pool.filter(p => p && p.name && !curSet.has(String(p.name).trim())).length;
                  return miss > 0 ? `<button type="button" class="ws-btn-ghost ws-deck-main-btn" id="ws-restore-pool-btn" title="恢复本目的地精选常规地点池（补齐 ${miss} 处）">↻ 常规池(+${miss})</button>` : '';
                })()}
              </div>
              ${Array.isArray(ws.expeditionRoutes) && ws.expeditionRoutes.length ? `
                <div style="margin:6px 0 8px">
                  ${ws.expeditionRoutes.map((rt, ri) => `
                    <div class="ws-route-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;padding:7px 10px">
                      <div style="min-width:0;font-size:12px">
                        <strong style="color:#7ef2d6">${rt.style === 'trek' ? '🥾' : (rt.style === 'roadtrip' ? '🚗' : '🏔')} ${escHtml(rt.name)}</strong>
                        <span style="color:#cbd5e1;margin-left:6px">D${rt.startDay || 1}–D${Math.min(ws.days, (rt.startDay || 1) + (rt.spanDays || 2) - 1)}${rt.distanceTip ? ` · ${escHtml(rt.distanceTip)}` : ''}</span>
                      </div>
                      <button type="button" class="ws-del-btn" data-del-route="${ri}" title="移除该专题路线">×</button>
                    </div>`).join('')}
                </div>` : ''}
              ${stayCandStripHtml}
              ${deckViewMode === 'map' ? `
                <div class="ws-edit-map-box is-inline"><div id="ws-route-map-host"></div></div>` : `
                ${ws.placeDeck.length > 6 ? `
                  <div class="ws-compact-bar">
                    <span>${isCompactList ? '简版标签模式' : '详情卡片模式'}（${ws.placeDeck.length}处）</span>
                    <button type="button" class="ws-compact-btn" id="ws-toggle-compact">${isCompactList ? '展开详情 ▾' : '收为简版 ▴'}</button>
                  </div>` : ''}
                <div class="ws-deck-scroll ${isCompactList ? 'is-compact' : ''}">
                  ${ws.placeDeck.length ? (isCompactList
                    ? `<div class="ws-chip-cloud">${ws.placeDeck.map((p, pi) => renderCompactChip(p, `u:${pi}`)).join('')}</div>`
                    : `<div class="ws-deck-list">${ws.placeDeck.map((p, pi) => renderBasketCard(p, `u:${pi}`)).join('')}</div>`)
                    : `<div class="ws-deck-empty">暂无候选地点</div>`}
                </div>`}` : ''}
          </div>`;

        const daysColumnHtml = !isJMode
          ? `<div class="ws-sec-block is-step2 ws-days-col">
              <div class="ws-step-banner">
                <div class="ws-step-banner-title"><span class="ws-step-banner-badge">STEP 3</span><span class="serif">第三步：逐日行程排布（共 ${ws.days} 天）</span></div>
                <div style="display:flex;gap:6px;align-items:center">
                  <button type="button" class="ws-btn-gold-outline" id="ws-local-cluster-btn" style="padding:4px 10px;font-size:12px" title="基于坐标地理聚类 + 最短路径算法 2ms 离线排入多日，零 Token 消耗">⚡ 极速排程</button>
                  <button type="button" class="ws-btn-ghost" id="ws-toggle-all-days" style="padding:4px 10px;font-size:12px">
                    ${ws.dayItems.every(x => collapsedDays[x.day]) ? '全部展开 ▾' : '全部收起 ▴'}
                  </button>
                </div>
              </div>
              <div class="ws-days-list">
                ${ws.dayItems.map((d, di) => {
                  const dayNum = d.day;
                  const isCollapsed = !!collapsedDays[dayNum];
                  const dw = wxCached && wxCached.days ? wxCached.days.find(x => x.day === dayNum) : null;
                  const dayISO = addDaysISO(ws.startDate, di);
                  const load = calcDayLoad(ws, dayNum, false);
                  const briefTxt = d.anchors.length
                    ? `${d.anchors.map(a => (typeof RouteMap !== 'undefined' && RouteMap.cleanPlaceName) ? (RouteMap.cleanPlaceName(a) || a) : a).slice(0, 3).join(' → ')}${d.anchors.length > 3 ? ` 等${d.anchors.length}处` : `（${d.anchors.length}处）`}`
                    : '☕ 自由活动';
                  return `
                  <div class="ws-day-card ${isCollapsed ? 'is-collapsed' : ''} ${pickedPlace ? 'is-pick-target' : ''}" data-drop-day="${dayNum}">
                    <div class="ws-day-hd" data-toggle-day="${dayNum}" style="cursor:pointer">
                      <strong>Day ${dayNum}</strong>
                      <span>${formatCNDateWithWeekday(dayISO)}</span>
                      <span class="ws-day-wx-pill" data-day-wx="${dayNum}">${dw ? `${dw.ico} ${dw.tMin}°~${dw.tMax}° ${dw.text}` : ''}</span>
                      <button type="button" class="ws-day-collapse-btn" data-toggle-day="${dayNum}" title="${isCollapsed ? '展开编辑本日' : '收起本日方便浏览其他天'}">
                        ${isCollapsed ? '展开 ▾' : '收起 ▴'}
                      </button>
                    </div>
                    ${isCollapsed ? `
                      <div class="ws-day-brief" data-toggle-day="${dayNum}">${escHtml(briefTxt)}</div>
                    ` : `
                      ${renderDayLogisticsBar(card, ws, di)}
                      ${renderDayStaminaBar(load, stProf)}
                      <div class="ws-anc-list">
                        ${d.anchors.map((a, ai) => {
                          const im = findItemMeta(ws, a);
                          const isPickedRow = pickedPlace && pickedPlace._srcKey === `m:${di}:${ai}`;
                          return `
                          <div class="ws-anc-item ws-drag-item ${isPickedRow ? 'is-picked' : ''}" draggable="true" data-day-drag="${di}:${ai}" data-drop-slot="${dayNum}:${ai}">
                            <span class="ws-drag-grip ${isPickedRow ? 'is-picked' : ''}" title="${isPickedRow ? '点击放下取消' : '按住拖动，或轻点拿起换天'}">${isPickedRow ? '✋' : '⋮⋮'}</span>
                            <span class="ws-pc-st ${im.stamina === 0 ? 'is-zero' : (im.stamina >= 5 ? 'is-high' : '')}">⚡${im.stamina}</span>
                            ${im.isRemote ? `<span class="ws-pc-rem">远郊</span>` : ''}
                            <input type="text" class="ws-anc-inp" data-anc-d="${di}" data-anc-i="${ai}" value="${String(a).replaceAll('"', '&quot;')}"/>
                            <div class="ws-ord-btns">
                              ${ai > 0 ? `<button type="button" data-move-anc="${di}:${ai}:-1" title="上移">↑</button>` : ''}
                              ${ai < d.anchors.length - 1 ? `<button type="button" data-move-anc="${di}:${ai}:1" title="下移">↓</button>` : ''}
                            </div>
                            <a class="ws-ms-link" href="${buildPlaceNavUrl(card, a)}" data-native-nav="${escHtml(a)}" target="_blank" rel="noopener" title="手机拉起地图导航">📍</a>
                            <button type="button" class="ws-ms-link" data-ride-nav="${escHtml(a)}" title="一键打车前往">🚕</button>
                            <button type="button" class="ws-del-btn" data-del-anc="${di}:${ai}" title="移出本日">×</button>
                          </div>`;
                        }).join('') || `<div class="ws-drop-hint">${pickedPlace ? `点击放入 Day ${dayNum}` : '☕ 默认自由活动'}</div>`}
                        ${pickedPlace ? `<button type="button" class="ws-drop-target-bar" data-drop-btn="${dayNum}">＋ 点击将「${pickedPlace.name}」${pickedPlace._fromDay === dayNum ? '移到本日末尾' : `放入 Day ${dayNum}`}</button>` : ''}
                      </div>
                      ${renderDayHotelInput(card, ws, dayNum)}`}
                  </div>`;
                }).join('')}
              </div>
            </div>`
          : (() => {
              const exps = ws.jExpenses || [];
              const spentSum = exps.reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
              const remain = totalBudget - spentSum;
              const perSpent = Math.round(spentSum / Math.max(1, ws.companions.count || 1));
              const cats = ['交通', '住宿', '餐饮', '门票', '购物'];
              return `
                <div class="ws-days-col" style="display:flex;flex-direction:column;gap:14px">
                  <div class="ws-sec-block is-step2">
                    <div class="ws-step-banner">
                      <div class="ws-step-banner-title"><span class="ws-step-banner-badge">STEP 3</span><span class="serif">第三步：逐日行程排布 · J人时刻表（共 ${ws.days} 天）</span></div>
                      <div style="display:flex;gap:6px;align-items:center">
                        <button type="button" class="ws-btn-gold-outline" id="ws-local-cluster-btn" style="padding:4px 10px;font-size:12px" title="基于坐标地理聚类 + 最短路径算法 2ms 离线排入多日，零 Token 消耗">⚡ 极速排程</button>
                        <button type="button" class="ws-btn-ghost" id="ws-toggle-all-days" style="padding:4px 10px;font-size:12px">
                          ${Array.from({ length: ws.days }, (_, i) => i + 1).every(dn => collapsedDays[dn]) ? '全部展开 ▾' : '全部收起 ▴'}
                        </button>
                      </div>
                    </div>
                    <div class="ws-days-list">
                      ${Array.from({ length: ws.days }, (_, di) => {
                        const dayNum = di + 1;
                        const isCollapsed = !!collapsedDays[dayNum];
                        const dayISO = addDaysISO(ws.startDate, di);
                        const dw = wxCached && wxCached.days ? wxCached.days.find(x => x.day === dayNum) : null;
                        const rows = (ws.jSchedule || []).filter(x => Number(x.day) === dayNum).sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
                        const load = calcDayLoad(ws, dayNum, true);
                        const briefTxt = rows.length
                          ? `${rows.map(r => r.title).slice(0, 3).join(' → ')}${rows.length > 3 ? ` 等${rows.length}处` : `（${rows.length}处）`}`
                          : '☕ 自由活动';
                        return `
                        <div class="ws-day-card ${isCollapsed ? 'is-collapsed' : ''} ${pickedPlace ? 'is-pick-target' : ''}" data-drop-day="${dayNum}">
                          <div class="ws-day-hd" data-toggle-day="${dayNum}" style="cursor:pointer">
                            <strong>Day ${dayNum}</strong>
                            <span>${formatCNDateWithWeekday(dayISO)}</span>
                            <span class="ws-day-wx-pill" data-day-wx="${dayNum}">${dw ? `${dw.ico} ${dw.tMin}°~${dw.tMax}° ${dw.text}` : ''}</span>
                            <button type="button" class="ws-day-collapse-btn" data-toggle-day="${dayNum}" title="${isCollapsed ? '展开编辑本日' : '收起本日方便浏览其他天'}">
                              ${isCollapsed ? '展开 ▾' : '收起 ▴'}
                            </button>
                          </div>
                          ${isCollapsed ? `
                            <div class="ws-day-brief" data-toggle-day="${dayNum}">${escHtml(briefTxt)}</div>
                          ` : `
                            ${renderDayLogisticsBar(card, ws, di)}
                            ${renderDayStaminaBar(load, stProf)}
                            <div class="ws-anc-list">
                              ${rows.map(r => {
                                const im = findItemMeta(ws, `${r.title} ${r.note}`, r);
                                const isPickedRow = pickedPlace && pickedPlace._srcKey === `jm:${r.id}`;
                                return `
                                <div class="ws-j-row ws-drag-item ${isPickedRow ? 'is-picked' : ''}" draggable="true" data-j-drag="${r.id}">
                                  <span class="ws-drag-grip ${isPickedRow ? 'is-picked' : ''}" title="${isPickedRow ? '点击放下取消' : '按住拖动，或轻点拿起换天'}">${isPickedRow ? '✋' : '⋮⋮'}</span>
                                  <input type="time" data-j-time="${r.id}" value="${r.time || '09:00'}"/>
                                  <input type="text" data-j-title="${r.id}" value="${String(r.title || '').replaceAll('"', '&quot;')}" placeholder="具体地点 / 店名"/>
                                  <input type="text" class="ws-j-note" data-j-note="${r.id}" value="${String(r.note || '').replaceAll('"', '&quot;')}" placeholder="片区/交通/预约备注"/>
                                  <span class="ws-pc-st ${im.stamina === 0 ? 'is-zero' : (im.stamina >= 5 ? 'is-high' : '')}" title="精力耗费">⚡${im.stamina}</span>
                                  <button type="button" class="ws-del-btn" data-j-del="${r.id}">×</button>
                                </div>`;
                              }).join('') || `<div class="ws-drop-hint">${pickedPlace ? `点击放入 Day ${dayNum}` : '☕ 默认自由活动'}</div>`}
                              ${pickedPlace ? `<button type="button" class="ws-drop-target-bar" data-drop-btn="${dayNum}">＋ 点击将「${pickedPlace.name}」${pickedPlace._fromDay === dayNum ? '保留在本日' : `移至 Day ${dayNum}`}</button>` : ''}
                            </div>
                            ${renderDayHotelInput(card, ws, dayNum)}`}
                        </div>`;
                      }).join('')}
                    </div>
                  </div>
                  <div class="ws-card">
                    <div class="ws-sec-head">
                      <div><h3 class="serif">逐笔预算账单</h3></div>
                    </div>
                    <div class="ws-exp-summary">
                      <div class="ws-exp-kpi"><span>已记账总额</span><strong>¥${spentSum.toLocaleString()}</strong></div>
                      <div class="ws-exp-kpi ${remain < 0 ? 'is-over' : ''}"><span>${remain < 0 ? '超出预算' : '剩余预算'}</span><strong>${remain < 0 ? '-' : ''}¥${Math.abs(remain).toLocaleString()}</strong></div>
                      <div class="ws-exp-kpi"><span>人均已记（${ws.companions.count}人）</span><strong>¥${perSpent.toLocaleString()}</strong></div>
                    </div>
                    <div class="ws-exp-list">
                      ${exps.map(x => `
                        <div class="ws-exp-row">
                          <span class="ws-exp-cat">${escHtml(x.cat)}</span>
                          <span>${escHtml(x.title)}</span>
                          <span style="font-size:11.5px;color:#a79e8d">· ${escHtml(x.payer || '我')}</span>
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
                  </div>
                </div>`;
            })();

        const allDaysLocked = lockedDaysCnt >= ws.days;
        const day1FlowTop = (ws.tripPrefs && ws.tripPrefs.day1Flow) || '';
        const logisticsTopHtml = `
          <div class="ws-sec-block ws-logistics-top">
            <div class="ws-step-banner">
              <div class="ws-step-banner-title"><span class="ws-step-banner-badge">STEP 1</span><span class="serif">第一步：推荐大交通与住宿</span></div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;flex-shrink:0">
                <button type="button" class="ws-btn-gold-outline" id="ws-rec-trans-btn" style="padding:5px 11px;font-size:12px">✈ 荐大交通</button>
                <button type="button" class="ws-btn-gold-outline" id="ws-rec-hotel-btn" style="padding:5px 11px;font-size:12px">🏨 荐住宿(上地图)</button>
                <button type="button" class="ws-btn-ghost" id="ws-parse-sms" style="padding:5px 10px;font-size:12px">✦ 识别短信</button>
              </div>
            </div>
            <div class="ws-book-grid">
              <label class="pl-field">
                <span class="ws-bk-lbl">✈ 往返大交通方向 <em class="ws-bk-st ${hasTrans ? 'is-ok' : ''}">${hasTrans ? '已定方向' : '先定或后荐'}</em></span>
                <input type="text" id="ws-bk-trans" value="${(ws.bookings.transport || '').replaceAll('"', '&quot;')}" placeholder="如：上海浦东 → 丽江三义机场 / MU523"/>
              </label>
              <label class="pl-field">
                <span class="ws-bk-lbl">🏨 主住宿片区 / 酒店 <em class="ws-bk-st ${hasHotel ? 'is-ok' : ''}">${hasHotel ? '已定片区' : '可点荐住宿上地图选'}</em></span>
                <input type="text" id="ws-bk-hotel" value="${(ws.bookings.hotel || '').replaceAll('"', '&quot;')}" placeholder="如：丽江古城南门 / 独克宗古城"/>
              </label>
            </div>
            <div class="ws-d1-flow-strip">
              <span>首日落地动线：</span>
              <button type="button" class="ws-d1-flow-btn ${day1FlowTop === 'hotel_first' ? 'on' : ''}" data-day1-flow="hotel_first">🏨 先去酒店放行李 → 游玩</button>
              <button type="button" class="ws-d1-flow-btn ${day1FlowTop === 'play_first' ? 'on' : ''}" data-day1-flow="play_first">🗺 落地直接开玩 → 晚间入住</button>
              ${ws.days > 2 ? `<button type="button" class="ws-d1-flow-btn ${showMultiStay ? 'on' : ''}" id="ws-toggle-multistay" style="margin-left:auto">🏕 多日换宿/营地${Object.values(ws.dayHotels || {}).filter(Boolean).length ? ` (${Object.values(ws.dayHotels || {}).filter(Boolean).length}晚)` : ''}</button>` : ''}
            </div>
            ${showMultiStay && ws.days > 2 ? `
              <div class="ws-stay-seg-list">
                ${Array.from({ length: ws.days - 1 }, (_, ni) => {
                  const dn = ni + 1;
                  const val = String((ws.dayHotels && (ws.dayHotels[dn] || ws.dayHotels[String(dn)])) || '').trim();
                  return `
                    <div class="ws-stay-seg-row">
                      <span style="color:#fde68a;font-weight:700;min-width:44px">D${dn} 晚</span>
                      <input type="text" class="arc-input" data-ms-day="${dn}" value="${val.replaceAll('"', '&quot;')}" placeholder="输入当晚换宿酒店 / 营地 / 山屋 / 沿途小镇（留空沿用主住宿）" style="flex:1;min-width:160px;padding:5px 8px;font-size:12px"/>
                      ${dn < ws.days - 1 ? `<button type="button" class="mini-btn" data-ms-next="${dn}" title="将本晚住宿顺延至下一晚" style="padding:3px 7px;font-size:11px">↓顺延</button>` : ''}
                      ${val ? `<button type="button" class="ws-del-btn" data-ms-clr="${dn}" title="清空">×</button>` : ''}
                    </div>`;
                }).join('')}
              </div>` : ''}
          </div>`;
        tabBodyHtml = `
          ${logisticsTopHtml}
          <div class="ws-planner-split ${deckViewMode === 'map' && !deckCollapsed ? 'is-map-split' : ''}">
            ${deckHtml}
            ${daysColumnHtml}
          </div>
          <div class="ws-route-next-bar">
            <button type="button" class="ws-btn-primary ws-route-next-btn ${allDaysLocked ? 'is-done' : ''}" id="ws-finalize-all-btn">
              ${allDaysLocked ? `✓ 已敲定全部 ${ws.days} 天行程，进入筹备清单 →` : `✓ 敲定全部 ${ws.days} 天行程，进入筹备清单 →`}
            </button>
          </div>`;
      }

      const curIsJ = (AtlasEngine.getProfileStats().profile.planStyle || 'P') === 'J';
      const endDateShort = formatCNDate(addDaysISO(ws.startDate, Math.max(0, ws.days - 1)));
      const dayColors = (typeof RouteMap !== 'undefined' && RouteMap.DAY_COLORS) ? RouteMap.DAY_COLORS : ['#2dd4bf', '#f59e0b', '#38bdf8', '#a78bfa', '#fb7185'];

      const renderReadyPureHtml = () => {
        const hotelTxt = (ws.bookings && ws.bookings.hotel) ? ws.bookings.hotel.trim() : '';
        const daysHtml = Array.from({ length: ws.days }, (_, di) => {
          const dayNum = di + 1;
          const dayISO = addDaysISO(ws.startDate, di);
          const dw = wxCached && wxCached.days ? wxCached.days.find(x => x.day === dayNum) : null;
          const dc = dayColors[di % dayColors.length];
          let stopsList = [];
          if (curIsJ) {
            stopsList = (ws.jSchedule || [])
              .filter(x => Number(x.day) === dayNum && String(x.title || '').trim())
              .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))
              .map(r => ({ title: r.title, time: r.time || '', note: r.note || '', meta: findItemMeta(ws, `${r.title} ${r.note}`, r) }));
          } else {
            const dObj = (ws.dayItems || []).find(x => Number(x.day) === dayNum) || (ws.dayItems && ws.dayItems[di]);
            stopsList = ((dObj && Array.isArray(dObj.anchors)) ? dObj.anchors : [])
              .filter(a => String(a || '').trim())
              .map(a => ({ title: String(a).trim(), time: '', note: '', meta: findItemMeta(ws, a) }));
          }
          return `
            <div class="ws-ready-day-card" data-ready-day="${dayNum}">
              <div class="ws-ready-day-hd">
                <i class="ws-day-dot" style="background:${dc}"></i>
                <strong>Day ${dayNum}</strong>
                <span>${formatCNDateWithWeekday(dayISO)}</span>
                <span class="ws-day-wx-pill" data-day-wx="${dayNum}">${dw ? `${dw.ico} ${dw.tMin}°~${dw.tMax}° ${dw.text}` : ''}</span>
              </div>
              ${renderDayLogisticsBar(card, ws, di)}
              <div class="ws-ready-stops">
                ${stopsList.length ? stopsList.map((st, si) => {
                  const cl = (typeof RouteMap !== 'undefined' && RouteMap.cleanPlaceName) ? RouteMap.cleanPlaceName(st.title) : st.title;
                  const ent = (typeof RouteMap !== 'undefined' && RouteMap.getNavEntry) ? RouteMap.getNavEntry(ws, st.title) : null;
                  const gc = ws.geoCache && ws.geoCache[cl];
                  const dm = (ws.placeDeck || []).find(p => p && (p.name === cl || st.title.includes(p.name)));
                  const locNm = card.regionId !== 'china' ? String((ent && ent.entryLocalName) || (gc && gc.localName) || (dm && dm.localName) || '').trim() : '';
                  const entDisp = ent ? (card.regionId !== 'china' ? (ent.entryLocalName || ent.entryQuery) : ent.entryQuery) : '';
                  const navQ = entDisp || (locNm ? locNm : `${card.title} ${st.title}`);
                  return `
                  <div class="ws-ready-stop" data-map-focus="${dayNum}:${si}" title="点击在地图上定位该地点">
                    <i class="ws-ready-dot" style="background:${dc}"></i>
                    ${st.time ? `<span class="tut-time-tag">${st.time}</span>` : ''}
                    <div class="ws-ready-stop-txt">
                      <strong>${escHtml(st.title)}</strong>
                      ${entDisp ? `<span style="display:block;font-size:11.5px;color:#7ef2d6;margin-top:2px">🚪 打车定位：${escHtml(entDisp)}</span>` : ''}
                      ${locNm && locNm !== entDisp ? `<span class="ws-ready-local">${escHtml(locNm)}</span>` : ''}
                      ${st.note ? `<em>${escHtml(st.note)}</em>` : ''}
                    </div>
                    <span class="ws-pc-st ${st.meta.stamina === 0 ? 'is-zero' : (st.meta.stamina >= 5 ? 'is-high' : '')}">⚡${st.meta.stamina}</span>
                    <a class="ws-ms-link" href="${buildPlaceNavUrl(card, navQ)}" data-native-nav="${escHtml(st.title)}" data-native-loc="${escHtml(locNm)}" target="_blank" rel="noopener">📍 导航</a>
                    <button type="button" class="ws-ms-link" data-ride-nav="${escHtml(st.title)}" data-ride-loc="${escHtml(locNm)}" title="一键打车前往">🚕</button>
                  </div>`;
                }).join('') : `<div class="ws-ready-rest">自由休整 / 随性漫步</div>`}
              </div>
            </div>`;
        }).join('');

        return `
          <div class="ws-ready-anchor">
            <span>📅 ${formatCNDate(ws.startDate)}–${endDateShort} · ${ws.days}天${Math.max(1, ws.days - 1)}晚 · ${ws.companions.mode}${ws.companions.count}人</span>
            <span>✈ ${escHtml(inferOriginRoute(card, ws))}</span>
            ${hotelTxt ? `<span>🏨 ${escHtml(hotelTxt)} <a class="ws-ms-link" href="${buildPlaceNavUrl(card, hotelTxt)}" data-native-nav="${escHtml(hotelTxt)}" target="_blank" rel="noopener">导航</a></span>` : ''}
            <button type="button" class="ws-btn-secondary ws-export-inline" id="ws-refine-entry-btn" title="AI 精修大型景区具体打车与导航入口">🚪 ${ws.navEntries && Object.keys(ws.navEntries).length ? `入口已精修(${Object.keys(ws.navEntries).length})` : '精修景区入口'}</button>
            <button type="button" class="ws-btn-secondary ws-export-inline" id="ws-nav-pref-btn" title="切换手机端默认拉起的地图 App">🧭 ${typeof RouteMap !== 'undefined' && RouteMap.getNavPrefLabel ? RouteMap.getNavPrefLabel(card) : '选地图App'}</button>
            <button type="button" class="ws-btn-secondary ws-export-inline" id="ws-ready-export">📄 导出攻略</button>
          </div>
          <div class="ws-ready-split">
            <div class="ws-map-card"><div id="ws-route-map-host"></div></div>
            <div class="ws-ready-days">${daysHtml}</div>
          </div>
          <details class="ws-ready-more">
            <summary>▸ 展开已完成的筹备清单（${doneCnt}/${ms.length}）与更多操作</summary>
            <div class="ws-ready-more-body">
              <div class="ws-ready-ms-mini">
                ${ms.map(m => `<span class="${m.done ? 'is-ok' : ''}">${m.done ? '✓' : '○'} ${m.title}</span>`).join('')}
              </div>
              <div class="ws-ready-more-actions">
                <button type="button" class="ws-btn-secondary" id="ws-ready-export2">📄 导出含地图攻略</button>
                <button type="button" class="ws-btn-ghost" id="ws-ready-ics">📅 导出手机日历</button>
                <button type="button" class="ws-btn-ghost" id="ws-ready-poster">✦ 邀请同伴一起规划</button>
                <button type="button" class="ws-btn-ghost" id="ws-ready-to-edit">✎ 切回编辑态</button>
              </div>
            </div>
          </details>`;
      };

      ov.innerHTML = `
        <header class="ws-topbar is-clean ${readyMode ? 'is-ready-bar' : ''}">
          <button type="button" class="ws-tb-icon-btn" id="ws-close" title="返回">←</button>
          <div class="ws-top-center">
            <div class="ws-top-line1">
              <h2 class="serif">${card.title}</h2>
              ${!readyMode ? `<span class="ws-top-pct">图纸 ${pct}%</span>` : ''}
            </div>
            ${readyMode ? `<div class="ws-top-sub">✦ 图纸定稿 · 待出行 · ${countdownTxt}</div>` : `<div class="ws-top-prog"><i style="width:${pct}%"></i></div>`}
          </div>
          <div class="ws-top-right-grp">
            ${ws.readyToDepart ? `
              <div class="ws-mode-switch" role="tablist" aria-label="图纸视图切换">
                <button type="button" class="ws-mode-btn ${!readyMode ? 'on' : ''}" id="ws-enter-edit">✎ 改图纸</button>
                <button type="button" class="ws-mode-btn is-final ${readyMode ? 'on' : ''}" id="ws-back-ready">🗺 定稿图纸</button>
              </div>` : ''}
            <div class="ws-top-more-wrap">
              <button type="button" class="ws-tb-icon-btn" id="ws-more-btn" title="更多操作">···</button>
              ${showMoreMenu ? `
                <div class="ws-more-popover" id="ws-more-pop">
                  <button type="button" id="ws-menu-guide">📄 导出完整攻略（含地图）</button>
                  <button type="button" id="ws-menu-poster">✦ 邀请同伴一起规划</button>
                  <button type="button" id="ws-menu-setup">📅 修改档期与同行人</button>
                  <button type="button" id="ws-menu-ics">📆 导出手机日历提醒</button>
                  ${isInActive ? `<button type="button" id="ws-menu-lit" class="is-gold">✦ 完成浇筑 · 收入收藏</button>` : ''}
                </div>` : ''}
            </div>
          </div>
        </header>
        <div class="ws-scroll-pane">
          <div class="ws-body is-clean-flow">
            ${readyMode ? renderReadyPureHtml() : `
              ${!editingSetup ? `
                <div class="ws-trip-strip">
                  <div class="ws-trip-strip-info">
                    <strong>${formatCNDate(ws.startDate)}–${endDateShort}</strong>
                    <span>${ws.days}天${Math.max(1, ws.days - 1)}晚 · ${ws.companions.mode}${ws.companions.count}人${ws.tripPrefs && ws.tripPrefs.hotelMode ? ` · ${ws.tripPrefs.hotelMode === 'single' ? '住一家' : (ws.tripPrefs.hotelMode === 'loop' ? '跨城换宿' : '可换宿')}` : ''} · ${countdownTxt}</span>
                  </div>
                  <button type="button" class="ws-strip-edit" id="ws-edit-setup">修改 ▾</button>
                </div>
                <nav class="ws-seg-tabs" role="tablist">
                  <button type="button" class="ws-seg-tab ${activeTab === 'route' ? 'on' : ''}" data-ws-tab="route">行程规划 <em>${lockedDaysCnt}/${ws.days}</em></button>
                  <button type="button" class="ws-seg-tab ${activeTab === 'timeline' ? 'on' : ''}" data-ws-tab="timeline">筹备清单 <em>${doneCnt}/${ms.length}</em></button>
                </nav>` : ''}
              ${!isInActive ? `<button type="button" class="ws-btn-primary" id="ws-lock-card" style="width:100%">✦ 选定此卡加入在途浇筑</button>` : ''}
              <div class="ws-tab-panel">${tabBodyHtml}</div>
            `}
          </div>
        </div>
        ${!readyMode && !editingSetup && activeTab === 'route' && pickedPlace ? `
          <div class="ws-pick-dock">
            <div class="ws-pick-dock-top">
              <span>✋ 已拿起「<strong>${escHtml(String(pickedPlace.name).slice(0, 18))}</strong>」${pickedPlace._fromDay ? `（来自 D${pickedPlace._fromDay}）` : ''}</span>
              <button type="button" id="ws-dock-cancel">放下 / 取消</button>
            </div>
            <div class="ws-pick-dock-days">
              <span class="ws-dock-lbl">直达放入：</span>
              ${Array.from({ length: ws.days }, (_, idx) => {
                const dn = idx + 1;
                const isSame = pickedPlace._fromDay === dn;
                return `<button type="button" class="ws-dock-day ${isSame ? 'is-same' : ''}" data-dock-day="${dn}">${isSame ? `D${dn}·当前` : `→ D${dn}`}</button>`;
              }).join('')}
            </div>
          </div>` : ''}`;

      const applyStayCandidate = (sc, mode, dayNums) => {
        if (!sc || !sc.area) return;
        const label = sc.area.endsWith('酒店') || sc.area.endsWith('民宿') ? sc.area : `${sc.area}附近酒店`;
        ws.geoCache = ws.geoCache || {};
        if (sc.lat != null && sc.lng != null && typeof RouteMap !== 'undefined' && RouteMap.isReasonableCoord(Number(sc.lat), Number(sc.lng), card)) {
          const clArea = RouteMap.cleanPlaceName(sc.area);
          const clLbl = RouteMap.cleanPlaceName(label);
          const cached = ws.geoCache[clArea] || { lat: Number(sc.lat), lng: Number(sc.lng), localName: sc.localName || '', coordSys: 'wgs84', src: 'ai' };
          if (clLbl && !ws.geoCache[clLbl]) ws.geoCache[clLbl] = Object.assign({}, cached);
        }
        if (mode === 'days' && Array.isArray(dayNums) && dayNums.length) {
          ws.dayHotels = ws.dayHotels || {};
          dayNums.forEach(dn => { ws.dayHotels[dn] = label; });
          if (!ws.bookings.hotel) ws.bookings.hotel = label;
          showToast(`✓ 已敲定 ${dayNums.map(n => `D${n}`).join('/')} 住宿：${sc.area}`);
        } else {
          ws.bookings = ws.bookings || {};
          ws.bookings.hotel = label;
          showToast(`✓ 已敲定全程主住宿：${sc.area}`);
        }
        persist();
        render(false, true);
      };

      const scrollPane = ov.querySelector('.ws-scroll-pane');
      const mapHost = ov.querySelector('#ws-route-map-host');
      if (wantKeep && liveMapNode && mapHost && activeMapCtrl) {
        mapHost.replaceWith(liveMapNode);
        if (typeof activeMapCtrl.refreshData === 'function') activeMapCtrl.refreshData();
      } else {
        if (liveMapNode) destroyMap();
        if (mapHost && typeof RouteMap !== 'undefined') {
          lastMapReadyMode = readyMode;
          activeMapCtrl = RouteMap.mount(mapHost, {
          card, ws, isJMode: curIsJ,
          showDeck: !readyMode,
          onPersist: () => persist(),
          onDayFilter: dNum => {
            ov.querySelectorAll('[data-ready-day]').forEach(el => {
              el.classList.toggle('is-dim', dNum !== 0 && Number(el.dataset.readyDay) !== dNum);
            });
          },
          onAssignPlace: !readyMode ? (place, dayNum) => {
            addPlaceToDay(ws, place, dayNum, null);
            pickedPlace = null;
            persist();
            render(false, true);
            showToast(`已分配至 Day ${dayNum}：${place.name}`);
          } : null,
          onAssignBatch: !readyMode ? (placesList, dayNum) => {
            const list = Array.isArray(placesList) ? placesList.filter(Boolean) : [];
            if (!list.length) return;
            list.forEach(p => addPlaceToDay(ws, p, dayNum, null));
            pickedPlace = null;
            persist();
            render(false, true);
            showToast(`已按序放入 Day ${dayNum}（${list.length}处）`);
          } : null,
          onMoveStop: !readyMode ? (fromD, stopIdx, toD) => {
            if (curIsJ) {
              const rows = (ws.jSchedule || [])
                .filter(x => Number(x.day) === fromD && String(x.title || '').trim())
                .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
              const row = rows[stopIdx];
              if (!row) return;
              row.day = toD;
              persist();
              render(false, true);
              showToast(`已将「${row.title}」改至 Day ${toD}`);
            } else {
              const srcObj = (ws.dayItems || []).find(x => Number(x.day) === fromD) || ws.dayItems[fromD - 1];
              const dstObj = (ws.dayItems || []).find(x => Number(x.day) === toD) || ws.dayItems[toD - 1];
              if (!srcObj || !dstObj || !Array.isArray(srcObj.anchors)) return;
              let seen = 0, realIdx = -1;
              for (let k = 0; k < srcObj.anchors.length; k++) {
                if (String(srcObj.anchors[k] || '').trim()) {
                  if (seen === stopIdx) { realIdx = k; break; }
                  seen++;
                }
              }
              if (realIdx < 0) return;
              const [moved] = srcObj.anchors.splice(realIdx, 1);
              dstObj.anchors = dstObj.anchors || [];
              dstObj.anchors.push(moved);
              persist();
              render(false, true);
              showToast(`已将「${moved}」改至 Day ${toD}`);
            }
          } : null,
          onToggleStopDay: !readyMode ? (stopInfo, targetDay, shouldAdd) => {
            const cl = stopInfo.clean;
            const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
            const dm = deck.find(p => p && (p.name === cl || RouteMap.cleanPlaceName(p.name) === cl));
            if (shouldAdd) {
              const targetObj = (ws.dayItems || []).find(x => Number(x.day) === targetDay) || ws.dayItems[targetDay - 1];
              const alreadyIn = targetObj && (targetObj.anchors || []).some(a => RouteMap.cleanPlaceName(a) === cl);
              if (alreadyIn) {
                showToast(`「${cl}」已在 Day ${targetDay} 中`);
                return;
              }
              addPlaceToDay(ws, dm || { name: cl, area: '', stamina: 2 }, targetDay);
              persist();
              render(false, true);
              showToast(`已同时加入 Day ${targetDay}（多天同玩）：${cl}`);
            } else {
              const targetObj = (ws.dayItems || []).find(x => Number(x.day) === targetDay) || ws.dayItems[targetDay - 1];
              if (targetObj && Array.isArray(targetObj.anchors)) {
                targetObj.anchors = targetObj.anchors.filter(a => RouteMap.cleanPlaceName(a) !== cl);
              }
              if (Array.isArray(ws.jSchedule)) {
                ws.jSchedule = ws.jSchedule.filter(r => !(Number(r.day) === targetDay && RouteMap.cleanPlaceName(r.title) === cl));
              }
              persist();
              render(false, true);
              showToast(`已从 Day ${targetDay} 移出：${cl}`);
            }
          } : null,
          onPickStayCandidate: !readyMode ? (sc, mode, dayNums) => applyStayCandidate(sc, mode, dayNums) : null,
          onQuickRecommendCat: !readyMode ? catObj => {
            if (typeof AIPlanner !== 'undefined' && AIPlanner.openPlaceDeckModal) {
              AIPlanner.openPlaceDeckModal({
                card, ws, weather: wxCached,
                presetCat: catObj ? catObj.key : '',
                autoFetch: Boolean(catObj),
                onAddPlaces: (newPlaces, targetDay) => {
                  ws.placeDeck = ws.placeDeck || [];
                  ws.geoCache = ws.geoCache || {};
                  const existingNames = new Set(ws.placeDeck.map(x => x.name));
                  newPlaces.forEach(p => {
                    if (!existingNames.has(p.name)) { ws.placeDeck.push(p); existingNames.add(p.name); }
                    if (p.lat != null && p.lng != null && RouteMap.isReasonableCoord(Number(p.lat), Number(p.lng), card)) {
                      const cl = RouteMap.cleanPlaceName(p.name);
                      const oldGeo = cl && ws.geoCache[cl];
                      if (cl && !(oldGeo && (oldGeo.src === 'amap' || oldGeo.src === 'osm'))) {
                        ws.geoCache[cl] = { lat: Number(p.lat), lng: Number(p.lng), localName: p.localName || '', localChecked: Boolean(p.localName), coordSys: 'wgs84', src: 'ai' };
                      }
                    }
                    if (targetDay) addPlaceToDay(ws, p, targetDay);
                  });
                  persist();
                  render(false, false);
                  showToast(`已定向加入 ${newPlaces.length} 处${catObj ? `【${catObj.full}】` : ''}地点到地图`);
                },
                onApplyPlan: () => { deckViewMode = 'map'; deckCollapsed = false; persist(); render(true); }
              });
            }
          } : null
        });
        }
      }
      ov.querySelectorAll('[data-native-nav]').forEach(a => {
        a.onclick = ev => {
          ev.stopPropagation();
          if (typeof RouteMap !== 'undefined' && RouteMap.openNativeNav) {
            ev.preventDefault();
            RouteMap.openNativeNav({
              card, ws,
              query: a.dataset.nativeNav || '',
              localName: a.dataset.nativeLoc || ''
            });
          }
        };
      });
      ov.querySelectorAll('[data-ride-nav]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          if (typeof RouteMap !== 'undefined' && RouteMap.openRideHailing) {
            RouteMap.openRideHailing({
              card, ws,
              query: btn.dataset.rideNav || '',
              localName: btn.dataset.rideLoc || ''
            });
          }
        };
      });
      const navPrefBtn = ov.querySelector('#ws-nav-pref-btn');
      if (navPrefBtn) navPrefBtn.onclick = () => {
        if (typeof RouteMap !== 'undefined' && RouteMap.openNativeNav) {
          RouteMap.openNativeNav({
            card, ws, query: '', forceChoose: true,
            onPrefChanged: () => { navPrefBtn.textContent = `🧭 ${RouteMap.getNavPrefLabel(card)}`; }
          });
        }
      };
      ov.querySelectorAll('[data-map-focus]').forEach(row => {
        row.onclick = () => {
          const [dn, si] = row.dataset.mapFocus.split(':').map(Number);
          if (activeMapCtrl) activeMapCtrl.focusStop(dn, si);
        };
      });
      const enterEditBtn = ov.querySelector('#ws-enter-edit');
      if (enterEditBtn) enterEditBtn.onclick = () => { readyMode = false; editingSetup = false; render(true); };
      const readyToEditBtn = ov.querySelector('#ws-ready-to-edit');
      if (readyToEditBtn) readyToEditBtn.onclick = () => { readyMode = false; editingSetup = false; render(true); };
      const backReadyBtn = ov.querySelector('#ws-back-ready');
      if (backReadyBtn) backReadyBtn.onclick = () => { readyMode = true; editingSetup = false; showMoreMenu = false; render(true); };
      const openExportGuide = () => {
        persist();
        if (typeof TripGuideExport !== 'undefined') TripGuideExport.openModal(card, ws, wxCached);
      };
      const rExp1 = ov.querySelector('#ws-ready-export');
      if (rExp1) rExp1.onclick = openExportGuide;
      const rExp2 = ov.querySelector('#ws-ready-export2');
      if (rExp2) rExp2.onclick = openExportGuide;
      const mGuide = ov.querySelector('#ws-menu-guide');
      if (mGuide) mGuide.onclick = () => { showMoreMenu = false; render(); openExportGuide(); };
      const rIcsBtn = ov.querySelector('#ws-ready-ics');
      if (rIcsBtn) rIcsBtn.onclick = () => { persist(); exportTripICS(card, ws); };
      const rPosterBtn = ov.querySelector('#ws-ready-poster');
      if (rPosterBtn) rPosterBtn.onclick = () => { persist(); openInvitePosterModal(card, ws); };
      ov.querySelectorAll('[data-deck-view]').forEach(btn => {
        btn.onclick = () => {
          const mode = btn.dataset.deckView;
          if (deckViewMode === mode && !deckCollapsed) return;
          deckViewMode = mode;
          deckCollapsed = false;
          render();
        };
      });
      const toggleCompactBtn = ov.querySelector('#ws-toggle-compact');
      if (toggleCompactBtn) toggleCompactBtn.onclick = () => { forceFullCards = !forceFullCards; render(); };
      const closeAll = () => { persist(); removeOv(); if (onChanged) onChanged(); };
      const triggerLightUp = () => {
        if (!activeSlot) return;
        persist(); removeOv();
        openLightUpModal({
          uid: activeSlot.uid, card, isBackfill: false,
          onDone: res => { if (onChanged) onChanged(); showAwakenCeremony(card, res, false); }
        });
      };
      ov._onEscClose = closeAll;
      ov.onclick = e => {
        if (showMoreMenu && !e.target.closest('.ws-top-more-wrap')) { showMoreMenu = false; render(); }
      };
      ov.querySelector('#ws-close').onclick = closeAll;
      const spiritBtn = ov.querySelector('#ws-spirit-btn');
      if (spiritBtn) spiritBtn.onclick = e => {
        e.stopPropagation();
        if (typeof StarCompanion !== 'undefined') {
          const topic = readyMode ? 'ready' : (editingSetup ? 'setup' : (activeTab === 'timeline' ? 'timeline' : 'route'));
          StarCompanion.openDialogSheet(topic);
        }
      };
      const moreBtn = ov.querySelector('#ws-more-btn');
      if (moreBtn) moreBtn.onclick = e => { e.stopPropagation(); showMoreMenu = !showMoreMenu; render(); };
      const mPoster = ov.querySelector('#ws-menu-poster');
      if (mPoster) mPoster.onclick = () => { showMoreMenu = false; persist(); render(); openInvitePosterModal(card, ws); };
      const mSetup = ov.querySelector('#ws-menu-setup');
      if (mSetup) mSetup.onclick = () => { showMoreMenu = false; editingSetup = true; render(true); };
      const mIcs = ov.querySelector('#ws-menu-ics');
      if (mIcs) mIcs.onclick = () => { showMoreMenu = false; persist(); render(); exportTripICS(card, ws); };
      const mLit = ov.querySelector('#ws-menu-lit');
      if (mLit) mLit.onclick = triggerLightUp;

      const refineEntryBtn = ov.querySelector('#ws-refine-entry-btn');
      if (refineEntryBtn) refineEntryBtn.onclick = () => {
        if (typeof AIPlanner !== 'undefined' && AIPlanner.openEntryRefineModal) {
          AIPlanner.openEntryRefineModal({
            card, ws,
            confirmLabel: '✓ 保存入口定位',
            onApplied: cnt => {
              persist();
              render(false);
              showToast(cnt > 0 ? `✓ 已精修 ${cnt} 处景区打车入口` : '✓ 入口核验完成');
            }
          });
        }
      };
      const finAllBtn = ov.querySelector('#ws-finalize-all-btn');
      if (finAllBtn) finAllBtn.onclick = () => {
        const goTimeline = (refinedCnt = 0) => {
          ws.dayLocked = ws.dayLocked || {};
          for (let d = 1; d <= ws.days; d++) ws.dayLocked[d] = true;
          pickedPlace = null;
          activeTab = 'timeline';
          persist();
          render(true);
          showToast(refinedCnt > 0
            ? `✓ 已敲定全部 ${ws.days} 天行程并精修 ${refinedCnt} 处景区入口`
            : `✓ 已敲定全部 ${ws.days} 天行程，进入筹备清单`);
        };
        if (typeof AIPlanner !== 'undefined' && AIPlanner.openEntryRefineModal) {
          AIPlanner.openEntryRefineModal({
            card, ws,
            incremental: true,
            confirmLabel: '✓ 应用入口并进入筹备清单',
            onApplied: cnt => goTimeline(cnt),
            onSkip: () => goTimeline(0)
          });
        } else {
          goTimeline(0);
        }
      };

      const editSetupBtn = ov.querySelector('#ws-edit-setup');
      if (editSetupBtn) editSetupBtn.onclick = () => { editingSetup = true; render(true); };
      const confirmSetupBtn = ov.querySelector('#ws-confirm-setup');
      if (confirmSetupBtn) confirmSetupBtn.onclick = () => {
        const sh = ov.querySelector('#ws-setup-hotel');
        if (sh && sh.value.trim()) {
          ws.bookings = ws.bookings || {};
          ws.bookings.hotel = sh.value.trim();
          (ws.milestones || []).forEach(m => { if (/酒店|民宿|特色宿|住宿/.test(m.title)) m.done = true; });
        }
        ws.setupConfirmed = true;
        editingSetup = false;
        activeTab = 'route';
        persist();
        render(true);
        showToast('本次行程边界已定好！接下来开始图纸设计');
      };
      const toggleDeckBtn = ov.querySelector('#ws-toggle-deck');
      if (toggleDeckBtn) toggleDeckBtn.onclick = () => { deckCollapsed = !deckCollapsed; render(); };
      const toggleManualBtn = ov.querySelector('#ws-toggle-manual');
      if (toggleManualBtn) toggleManualBtn.onclick = () => { showManualAdd = !showManualAdd; render(); };

      const lockBtn = ov.querySelector('#ws-lock-card');
      if (lockBtn) {
        lockBtn.onclick = () => {
          const r = AtlasEngine.lockCard(card.id);
          if (!r.ok) return showToast(r.msg);
          AtlasEngine.updateSlotWorkspace(card.id, ws);
          showToast(`【${card.title}】已加入在途浇筑并同步筹备方案`);
          removeOv();
          open(card, onChanged);
        };
      }
      ov.querySelectorAll('[data-ws-tab]').forEach(b => {
        b.onclick = () => { activeTab = b.dataset.wsTab; showMoreMenu = false; render(true); };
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
          // 局部 DOM 热更新（<0.3ms，免整树 innerHTML 重排），仅在全部完成态切换时刷新横幅
          if (nowAllReady === prevReady) {
            const row = cb.closest('.ws-ms-row');
            if (row) row.classList.toggle('is-done', cb.checked);
            const curDone = ws.milestones.filter(m => m.done).length;
            const curPct = Math.round(((curDone + lockedDaysCnt) / Math.max(1, ws.milestones.length + ws.days)) * 100);
            const bar = ov.querySelector('.ws-prog-bar i');
            if (bar) bar.style.width = `${curPct}%`;
            return;
          }
          render(false, true);
        };
      });
      ov.querySelectorAll('[data-ms-owner]').forEach(sel => {
        sel.onchange = () => { ws.milestones[Number(sel.dataset.msOwner)].owner = sel.value; persist(); };
      });
      ov.querySelectorAll('[data-ms-del]').forEach(btn => {
        btn.onclick = () => { ws.milestones.splice(Number(btn.dataset.msDel), 1); persist(); render(); };
      });
      ov.querySelectorAll('[data-ms-voucher]').forEach(btn => {
        btn.onclick = () => {
          const item = ws.milestones[Number(btn.dataset.msVoucher)];
          if (!item) return;
          openVoucherModal(item, () => {
            persist();
            render();
            showToast('✓ 凭证信息已离线保存');
          });
        };
      });
      const smartChkBtn = ov.querySelector('#ws-smart-checklist');
      if (smartChkBtn) smartChkBtn.onclick = async () => {
        if (typeof AIPlanner === 'undefined' || !AIPlanner.fetchSmartChecklist) return;
        const origTxt = smartChkBtn.textContent;
        smartChkBtn.disabled = true;
        smartChkBtn.textContent = '⏳ 匹配行程中…';
        try {
          const res = await AIPlanner.fetchSmartChecklist({ card, ws, weather: wxCached });
          const kept = (ws.milestones || []).filter(m => m.voucherImg || m.voucherNote);
          const fresh = (res.items || []).map((it, i) => ({
            id: `ms_ai_${Date.now().toString(36)}_${i}`,
            cat: String(it.cat || '').slice(0, 8),
            offsetDays: Math.max(0, Math.min(180, Number(it.offsetDays) || 7)),
            title: String(it.title || '').trim(),
            hint: String(it.hint || '').trim(),
            needVoucher: Boolean(it.needVoucher),
            owner: members[0] || '我',
            done: false
          })).filter(x => x.title);
          const merged = [...kept];
          fresh.forEach(it => {
            if (!merged.some(k => k.title === it.title)) merged.push(it);
          });
          merged.sort((a, b) => (b.offsetDays || 0) - (a.offsetDays || 0));
          ws.milestones = merged;
          ws.checklistSummary = res.summary || '';
          persist();
          render();
          showToast(`✦ 已按当前行程智能匹配 ${fresh.length} 项筹备清单`);
        } catch (err) {
          smartChkBtn.disabled = false;
          smartChkBtn.textContent = origTxt;
          showToast(err.message || '智能匹配失败，请稍后重试');
        }
      };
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
          else if (/家庭/.test(ws.companions.mode) && ws.companions.count < 3) ws.companions.count = 3;
          persist(); render();
        };
      });
      ov.querySelectorAll('[data-stay-order]').forEach(btn => {
        btn.onclick = () => {
          ws.tripPrefs = ws.tripPrefs || { hotelMode: 'single', stayOrder: 'itinerary_first', focusTags: [], note: '' };
          ws.tripPrefs.stayOrder = btn.dataset.stayOrder;
          persist(); render();
        };
      });
      const setupHotelIn = ov.querySelector('#ws-setup-hotel');
      if (setupHotelIn) setupHotelIn.onchange = () => {
        ws.bookings = ws.bookings || {};
        ws.bookings.hotel = setupHotelIn.value.trim();
        persist();
      };
      ov.querySelectorAll('[data-hotel-mode]').forEach(btn => {
        btn.onclick = () => {
          ws.tripPrefs = ws.tripPrefs || { hotelMode: 'single', focusTags: [], note: '' };
          ws.tripPrefs.hotelMode = btn.dataset.hotelMode;
          persist(); render();
        };
      });
      const tnIn = ov.querySelector('#ws-trip-note');
      if (tnIn) tnIn.onchange = () => {
        ws.tripPrefs = ws.tripPrefs || { hotelMode: 'single', focusTags: [], note: '' };
        ws.tripPrefs.note = tnIn.value.trim();
        persist();
      };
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
        ws.geoCache = ws.geoCache || {};
        const existingNames = new Set(ws.placeDeck.map(x => x.name));
        newPlaces.forEach(p => {
          if (!existingNames.has(p.name)) {
            ws.placeDeck.push(p);
            existingNames.add(p.name);
          }
          if (p.lat != null && p.lng != null && typeof RouteMap !== 'undefined' && RouteMap.isReasonableCoord(Number(p.lat), Number(p.lng), card)) {
            const cl = RouteMap.cleanPlaceName(p.name);
            const oldGeo = cl && ws.geoCache[cl];
            if (cl && !(oldGeo && (oldGeo.src === 'amap' || oldGeo.src === 'osm'))) {
              ws.geoCache[cl] = { lat: Number(p.lat), lng: Number(p.lng), localName: p.localName || '', localChecked: Boolean(p.localName), coordSys: 'wgs84', src: 'ai' };
            }
          }
          if (targetDay) addPlaceToDay(ws, p, targetDay);
        });
        if (!targetDay && newPlaces.length) { deckViewMode = 'map'; deckCollapsed = false; }
        persist();
        render(!targetDay);
        showToast(targetDay ? `已排入 Day ${targetDay}（${newPlaces.length}处）` : `已装入 ${newPlaces.length} 处到地图`);
      };

      const deckAiBtn = ov.querySelector('#ws-deck-ai-btn');
      if (deckAiBtn) deckAiBtn.onclick = () => {
        if (typeof AIPlanner !== 'undefined' && AIPlanner.openPlaceDeckModal) {
          AIPlanner.openPlaceDeckModal({
            card, ws, weather: wxCached,
            onAddPlaces: mergePlaces,
            onApplyPlan: () => { deckViewMode = 'map'; deckCollapsed = false; persist(); render(true); }
          });
        }
      };
      const importGuideBtn = ov.querySelector('#ws-import-guide-btn');
      if (importGuideBtn) importGuideBtn.onclick = () => {
        if (typeof AIPlanner !== 'undefined' && AIPlanner.openGuideImportModal) {
          AIPlanner.openGuideImportModal({ card, ws, onAddPlaces: mergePlaces });
        }
      };

      // #4 多日换宿 / 沿途营地事件绑定
      const msToggle = ov.querySelector('#ws-toggle-multistay');
      if (msToggle) msToggle.onclick = () => { showMultiStay = !showMultiStay; render(false, true); };
      ov.querySelectorAll('[data-ms-day]').forEach(inp => {
        inp.onchange = () => {
          const dn = Number(inp.dataset.msDay);
          const v = inp.value.trim();
          ws.dayHotels = ws.dayHotels || {};
          if (v) ws.dayHotels[dn] = v; else delete ws.dayHotels[dn];
          persist();
          if (activeMapCtrl) activeMapCtrl.refreshData();
        };
      });
      ov.querySelectorAll('[data-ms-next]').forEach(btn => {
        btn.onclick = () => {
          const dn = Number(btn.dataset.msNext);
          ws.dayHotels = ws.dayHotels || {};
          const v = String(ws.dayHotels[dn] || '').trim();
          if (!v) return showToast(`请先填好 D${dn} 晚住宿`);
          ws.dayHotels[dn + 1] = v;
          persist(); render(false, true);
          if (activeMapCtrl) activeMapCtrl.refreshData();
        };
      });
      ov.querySelectorAll('[data-ms-clr]').forEach(btn => {
        btn.onclick = () => {
          const dn = Number(btn.dataset.msClr);
          if (ws.dayHotels) delete ws.dayHotels[dn];
          persist(); render(false, true);
          if (activeMapCtrl) activeMapCtrl.refreshData();
        };
      });
      ov.querySelectorAll('[data-del-route]').forEach(btn => {
        btn.onclick = () => {
          const ri = Number(btn.dataset.delRoute);
          if (Array.isArray(ws.expeditionRoutes)) ws.expeditionRoutes.splice(ri, 1);
          persist(); render(false, true);
          if (activeMapCtrl) activeMapCtrl.refreshData();
        };
      });

      // #3 徒步 / 自驾 / 自然风光多日专题路线弹窗（整条路线落图 + 排入连续多日日程 + 自动写沿途换宿）
      const routeExpBtn = ov.querySelector('#ws-route-exp-btn');
      if (routeExpBtn) routeExpBtn.onclick = () => {
        const oldM = document.getElementById('ws-route-exp-modal');
        if (oldM) oldM.remove();
        let styleKey = 'trek', spanDays = 0, noteTxt = '', loading = false, err = '', routes = [], routeStarts = {};
        const firstEmptyDay = (() => {
          const hit = (ws.dayItems || []).find(d => !d.items || !d.items.length);
          return hit ? hit.day : 1;
        })();
        const mOv = document.createElement('div');
        mOv.id = 'ws-route-exp-modal'; mOv.className = 'planner-overlay'; mOv.style.zIndex = '370';
        const paintRouteModal = () => {
          mOv.innerHTML = `
            <div class="planner-modal pl-clean-modal" style="max-width:660px">
              <div class="pl-head">
                <div><h2 class="serif">🗺 多日专题路线 · ${escHtml(card.title)}</h2><p>AI 按经典走法直接推荐合适天数与沿途换宿，选定后一键落图排入连续日程</p></div>
                <button type="button" class="pl-close" id="re-x">×</button>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">
                <button type="button" class="mini-btn ${styleKey === 'trek' ? 'on' : ''}" data-re-st="trek">🥾 徒步/营地线</button>
                <button type="button" class="mini-btn ${styleKey === 'roadtrip' ? 'on' : ''}" data-re-st="roadtrip">🚗 自驾公路环线</button>
                <button type="button" class="mini-btn ${styleKey === 'scenic' ? 'on' : ''}" data-re-st="scenic">🏔 自然风光连贯线</button>
                <select id="re-days" class="arc-input" style="width:auto;padding:5px 8px;font-size:12.5px" title="默认由 AI 按经典路线直接推荐合适天数">
                  <option value="0" ${spanDays === 0 ? 'selected' : ''}>✨ 自动推荐天数</option>
                  ${[2, 3, 4, 5, 6, 7, 8, 10].map(n => `<option value="${n}" ${spanDays === n ? 'selected' : ''}>限定 ${n} 天</option>`).join('')}
                </select>
              </div>
              <div style="display:flex;gap:8px;margin-bottom:10px">
                <input type="text" id="re-note" class="arc-input" value="${noteTxt.replaceAll('"', '&quot;')}" placeholder="可选偏好（如：轻装住山屋 / 每天车程3h内 / 偏小众）" style="flex:1"/>
                <button type="button" class="craft-btn craft-gold" id="re-gen" style="padding:8px 16px;min-height:40px;font-size:13px" ${loading ? 'disabled' : ''}>${loading ? '⏳ 推荐中…' : '✦ 推荐经典路线'}</button>
              </div>
              ${err ? `<div class="ai-err-box">⚠ ${escHtml(err)}</div>` : ''}
              ${routes.map((rt, ri) => {
                const sd = routeStarts[ri] || firstEmptyDay;
                const endD = sd + (rt.spanDays || 2) - 1;
                const willExpand = endD > (ws.days || 1);
                return `
                <div class="ws-route-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                    <strong style="color:#ffe59e;font-size:14.5px">${rt.style === 'trek' ? '🥾' : (rt.style === 'roadtrip' ? '🚗' : '🏔')} ${escHtml(rt.name)}</strong>
                    <span style="font-size:12px;font-weight:700;color:#0b1322;background:linear-gradient(135deg,#6ee7b7,#38bdf8);padding:2px 9px;border-radius:99px">建议 ${rt.spanDays} 天</span>
                  </div>
                  <div style="font-size:12px;color:#9cf5df;margin-top:4px">${[rt.distanceTip, rt.daysReason].filter(Boolean).map(escHtml).join(' · ')}</div>
                  ${rt.summary ? `<div style="font-size:12px;color:#cbd5e1;margin:4px 0 8px">${escHtml(rt.summary)}</div>` : ''}
                  <div style="display:flex;flex-direction:column;gap:5px;max-height:220px;overflow-y:auto">
                    ${(rt.stops || []).map(st => `
                      <div style="font-size:12px;color:#f4ecd8;padding:4px 8px;border-radius:7px;background:rgba(8,12,24,.55)">
                        <strong style="color:#7ef2d6">D${sd + (st.dayOffset || 1) - 1}</strong> · ${escHtml(st.name)}${st.role ? ` [${escHtml(st.role)}]` : ''}
                        ${st.note ? `<span style="color:#94a3b8"> — ${escHtml(st.note)}</span>` : ''}
                        ${st.stayName ? `<div style="color:#fde68a;font-size:11.5px;margin-top:2px">🏕 晚宿：${escHtml(st.stayName)}${st.stayType ? ` (${escHtml(st.stayType)})` : ''}</div>` : ''}
                      </div>`).join('')}
                  </div>
                  <div style="margin-top:10px;display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap">
                    <select class="arc-input" data-re-start="${ri}" style="width:auto;padding:5px 8px;font-size:12.5px">
                      ${Array.from({ length: Math.max(1, ws.days || 1) }, (_, i) => i + 1).map(n => `<option value="${n}" ${sd === n ? 'selected' : ''}>从 Day ${n} 起</option>`).join('')}
                    </select>
                    <button type="button" class="craft-btn craft-gold" data-re-apply="${ri}" style="padding:7px 15px;min-height:38px;font-size:13px">✦ 排入 D${sd}–D${endD} 并落图${willExpand ? `（自动扩至${endD}天）` : ''}</button>
                  </div>
                </div>`;
              }).join('')}
            </div>`;
          mOv.onclick = e => { if (e.target === mOv) mOv.remove(); };
          mOv.querySelector('#re-x').onclick = () => mOv.remove();
          mOv.querySelectorAll('[data-re-st]').forEach(b => { b.onclick = () => { styleKey = b.dataset.reSt; paintRouteModal(); }; });
          mOv.querySelector('#re-days').onchange = e => { spanDays = Number(e.target.value) || 0; };
          mOv.querySelectorAll('[data-re-start]').forEach(sel => {
            sel.onchange = e => { routeStarts[Number(sel.dataset.reStart)] = Number(e.target.value) || 1; paintRouteModal(); };
          });
          mOv.querySelector('#re-note').oninput = e => { noteTxt = e.target.value; };
          mOv.querySelector('#re-gen').onclick = async () => {
            if (typeof AIPlanner === 'undefined' || !AIPlanner.fetchRouteExpedition) return;
            loading = true; err = ''; paintRouteModal();
            try {
              const res = await AIPlanner.fetchRouteExpedition({ card, ws, routeStyle: styleKey, spanDays, userNote: noteTxt });
              routes = res.routes || [];
              routeStarts = {};
            } catch (e) { err = e.message || '生成失败'; }
            loading = false; paintRouteModal();
          };
          mOv.querySelectorAll('[data-re-apply]').forEach(btn => {
            btn.onclick = () => {
              const ri = Number(btn.dataset.reApply);
              const rt = routes[ri];
              if (!rt) return;
              const startDay = routeStarts[ri] || firstEmptyDay;
              const needDays = startDay + (rt.spanDays || 2) - 1;
              let expanded = false;
              if (needDays > (ws.days || 1)) {
                ws.days = Math.min(21, needDays);
                ws.dayItems = ensureDayItems(card, ws);
                expanded = true;
              }
              ws.expeditionRoutes = Array.isArray(ws.expeditionRoutes) ? ws.expeditionRoutes : [];
              ws.expeditionRoutes.push({ ...rt, startDay });
              ws.dayHotels = ws.dayHotels || {};
              ws.geoCache = ws.geoCache || {};
              ws.placeDeck = ws.placeDeck || [];
              const exist = new Set(ws.placeDeck.map(x => x.name));
              (rt.stops || []).forEach(st => {
                const dn = Math.min(ws.days, startDay + Math.max(0, (Number(st.dayOffset) || 1) - 1));
                const pObj = { id: 'rt_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: st.name, localName: st.localName || '', area: rt.name, mapQuery: st.localName || st.name, lat: st.lat, lng: st.lng, coordSys: st.coordSys || 'wgs84', cat: '运动户外', stamina: 4, isRemote: true };
                if (!exist.has(pObj.name)) { ws.placeDeck.push(pObj); exist.add(pObj.name); }
                if (st.lat != null && st.lng != null) {
                  ws.geoCache[pObj.name] = { lat: Number(st.lat), lng: Number(st.lng), localName: st.localName || '', coordSys: st.coordSys || 'wgs84', src: st.geoSrc || 'ai' };
                }
                addPlaceToDay(ws, pObj, dn);
                if (st.stayName && dn < ws.days) ws.dayHotels[dn] = st.stayName;
              });
              showMultiStay = true; deckViewMode = 'map'; deckCollapsed = false;
              persist(); mOv.remove(); render(true);
              showToast(`✦ 已将「${rt.name}」排入 D${startDay}–D${Math.min(ws.days, needDays)}（含换宿）${expanded ? `，行程已自动扩至 ${ws.days} 天` : ''}`);
            };
          });
        };
        document.body.appendChild(mOv);
        paintRouteModal();
      };
      const restorePoolBtn = ov.querySelector('#ws-restore-pool-btn');
      if (restorePoolBtn) restorePoolBtn.onclick = () => {
        const n = seedDefaultPlacePool(true);
        if (n > 0) {
          persist();
          render(false, true);
          if (activeMapCtrl) activeMapCtrl.refreshData();
          showToast(`已从精选常规池补齐 ${n} 处地点`);
        }
      };
      const resolveBasketByKey = key => {
        if (!key) return null;
        const [kind, rawIdx] = String(key).split(':');
        const idx = Number(rawIdx);
        const src = kind === 'b' ? BUILTIN_RELAX_CARDS[idx] : ws.placeDeck[idx];
        return src ? Object.assign({}, src, { _srcKey: key }) : null;
      };
      ov.querySelectorAll('[data-del-place]').forEach(b => {
        b.onclick = e => { e.stopPropagation(); ws.placeDeck.splice(Number(b.dataset.delPlace), 1); pickedPlace = null; persist(); render(); };
      });
      const cancelPick = ov.querySelector('#ws-cancel-pick');
      if (cancelPick) cancelPick.onclick = () => { pickedPlace = null; render(); };

      // 大篮子卡片与留白胶囊：支持桌面拖拽 + 手机点击拿起/放下
      ov.querySelectorAll('[data-drag-key]').forEach(el => {
        const key = el.dataset.dragKey;
        el.ondragstart = e => {
          e.dataTransfer.setData('application/json', JSON.stringify({ src: 'deck', key }));
          el.classList.add('is-dragging');
        };
        el.ondragend = () => el.classList.remove('is-dragging');
        el.onclick = e => {
          const hitBtn = e.target.closest('button');
          if (e.target.closest('a') || (hitBtn && hitBtn !== el)) return;
          const p = resolveBasketByKey(key);
          pickedPlace = (pickedPlace && pickedPlace._srcKey === key) ? null : p;
          render();
        };
      });

      // 日程内部条目：支持拖拽排序 / 跨天拖动，以及触屏 ↑↓ 微钮排序
      ov.querySelectorAll('[data-day-drag]').forEach(el => {
        el.ondragstart = e => {
          e.stopPropagation();
          const [di, ai] = el.dataset.dayDrag.split(':').map(Number);
          e.dataTransfer.setData('application/json', JSON.stringify({ src: 'pitem', di, ai }));
          el.classList.add('is-dragging');
        };
        el.ondragend = () => el.classList.remove('is-dragging');
      });
      ov.querySelectorAll('[data-j-drag]').forEach(el => {
        el.ondragstart = e => {
          e.stopPropagation();
          e.dataTransfer.setData('application/json', JSON.stringify({ src: 'jitem', id: el.dataset.jDrag }));
          el.classList.add('is-dragging');
        };
        el.ondragend = () => el.classList.remove('is-dragging');
      });
      ov.querySelectorAll('[data-move-anc]').forEach(b => {
        b.onclick = () => {
          const [di, ai, delta] = b.dataset.moveAnc.split(':').map(Number);
          const arr = ws.dayItems[di].anchors;
          const ni = ai + delta;
          if (ni < 0 || ni >= arr.length) return;
          const [moved] = arr.splice(ai, 1);
          arr.splice(ni, 0, moved);
          persist(); render();
        };
      });

      // 逐日卡片接收区（支持拖入大篮子卡、拖入日程项精准插队/跨天移动、点击放下拿起卡）
      function handleDropToDay(dayNum, insertIdx, rawJson) {
        let payload = null;
        try { payload = JSON.parse(rawJson || ''); } catch (_) {}
        if (!payload) return;
        if (payload.src === 'deck') {
          const p = resolveBasketByKey(payload.key);
          if (!p) return;
          addPlaceToDay(ws, p, dayNum, insertIdx);
          pickedPlace = null;
          persist(); render();
          showToast(`已放入 Day ${dayNum}：${p.name}`);
        } else if (payload.src === 'pitem') {
          const srcArr = ws.dayItems[payload.di] && ws.dayItems[payload.di].anchors;
          const dstArr = ws.dayItems[dayNum - 1] && ws.dayItems[dayNum - 1].anchors;
          if (!srcArr || !dstArr) return;
          const [moved] = srcArr.splice(payload.ai, 1);
          if (moved == null) return;
          let targetIdx = insertIdx != null ? insertIdx : dstArr.length;
          if (payload.di === dayNum - 1 && payload.ai < targetIdx) targetIdx = Math.max(0, targetIdx - 1);
          dstArr.splice(targetIdx, 0, moved);
          persist(); render();
          if (payload.di !== dayNum - 1) showToast(`已移至 Day ${dayNum}`);
        } else if (payload.src === 'jitem') {
          const row = (ws.jSchedule || []).find(x => x.id === payload.id);
          if (row) {
            const movedDay = Number(row.day) !== Number(dayNum);
            row.day = dayNum;
            persist(); render();
            if (movedDay) showToast(`已移至 Day ${dayNum}`);
          }
        }
      }

      ov.querySelectorAll('[data-drop-slot]').forEach(slotEl => {
        slotEl.ondragover = e => { e.preventDefault(); e.stopPropagation(); slotEl.classList.add('is-slot-over'); };
        slotEl.ondragleave = () => slotEl.classList.remove('is-slot-over');
        slotEl.ondrop = e => {
          e.preventDefault(); e.stopPropagation();
          slotEl.classList.remove('is-slot-over');
          const [dayNum, idx] = slotEl.dataset.dropSlot.split(':').map(Number);
          handleDropToDay(dayNum, idx, e.dataTransfer.getData('application/json'));
        };
      });
      ov.querySelectorAll('[data-drop-day]').forEach(dayEl => {
        const dayNum = Number(dayEl.dataset.dropDay);
        dayEl.ondragover = e => { e.preventDefault(); dayEl.classList.add('is-drop-over'); };
        dayEl.ondragleave = () => dayEl.classList.remove('is-drop-over');
        dayEl.ondrop = e => {
          e.preventDefault();
          dayEl.classList.remove('is-drop-over');
          handleDropToDay(dayNum, null, e.dataTransfer.getData('application/json'));
        };
        dayEl.onclick = e => {
          if (!pickedPlace || e.target.closest('button,input,a,.ws-drag-grip')) return;
          if (pickedPlace._movePayload) {
            const mp = pickedPlace._movePayload;
            pickedPlace = null;
            handleDropToDay(dayNum, null, JSON.stringify(mp));
            showToast(`已移至 Day ${dayNum}`);
            return;
          }
          const name = pickedPlace.name;
          addPlaceToDay(ws, pickedPlace, dayNum, null);
          pickedPlace = null;
          persist(); render();
          showToast(`已放入 Day ${dayNum}：${name}`);
        };
      });

      // 手机端触屏跟手拖拽引擎（按住日程项「⋮⋮」手柄立即跨天/插队拖动，轻点手柄也可拿起跨天放置）
      function attachTouchDrag(handleEl, labelText, payloadObj) {
        let ghost = null, dragging = false, startX = 0, startY = 0;
        let lastDayEl = null, lastSlotEl = null;

        const clearHi = () => {
          if (lastDayEl) { lastDayEl.classList.remove('is-drop-over'); lastDayEl = null; }
          if (lastSlotEl) { lastSlotEl.classList.remove('is-slot-over'); lastSlotEl = null; }
        };

        handleEl.addEventListener('touchstart', e => {
          if (!e.touches || e.touches.length !== 1) return;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          dragging = false;
        }, { passive: true });

        handleEl.addEventListener('touchmove', e => {
          if (!e.touches || e.touches.length !== 1) return;
          const tx = e.touches[0].clientX, ty = e.touches[0].clientY;
          if (!dragging && Math.hypot(tx - startX, ty - startY) > 8) {
            dragging = true;
            ghost = document.createElement('div');
            ghost.className = 'ws-touch-ghost';
            ghost.textContent = `✦ ${String(labelText || '行程卡片').slice(0, 18)}`;
            document.body.appendChild(ghost);
          }
          if (!dragging) return;
          e.preventDefault();
          ghost.style.transform = `translate(${tx - 60}px, ${ty - 24}px)`;
          // 边缘自动滚屏，跨多天拖动也顺滑
          const sc = scrollPane || ov;
          if (ty < 95) sc.scrollTop -= 12;
          else if (ty > window.innerHeight - 95) sc.scrollTop += 12;

          clearHi();
          const els = document.elementsFromPoint(tx, ty);
          const slotHit = els.find(x => x.dataset && x.dataset.dropSlot);
          const dayHit = els.find(x => x.dataset && x.dataset.dropDay);
          if (slotHit) { lastSlotEl = slotHit; slotHit.classList.add('is-slot-over'); }
          else if (dayHit) { lastDayEl = dayHit; dayHit.classList.add('is-drop-over'); }
        }, { passive: false });

        const finishTouch = () => {
          if (ghost) { ghost.remove(); ghost = null; }
          if (!dragging) return;
          dragging = false;
          handleEl._justDragged = true;
          setTimeout(() => { handleEl._justDragged = false; }, 260);
          if (lastSlotEl) {
            const [dayNum, idx] = lastSlotEl.dataset.dropSlot.split(':').map(Number);
            clearHi();
            handleDropToDay(dayNum, idx, JSON.stringify(payloadObj));
          } else if (lastDayEl) {
            const dayNum = Number(lastDayEl.dataset.dropDay);
            clearHi();
            handleDropToDay(dayNum, null, JSON.stringify(payloadObj));
          } else {
            clearHi();
          }
        };
        handleEl.addEventListener('touchend', finishTouch);
        handleEl.addEventListener('touchcancel', () => { if (ghost) { ghost.remove(); ghost = null; } dragging = false; clearHi(); });
      }

      function placePickedToDay(dayNum) {
        if (!pickedPlace) return;
        if (pickedPlace._movePayload) {
          const mp = pickedPlace._movePayload;
          pickedPlace = null;
          handleDropToDay(dayNum, null, JSON.stringify(mp));
          return;
        }
        const name = pickedPlace.name;
        addPlaceToDay(ws, pickedPlace, dayNum, null);
        pickedPlace = null;
        persist(); render();
        showToast(`已放入 Day ${dayNum}：${name}`);
      }

      ov.querySelectorAll('[data-drop-btn], [data-dock-day]').forEach(btn => {
        btn.onclick = e => {
          e.stopPropagation();
          const dn = Number(btn.dataset.dropBtn || btn.dataset.dockDay);
          if (dn) placePickedToDay(dn);
        };
      });
      const dockCancel = ov.querySelector('#ws-dock-cancel');
      if (dockCancel) dockCancel.onclick = e => { e.stopPropagation(); pickedPlace = null; render(); };

      ov.querySelectorAll('[data-day-drag]').forEach(el => {
        const grip = el.querySelector('.ws-drag-grip');
        if (!grip) return;
        const [di, ai] = el.dataset.dayDrag.split(':').map(Number);
        const dayNum = di + 1;
        const label = (ws.dayItems[di] && ws.dayItems[di].anchors[ai]) || '行程';
        const payload = { src: 'pitem', di, ai };
        const srcKey = `m:${di}:${ai}`;
        attachTouchDrag(grip, label, payload);
        const togglePick = e => {
          e.stopPropagation();
          if (grip._justDragged) return;
          if (pickedPlace && pickedPlace._srcKey === srcKey) {
            pickedPlace = null;
            render();
            return;
          }
          pickedPlace = { name: label, _srcKey: srcKey, _movePayload: payload, _fromDay: dayNum };
          render();
          showToast(`已拿起「${label}」→ 点底部快捷天或任意日期放入`);
        };
        grip.onclick = togglePick;
        const stBadge = el.querySelector('.ws-pc-st');
        if (stBadge) { stBadge.style.cursor = 'pointer'; stBadge.onclick = togglePick; }
      });
      ov.querySelectorAll('[data-j-drag]').forEach(el => {
        const grip = el.querySelector('.ws-drag-grip');
        if (!grip) return;
        const id = el.dataset.jDrag;
        const row = (ws.jSchedule || []).find(x => x.id === id);
        const label = (row && row.title) || '时段';
        const payload = { src: 'jitem', id };
        const srcKey = `jm:${id}`;
        attachTouchDrag(grip, label, payload);
        const togglePick = e => {
          e.stopPropagation();
          if (grip._justDragged) return;
          if (pickedPlace && pickedPlace._srcKey === srcKey) {
            pickedPlace = null;
            render();
            return;
          }
          pickedPlace = { name: label, _srcKey: srcKey, _movePayload: payload, _fromDay: row ? Number(row.day) : null };
          render();
          showToast(`已拿起「${label}」→ 点底部快捷天或任意日期放入`);
        };
        grip.onclick = togglePick;
        const stBadge = el.querySelector('.ws-pc-st');
        if (stBadge) { stBadge.style.cursor = 'pointer'; stBadge.onclick = togglePick; }
      });
      // 每日规划框收起 / 展开（方便划动阅读其他天，不做单日锁死）
      ov.querySelectorAll('[data-toggle-day]').forEach(el => {
        el.onclick = e => {
          if (e.target.closest('input,a')) return;
          e.stopPropagation();
          const dn = Number(el.dataset.toggleDay);
          if (!dn) return;
          collapsedDays[dn] = !collapsedDays[dn];
          render(false, true);
        };
      });
      const localClusterBtn = ov.querySelector('#ws-local-cluster-btn');
      if (localClusterBtn) {
        localClusterBtn.onclick = () => {
          const t0 = performance.now();
          const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
          if (!deck.length) return showToast('地点池为空，请先在第二步添加意向地点');
          const cleanNm = s => String(s || '').replace(/（[^）]*）|\([^)]*\)/g, '').trim();
          const assignedSet = new Set();
          if (curIsJ) (ws.jSchedule || []).forEach(r => assignedSet.add(cleanNm(r.title)));
          else (ws.dayItems || []).forEach(d => (d.anchors || []).forEach(a => assignedSet.add(cleanNm(a))));

          let cands = deck.filter(p => p && p.name && !assignedSet.has(cleanNm(p.name)));
          let isReopt = false;
          if (!cands.length) {
            // 若地点池已全部排入，则对当前所有地点做一次全量地理重排优化
            cands = deck.filter(p => p && p.name);
            if (!cands.length) return showToast('暂无可排布地点');
            isReopt = true;
            ws.dayItems = ensureDayItems(card, { ...ws, dayItems: [] });
            ws.jSchedule = [];
          }

          const days = Math.max(1, Number(ws.days) || 1);
          const gCache = ws.geoCache || {};
          const getPt = p => {
            if (Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))) return [Number(p.lat), Number(p.lng)];
            const hit = gCache[p.name] || gCache[cleanNm(p.name)];
            if (hit && Number.isFinite(Number(hit.lat)) && Number.isFinite(Number(hit.lng))) return [Number(hit.lat), Number(hit.lng)];
            return [Number(card.lat) || 0, Number(card.lng) || 0];
          };
          const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
          const nodes = cands.map(p => ({ p, pt: getPt(p) }));
          const K = Math.min(days, nodes.length);

          // 1. 确定性 K-Means++ 地理聚类（把同片区景点聚到同一天）
          const centroids = [nodes[0].pt.slice()];
          while (centroids.length < K) {
            let farIdx = 0, farD = -1;
            nodes.forEach((nd, i) => {
              const md = Math.min(...centroids.map(c => dist2(nd.pt, c)));
              if (md > farD) { farD = md; farIdx = i; }
            });
            centroids.push(nodes[farIdx].pt.slice());
          }
          const maxPerDay = Math.max(2, Math.ceil(nodes.length / K) + 1);
          let clusters = Array.from({ length: K }, () => []);
          for (let iter = 0; iter < 10; iter++) {
            clusters = Array.from({ length: K }, () => []);
            nodes.forEach(nd => {
              const ranked = centroids.map((c, ci) => ({ ci, d: dist2(nd.pt, c) })).sort((a, b) => a.d - b.d);
              const pick = ranked.find(r => clusters[r.ci].length < maxPerDay) || ranked[0];
              clusters[pick.ci].push(nd);
            });
            clusters.forEach((cl, ci) => {
              if (!cl.length) return;
              centroids[ci] = [
                cl.reduce((s, x) => s + x.pt[0], 0) / cl.length,
                cl.reduce((s, x) => s + x.pt[1], 0) / cl.length
              ];
            });
          }

          // 2. 跨天顺路排序（贪心最近邻） + 3. 单日 2-Opt TSP 最短路径优化
          const nonEmpty = clusters.map((cl, i) => ({ cl, c: centroids[i] })).filter(x => x.cl.length > 0);
          nonEmpty.sort((a, b) => a.c[1] - b.c[1]);
          const orderedDays = [];
          const used = new Set();
          let cur = 0;
          while (orderedDays.length < nonEmpty.length) {
            used.add(cur);
            const arr = nonEmpty[cur].cl.slice();
            if (arr.length >= 3) {
              for (let pass = 0; pass < 4; pass++) {
                for (let i = 0; i < arr.length - 2; i++) {
                  for (let j = i + 2; j < arr.length; j++) {
                    const before = dist2(arr[i].pt, arr[i + 1].pt) + (j + 1 < arr.length ? dist2(arr[j].pt, arr[j + 1].pt) : 0);
                    const after = dist2(arr[i].pt, arr[j].pt) + (j + 1 < arr.length ? dist2(arr[i + 1].pt, arr[j + 1].pt) : 0);
                    if (after + 1e-9 < before) {
                      const rev = arr.slice(i + 1, j + 1).reverse();
                      arr.splice(i + 1, rev.length, ...rev);
                    }
                  }
                }
              }
            }
            orderedDays.push(arr);
            let nextIdx = -1, bestD = Infinity;
            nonEmpty.forEach((x, idx) => {
              if (used.has(idx)) return;
              const d = dist2(nonEmpty[cur].c, x.c);
              if (d < bestD) { bestD = d; nextIdx = idx; }
            });
            if (nextIdx < 0) break;
            cur = nextIdx;
          }

          // 优先填入当前较空的天数，并展开每日卡片让结果立刻可见
          const dayLoads = Array.from({ length: days }, (_, i) => ({
            day: i + 1,
            cnt: curIsJ ? (ws.jSchedule || []).filter(r => Number(r.day) === i + 1).length : ((ws.dayItems[i] && ws.dayItems[i].anchors) || []).length
          })).sort((a, b) => a.cnt - b.cnt || a.day - b.day);
          const targetDays = dayLoads.slice(0, orderedDays.length).map(x => x.day).sort((a, b) => a - b);

          orderedDays.forEach((arr, idx) => {
            const dn = targetDays[idx] || Math.min(days, idx + 1);
            arr.forEach(nd => addPlaceToDay(ws, nd.p, dn));
            collapsedDays[dn] = false;
          });
          const ms = (performance.now() - t0).toFixed(1);
          persist(); render(false, true);
          if (activeMapCtrl) activeMapCtrl.refreshData();
          showToast(`⚡ ${isReopt ? '已重新按地理顺路重排' : '本地地理聚类排程完成'}（${cands.length} 处 → ${orderedDays.length} 天 · ${ms}ms · 0 Token）`);
        };
      }
      const toggleAllDaysBtn = ov.querySelector('#ws-toggle-all-days');
      if (toggleAllDaysBtn) {
        toggleAllDaysBtn.onclick = () => {
          const allCol = Array.from({ length: ws.days }, (_, i) => i + 1).every(dn => collapsedDays[dn]);
          for (let dn = 1; dn <= ws.days; dn++) collapsedDays[dn] = !allCol;
          render(false, true);
        };
      }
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
      ov.querySelectorAll('[data-day1-flow]').forEach(btn => {
        btn.onclick = () => {
          ws.tripPrefs = ws.tripPrefs || {};
          const v = btn.dataset.day1Flow;
          ws.tripPrefs.day1Flow = ws.tripPrefs.day1Flow === v ? '' : v;
          persist();
          render(false, true);
          showToast(ws.tripPrefs.day1Flow === 'hotel_first' ? '首日动线：落地先去酒店放行李 → 再游玩' : (ws.tripPrefs.day1Flow === 'play_first' ? '首日动线：落地直接开玩 → 晚间入住' : '已取消固定首日动线'));
        };
      });
      ov.querySelectorAll('[data-pick-stay]').forEach(btn => {
        btn.onclick = () => {
          const [idxStr, mode, val] = btn.dataset.pickStay.split(':');
          const sc = Array.isArray(ws.stayCandidates) ? ws.stayCandidates[Number(idxStr)] : null;
          const dayNums = val ? val.split(',').map(Number).filter(Boolean) : [];
          applyStayCandidate(sc, mode, dayNums);
        };
      });
      const clrStayBtn = ov.querySelector('#ws-clear-stay-cands');
      if (clrStayBtn) clrStayBtn.onclick = () => {
        ws.stayCandidates = [];
        ws.stayRecSummary = '';
        persist();
        render(false, true);
      };
      const recTransBtn = ov.querySelector('#ws-rec-trans-btn');
      if (recTransBtn) recTransBtn.onclick = () => {
        if (typeof AIPlanner !== 'undefined' && AIPlanner.openTransportRecommendModal) {
          AIPlanner.openTransportRecommendModal({
            card, ws,
            onApplied: () => {
              persist();
              render(false, true);
            }
          });
        }
      };
      const recHotelBtn = ov.querySelector('#ws-rec-hotel-btn');
      if (recHotelBtn) recHotelBtn.onclick = async () => {
        if (typeof AIPlanner !== 'undefined' && AIPlanner.fetchStayCandidates) {
          const origTxt = recHotelBtn.textContent;
          recHotelBtn.disabled = true;
          recHotelBtn.textContent = '⏳ 选址中…';
          try {
            const stayRec = await AIPlanner.fetchStayCandidates({ card, ws });
            ws.stayCandidates = Array.isArray(stayRec.options) ? stayRec.options : [];
            ws.stayRecSummary = stayRec.summary || '';
            deckViewMode = 'map';
            deckCollapsed = false;
            persist();
            render(true);
            showToast(`🟣 已在地图标出 ${ws.stayCandidates.length} 处推荐住宿，点标点即可敲定`);
          } catch (err) {
            recHotelBtn.disabled = false;
            recHotelBtn.textContent = origTxt;
            showToast(err.message || '住宿推荐失败');
          }
        } else if (typeof AIPlanner !== 'undefined' && AIPlanner.openStayRecommendModal) {
          AIPlanner.openStayRecommendModal({ card, ws, onApplied: () => { persist(); render(false, true); } });
        }
      };
      const smsBtn = ov.querySelector('#ws-parse-sms');
      if (smsBtn) smsBtn.onclick = () => {
        if (typeof AIPlanner !== 'undefined' && AIPlanner.openBookingParserModal) {
          AIPlanner.openBookingParserModal({
            card, ws,
            onApplied: () => {
              ws.dayItems = ensureDayItems(card, ws);
              persist();
              render(false, true);
            }
          });
        }
      };
      const bkT = ov.querySelector('#ws-bk-trans'), bkH = ov.querySelector('#ws-bk-hotel');
      if (bkT) bkT.onchange = () => {
        ws.bookings.transport = bkT.value.trim();
        persist(); render(false, true);
        if (ws.bookings.transport) showToast('✓ 大交通方向已保存并同步地图枢纽');
      };
      if (bkH) bkH.onchange = () => {
        ws.bookings.hotel = bkH.value.trim();
        persist(); render(false, true);
        if (ws.bookings.hotel) showToast('✓ 主住宿方向已保存并同步地图坐标');
      };
      ov.querySelectorAll('[data-day-hotel]').forEach(inp => {
        inp.onchange = () => {
          ws.dayHotels = ws.dayHotels || {};
          const dn = Number(inp.dataset.dayHotel);
          const v = inp.value.trim();
          if (v) ws.dayHotels[dn] = v;
          else delete ws.dayHotels[dn];
          persist(); render();
          if (v) showToast(`✓ Day ${dn} 当晚独立住宿已保存：${v}`);
        };
      });

      // 保持独立滚动区位置，避免点击敲定本日、放入地点卡或勾选待办时跳回顶部或闪动
      if (scrollPane && prevScrollTop > 0) scrollPane.scrollTop = prevScrollTop;

      // 异步拉取 Open-Meteo 实时预报 / 去年同期实测气象并原地无刷新回填（失败亦缓存防重复触发）
      if (!wxRaw && ws.startDate) {
        const reqDate = ws.startDate, reqDays = ws.days;
        fetchTripWeather(card, reqDate, reqDays).then(wx => {
          if (!wx) weatherCache.set(wxKey, { failed: true });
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
