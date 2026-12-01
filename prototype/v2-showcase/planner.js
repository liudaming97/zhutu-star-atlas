/* 启程筹备舱（Trip Planner）：起始日期 → 天数/请假测算 / 同期天气与炫彩命中 / 交通票价推荐 / 行程骨架 */
const CN_HOLIDAYS = new Set([
  // 2026 常见法定假日与周末基准参考（供原型演示请假测算）
  '2026-01-01','2026-01-02','2026-01-03',
  '2026-02-17','2026-02-18','2026-02-19','2026-02-20','2026-02-21','2026-02-22','2026-02-23',
  '2026-04-04','2026-04-05','2026-04-06',
  '2026-05-01','2026-05-02','2026-05-03','2026-05-04','2026-05-05',
  '2026-06-19','2026-06-20','2026-06-21',
  '2026-09-25','2026-09-26','2026-09-27',
  '2026-10-01','2026-10-02','2026-10-03','2026-10-04','2026-10-05','2026-10-06','2026-10-07',
  // 2027 法定假日基准参考
  '2027-01-01','2027-01-02','2027-01-03',
  '2027-02-06','2027-02-07','2027-02-08','2027-02-09','2027-02-10','2027-02-11','2027-02-12',
  '2027-04-04','2027-04-05','2027-04-06',
  '2027-05-01','2027-05-02','2027-05-03','2027-05-04','2027-05-05',
  '2027-10-01','2027-10-02','2027-10-03','2027-10-04','2027-10-05','2027-10-06','2027-10-07'
]);

const PLANNER_DB = {
  S09: {
    climate: {
      spring: { temp: '13–23°C', sky: '春山新笋、多晨雾小雨', gear: '薄风衣 + 防滑步鞋 + 折叠伞' },
      summer: { temp: '22–31°C', sky: '竹林避暑、夜间偶有萤火与雷阵雨', gear: '透气棉麻 + 防蚊液 + 薄开衫' },
      autumn: { temp: '12–22°C', sky: '秋高气爽、竹海与红枫交错', gear: '针织衫 + 轻薄外套' },
      winter: { temp: '1–9°C',   sky: '冷冽清静、偶有山间初雪与私汤雾气', gear: '羽绒服 + 保暖围巾' }
    },
    transport: {
      mode: '上海虹桥高铁 → 德清站（1.5h）转接驳 35min / 或上海自驾 2.4h',
      timing: '建议周六 08:30 前出发，周日 16:00 返沪避开高速晚高峰',
      price: '高铁往返 ¥220–320 / 自驾油费过路约 ¥350（提前 2 周订山居房源）',
      links: [
        { label: '查 12306 高铁车次', url: 'https://www.12306.cn/index/' },
        { label: '查莫干山实时天气', url: 'https://www.qweather.com/' }
      ]
    },
    daysPlan: [
      '上午抵山居办理入住 → 午后避开人群走无信号竹林古道 → 傍晚露台听风喝茶（完成点亮微仪式）',
      '晨起观山岚竹海 → 庾村民国旧街手冲咖啡与窑烧体验 → 午后慢行返沪'
    ]
  },
  B04: {
    climate: {
      spring: { temp: '11–20°C', sky: '晴雨交替、3月底至4月初染井吉野满开', gear: '风衣/夹克 + 轻便伞' },
      summer: { temp: '24–33°C', sky: '闷热多阵雨、夏日花火大会季', gear: '速干夏装 + 遮阳伞' },
      autumn: { temp: '13–22°C', sky: '全年最舒适干燥、11月银杏与红叶', gear: '叠穿长袖 + 轻外套' },
      winter: { temp: '2–11°C',  sky: '晴冷通透、远眺富士山能见度最高', gear: '大衣/轻羽绒 + 围巾' }
    },
    transport: {
      mode: '上海浦东/虹桥 直飞 东京羽田(HND)/成田(NRT)（飞行约 3h）',
      timing: '优先羽田早去晚回（如 09:00 去 / 19:30 回），大幅省去进城耗时',
      price: '平季含税往返 ¥1,800–3,200 · 樱花/红叶季 ¥3,800–6,500（建议提前 45 天锁定）',
      links: [
        { label: 'Google Flights 查上海→东京', url: 'https://www.google.com/travel/flights?q=Flights+from+Shanghai+to+Tokyo' },
        { label: '携程查实时机票', url: 'https://flights.ctrip.com/' }
      ]
    },
    daysPlan: [
      '抵京入住 → 浅草/谷根千旧町散步 → 傍晚登高看整座东京次第亮灯（点亮微仪式）',
      '清澄白河咖啡与现代美术馆 → 银座/表参道设计买手店 → 深夜钻进不足十席小馆吃拉面',
      '代官山/中目黑河畔漫步 → 明治神宫森荫 → 涩谷/新宿黄金街夜游',
      '筑地外市场早餐或东京站伴手礼收尾 → 下午从容返沪'
    ]
  },
  V01: {
    climate: {
      spring: { temp: '6–22°C',  sky: '干爽少雨、偶有春风扬沙', gear: '防风冲锋衣 + 墨镜 + 润唇膏' },
      summer: { temp: '18–34°C', sky: '日照极强、昼夜温差大，傍晚舒适', gear: '强防晒 + 宽檐帽 + 薄长袖' },
      autumn: { temp: '5–21°C',  sky: '黄金季！天高云淡、胡杨初黄', gear: '抓绒/风衣 + 早晚保暖层' },
      winter: { temp: '-11–2°C', sky: '严寒清冽、淡季特窟预约宽松', gear: '厚羽绒 + 防风手套' }
    },
    transport: {
      mode: '上海浦东直飞敦煌(DNH)（约 4.5h）或经西安/兰州中转',
      timing: '建议提前 30 天整点抢【莫高窟 A 类票】再锁定对应航班',
      price: '平季往返 ¥1,600–2,800 · 7–10月旺季 ¥3,200–4,800',
      links: [
        { label: 'Google Flights 查上海→敦煌', url: 'https://www.google.com/travel/flights?q=Flights+from+Shanghai+to+Dunhuang' },
        { label: '携程查实时机票', url: 'https://flights.ctrip.com/' }
      ]
    },
    daysPlan: [
      '飞抵敦煌 → 沙洲夜市尝驴肉黄面与杏皮水，适应大漠干燥气候',
      '莫高窟数字中心+实体洞窟深度慢看（凝视盛唐彩塑）→ 傍晚鸣沙山听风看日落（点亮微仪式）',
      '西线一日：阳关遗址 → 玉门关 → 雅丹魔鬼城大漠落日',
      '榆林窟（西夏与盛唐精华，人少震撼）→ 瓜州大地之子与戈壁荒原',
      '敦煌博物馆补完丝路脉络 → 午后返沪'
    ]
  },
  G01: {
    climate: {
      spring: { temp: '-1–7°C',  sky: '冰雪初融、风大晴雨瞬变', gear: '三合一硬壳冲锋衣 + 防水登山靴' },
      summer: { temp: '8–15°C',  sky: '极昼白夜、内陆高地公路开放', gear: '抓绒 + 防风防水外壳' },
      autumn: { temp: '1–9°C',   sky: '苔原金黄、9月底起可追极光', gear: '防风羽绒 + 防水外层' },
      winter: { temp: '-5–3°C',  sky: '极夜短日照、蓝冰洞与极光黄金期', gear: '防风极寒羽绒 + 冰爪 + 暖宝宝' }
    },
    transport: {
      mode: '上海浦东(PVG) 经赫尔辛基/哥本哈根/阿姆斯特丹一转 → 雷克雅未克(KEF)（含转机 15–18h）',
      timing: '建议提前 3–5 个月订机票与四驱 SUV 租车，同步预留申根签证 3 周',
      price: '平季往返 ¥5,800–9,200 · 暑期/春节 ¥10,500–16,000',
      links: [
        { label: 'Google Flights 查上海→冰岛', url: 'https://www.google.com/travel/flights?q=Flights+from+Shanghai+to+Reykjavik' },
        { label: '携程查国际机票', url: 'https://flights.ctrip.com/' }
      ]
    },
    daysPlan: [
      '浦东起飞经北欧转机抵达 KEF → 取四驱车泡蓝湖温泉倒时差',
      '黄金圈（辛格维利尔裂谷 / 间歇泉 / 黄金瀑布）→ 夜宿南岸小镇',
      '塞里雅兰瀑布 → 斯科加瀑布 → 维克黑沙滩听北大西洋巨浪（点亮微仪式）',
      '杰古沙龙冰河湖 + 钻石黑沙滩 → 荒原关灯静候极光/星夜',
      '瓦特纳冰川徒步 / 冬季蓝冰洞探索 → 东峡湾盘山公路',
      '米湖地热区与黛提瀑布 → 北部胡萨维克或阿克雷里休整',
      '斯奈山半岛（教会山 / 黑色教堂 / 玄武岩海崖）',
      '返回雷克雅未克：哈尔格林姆斯教堂、哈帕音乐厅与海港漫步',
      '还车退税 → 搭乘返程航班回上海'
    ]
  }
};

function fmtDate(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function getSeasonKey(month) {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}
function nextSaturdayISO() {
  const d = new Date();
  const diff = (6 - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + diff);
  return fmtDate(d);
}

function calcTripLeave(startStr, days) {
  const wdNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const start = new Date(startStr + 'T00:00:00');
  const workdays = [];
  let holidayHits = 0;
  let end = new Date(start);

  for (let i = 0; i < days; i++) {
    const cur = new Date(start);
    cur.setDate(start.getDate() + i);
    end = cur;
    const iso = fmtDate(cur);
    const dow = cur.getDay();
    const isHol = CN_HOLIDAYS.has(iso);
    if (isHol) holidayHits++;
    if (dow !== 0 && dow !== 6 && !isHol) {
      workdays.push(`${cur.getMonth() + 1}/${cur.getDate()}(${wdNames[dow]})`);
    }
  }
  return {
    startLabel: `${startStr} (${wdNames[start.getDay()]})`,
    endLabel: `${fmtDate(end)} (${wdNames[end.getDay()]})`,
    month: start.getMonth() + 1,
    leaveCount: workdays.length,
    workdays,
    holidayHits
  };
}

function openTripPlanner(card) {
  const existing = document.getElementById('trip-planner-overlay');
  if (existing) existing.remove();

  const db = PLANNER_DB[card.id];
  if (!db) return;

  let curStart = nextSaturdayISO();
  let curDays = card.minDays;

  const overlay = document.createElement('div');
  overlay.id = 'trip-planner-overlay';
  overlay.className = 'planner-overlay';
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

  function renderBody() {
    const info = calcTripLeave(curStart, curDays);
    const cli = db.climate[getSeasonKey(info.month)];
    const hitChroma = card.rune && card.rune.activeMonths && card.rune.activeMonths.includes(info.month);

    const leaveBadge = info.leaveCount === 0
      ? `<span class="pl-badge ok">✅ 免请假（纯周末/法定假即可成行）</span>`
      : info.leaveCount <= 3
        ? `<span class="pl-badge warn">📌 需请 ${info.leaveCount} 天年假（轻量拼假佳窗）</span>`
        : `<span class="pl-badge warn">📌 需请 ${info.leaveCount} 天年假（建议叠加法定长假拼假）</span>`;

    const leaveDetail = info.leaveCount > 0
      ? `请假工作日：${info.workdays.join('、')}`
      : '所选区间全部落在周末或法定节假日内，零年假消耗。';

    const chromaHtml = card.rune
      ? (hitChroma
          ? `<span class="pl-badge chroma">✦ 命中当季炫彩窗！此行点亮将解锁【${card.rune.label}】限定皮肤</span>`
          : `<p style="margin-top:5px;font-size:11px;color:#aaa18f">💡 提示：该卡【${card.rune.label}】炫彩活跃月为 ${card.rune.months}，当前月份点亮为基础全彩态。</p>`)
      : `<p style="margin-top:5px;font-size:11px;color:#aaa18f">◎ 四季常驻典藏卡（最佳航季：${card.bestSeason}）。</p>`;

    const planItems = [];
    for (let i = 0; i < curDays; i++) {
      const text = db.daysPlan[i] || (i === curDays - 1 ? '自由慢逛补遗 → 从容返沪' : '弹性留白日：深度探索小众街区或自然步道');
      planItems.push(`<li><strong>Day ${i + 1}</strong>${text}</li>`);
    }

    overlay.innerHTML = `
      <div class="planner-modal">
        <div class="pl-head">
          <div>
            <h2 class="serif">🧭 启程筹备舱 · ${card.title}（${card.region}）</h2>
            <p>锁卡后、点亮前的一站式出行测算：日期请假 · 同期天气 · 炫彩窗口 · 机票/高铁参考</p>
          </div>
          <button class="pl-close" id="pl-close-btn" title="关闭">×</button>
        </div>

        <div class="pl-controls">
          <label class="pl-field">
            <span>选择出发起始日期</span>
            <input type="date" id="pl-date-input" value="${curStart}" />
          </label>
          <div class="pl-field">
            <span>计划行程天数（建议 ≥${card.minDays}天）</span>
            <div class="pl-stepper">
              <button id="pl-dec">−</button>
              <strong>${curDays}天${Math.max(1, curDays - 1)}晚</strong>
              <button id="pl-inc">＋</button>
            </div>
          </div>
          <div class="pl-field" style="margin-left:auto">
            <span>自动推算往返周期</span>
            <strong style="font-size:12.5px;color:#fce8bc">${info.startLabel} → ${info.endLabel}</strong>
          </div>
        </div>

        <div class="pl-grid">
          <div class="pl-card">
            <h3>1. 请假与拼假测算</h3>
            ${leaveBadge}
            <p>${leaveDetail}</p>
            ${info.holidayHits > 0 ? `<p style="margin-top:4px;color:#86efac">🎉 已自动叠加 ${info.holidayHits} 天法定节假日</p>` : ''}
          </div>
          <div class="pl-card">
            <h3>2. ${info.month} 月同期天气预查与炫彩窗</h3>
            <p><strong>参考气温：</strong>${cli.temp} · ${cli.sky}</p>
            <p><strong>建议装备：</strong>${cli.gear}</p>
            ${chromaHtml}
          </div>
        </div>

        <div class="pl-card" style="margin-top:10px">
          <h3>3. 上海出发大交通 / 机票推荐</h3>
          <p><strong>推荐方案：</strong>${db.transport.mode}</p>
          <p><strong>黄金时段：</strong>${db.transport.timing}</p>
          <p><strong>参考票价：</strong>${db.transport.price}</p>
          <div class="pl-links">
            ${db.transport.links.map(l => `<a class="pl-link" href="${l.url}" target="_blank" rel="noopener noreferrer">↗ ${l.label}</a>`).join('')}
          </div>
        </div>

        <div class="pl-card" style="margin-top:10px">
          <h3>4. ${curDays} 日轻量行程参考（含推荐点亮微仪式）</h3>
          <ul class="pl-itinerary">${planItems.join('')}</ul>
        </div>
      </div>`;

    overlay.querySelector('#pl-close-btn').onclick = () => overlay.remove();
    overlay.querySelector('#pl-date-input').onchange = e => {
      if (e.target.value) { curStart = e.target.value; renderBody(); }
    };
    overlay.querySelector('#pl-dec').onclick = () => { if (curDays > 2) { curDays--; renderBody(); } };
    overlay.querySelector('#pl-inc').onclick = () => { if (curDays < 15) { curDays++; renderBody(); } };
  }

  renderBody();
  document.body.appendChild(overlay);
}
