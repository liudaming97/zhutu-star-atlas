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
    if (!Array.isArray(ws.tripDraft.notes)) ws.tripDraft.notes = [];
    if (!Array.isArray(ws.jExpenses)) ws.jExpenses = [];
    return ws.tripDraft;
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

    function render() {
      const dayNum = curDayIdx + 1;
      const dayISO = addDaysISO(ws.startDate, curDayIdx);
      const items = getItemsForDay(dayNum);
      const doneCnt = items.filter(it => draft.checked[it.key]).length;
      const hotel = (ws.bookings && ws.bookings.hotel) || '';
      const transport = (ws.bookings && ws.bookings.transport) || '';
      const totalSpent = (ws.jExpenses || []).reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
      const resolvedPhotos = (draft.photos || []).map(p => AtlasEngine.resolvePhoto(p)).filter(Boolean);

      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal ot-modal" style="max-width:620px">
          <div class="pl-head">
            <div>
              <h2 class="serif">✦ 今日随行卡 · ${escHtml(card.title)}</h2>
              <p>Day ${dayNum} / ${ws.days} · ${dayISO}${dayISO === todayISO ? '（今天）' : ''} · 随手打卡与拍图自动带入归来点亮</p>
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
                  <a class="ws-ms-link" href="${buildNavUrl(card, hotel)}" target="_blank" rel="noopener">📍 回酒店导航</a>
                </div>
              </div>` : ''}
            ${transport && (curDayIdx === 0 || curDayIdx === ws.days - 1) ? `
              <div class="ot-hub-row">
                <span>✈ 大交通：<strong>${escHtml(transport)}</strong></span>
              </div>` : ''}
          </div>

          <div class="ot-sec">
            <div class="ot-sec-hd">
              <strong class="serif">今日行动清单（${doneCnt} / ${items.length}）</strong>
              <button type="button" class="mini-btn" id="ot-edit-ws">✎ 去工作台调路线</button>
            </div>
            <div class="ot-item-list">
              ${items.map(it => {
                const ck = !!draft.checked[it.key];
                return `
                  <div class="ot-item-row ${ck ? 'is-done' : ''}">
                    <label class="ot-item-chk">
                      <input type="checkbox" data-ot-ck="${escHtml(it.key)}" ${ck ? 'checked' : ''}/>
                      ${it.time ? `<span class="tut-time-tag">${escHtml(it.time)}</span>` : ''}
                      <div>
                        <strong>${escHtml(it.title)}</strong>
                        ${it.note ? `<em>${escHtml(it.note)}</em>` : ''}
                      </div>
                    </label>
                    <a class="ws-ms-link" href="${buildNavUrl(card, it.title)}" target="_blank" rel="noopener">📍 导航</a>
                  </div>`;
              }).join('')}
            </div>
          </div>

          <div class="ot-sec">
            <div class="ot-sec-hd">
              <strong class="serif">📷 旅途随手拍 & 碎片手记（直通归来点亮）</strong>
              <span style="font-size:11.5px;color:#9cf5df">已存 ${resolvedPhotos.length} 张照 · ${draft.notes.length} 条手记</span>
            </div>
            <div class="ot-photo-strip">
              ${resolvedPhotos.length < 6 ? `
                <label class="photo-upload-box" style="width:66px;height:66px">
                  <input type="file" id="ot-photo-in" accept="image/*" multiple style="display:none"/>
                  <span>＋ 拍/传</span>
                </label>` : ''}
              ${resolvedPhotos.map((src, i) => `
                <div class="photo-thumb-item" style="width:66px;height:66px">
                  <img src="${src}" alt="旅途实拍"/>
                  <button type="button" data-ot-delp="${i}">×</button>
                </div>`).join('')}
            </div>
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
                ${iconSpan('awaken')}<span>归来点亮归档</span>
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
      ov.querySelectorAll('[data-ot-ck]').forEach(cb => {
        cb.onchange = () => { draft.checked[cb.dataset.otCk] = cb.checked; persist(); render(); };
      });
      const phIn = ov.querySelector('#ot-photo-in');
      if (phIn) phIn.onchange = async e => {
        const files = Array.from(e.target.files || []).slice(0, 6 - draft.photos.length);
        for (const f of files) {
          try {
            const dataUrl = await compressPhotoFile(f);
            const ref = (typeof PhotoVault !== 'undefined') ? PhotoVault.put(dataUrl) : dataUrl;
            draft.photos.push(ref);
          } catch (_) {}
        }
        persist(); render();
      };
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
    }

    render();
  }

  return { open, findActiveTripToday };
})();
