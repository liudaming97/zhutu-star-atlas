/* 《铸途星图》Phase 2 自定义主题策展展柜（Binder）+ 星线羁绊烫金勋章墙 */
function openBinderHallModal(initialTab = 'binders') {
  const old = document.getElementById('app-modal-overlay');
  if (old) old.remove();
  let tab = initialTab; // 'binders' | 'medals' | 'create'
  let editBinder = { id: null, title: '', desc: '', cardIds: [] };

  const ov = document.createElement('div');
  ov.id = 'app-modal-overlay';
  ov.className = 'planner-overlay';
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);

  function render() {
    const s = AtlasEngine.getState();
    const litCards = Object.keys(s.collection || {})
      .filter(id => s.collection[id] && s.collection[id].status === 'lit')
      .map(id => AtlasEngine.getCard(id))
      .filter(Boolean);
    const binders = AtlasEngine.getBinders();
    const lines = AtlasEngine.computeLinkLines();
    const doneCnt = lines.filter(l => l.done).length;

    let body = '';
    if (tab === 'binders') {
      body = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:12px 0">
          <span style="font-size:13px;color:#bfb4a0">挑 3–6 张已点亮藏品策展成册，一键导出暗夜烫金拼图长图</span>
          <button type="button" class="seg-pill on" id="bd-new" style="padding:7px 14px;font-size:12.5px">＋ 新建主题展柜</button>
        </div>
        ${!binders.length
          ? `<div style="text-align:center;padding:38px 16px;border-radius:12px;border:1px dashed rgba(242,212,138,.26);color:#b8ae9a">
               <p class="serif" style="font-size:17px;color:#ffe49c;margin-bottom:6px">尚未创建主题展柜</p>
               <p style="font-size:13px">例如《2026 和你走过的海》《一个人的秋日古寺》——点击右上角即可开始策展。</p>
             </div>`
          : `<div class="bd-list">
               ${binders.map(bd => {
                 const thumbs = (bd.cardIds || []).map(id => AtlasEngine.getCard(id)).filter(Boolean);
                 return `
                   <div class="bd-item">
                     <div class="bd-item-hd">
                       <div>
                         <strong class="serif" style="font-size:17px;color:#fff4d6">${bd.title}</strong>
                         <span style="font-size:12px;color:#a79e8d;margin-left:8px">${thumbs.length} 卡 · ${bd.createdAt || ''}</span>
                         ${bd.desc ? `<div style="font-size:12.5px;color:#cfc4ae;margin-top:3px">“${bd.desc}”</div>` : ''}
                       </div>
                       <div style="display:flex;gap:6px;flex-wrap:wrap">
                         <button type="button" class="mini-btn on" data-bd-poster="${bd.id}" style="padding:5px 12px;font-size:12px">✦ 导出拼图</button>
                         <button type="button" class="mini-btn" data-bd-edit="${bd.id}" style="padding:5px 10px;font-size:12px">编辑</button>
                         <button type="button" class="mini-btn" data-bd-del="${bd.id}" style="padding:5px 9px;font-size:12px;color:#fca5a5">删</button>
                       </div>
                     </div>
                     <div class="bd-thumbs">
                       ${thumbs.map(c => `<div class="bd-thumb"><img src="${getThumbArtUrl(c, s.collection[c.id]?.equippedChromaId)}" alt="${c.title}" loading="lazy"/><span>${c.title}</span></div>`).join('')}
                     </div>
                   </div>`;
               }).join('')}
             </div>`}`;
    } else if (tab === 'create') {
      const sel = new Set(editBinder.cardIds);
      body = `
        <div class="drawer-row" style="margin-top:12px">
          <span>展柜标题（≤18字）</span>
          <input type="text" id="bd-title" maxlength="18" value="${(editBinder.title || '').replaceAll('"', '&quot;')}" placeholder="例如：2026 和你走过的海 / 东方古都巡礼"/>
        </div>
        <div class="drawer-row">
          <span>策展寄语（选填，≤40字，会印在海报顶部）</span>
          <input type="text" id="bd-desc" maxlength="40" value="${(editBinder.desc || '').replaceAll('"', '&quot;')}" placeholder="写给这一组藏品的一句话..."/>
        </div>
        <div style="font-size:13px;color:#ffe49c;margin:10px 0 8px">选择入柜藏品（已选 <strong id="bd-cnt">${sel.size}</strong> / 6 张，建议 3–6 张）</div>
        ${!litCards.length
          ? `<p style="font-size:13px;color:#a79e8d">暂无已点亮藏品，先去收藏点亮或补登足迹吧。</p>`
          : `<div class="bd-pick-grid">
               ${litCards.map(c => `
                 <button type="button" class="bd-pick-card ${sel.has(c.id) ? 'on' : ''}" data-bd-pick="${c.id}">
                   <img src="${getThumbArtUrl(c, s.collection[c.id]?.equippedChromaId)}" alt="${c.title}" loading="lazy"/>
                   <span>${sel.has(c.id) ? '✦ ' : ''}${c.title}</span>
                 </button>`).join('')}
             </div>`}
        <div class="modal-footer-bar">
          <button type="button" class="craft-btn back-btn" id="bd-cancel">← 返回列表</button>
          <button type="button" class="craft-btn craft-gold" id="bd-save" style="padding:10px 22px;min-height:44px;font-size:15px">✦ 保存展柜并预览拼图</button>
        </div>`;
    } else {
      body = `
        <div style="font-size:13px;color:#bfb4a0;margin:10px 0 12px">集齐对应星线即可点亮专属烫金勋章并授予行者称号（已点亮 <strong style="color:#ffe49c">${doneCnt} / ${lines.length}</strong>）</div>
        <div class="medal-wall-grid">
          ${lines.map(ln => {
            const pct = Math.min(100, Math.round((ln.current / Math.max(1, ln.total)) * 100));
            const reqChips = Array.isArray(ln.req)
              ? ln.req.map(id => {
                  const cc = AtlasEngine.getCard(id);
                  const own = !!(s.collection[id] && s.collection[id].status === 'lit');
                  return cc ? `<span class="medal-chip ${own ? 'own' : ''}">${own ? '✦ ' : ''}${cc.title}</span>` : '';
                }).join('')
              : '';
            return `
              <div class="medal-card ${ln.done ? 'is-done' : ''}">
                <div class="medal-seal">${ln.done ? '✦' : '◎'}</div>
                <div class="medal-info">
                  <div class="medal-hd">
                    <strong class="serif">${ln.name}</strong>
                    <span>${ln.current} / ${ln.total}</span>
                  </div>
                  <div class="medal-title-tag">称号：${ln.title}</div>
                  <div class="medal-bar"><i style="width:${pct}%"></i></div>
                  ${reqChips ? `<div class="medal-chips">${reqChips}</div>` : ''}
                </div>
              </div>`;
          }).join('')}
        </div>`;
    }

    ov.innerHTML = `
      <div class="planner-modal pl-clean-modal" style="max-width:740px">
        <div class="pl-head">
          <div>
            <h2 class="serif">星图策展馆 · 展柜与羁绊勋章</h2>
            <p>把走过的目的地策展成主题画册，或解锁全球星线羁绊勋章</p>
          </div>
          <button class="pl-close" id="bh-x">×</button>
        </div>
        <div class="pl-subtabs">
          <button type="button" class="pl-subtab ${tab !== 'medals' ? 'on' : ''}" data-bh-tab="binders">❖ 主题展柜 (${binders.length})</button>
          <button type="button" class="pl-subtab ${tab === 'medals' ? 'on' : ''}" data-bh-tab="medals">✦ 星线羁绊勋章墙 (${doneCnt}/${lines.length})</button>
        </div>
        <div style="max-height:60vh;overflow-y:auto;padding-right:4px">${body}</div>
        ${tab !== 'create' ? `<div class="modal-footer-bar"><button class="craft-btn back-btn" id="bh-close">← 返回</button><button type="button" class="craft-btn craft-gold" id="bh-report" style="padding:10px 20px;min-height:42px;font-size:14.5px">✦ 生成远征典藏战报</button></div>` : ''}
      </div>`;

    ov.querySelector('#bh-x').onclick = () => ov.remove();
    const cl = ov.querySelector('#bh-close'); if (cl) cl.onclick = () => ov.remove();
    const rp = ov.querySelector('#bh-report'); if (rp) rp.onclick = () => PosterStudio.openExpeditionReport();
    ov.querySelectorAll('[data-bh-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.bhTab; render(); }; });

    const newBtn = ov.querySelector('#bd-new');
    if (newBtn) newBtn.onclick = () => { editBinder = { id: null, title: '', desc: '', cardIds: [] }; tab = 'create'; render(); };
    ov.querySelectorAll('[data-bd-poster]').forEach(b => {
      b.onclick = () => { const bd = binders.find(x => x.id === b.dataset.bdPoster); if (bd) PosterStudio.openBinderPoster(bd); };
    });
    ov.querySelectorAll('[data-bd-edit]').forEach(b => {
      b.onclick = () => { const bd = binders.find(x => x.id === b.dataset.bdEdit); if (bd) { editBinder = { ...bd, cardIds: [...bd.cardIds] }; tab = 'create'; render(); } };
    });
    ov.querySelectorAll('[data-bd-del]').forEach(b => {
      b.onclick = () => { AtlasEngine.deleteBinder(b.dataset.bdDel); showToast('已移除该展柜'); render(); };
    });

    const cancelBtn = ov.querySelector('#bd-cancel');
    if (cancelBtn) cancelBtn.onclick = () => { tab = 'binders'; render(); };
    ov.querySelectorAll('[data-bd-pick]').forEach(b => {
      b.onclick = () => {
        const cid = b.dataset.bdPick;
        const i = editBinder.cardIds.indexOf(cid);
        if (i >= 0) { editBinder.cardIds.splice(i, 1); b.classList.remove('on'); }
        else {
          if (editBinder.cardIds.length >= 6) return showToast('每个主题展柜最多收入 6 张藏品卡');
          editBinder.cardIds.push(cid); b.classList.add('on');
        }
        const sp = b.querySelector('span');
        const c = AtlasEngine.getCard(cid);
        if (sp && c) sp.textContent = (editBinder.cardIds.includes(cid) ? '✦ ' : '') + c.title;
        const cntEl = ov.querySelector('#bd-cnt');
        if (cntEl) cntEl.textContent = editBinder.cardIds.length;
      };
    });
    const saveBtn = ov.querySelector('#bd-save');
    if (saveBtn) saveBtn.onclick = () => {
      editBinder.title = (ov.querySelector('#bd-title').value || '').trim() || '我的星图展柜';
      editBinder.desc = (ov.querySelector('#bd-desc').value || '').trim();
      if (!editBinder.cardIds.length) return showToast('请至少挑选 1 张已点亮藏品');
      const res = AtlasEngine.saveBinder(editBinder);
      tab = 'binders'; render();
      PosterStudio.openBinderPoster(res.binder);
    };
  }
  render();
}
