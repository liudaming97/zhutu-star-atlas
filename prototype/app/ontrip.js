/* 《铸途星图》旅途中 · 今日随行卡（On-Trip Today Mode）
 * 单手高频设计：当日天气 + 一键回酒店导航 + 逐项打卡/直达高德&Google导航 + 随手拍/碎片手记/记一笔 → 自动直通归来点亮！
 */
const OnTripToday = (() => {
  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function addDaysISO(isoStr, delta) {
    const d = new Date(isoStr + 'T00:00:00');
    d.setDate(d.getDate() + delta);
    return fmtISO(d);
  }

  function fmtDayChip(isoStr, idx) {
    if (!isoStr) return `D${idx + 1}`;
    const dt = new Date(isoStr + 'T00:00:00');
    const wds = ['日', '一', '二', '三', '四', '五', '六'];
    return `D${idx + 1} · ${dt.getMonth() + 1}/${dt.getDate()}(${wds[dt.getDay()]})`;
  }

  function buildNavUrl(card, keyword) {
    const q = `${card.title} ${keyword || ''}`.trim();
    if (card.regionId === 'china') {
      return `https://uri.amap.com/search?keyword=${encodeURIComponent(q)}&callnative=1`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  function ensureDraft(ws) {
    if (!ws.tripDraft || typeof ws.tripDraft !== 'object') {
      ws.tripDraft = { checked: {}, photos: [], notes: [] };
    }
    if (!ws.tripDraft.checked) ws.tripDraft.checked = {};
    if (!Array.isArray(ws.tripDraft.photos)) ws.tripDraft.photos = [];
    ws.tripDraft.photos = ws.tripDraft.photos.map((p, idx) => {
      if (typeof p === 'string') {
        return { id: `ph_leg_${idx}_${Date.now().toString(36)}`, ref: p, day: 1, title: '', spot: '', caption: '', tags: [], aiStatus: 'idle', at: Date.now() };
      }
      return p;
    }).filter(p => p && p.ref);
    if (!Array.isArray(ws.tripDraft.notes)) ws.tripDraft.notes = [];
    if (!Array.isArray(ws.jExpenses)) ws.jExpenses = [];
    return ws.tripDraft;
  }

  function compressSnapPhoto(file) {
    return new Promise((resolve, reject) => {
      const url = (typeof URL !== 'undefined' && URL.createObjectURL) ? URL.createObjectURL(file) : null;
      const drawFromSrc = (src, revoke) => {
        const img = new Image();
        img.onerror = e => { if (revoke) URL.revokeObjectURL(src); reject(e || new Error('图片解码失败')); };
        img.onload = () => {
          try {
            const maxW = 720;
            const scale = img.width > maxW ? maxW / img.width : 1;
            const cw = Math.max(1, Math.round(img.width * scale));
            const ch = Math.max(1, Math.round(img.height * scale));
            const c = document.createElement('canvas');
            c.width = cw; c.height = ch;
            c.getContext('2d').drawImage(img, 0, 0, cw, ch);
            const out = c.toDataURL('image/jpeg', 0.80);
            if (revoke) URL.revokeObjectURL(src);
            resolve(out);
          } catch (err) {
            if (revoke) URL.revokeObjectURL(src);
            reject(err);
          }
        };
        img.src = src;
      };
      if (url) {
        drawFromSrc(url, true);
      } else {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('文件读取失败'));
        reader.onload = () => drawFromSrc(reader.result, false);
        reader.readAsDataURL(file);
      }
    });
  }

  async function requestPhotoAI(dataUrl, card, dayNum, plannedStops) {
    let savedKey = '';
    try { savedKey = localStorage.getItem('zhutu_user_gemini_key_v1') || ''; } catch (_) {}
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 25000) : null;
    let resp;
    try {
      resp = await fetch('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({
          mode: 'identify_photo',
          imageBase64: dataUrl,
          destination: card.title,
          dayNum,
          plannedStops: plannedStops || [],
          apiKey: savedKey || undefined
        })
      });
    } catch (e) {
      throw new Error(e && e.name === 'AbortError' ? '识图请求超时，请重试' : (e.message || '网络异常'));
    } finally {
      if (timer) clearTimeout(timer);
    }
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok || !data.photoMeta) {
      throw new Error(data.msg || `HTTP ${resp.status}`);
    }
    return data.photoMeta;
  }

  /* 自动检测今天是否正处于某张在途卡片的旅行日期内 */
  function findActiveTripToday() {
    const today = fmtISO(new Date());
    const slots = AtlasEngine.getState().activeSlots || [];
    for (const sl of slots) {
      const ws = sl.plan;
      if (!ws || !ws.startDate) continue;
      const days = Math.max(1, Number(ws.days) || 2);
      const endISO = addDaysISO(ws.startDate, days - 1);
      if (today >= ws.startDate && today <= endISO) {
        const diff = Math.round((new Date(today + 'T00:00:00') - new Date(ws.startDate + 'T00:00:00')) / 86400000);
        return { slot: sl, card: AtlasEngine.getCard(sl.cardId), ws: AtlasEngine.getSlotWorkspace(sl.cardId), dayIndex: Math.max(0, Math.min(days - 1, diff)) };
      }
    }
    return null;
  }

  function open(card, onChanged = null) {
    if (!card) return;
    const old = document.getElementById('ontrip-today-overlay');
    if (old) old.remove();

    const activeSlot = (AtlasEngine.getState().activeSlots || []).find(s => s.cardId === card.id) || null;
    const ws = AtlasEngine.getSlotWorkspace(card.id);
    if (!ws.startDate) ws.startDate = fmtISO(new Date());
    const draft = ensureDraft(ws);

    const todayISO = fmtISO(new Date());
    const diff = Math.round((new Date(todayISO + 'T00:00:00') - new Date(ws.startDate + 'T00:00:00')) / 86400000);
    let curDayIdx = (diff >= 0 && diff < ws.days) ? diff : 0;

    const ov = document.createElement('div');
    ov.id = 'ontrip-today-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '358';
    document.body.appendChild(ov);

    function persist() {
      if (activeSlot) AtlasEngine.updateSlotWorkspace(card.id, ws);
    }

    function getItemsForDay(dayNum) {
      const jRows = (ws.jSchedule || []).filter(x => Number(x.day) === dayNum)
        .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
      if (jRows.length) {
        return jRows.map((r, i) => ({
          key: `j_${dayNum}_${r.id || i}`,
          time: r.time || '',
          title: r.title || '自由漫步',
          note: r.note || ''
        }));
      }
      const dObj = (ws.dayItems || []).find(x => Number(x.day) === dayNum) || (ws.dayItems && ws.dayItems[dayNum - 1]);
      const anchors = (dObj && Array.isArray(dObj.anchors) && dObj.anchors.length)
        ? dObj.anchors
        : [`${card.title}核心街区漫步`, card.ritualTask || '探索在地美食'];
      return anchors.map((a, i) => ({
        key: `p_${dayNum}_${i}`,
        time: '',
        title: String(a || '').trim() || '自由探索',
        note: ''
      }));
    }

    function summarizeActivity(it) {
      const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
      const cl = (typeof RouteMap !== 'undefined' && RouteMap.cleanPlaceName) ? (RouteMap.cleanPlaceName(it.title) || it.title) : it.title;
      const dm = deck.find(p => p && (p.name === cl || it.title.includes(p.name))) || null;
      const full = `${it.title || ''} ${it.note || ''} ${(dm && dm.cat) || ''}`;
      // 优先抽取直观的“动作+对象”核心活动简称（如看麋鹿、看丹顶鹤、观滩涂日落、逛水街等）
      const rules = [
        [/麋鹿/, '看麋鹿'], [/丹顶鹤/, '观丹顶鹤'], [/湿地|滩涂/, '观湿地滩涂'],
        [/日落|夕阳|晚霞/, '追日落'], [/日出|晨光/, '看日出'], [/极光/, '追极光'],
        [/温泉|私汤|泡汤/, '泡温泉'], [/博物馆|纪念馆|美术馆|画廊|展馆/, '逛展看馆'],
        [/古镇|古村|老街|水街|商业街|步行街|街区/, '逛老街'], [/夜市|美食|小吃|食堂|餐厅|早茶/, '吃地道美食'],
        [/咖啡|茶馆|茶室|书店/, '慢坐喝茶咖啡'], [/瀑布|峡谷|徒步|步道|山脊|登顶|登山/, '山野轻徒步'],
        [/冰川|雪山|滑雪/, '雪山冰川'], [/浮潜|深潜|出海|跳岛|海滩|沙滩/, '出海看海'],
        [/古堡|城堡|宫殿|神庙|教堂|寺|遗址|古城/, '访古迹地标'], [/动物|草原|企鹅|鲸/, '看野生动物'],
        [/乐园|游船|缆车|火车|电车/, '特色观光体验'], [/酒庄|葡萄园|市集|集市/, '逛集市品风物']
      ];
      for (const [re, lbl] of rules) {
        if (re.test(full)) return lbl;
      }
      if (dm && dm.cat && dm.cat !== '地点') return dm.cat.slice(0, 8);
      if (it.note) {
        const seg = String(it.note).split(/[·•。，,；;]/).map(s => s.trim()).find(s => s.length >= 2 && s.length <= 10 && !/区$|镇$|路$|街$|市$/.test(s));
        if (seg) return seg;
      }
      return '自由探索';
    }

    function render() {
      const prevScroll = ov.scrollTop || 0;
      const dayNum = curDayIdx + 1;
      const dayISO = addDaysISO(ws.startDate, curDayIdx);
      const items = getItemsForDay(dayNum);
      const hotel = (ws.bookings && ws.bookings.hotel) || '';
      const transport = (ws.bookings && ws.bookings.transport) || '';
      const totalSpent = (ws.jExpenses || []).reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
      const photoEntries = (draft.photos || []).map((p, idx) => ({
        idx,
        item: p,
        src: AtlasEngine.resolvePhoto(typeof p === 'string' ? p : p.ref)
      })).filter(x => x.src);
      const getSpotPhotos = it => {
        const cl = (typeof RouteMap !== 'undefined' && RouteMap.cleanPlaceName) ? (RouteMap.cleanPlaceName(it.title) || it.title) : it.title;
        return photoEntries.filter(pe => (pe.item.stopKey && pe.item.stopKey === it.key) || (pe.item.spot && (pe.item.spot === cl || pe.item.spot === it.title)));
      };
      const snappedStopsCnt = items.filter(it => getSpotPhotos(it).length > 0).length;

      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal ot-modal" style="max-width:640px">
          <div class="pl-head">
            <div>
              <h2 class="serif">🔥 熔铸中 · 今日随行 · ${escHtml(card.title)}</h2>
              <p>Day ${dayNum} / ${ws.days} · ${dayISO}${dayISO === todayISO ? '（今天）' : ''}</p>
            </div>
            <button type="button" class="pl-close" id="ot-x">×</button>
          </div>

          <div class="ot-day-strip">
            ${Array.from({ length: ws.days }, (_, i) => `
              <button type="button" class="mini-btn ${i === curDayIdx ? 'on' : ''}" data-ot-day="${i}">
                ${fmtDayChip(addDaysISO(ws.startDate, i), i)}
              </button>`).join('')}
          </div>

          <div class="ot-quick-hub">
            ${hotel ? `
              <div class="ot-hub-row">
                <span>🏨 下榻：<strong>${escHtml(hotel)}</strong></span>
                <div style="display:flex;gap:6px">
                  <button type="button" class="mini-btn" id="ot-copy-hotel">复制</button>
                  <a class="ws-ms-link" href="${buildNavUrl(card, hotel)}" data-ot-nav="${escHtml(hotel)}" target="_blank" rel="noopener">📍 回酒店导航</a>
                  <button type="button" class="ws-ms-link" data-ot-ride="${escHtml(hotel)}" title="打车回酒店">🚕</button>
                </div>
              </div>` : ''}
            ${transport && (curDayIdx === 0 || curDayIdx === ws.days - 1) ? `
              <div class="ot-hub-row">
                <span>✈ 大交通：<strong>${escHtml(transport)}</strong></span>
              </div>` : ''}
          </div>

          <div class="ot-sec">
            <div class="ot-sec-hd">
              <strong class="serif">今日站点（已出片 ${snappedStopsCnt} / ${items.length}）</strong>
              <button type="button" class="mini-btn" id="ot-edit-ws">✎ 去工作台调路线</button>
            </div>
            <div class="ot-item-list">
              ${items.map(it => {
                const cl = (typeof RouteMap !== 'undefined' && RouteMap.cleanPlaceName) ? (RouteMap.cleanPlaceName(it.title) || it.title) : it.title;
                const actShort = summarizeActivity(it);
                const spotPhs = getSpotPhotos(it);
                const hasPh = spotPhs.length > 0;
                const coverSrc = hasPh ? spotPhs[0].src : '';
                return `
                  <div class="ot-item-row ${hasPh ? 'has-photo' : ''}">
                    <div class="ot-spot-left">
                      <strong class="ot-spot-name">${escHtml(cl)}</strong>
                      <span class="ot-spot-act">✦ ${escHtml(actShort)}</span>
                    </div>
                    <div class="ot-spot-right">
                      <div class="ot-spot-mini-row">
                        <a class="ot-mini-act" href="${buildNavUrl(card, cl)}" data-ot-nav="${escHtml(cl)}" target="_blank" rel="noopener">📍 导航</a>
                        <button type="button" class="ot-mini-act is-ride" data-ot-ride="${escHtml(cl)}" title="一键打车">🚕 打车</button>
                      </div>
                      <label class="ot-spot-upload ${hasPh ? 'is-filled' : ''}" title="上传该景点照片（自动带地名标识进档案）">
                        <input type="file" accept="image/*" multiple data-ot-spot-upload="${escHtml(it.key)}" data-ot-spot-name="${escHtml(cl)}" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none"/>
                        ${hasPh ? `
                          <img src="${coverSrc}" alt="${escHtml(cl)}"/>
                          <span class="ot-spot-up-badge">📷 ${spotPhs.length} · ＋</span>
                        ` : `
                          <span class="ot-spot-up-ico">📷</span>
                          <span class="ot-spot-up-txt">传此地照片</span>
                        `}
                      </label>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </div>

          <div class="ot-sec">
            <div class="ot-sec-hd">
              <strong class="serif">📷 旅途随拍 · AI 识图与命名（直通归来点亮）</strong>
              <span style="font-size:11.5px;color:#9cf5df">已存 ${photoEntries.length}/12 张 · ${draft.notes.length} 条手记</span>
            </div>
            ${photoEntries.length < 12 ? `
              <div class="ot-snap-actions">
                <label class="ot-snap-btn" style="position:relative;overflow:hidden">
                  <input type="file" id="ot-cam-in" accept="image/*" capture="environment" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none"/>
                  <span>📸 现场随拍（AI自动命名）</span>
                </label>
                <label class="ot-snap-btn is-album" style="position:relative;overflow:hidden">
                  <input type="file" id="ot-photo-in" accept="image/*" multiple style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none"/>
                  <span>🖼 从相册选图</span>
                </label>
              </div>` : ''}
            ${photoEntries.length ? `
              <div class="ot-photo-cards">
                ${photoEntries.map(({ idx, item, src }) => {
                  const isLoad = item.aiStatus === 'loading';
                  const isErr = item.aiStatus === 'error';
                  const tags = Array.isArray(item.tags) ? item.tags : [];
                  return `
                  <div class="ot-photo-card ${isLoad ? 'is-loading' : ''}">
                    <div class="ot-photo-thumb" data-ot-preview="${idx}" title="点击查看大图">
                      <img src="${src}" alt="${escHtml(item.title || '旅途随拍')}"/>
                      <span class="ot-photo-day">D${item.day || dayNum}</span>
                    </div>
                    <div class="ot-photo-info">
                      <div class="ot-photo-head">
                        <input type="text" class="ot-photo-title-inp" data-ot-ptitle="${idx}" maxlength="24"
                          value="${escHtml(item.title || '')}"
                          placeholder="${isLoad ? '✦ AI 正在识别画面并命名…' : '输入或等待 AI 命名'}"/>
                        <button type="button" class="ws-del-btn" data-ot-delp="${idx}" title="删除照片">×</button>
                      </div>
                      <input type="text" class="ot-photo-cap-inp" data-ot-pcap="${idx}" maxlength="48"
                        value="${escHtml(item.caption || '')}"
                        placeholder="随拍短注 / 现场印象（可修改）"/>
                      <div class="ot-photo-meta">
                        ${isLoad ? `<span class="ot-ai-badge">✦ AI 识图中…</span>`
                          : isErr ? `<span class="ot-ai-badge is-err" title="${escHtml(item.aiErr || '')}">⚠ 识图未完成</span>`
                          : item.spot ? `<span class="ot-ai-badge">📍 ${escHtml(item.spot)}</span>` : ''}
                        ${tags.map(tg => `<span class="ot-tag-chip">${escHtml(tg)}</span>`).join('')}
                        <button type="button" class="ot-reid-btn" data-ot-reid="${idx}" ${isLoad ? 'disabled' : ''}>${isLoad ? '识别中…' : '✦ AI识图'}</button>
                      </div>
                    </div>
                  </div>`;
                }).join('')}
              </div>` : `<div style="font-size:12px;color:#a79e8d;margin-bottom:10px;line-height:1.5">拍下眼前的风景、街角或地道美食，AI 会结合本日行程自动识别主体并命名归档。</div>`}
            <div class="ot-add-line">
              <input type="text" id="ot-note-in" class="arc-input" maxlength="60" placeholder="记一句当下感受（如：这家拉面汤底绝了 / 傍晚风很舒服）..."/>
              <button type="button" class="seg-pill on" id="ot-note-add">记一句</button>
            </div>
            ${draft.notes.length ? `
              <div class="ot-notes-list">
                ${draft.notes.slice(-4).map((n, idx) => `
                  <div class="ot-note-chip">
                    <span>D${n.day} · ${escHtml(n.text)}</span>
                    <button type="button" data-ot-deln="${draft.notes.length - Math.min(4, draft.notes.length) + idx}">×</button>
                  </div>`).join('')}
              </div>` : ''}
            <div class="ot-add-line" style="margin-top:8px">
              <input type="text" id="ot-exp-t" class="arc-input" maxlength="24" placeholder="顺手记一笔开销（如：晚餐/门票）"/>
              <input type="number" id="ot-exp-a" class="arc-input" style="width:94px" min="1" placeholder="金额 ¥"/>
              <button type="button" class="mini-btn on" id="ot-exp-add">＋ 记账</button>
            </div>
            ${totalSpent > 0 ? `<div style="font-size:12px;color:#ffe49c;margin-top:6px">累计已记开销：¥${totalSpent.toLocaleString()}（归来点亮时自动换算人均花费）</div>` : ''}
          </div>

          <div class="modal-footer-bar">
            <button type="button" class="craft-btn back-btn" id="ot-close">← 收起</button>
            ${activeSlot ? `
              <button type="button" class="craft-btn craft-gold" id="ot-lightup" style="padding:10px 20px;min-height:44px;font-size:14.5px">
                ${iconSpan('awaken')}<span>完成浇筑 · 收入收藏</span>
              </button>` : ''}
          </div>
        </div>`;

      const close = () => { persist(); ov.remove(); if (onChanged) onChanged(); };
      ov._onEscClose = close;
      ov.onclick = e => { if (e.target === ov) close(); };
      ov.querySelector('#ot-x').onclick = close;
      ov.querySelector('#ot-close').onclick = close;

      ov.querySelectorAll('[data-ot-day]').forEach(b => {
        b.onclick = () => { curDayIdx = Number(b.dataset.otDay); render(); };
      });
      const cpH = ov.querySelector('#ot-copy-hotel');
      if (cpH) cpH.onclick = () => {
        if (navigator.clipboard) navigator.clipboard.writeText(hotel).then(() => showToast('已复制酒店名称'));
      };
      ov.querySelector('#ot-edit-ws').onclick = () => {
        persist(); ov.remove();
        openAppPlanner(card, onChanged);
      };
      ov.querySelectorAll('[data-ot-nav]').forEach(a => {
        a.onclick = e => {
          if (typeof RouteMap !== 'undefined' && RouteMap.openNativeNav) {
            e.preventDefault();
            e.stopPropagation();
            RouteMap.openNativeNav({ card, ws, query: a.dataset.otNav || '' });
          }
        };
      });
      ov.querySelectorAll('[data-ot-ride]').forEach(btn => {
        btn.onclick = e => {
          if (typeof RouteMap !== 'undefined' && RouteMap.openRideHailing) {
            e.preventDefault();
            e.stopPropagation();
            RouteMap.openRideHailing({ card, ws, query: btn.dataset.otRide || '' });
          }
        };
      });
      ov.querySelectorAll('[data-ot-ck]').forEach(cb => {
        cb.onchange = () => { draft.checked[cb.dataset.otCk] = cb.checked; persist(); render(); };
      });
      async function runAIForPhoto(photoObj, dataUrlOpt = '') {
        if (!photoObj) return;
        const srcUrl = dataUrlOpt || AtlasEngine.resolvePhoto(photoObj.ref);
        if (!srcUrl || !srcUrl.startsWith('data:image/')) {
          photoObj.aiStatus = 'error';
          photoObj.aiErr = '图片数据不可用';
          persist(); if (document.body.contains(ov)) render();
          return;
        }
        photoObj.aiStatus = 'loading';
        photoObj.aiErr = '';
        persist(); if (document.body.contains(ov)) render();
        try {
          const stopNames = getItemsForDay(photoObj.day || dayNum).map(x => x.title);
          const meta = await requestPhotoAI(srcUrl, card, photoObj.day || dayNum, stopNames);
          if (meta.title && !photoObj.boundByStop) photoObj.title = meta.title;
          else if (meta.title && photoObj.spot && !photoObj.caption) photoObj.caption = meta.title;
          if (meta.spot && !photoObj.spot) photoObj.spot = meta.spot;
          if (meta.caption) photoObj.caption = meta.caption;
          if (Array.isArray(meta.tags)) photoObj.tags = meta.tags;
          photoObj.aiStatus = 'done';
          persist();
          if (document.body.contains(ov)) render();
          if (typeof showToast === 'function' && (photoObj.spot || meta.title)) showToast(`✦ 已归档：「${photoObj.spot || meta.title}」`);
        } catch (err) {
          photoObj.aiStatus = 'error';
          photoObj.aiErr = err.message || '识图超时';
          persist();
          if (document.body.contains(ov)) render();
          if (typeof showToast === 'function') showToast(photoObj.spot ? `已保存「${photoObj.spot}」实拍照片` : `AI 识图未完成（可手动命名或重试）：${photoObj.aiErr}`);
        }
      }

      async function handleSnapFiles(fileList, inputEl, boundSpot = '', stopKey = '') {
        const files = Array.from(fileList || []).slice(0, Math.max(0, 12 - draft.photos.length));
        if (inputEl) inputEl.value = '';
        if (!files.length) return;
        const added = [];
        let failCnt = 0;
        for (const f of files) {
          try {
            const dataUrl = await compressSnapPhoto(f);
            const ref = (typeof PhotoVault !== 'undefined' && PhotoVault.savePhoto) ? PhotoVault.savePhoto(dataUrl) : dataUrl;
            const obj = {
              id: 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
              ref,
              day: dayNum,
              stopKey: stopKey || '',
              boundByStop: Boolean(boundSpot),
              title: boundSpot || '',
              spot: boundSpot || '',
              caption: '',
              tags: boundSpot ? [boundSpot] : [],
              aiStatus: 'loading',
              aiErr: '',
              at: Date.now()
            };
            draft.photos.unshift(obj);
            added.push({ obj, dataUrl });
          } catch (err) {
            failCnt++;
          }
        }
        if (failCnt > 0 && !added.length && typeof showToast === 'function') {
          showToast('照片读取或压缩失败，请换一张 JPG/PNG 照片重试');
          return;
        }
        if (boundSpot && typeof showToast === 'function') {
          showToast(`已上传 ${added.length} 张照片并自动标记「📍 ${boundSpot}」`);
        }
        persist(); render();
        for (const { obj, dataUrl } of added) {
          runAIForPhoto(obj, dataUrl);
        }
      }

      ov.querySelectorAll('[data-ot-spot-upload]').forEach(inp => {
        inp.onchange = e => handleSnapFiles(e.target.files, inp, inp.dataset.otSpotName || '', inp.dataset.otSpotUpload || '');
      });
      const camIn = ov.querySelector('#ot-cam-in');
      if (camIn) camIn.onchange = e => handleSnapFiles(e.target.files, camIn);
      const phIn = ov.querySelector('#ot-photo-in');
      if (phIn) phIn.onchange = e => handleSnapFiles(e.target.files, phIn);

      ov.querySelectorAll('[data-ot-ptitle]').forEach(inp => {
        inp.onchange = () => {
          const item = draft.photos[Number(inp.dataset.otPtitle)];
          if (item) { item.title = inp.value.trim(); persist(); }
        };
      });
      ov.querySelectorAll('[data-ot-pcap]').forEach(inp => {
        inp.onchange = () => {
          const item = draft.photos[Number(inp.dataset.otPcap)];
          if (item) { item.caption = inp.value.trim(); persist(); }
        };
      });
      ov.querySelectorAll('[data-ot-reid]').forEach(b => {
        b.onclick = () => {
          const item = draft.photos[Number(b.dataset.otReid)];
          if (item) runAIForPhoto(item);
        };
      });
      ov.querySelectorAll('[data-ot-preview]').forEach(thumb => {
        thumb.onclick = () => {
          const item = draft.photos[Number(thumb.dataset.otPreview)];
          const src = item && AtlasEngine.resolvePhoto(item.ref);
          if (!src) return;
          const pv = document.createElement('div');
          pv.className = 'ot-photo-preview-ov';
          pv.innerHTML = `<img src="${src}" alt="随拍大图"/><p><strong>${escHtml(item.title || '旅途随拍')}</strong>${item.caption ? `<br/>${escHtml(item.caption)}` : ''}</p>`;
          pv.onclick = () => pv.remove();
          document.body.appendChild(pv);
        };
      });
      ov.querySelectorAll('[data-ot-delp]').forEach(b => {
        b.onclick = () => { draft.photos.splice(Number(b.dataset.otDelp), 1); persist(); render(); };
      });
      ov.querySelector('#ot-note-add').onclick = () => {
        const txt = (ov.querySelector('#ot-note-in').value || '').trim();
        if (!txt) return;
        draft.notes.push({ day: dayNum, text: txt, at: Date.now() });
        persist(); render();
      };
      ov.querySelectorAll('[data-ot-deln]').forEach(b => {
        b.onclick = () => { draft.notes.splice(Number(b.dataset.otDeln), 1); persist(); render(); };
      });
      ov.querySelector('#ot-exp-add').onclick = () => {
        const t = (ov.querySelector('#ot-exp-t').value || '').trim();
        const a = Number(ov.querySelector('#ot-exp-a').value) || 0;
        if (!t || a <= 0) return showToast('请输入项目与有效金额');
        ws.jExpenses.push({ id: 'ex_' + Date.now().toString(36), cat: '餐饮', title: t, amount: a, payer: (ws.companions.members && ws.companions.members[0]) || '我' });
        persist(); render();
      };
      const luBtn = ov.querySelector('#ot-lightup');
      if (luBtn && activeSlot) {
        luBtn.onclick = () => {
          persist(); ov.remove();
          openLightUpModal({
            uid: activeSlot.uid, card, isBackfill: false,
            onDone: res => { if (onChanged) onChanged(); showAwakenCeremony(card, res, false); }
          });
        };
      }
      if (prevScroll > 0) ov.scrollTop = prevScroll;
    }

    render();
  }

  return { open, findActiveTripToday };
})();
