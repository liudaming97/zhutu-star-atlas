/* 全250城通用「启程筹备舱」弹窗 + 「觉醒铭刻 / 补登足迹」点亮弹窗 */
const APP_HOLIDAYS = new Set([
  '2026-01-01','2026-01-02','2026-01-03',
  '2026-02-17','2026-02-18','2026-02-19','2026-02-20','2026-02-21','2026-02-22','2026-02-23',
  '2026-04-04','2026-04-05','2026-04-06',
  '2026-05-01','2026-05-02','2026-05-03','2026-05-04','2026-05-05',
  '2026-06-19','2026-06-20','2026-06-21',
  '2026-09-25','2026-09-26','2026-09-27',
  '2026-10-01','2026-10-02','2026-10-03','2026-10-04','2026-10-05','2026-10-06','2026-10-07',
  '2027-01-01','2027-01-02','2027-01-03',
  '2027-02-06','2027-02-07','2027-02-08','2027-02-09','2027-02-10','2027-02-11','2027-02-12',
  '2027-04-04','2027-04-05','2027-04-06',
  '2027-05-01','2027-05-02','2027-05-03','2027-05-04','2027-05-05',
  '2027-10-01','2027-10-02','2027-10-03','2027-10-04','2027-10-05','2027-10-06','2027-10-07'
]);

function fmtISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function defaultNextSat() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  return fmtISO(d);
}
function calcLeaveRange(startStr, days) {
  const wd = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const start = new Date(startStr + 'T00:00:00');
  const workdays = [];
  let holHits = 0, end = new Date(start);
  for (let i = 0; i < days; i++) {
    const cur = new Date(start);
    cur.setDate(start.getDate() + i);
    end = cur;
    const iso = fmtISO(cur), dow = cur.getDay(), isHol = APP_HOLIDAYS.has(iso);
    if (isHol) holHits++;
    if (dow !== 0 && dow !== 6 && !isHol) workdays.push(`${cur.getMonth() + 1}/${cur.getDate()}(${wd[dow]})`);
  }
  return {
    startLabel: `${startStr} (${wd[start.getDay()]})`,
    endLabel: `${fmtISO(end)} (${wd[end.getDay()]})`,
    month: start.getMonth() + 1,
    leaveCount: workdays.length,
    workdays,
    holHits
  };
}

function estimateClimate(card, month) {
  const isIsland = card.subTrack === 'R1';
  const isPolar = card.subTrack === 'N2';
  const isSpring = month >= 3 && month <= 5;
  const isSummer = month >= 6 && month <= 8;
  const isAutumn = month >= 9 && month <= 11;
  if (isIsland) {
    return isSummer
      ? { temp: '26–33°C', sky: '热带海风、晴朗偶有短时阵雨', gear: '防晒霜 + 泳衣 + 墨镜 + 轻便涉水鞋' }
      : { temp: '22–29°C', sky: '旱季微风、海水能见度高', gear: '夏装 + 薄防晒开衫 + 墨镜' };
  }
  if (isPolar) {
    return isSummer
      ? { temp: '6–16°C', sky: '长日照/凉爽多风，天气切换快', gear: '防风防水冲锋衣 + 抓绒内胆 + 徒步靴' }
      : { temp: '-6–4°C', sky: '寒冷清冽、高概率观星/冰雪奇观', gear: '防风羽绒 + 防滑靴 + 暖贴手套' };
  }
  if (isSpring) return { temp: '11–22°C', sky: '气温回暖、春花物候活跃、偶有小雨', gear: '薄风衣/针织 + 折叠伞 + 舒适步鞋' };
  if (isSummer) return { temp: '22–32°C', sky: '盛夏绿意饱满、午后偏热/山区避暑佳', gear: '透气夏装 + 防晒遮阳 + 驱蚊/薄外套' };
  if (isAutumn) return { temp: '10–21°C', sky: '秋高气爽、全年能见度与体感最佳窗口', gear: '卫衣/风衣叠穿 + 早晚保暖层' };
  return { temp: '0–10°C', sky: '晴冷干爽、淡季人少静谧', gear: '羽绒服/大衣 + 围巾保暖' };
}

function estimateTransport(card) {
  const h = card.travelHours;
  const note = card.transportNote || (h <= 3.5 ? '高铁 / 自驾' : h <= 11 ? '上海直飞' : '上海直飞 / 一次中转');
  const q = encodeURIComponent(`Flights from Shanghai to ${card.title}`);
  if (h <= 3.5) {
    return {
      mode: `上海出发 · ${note}（门到门约 ${h}h）`,
      timing: '建议周六 08:30 前出发，周日 16:00 返沪避开晚高峰',
      price: `往返大交通约 ¥${Math.round(h * 120)}–${Math.round(h * 200)}（整行平季人均参考 ¥${card.budgetCNY.toLocaleString()}）`,
      links: [
        { label: '查 12306 高铁', url: 'https://www.12306.cn/index/' },
        { label: `查${card.title}实时天气`, url: 'https://www.qweather.com/' }
      ]
    };
  }
  const ticketLow = Math.round(card.budgetCNY * 0.28 / 100) * 100;
  const ticketHigh = Math.round(card.budgetCNY * 0.48 / 100) * 100;
  return {
    mode: `上海浦东/虹桥出发 · ${note}（门到门约 ${h}h）`,
    timing: h <= 8 ? '优先早去晚回直飞航班，提前 30–45 天锁票性价比最高' : '建议提前 2–4 个月锁定机票与签证，预留首日倒时差缓冲',
    price: `平季往返参考票价约 ¥${ticketLow.toLocaleString()}–${ticketHigh.toLocaleString()}（整行平季参考 ¥${card.budgetCNY.toLocaleString()}）`,
    links: [
      { label: `Google Flights 查上海→${card.title}`, url: `https://www.google.com/travel/flights?q=${q}` },
      { label: '携程实时机票', url: 'https://flights.ctrip.com/' }
    ]
  };
}

function openAppPlanner(card, onSaved = null) {
  const old = document.getElementById('app-modal-overlay');
  if (old) old.remove();

  const savedPlan = AtlasEngine.getSlotPlan(card.id);
  const isInActive = AtlasEngine.isActive(card.id);
  let curStart = (savedPlan && savedPlan.startDate) || defaultNextSat();
  let curDays = (savedPlan && savedPlan.days) || card.minDays;
  let subTab = 'route'; // 'route' (交通与行程) | 'prep' (天气与行前)

  const overlay = document.createElement('div');
  overlay.id = 'app-modal-overlay';
  overlay.className = 'planner-overlay';
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

  function render() {
    const info = calcLeaveRange(curStart, curDays);
    const cli = estimateClimate(card, info.month);
    const trans = estimateTransport(card);
    const hitRune = AtlasEngine.getActiveRuneForMonth(card, info.month);

    const leaveSummary = info.leaveCount === 0
      ? `<strong style="color:#86efac">免请假</strong>（纯周末/法定假）`
      : `<strong style="color:#fde68a">需请 ${info.leaveCount} 天年假</strong>` + (info.holHits ? ` · 含 ${info.holHits} 天法定假` : '');

    const routeLines = typeof buildSmartItinerary === 'function'
      ? buildSmartItinerary(card, curDays, info.month, hitRune)
      : [`上海出发抵达 ${card.title}`, `核心探索：${card.highlight || card.subtitle}`, '从容返沪'];
    const daysHtml = routeLines.map((desc, idx) => `<li><strong>D${idx + 1}</strong>${desc}</li>`);

    const bodyTabHtml = subTab === 'route'
      ? `<div class="pl-flat-section">
           <div class="pl-row-line"><span>交通方案</span><strong>${trans.mode}</strong></div>
           <div class="pl-row-line"><span>票价参考</span><strong>${trans.price}</strong></div>
           <div class="pl-links" style="margin:8px 0 12px">${trans.links.map(l => `<a class="pl-link" href="${l.url}" target="_blank" rel="noopener">↗ ${l.label}</a>`).join('')}</div>
           <ul class="pl-itinerary">${daysHtml.join('')}</ul>
         </div>`
      : `<div class="pl-flat-section">
           <div class="pl-row-line"><span>${info.month} 月气候</span><strong>${cli.temp} · ${cli.sky}</strong></div>
           <div class="pl-row-line"><span>装备建议</span><strong>${cli.gear}</strong></div>
           ${info.leaveCount > 0 ? `<div class="pl-row-line"><span>请假明细</span><strong>${info.workdays.join('、')}</strong></div>` : ''}
           ${card.softTags.length ? `<div class="pl-row-line"><span>行前提示</span><strong style="color:#f6d57e">${card.softTags.join(' · ')}</strong></div>` : ''}
           <div class="pl-row-line" style="margin-top:8px"><span>推荐微仪式</span><strong>${card.ritualTask}</strong></div>
         </div>`;

    overlay.innerHTML = `
      <div class="planner-modal pl-clean-modal">
        <div class="pl-head">
          <div>
            <h2 class="serif">启程筹备 · ${card.title}</h2>
            <p>${TIER_META[card.tier].short} · ${'✦'.repeat(card.stars)} · ${card.subtitle}</p>
          </div>
          <button class="pl-close" id="pl-x" title="返回">×</button>
        </div>

        <!-- 扁平上半区：日期/天数 + 一行核心结论摘要 -->
        <div class="pl-controls" style="margin-top:12px">
          <label class="pl-field"><span>出发日期</span><input type="date" id="pl-d" value="${curStart}"/></label>
          <div class="pl-field"><span>行程天数（建议 ≥${card.minDays}天）</span>
            <div class="pl-stepper"><button id="pl-m">−</button><strong>${curDays}天${Math.max(1,curDays-1)}晚</strong><button id="pl-p">＋</button></div>
          </div>
          <div class="pl-field" style="margin-left:auto;text-align:right">
            <span>往返周期</span>
            <strong style="color:#fce8bc;font-size:13.5px">${info.startLabel} → ${info.endLabel}</strong>
          </div>
        </div>

        <div class="pl-summary-strip">
          <span>📅 ${leaveSummary}</span>
          <span>🌤 ${info.month}月 ${cli.temp}</span>
          ${hitRune ? `<span style="color:#7ff2d6">✦ 命中【${hitRune.label}】炫彩</span>` : ''}
        </div>

        <!-- 扁平下半区：轻量双标签切换，大幅减少视觉层级 -->
        <div class="pl-subtabs">
          <button class="pl-subtab ${subTab==='route'?'on':''}" data-ptab="route">交通与行程</button>
          <button class="pl-subtab ${subTab==='prep'?'on':''}" data-ptab="prep">天气与行前</button>
        </div>
        ${bodyTabHtml}

        <!-- 全局统一底部进退操作栏：左返回 / 右保存或锁定 -->
        <div class="modal-footer-bar">
          <button class="craft-btn back-btn" id="pl-back">← 返回</button>
          ${isInActive
            ? `<button class="craft-btn craft-gold" id="pl-save" style="padding:11px 28px;min-height:46px;font-size:16px">✦ 保存启程计划</button>`
            : `<button class="craft-btn craft-gold" id="pl-back-ok" style="padding:11px 26px;min-height:46px;font-size:16px">完成查阅</button>`}
        </div>
      </div>`;

    overlay.querySelector('#pl-x').onclick = () => overlay.remove();
    overlay.querySelector('#pl-back').onclick = () => overlay.remove();
    overlay.querySelector('#pl-d').onchange = e => { if (e.target.value) { curStart = e.target.value; render(); } };
    overlay.querySelector('#pl-m').onclick = () => { if (curDays > 2) { curDays--; render(); } };
    overlay.querySelector('#pl-p').onclick = () => { if (curDays < 15) { curDays++; render(); } };
    overlay.querySelectorAll('[data-ptab]').forEach(b => { b.onclick = () => { subTab = b.dataset.ptab; render(); }; });

    const saveBtn = overlay.querySelector('#pl-save');
    if (saveBtn) saveBtn.onclick = () => {
      AtlasEngine.saveSlotPlan(card.id, {
        startDate: curStart,
        endDate: info.endLabel.split(' ')[0],
        days: curDays,
        leaveCount: info.leaveCount,
        hitRuneLabel: hitRune ? hitRune.label : ''
      });
      overlay.remove();
      if (typeof showToast === 'function') showToast(`已保存【${card.title}】启程计划：${curStart} 出发 · ${curDays}天`);
      if (onSaved) onSaved();
      else if (typeof renderApp === 'function') renderApp();
    };
    const okBtn = overlay.querySelector('#pl-back-ok');
    if (okBtn) okBtn.onclick = () => overlay.remove();
  }
  render();
  document.body.appendChild(overlay);
}

/* 前端压缩实拍照片（≤480px JPEG，安全存入 localStorage） */
function compressPhotoFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const maxW = 480;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const cw = Math.round(img.width * scale), ch = Math.round(img.height * scale);
        const c = document.createElement('canvas');
        c.width = cw; c.height = ch;
        c.getContext('2d').drawImage(img, 0, 0, cw, ch);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function openLightUpModal({ uid = null, card, isBackfill = false, onDone }) {
  const old = document.getElementById('app-modal-overlay');
  if (old) old.remove();

  let selectedStamp = '';
  let uploadedPhotos = [];
  const today = fmtISO(new Date());
  let prefillDate = today;
  let prefillCost = '';
  let prefillNote = '';
  let prefillBanner = '';

  // 归来点亮时自动读取浇筑工作台与「今日随行卡」里沉淀的随手拍照片、手记与实际花销！
  if (!isBackfill && typeof AtlasEngine !== 'undefined' && AtlasEngine.isActive(card.id)) {
    const ws = AtlasEngine.getSlotWorkspace(card.id);
    if (ws.startDate) prefillDate = ws.startDate;
    const totalExp = (ws.jExpenses || []).reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
    if (totalExp > 0) {
      prefillCost = String(Math.round(totalExp / Math.max(1, (ws.companions && ws.companions.count) || 1)));
    }
    const td = ws.tripDraft;
    var uploadedPhotoSpots = [];
    if (td) {
      if (Array.isArray(td.photos) && td.photos.length) {
        const pairs = td.photos
          .map(p => ({
            src: AtlasEngine.resolvePhoto(typeof p === 'string' ? p : (p && p.ref)),
            spot: (p && typeof p === 'object') ? String(p.spot || p.title || '').trim() : ''
          }))
          .filter(x => x.src).slice(0, 6);
        uploadedPhotos = pairs.map(x => x.src);
        uploadedPhotoSpots = pairs.map(x => x.spot);
      }
      if (Array.isArray(td.notes) && td.notes.length) {
        prefillNote = td.notes.map(n => n.text).join('；').slice(0, 40);
      } else if (Array.isArray(td.photos) && td.photos.length) {
        const aiTitles = td.photos.map(p => (p && typeof p === 'object' ? p.title : '')).filter(Boolean);
        if (aiTitles.length) prefillNote = aiTitles.slice(0, 3).join(' · ').slice(0, 40);
      }
    }
    const autoParts = [];
    if (uploadedPhotos.length) autoParts.push(`${uploadedPhotos.length} 张旅途实拍`);
    if (prefillNote) autoParts.push('随行手记');
    if (prefillCost) autoParts.push(`人均花销 ¥${Number(prefillCost).toLocaleString()}`);
    if (autoParts.length) {
      prefillBanner = `<div style="margin-top:10px;padding:8px 11px;border-radius:9px;font-size:12.5px;background:rgba(126,242,214,0.12);border:1px solid rgba(126,242,214,0.38);color:#b8fff0">✦ 已自动带入旅途中记录的 ${autoParts.join('、')}，确认即可点亮！</div>`;
    }
  }

  const overlay = document.createElement('div');
  overlay.id = 'app-modal-overlay';
  overlay.className = 'planner-overlay';
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

  overlay.innerHTML = `
    <div class="planner-modal" style="max-width:560px">
      <div class="pl-head">
        <div>
          <h2 class="serif">${isBackfill ? '补登过往足迹' : '完成浇筑 · 铭刻入藏'}</h2>
          <p>${card.title}（${TIER_META[card.tier].short} · ${card.stars}★）</p>
        </div>
        <button class="pl-close" id="lu-x">×</button>
      </div>
      ${prefillBanner}
      <div class="pl-card" style="margin-top:12px">
        <div class="pl-grid" style="margin-top:0">
          <label class="pl-field"><span>出行日期</span><input type="date" id="lu-date" value="${prefillDate}"/></label>
          <label class="pl-field"><span>实际人均花费 ¥（选填）</span><input type="number" id="lu-cost" value="${prefillCost}" placeholder="参考 ¥${card.budgetCNY}" style="background:#0c0d14;color:#fff;border:1px solid rgba(231,196,117,.35);border-radius:7px;padding:6px 10px;font-size:13px"/></label>
        </div>
        <div id="lu-chroma-tip" style="margin-top:8px"></div>
        <label class="pl-field" style="margin-top:10px">
          <span>行者私注（选填，≤40字）</span>
          <input type="text" id="lu-note" maxlength="40" value="${prefillNote.replaceAll('"', '&quot;')}" placeholder="记下一句此刻的现场印象..." style="background:#0c0d14;color:#fff;border:1px solid rgba(231,196,117,.35);border-radius:7px;padding:8px 10px;font-size:13px"/>
        </label>
        <div class="pl-field" style="margin-top:12px">
          <span>上传此行实拍照片（选填，最多 6 张）</span>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:5px">
            <label class="photo-upload-box" id="lu-photo-label">
              <input type="file" id="lu-photo-input" accept="image/*" multiple style="display:none"/>
              <span>＋ 添加照片</span>
            </label>
            <div id="lu-photo-list" style="display:flex;gap:8px;flex-wrap:wrap"></div>
          </div>
        </div>
        <div class="pl-field" style="margin-top:12px">
          <span>情绪邮戳（选填）</span>
          <div class="stamp-row" id="lu-stamps" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px">
            ${window.ATLAS_DB.stamps.map(s => `<button type="button" class="mini-btn" style="font-size:12px;padding:5px 10px" data-st="${s}">${s}</button>`).join('')}
          </div>
        </div>
      </div>
      <div class="pl-card" style="margin-top:10px;background:rgba(231,196,117,.06);border-color:rgba(231,196,117,.26)">
        <h3>推荐微仪式</h3>
        <p>${card.ritualTask}</p>
      </div>
      <div class="modal-footer-bar">
        <button class="craft-btn back-btn" id="lu-cancel">← 返回</button>
        <button class="craft-btn craft-gold" id="lu-confirm" style="padding:11px 28px;min-height:46px;font-size:16px">${isBackfill ? '✦ 确认补登' : '✦ 确认点亮'}</button>
      </div>
    </div>`;

  function renderPhotoThumbs() {
    const box = overlay.querySelector('#lu-photo-list');
    box.innerHTML = uploadedPhotos.map((src, i) => `
      <div class="photo-thumb-item">
        <img src="${src}" alt="实拍${i+1}"/>
        <button type="button" data-delp="${i}" title="移除">×</button>
      </div>`).join('');
    box.querySelectorAll('[data-delp]').forEach(b => {
      b.onclick = () => { uploadedPhotos.splice(Number(b.dataset.delp), 1); renderPhotoThumbs(); };
    });
    const lbl = overlay.querySelector('#lu-photo-label');
    if (lbl) lbl.style.display = uploadedPhotos.length >= 6 ? 'none' : 'inline-flex';
  }
  renderPhotoThumbs();

  overlay.querySelector('#lu-photo-input').onchange = async e => {
    const files = Array.from(e.target.files || []).slice(0, 6 - uploadedPhotos.length);
    for (const f of files) {
      try { uploadedPhotos.push(await compressPhotoFile(f)); } catch {}
    }
    e.target.value = '';
    renderPhotoThumbs();
  };

  function updateChromaTip(dStr) {
    const m = parseInt((dStr || today).split('-')[1], 10);
    const r = AtlasEngine.getActiveRuneForMonth(card, m);
    const box = overlay.querySelector('#lu-chroma-tip');
    box.innerHTML = r
      ? `<span class="pl-badge chroma">✦ ${m} 月恰逢【${r.label}】，将同步解锁季节炫彩</span>`
      : (card.runes.length ? `<span style="font-size:12px;color:#9c9484">炫彩时节：${card.runes.map(x => `${x.label} ${x.monthsText}`).join(' / ')}</span>` : '');
  }
  updateChromaTip(prefillDate);

  overlay.querySelector('#lu-x').onclick = () => overlay.remove();
  overlay.querySelector('#lu-cancel').onclick = () => overlay.remove();
  overlay.querySelector('#lu-date').onchange = e => updateChromaTip(e.target.value);
  overlay.querySelectorAll('[data-st]').forEach(b => {
    b.onclick = () => {
      selectedStamp = selectedStamp === b.dataset.st ? '' : b.dataset.st;
      overlay.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('on', x.dataset.st === selectedStamp));
    };
  });
  overlay.querySelector('#lu-confirm').onclick = () => {
    const res = AtlasEngine.lightUpCard({
      uid,
      cardId: card.id,
      dateStr: overlay.querySelector('#lu-date').value || today,
      actualBudget: overlay.querySelector('#lu-cost').value,
      personalNote: overlay.querySelector('#lu-note').value,
      stampTag: selectedStamp,
      photos: uploadedPhotos,
      photoSpots: typeof uploadedPhotoSpots !== 'undefined' ? uploadedPhotoSpots : [],
      isBackfill
    });
    overlay.remove();
    if (onDone) onDone(res);
  };
  document.body.appendChild(overlay);
}

/* ==================== 收藏内：补充/编辑旅行档案 & 按季解锁炫彩 ==================== */
function openArchiveModal(card, opts = {}) {
  const { targetRune = null, onSaved = null, onBack = null } = opts;
  const old = document.getElementById('app-modal-overlay');
  if (old) old.remove();

  const col = AtlasEngine.getCol(card.id);
  const logs = (col && col.logs) || [];
  // 若从点击某个未解锁炫彩进入，默认切到「新增该季行程」模式并自动预填对应月份
  let mode = targetRune || !logs.length ? 'add' : 'edit';
  let editIdx = 0;

  function presetDateForRune(rune) {
    const m = (rune && rune.activeMonths && rune.activeMonths[0]) || (new Date().getMonth() + 1);
    const y = new Date().getFullYear();
    return `${y}-${String(m).padStart(2, '0')}-15`;
  }

  let draft = {
    date: targetRune ? presetDateForRune(targetRune) : (logs[0]?.date || fmtISO(new Date())),
    budget: mode === 'edit' && logs[0]?.actualBudgetCNY != null ? String(logs[0].actualBudgetCNY) : '',
    days: mode === 'edit' && logs[0]?.actualDays != null ? String(logs[0].actualDays) : String(card.minDays || ''),
    companions: mode === 'edit' ? (logs[0]?.companions || '') : '',
    note: mode === 'edit' ? (logs[0]?.personalNote || '') : '',
    stamp: mode === 'edit' ? (logs[0]?.stampTag || '') : '',
    photos: mode === 'edit' ? [...(logs[0]?.photos || [])] : []
  };

  function loadLogToDraft(idx) {
    const lg = logs[idx];
    if (!lg) return;
    mode = 'edit';
    editIdx = idx;
    draft = {
      date: lg.date || fmtISO(new Date()),
      budget: lg.actualBudgetCNY != null ? String(lg.actualBudgetCNY) : '',
      days: lg.actualDays != null ? String(lg.actualDays) : '',
      companions: lg.companions || '',
      note: lg.personalNote || '',
      stamp: lg.stampTag || '',
      photos: [...(lg.photos || [])]
    };
  }

  function startNewDraft(rune = null) {
    mode = 'add';
    draft = {
      date: rune ? presetDateForRune(rune) : fmtISO(new Date()),
      budget: '',
      days: String(card.minDays || ''),
      companions: '',
      note: '',
      stamp: '',
      photos: []
    };
  }

  const overlay = document.createElement('div');
  overlay.id = 'app-modal-overlay';
  overlay.className = 'planner-overlay';
  overlay.addEventListener('click', e => {
    if (e.target === overlay) { overlay.remove(); if (onBack) onBack(); }
  });

  function render() {
    const freshCol = AtlasEngine.getCol(card.id);
    const curLogs = (freshCol && freshCol.logs) || [];
    const unlockedIds = (freshCol && freshCol.unlockedChromaIds) || [];
    const curMonth = parseInt((draft.date || fmtISO(new Date())).split('-')[1], 10);
    const hitRune = AtlasEngine.getActiveRuneForMonth(card, curMonth);
    const willUnlock = hitRune && !unlockedIds.includes(hitRune.id);

    const runeBarHtml = (card.runes && card.runes.length) ? `
      <div class="arc-rune-bar">
        <span style="font-size:12px;color:#b8ae9a">季节炫彩：</span>
        ${card.runes.map(r => {
          const own = unlockedIds.includes(r.id);
          return `<button type="button" class="arc-rune-chip ${own ? 'owned' : 'locked'}" data-fill-rune="${r.id}" title="${own ? '已解锁此季节炫彩' : '点击自动填入该季月份，保存即解锁炫彩'}">
            ${own ? '✦ 已解锁' : '🔒 解锁'} ${r.label}（${r.monthsText}）
          </button>`;
        }).join('')}
      </div>` : '';

    const logPillsHtml = curLogs.length ? `
      <div class="arc-log-tabs">
        ${curLogs.map((lg, i) => `
          <button type="button" class="pl-subtab ${mode === 'edit' && editIdx === i ? 'on' : ''}" data-sel-log="${i}">
            ${lg.date}${lg.stampTag ? ` · ${lg.stampTag}` : ''}
          </button>`).join('')}
        <button type="button" class="pl-subtab ${mode === 'add' ? 'on' : ''}" id="arc-add-new">＋ 新增异季/重游档案</button>
      </div>` : '';

    overlay.innerHTML = `
      <div class="planner-modal pl-clean-modal" style="max-width:640px">
        <div class="pl-head">
          <div>
            <h2 class="serif">旅行档案与炫彩 · ${card.title}</h2>
          </div>
          <button class="pl-close" id="arc-x" title="返回">×</button>
        </div>

        ${runeBarHtml}
        ${logPillsHtml}

        <div class="arc-form-grid">
          <label class="pl-field"><span>出行日期</span><input type="date" id="arc-date" value="${draft.date}"/></label>
          <label class="pl-field"><span>实际天数（天）</span><input type="number" id="arc-days" min="1" max="60" value="${draft.days}" placeholder="${card.minDays}"/></label>
          <label class="pl-field"><span>实际人均花费 ¥</span><input type="number" id="arc-cost" value="${draft.budget}" placeholder="参考 ¥${card.budgetCNY}"/></label>
          <label class="pl-field"><span>同行人 / 方式</span><input type="text" id="arc-comp" maxlength="16" value="${draft.companions.replaceAll('"', '&quot;')}" placeholder="独行 / 伴侣 / 好友 / 家人"/></label>
        </div>

        <div class="pl-summary-strip" style="margin-top:10px;padding:8px 12px">
          ${willUnlock
            ? `<span style="color:#7ff2d6">✦ ${curMonth} 月命中未解锁炫彩【${hitRune.label}】，保存后将立即解锁并触发炫彩觉醒！</span>`
            : hitRune
              ? `<span style="color:#fce8bc">❖ ${curMonth} 月对应季节炫彩【${hitRune.label}】（已拥有）</span>`
              : `<span style="color:#bfb4a0">当前日期为常规季节记录${card.runes.length ? ` · 点击上方 🔒 炫彩胶囊可一键补录对应季节` : ''}</span>`}
        </div>

        <label class="pl-field" style="margin-top:12px">
          <span>行者手记（≤60字）</span>
          <input type="text" id="arc-note" maxlength="60" value="${draft.note.replaceAll('"', '&quot;')}" placeholder="写下此刻的风物记忆、餐厅或遗憾..." class="arc-input"/>
        </label>

        <div class="pl-field" style="margin-top:12px">
          <span>此行实拍照片（最多 3 张，支持随时增删）</span>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:5px">
            ${draft.photos.length < 3 ? `<label class="photo-upload-box"><input type="file" id="arc-photo-in" accept="image/*" multiple style="display:none"/><span>＋ 添加照片</span></label>` : ''}
            ${draft.photos.map((src, i) => `
              <div class="photo-thumb-item">
                <img src="${AtlasEngine.resolvePhoto(src)}" alt="实拍${i+1}"/>
                <button type="button" data-arc-delp="${i}" title="移除">×</button>
              </div>`).join('')}
          </div>
        </div>

        <div class="pl-field" style="margin-top:12px">
          <span>情绪邮戳</span>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px">
            ${window.ATLAS_DB.stamps.map(st => `<button type="button" class="mini-btn ${draft.stamp === st ? 'on' : ''}" style="font-size:12px;padding:5px 10px" data-arc-st="${st}">${st}</button>`).join('')}
          </div>
        </div>

        <div class="modal-footer-bar">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <button class="craft-btn back-btn" id="arc-back">← 返回</button>
            ${mode === 'edit' && curLogs.length > 1 ? `<button type="button" class="mini-btn" id="arc-del-log" style="color:#fca5a5;border-color:rgba(248,113,113,.35)">删除此条</button>` : ''}
            <button type="button" class="mini-btn" id="arc-unlight" style="color:#fca5a5;border-color:rgba(248,113,113,.42)" title="误点亮时移出收藏并退回待抽池">放归星池</button>
          </div>
          <button class="craft-btn craft-gold" id="arc-save" style="padding:11px 28px;min-height:46px;font-size:16px">
            ${willUnlock ? `✦ 保存并解锁【${hitRune.label}】炫彩` : (mode === 'edit' ? '✦ 保存档案修改' : '✦ 添加旅行档案')}
          </button>
        </div>
      </div>`;

    const closeBack = () => { overlay.remove(); if (onBack) onBack(); };
    overlay.querySelector('#arc-x').onclick = closeBack;
    overlay.querySelector('#arc-back').onclick = closeBack;

    function syncInputs() {
      const d = overlay.querySelector('#arc-date'); if (d) draft.date = d.value || draft.date;
      const dy = overlay.querySelector('#arc-days'); if (dy) draft.days = dy.value;
      const cs = overlay.querySelector('#arc-cost'); if (cs) draft.budget = cs.value;
      const cp = overlay.querySelector('#arc-comp'); if (cp) draft.companions = cp.value;
      const nt = overlay.querySelector('#arc-note'); if (nt) draft.note = nt.value;
    }

    overlay.querySelector('#arc-date').onchange = () => { syncInputs(); render(); };
    overlay.querySelectorAll('[data-sel-log]').forEach(b => {
      b.onclick = () => { loadLogToDraft(Number(b.dataset.selLog)); render(); };
    });
    const addBtn = overlay.querySelector('#arc-add-new');
    if (addBtn) addBtn.onclick = () => { startNewDraft(null); render(); };

    overlay.querySelectorAll('[data-fill-rune]').forEach(b => {
      b.onclick = () => {
        const r = (card.runes || []).find(x => x.id === b.dataset.fillRune);
        if (!r) return;
        syncInputs();
        if (!unlockedIds.includes(r.id)) {
          // 若当前已有记录且只是想新增该季，或直接改当前日期：新建模式下直接填，编辑模式下若用户点未解锁炫彩直接切到新增该季行程
          if (mode === 'edit' && curLogs.length) startNewDraft(r);
          else draft.date = presetDateForRune(r);
          render();
        } else {
          AtlasEngine.equipChroma(card.id, r.id);
          if (typeof showToast === 'function') showToast(`已切换装备【${r.label}】炫彩皮肤`);
          render();
        }
      };
    });

    const photoIn = overlay.querySelector('#arc-photo-in');
    if (photoIn) photoIn.onchange = async e => {
      syncInputs();
      const files = Array.from(e.target.files || []).slice(0, 3 - draft.photos.length);
      for (const f of files) {
        try { draft.photos.push(await compressPhotoFile(f)); } catch {}
      }
      render();
    };
    overlay.querySelectorAll('[data-arc-delp]').forEach(b => {
      b.onclick = () => { syncInputs(); draft.photos.splice(Number(b.dataset.arcDelp), 1); render(); };
    });
    overlay.querySelectorAll('[data-arc-st]').forEach(b => {
      b.onclick = () => { syncInputs(); draft.stamp = draft.stamp === b.dataset.arcSt ? '' : b.dataset.arcSt; render(); };
    });

    const delBtn = overlay.querySelector('#arc-del-log');
    if (delBtn) delBtn.onclick = () => {
      const res = AtlasEngine.deleteLog(card.id, editIdx);
      if (!res.ok) return showToast && showToast(res.msg);
      const nextLogs = (AtlasEngine.getCol(card.id)?.logs) || [];
      if (nextLogs.length) loadLogToDraft(0); else startNewDraft(null);
      if (typeof showToast === 'function') showToast('已删除该条旅行记录');
      render();
    };
    const unlBtn = overlay.querySelector('#arc-unlight');
    if (unlBtn) unlBtn.onclick = () => {
      confirmUnlightCard(card, () => {
        if (typeof renderApp === 'function') renderApp();
      });
    };

    overlay.querySelector('#arc-save').onclick = () => {
      syncInputs();
      let res;
      if (mode === 'edit') {
        res = AtlasEngine.updateLog(card.id, editIdx, {
          dateStr: draft.date,
          actualBudget: draft.budget,
          actualDays: draft.days,
          companions: draft.companions,
          personalNote: draft.note,
          stampTag: draft.stamp,
          photos: draft.photos
        });
      } else {
        res = AtlasEngine.lightUpCard({
          cardId: card.id,
          dateStr: draft.date,
          actualBudget: draft.budget,
          actualDays: draft.days,
          companions: draft.companions,
          personalNote: draft.note,
          stampTag: draft.stamp,
          photos: draft.photos,
          isBackfill: true
        });
      }
      overlay.remove();
      if (onSaved) onSaved(res);
    };
  }

  render();
  document.body.appendChild(overlay);
}
