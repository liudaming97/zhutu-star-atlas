/* 《铸途星图》内测意见/报错全链路回收模块（独立可插拔 · 打包 App 前设为 false 或移出打包列表即可 0 残留精简） */
const BetaFeedback = (() => {
  if (typeof window !== 'undefined' && window.ZHUTU_BETA_FEEDBACK === false) {
    return { open: () => {}, openAdmin: () => {} };
  }

  const STAGES = [
    '首页星图', '星盘选卡 / 定制池', '在途浇筑', '星图典藏馆',
    '工作台 · 行程边界确认', '工作台 · 改图纸排程', '工作台 · 定稿图纸',
    '工作台 · AI补点/搜游记', '工作台 · 多日专题路线',
    '导出定稿图纸 / 长图', '卡片详情弹窗', '地图 / 追忆照片灯箱', '战报 / 典藏明信片', '旅途 · 今日随行卡', '设置 / 云同步 / 其他'
  ];

  // 自动静默捕获最近 8 条前端报错（体验者报 Bug 时无需手抄报错栈）
  const recentErrors = [];
  function pushErr(msg) {
    const s = String(msg || '').trim().slice(0, 220);
    if (!s) return;
    recentErrors.push(`${new Date().toTimeString().slice(0, 8)} ${s}`);
    if (recentErrors.length > 8) recentErrors.shift();
  }
  window.addEventListener('error', e => pushErr(`${e.message || 'Error'} @${(e.filename || '').split('/').pop()}:${e.lineno || 0}`));
  window.addEventListener('unhandledrejection', e => pushErr(`Promise: ${e.reason && (e.reason.message || e.reason)}`));

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function detectContext() {
    let pageStage = '首页星图';
    let cardId = '';
    let cardTitle = '';

    if (document.getElementById('guide-export-overlay')) pageStage = '导出定稿图纸 / 长图';
    else if (document.getElementById('invite-poster-overlay') || document.getElementById('postcard-overlay')) pageStage = '战报 / 典藏明信片';
    else if (document.getElementById('ws-route-exp-modal')) pageStage = '工作台 · 多日专题路线';
    else if (document.querySelector('#ai-deck-overlay, #ai-guide-search-overlay, #ai-guide-import-overlay')) pageStage = '工作台 · AI补点/搜游记';
    else if (document.getElementById('cast-workspace-overlay')) {
      const ov = document.getElementById('cast-workspace-overlay');
      if (ov.querySelector('#ws-confirm-setup')) pageStage = '工作台 · 行程边界确认';
      else if (ov.querySelector('.ws-ready-view')) pageStage = '工作台 · 定稿图纸';
      else pageStage = '工作台 · 改图纸排程';
      const hd = ov.querySelector('.ws-hd-title, h2');
      if (hd) cardTitle = hd.textContent.replace(/[✦🗺📄·]/g, '').trim().slice(0, 24);
    } else if (document.getElementById('ontrip-today-overlay')) pageStage = '旅途 · 今日随行卡';
    else if (document.getElementById('photo-lightbox')) {
      pageStage = '地图 / 追忆照片灯箱';
      const h = document.querySelector('#photo-lightbox .photo-show-head strong');
      if (h) cardTitle = h.textContent.trim().slice(0, 24);
    } else if (document.querySelector('.detail-modal-overlay, .detail-overlay')) {
      pageStage = '卡片详情弹窗';
      const h = document.querySelector('.detail-modal-overlay .detail-info-head h3, .detail-modal-overlay .title-main, .detail-overlay h2, .detail-overlay .title-main');
      if (h) cardTitle = h.textContent.trim().slice(0, 24);
    } else if (document.getElementById('app-modal-overlay')) pageStage = '设置 / 云同步 / 其他';
    else if (typeof UI !== 'undefined' && UI.view) {
      pageStage = UI.view === 'draw' ? '星盘选卡 / 定制池'
        : UI.view === 'active' ? '在途浇筑'
        : UI.view === 'atlas' ? '星图典藏馆' : '首页星图';
    }

    if (cardTitle && typeof AtlasEngine !== 'undefined' && AtlasEngine.getAllCards) {
      const hit = AtlasEngine.getAllCards().find(c => cardTitle.includes(c.title));
      if (hit) { cardId = hit.id; cardTitle = hit.title; }
    }

    const ua = navigator.userAgent || '';
    const platform = /iPhone|iPad/i.test(ua) ? 'iOS' : (/Android/i.test(ua) ? 'Android' : (/Mac/i.test(ua) ? 'macOS' : 'Windows/Web'));
    const deviceInfo = {
      platform,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      dpr: window.devicePixelRatio || 1,
      runtime: (window.__ZHUTU_PERF__ && window.__ZHUTU_PERF__.runtime) || 'classic',
      url: location.pathname + location.hash
    };
    return { pageStage, cardId, cardTitle, deviceInfo };
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('图片解码失败'));
        img.onload = () => {
          const maxSide = 1080;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxSide || h > maxSide) {
            const sc = maxSide / Math.max(w, h);
            w = Math.max(1, Math.round(w * sc));
            h = Math.max(1, Math.round(h * sc));
          }
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          let out = cv.toDataURL('image/webp', 0.76);
          if (!out.startsWith('data:image/webp') || out.length > 360000) {
            out = cv.toDataURL('image/jpeg', 0.72);
          }
          if (out.length > 390000) out = cv.toDataURL('image/jpeg', 0.52);
          resolve(out);
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function injectStyles() {
    if (document.getElementById('zhutu-beta-fb-css')) return;
    const st = document.createElement('style');
    st.id = 'zhutu-beta-fb-css';
    st.textContent = `
      #zhutu-fb-fab {
        position: fixed; left: 0; top: 52%; z-index: 620;
        display: inline-flex; align-items: center; gap: 4px; padding: 6px 10px 6px 7px;
        border-radius: 0 999px 999px 0; border-left: 0;
        background: rgba(15, 23, 42, 0.78); border: 1px solid rgba(251, 191, 36, 0.52);
        color: #fde68a; font-size: 11.5px; font-weight: 700; cursor: grab; opacity: 0.84;
        box-shadow: 0 4px 14px rgba(0,0,0,0.42); backdrop-filter: blur(8px);
        transition: opacity .15s ease, border-color .15s ease; user-select: none; touch-action: none;
      }
      #zhutu-fb-fab.is-floating { border-radius: 999px; border-left: 1px solid rgba(251, 191, 36, 0.52); padding: 6px 10px; }
      #zhutu-fb-fab:hover { opacity: 1; border-color: #fcd34d; background: rgba(30, 41, 59, 0.94); }
      .zfb-ov {
        position: fixed; inset: 0; z-index: 660; background: rgba(5, 8, 18, 0.76);
        display: flex; align-items: center; justify-content: center; padding: 12px; backdrop-filter: blur(4px);
      }
      .zfb-card {
        width: 100%; max-width: 540px; max-height: 88vh; overflow-y: auto;
        background: #0f172a; border: 1px solid rgba(242, 212, 138, 0.42); border-radius: 16px;
        padding: 16px; color: #f8fafc; box-shadow: 0 20px 56px rgba(0,0,0,0.65);
      }
      .zfb-row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: 8px 0; }
      .zfb-pill {
        padding: 5px 10px; border-radius: 999px; font-size: 12px; cursor: pointer;
        background: rgba(30,41,59,0.9); border: 1px solid rgba(148,163,184,0.32); color: #cbd5e1;
      }
      .zfb-pill.on { background: rgba(251,191,36,0.2); border-color: #fbbf24; color: #fef08a; font-weight: 700; }
      .zfb-inp, .zfb-txt, .zfb-sel {
        width: 100%; box-sizing: border-box; background: rgba(15,23,42,0.9); color: #f8fafc;
        border: 1px solid rgba(148,163,184,0.35); border-radius: 10px; padding: 8px 10px; font-size: 13px;
      }
      .zfb-shots { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
      .zfb-shot { position: relative; width: 76px; height: 76px; border-radius: 8px; overflow: hidden; border: 1px solid rgba(242,212,138,.4); }
      .zfb-shot img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .zfb-shot button { position: absolute; top: 2px; right: 2px; width: 20px; height: 20px; border-radius: 50%; border: 0; background: rgba(0,0,0,.75); color: #fff; cursor: pointer; font-size: 12px; line-height: 20px; }
      .zfb-adm-item { background: rgba(30,41,59,.68); border: 1px solid rgba(148,163,184,.25); border-radius: 12px; padding: 10px 12px; margin-bottom: 10px; }
    `;
    document.head.appendChild(st);
  }

  function openFeedbackModal() {
    const old = document.getElementById('zhutu-fb-modal');
    if (old) old.remove();
    const ctx = detectContext();
    let category = '体验建议';
    let severity = '难受(想改)';
    let pageStage = ctx.pageStage;
    let reporter = (() => { try { return localStorage.getItem('zhutu_fb_reporter_v1') || ''; } catch { return ''; } })();
    let content = '';
    let screenshots = [];
    let submitting = false;

    const ov = document.createElement('div');
    ov.id = 'zhutu-fb-modal';
    ov.className = 'zfb-ov';

    function render() {
      ov.innerHTML = `
        <div class="zfb-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <div>
              <strong style="font-size:16px;color:#fde68a">🐞 内测意见 / 报错反馈</strong>
              <div style="font-size:11.5px;color:#94a3b8;margin-top:2px">自动附带当前环节、设备信息与前端报错栈 · 支持传图/粘贴截图</div>
            </div>
            <button type="button" id="zfb-x" style="background:none;border:0;color:#cbd5e1;font-size:22px;cursor:pointer">×</button>
          </div>
          <div class="zfb-row" style="margin-top:10px">
            <select id="zfb-stage" class="zfb-sel" style="flex:1;min-width:170px">
              ${STAGES.map(s => `<option value="${esc(s)}" ${pageStage === s ? 'selected' : ''}>环节：${esc(s)}</option>`).join('')}
            </select>
            ${ctx.cardTitle ? `<span style="font-size:12px;color:#7ef2d6;background:rgba(45,212,191,.14);padding:5px 9px;border-radius:999px">📍 ${esc(ctx.cardTitle)}</span>` : ''}
          </div>
          <div class="zfb-row">
            ${['🐛 报错/Bug', '💡 体验建议', '🎨 视觉/排版', '🗺 地图/数据不准'].map(c => {
              const val = c.slice(2).trim();
              return `<button type="button" class="zfb-pill ${category === val ? 'on' : ''}" data-cat="${esc(val)}">${c}</button>`;
            }).join('')}
          </div>
          <div class="zfb-row">
            ${['阻断(没法用)', '难受(想改)', '小建议'].map(sv =>
              `<button type="button" class="zfb-pill ${severity === sv ? 'on' : ''}" data-sev="${esc(sv)}">${sv}</button>`
            ).join('')}
          </div>
          <textarea id="zfb-content" class="zfb-txt" rows="4" placeholder="请写下哪里卡顿、点不动、逻辑别扭或想改进的地方（桌面端可直接 Ctrl+V 粘贴截图）…">${esc(content)}</textarea>
          <div class="zfb-row" style="justify-content:space-between">
            <label class="zfb-pill" style="cursor:pointer">📷 上传截图 (${screenshots.length}/3)<input type="file" id="zfb-file" accept="image/*" multiple style="display:none"/></label>
            <input type="text" id="zfb-rep" class="zfb-inp" value="${esc(reporter)}" placeholder="你的称呼（选填）" style="width:140px;padding:5px 9px;font-size:12px"/>
          </div>
          ${screenshots.length ? `
            <div class="zfb-shots">
              ${screenshots.map((u, i) => `<div class="zfb-shot"><img src="${u}" alt="截图"/><button type="button" data-del-shot="${i}">×</button></div>`).join('')}
            </div>` : ''}
          ${recentErrors.length ? `<div style="font-size:11px;color:#fca5a5;margin-top:6px">已自动附带最近 ${recentErrors.length} 条前端报错日志</div>` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;gap:8px">
            <button type="button" id="zfb-open-adm" style="background:none;border:0;color:#64748b;font-size:11.5px;cursor:pointer;padding:4px">📋 回收台</button>
            <div style="display:flex;gap:8px">
              <button type="button" class="zfb-pill" id="zfb-cancel">取消</button>
              <button type="button" class="zfb-pill on" id="zfb-submit" style="padding:7px 18px;font-size:13px" ${submitting ? 'disabled' : ''}>${submitting ? '⏳ 提交中…' : '✦ 提交反馈'}</button>
            </div>
          </div>
        </div>`;

      ov.onclick = e => { if (e.target === ov) ov.remove(); };
      ov.querySelector('#zfb-x').onclick = () => ov.remove();
      ov.querySelector('#zfb-cancel').onclick = () => ov.remove();
      ov.querySelector('#zfb-open-adm').onclick = () => { ov.remove(); openAdminModal(); };
      ov.querySelector('#zfb-stage').onchange = e => { pageStage = e.target.value; };
      ov.querySelectorAll('[data-cat]').forEach(b => { b.onclick = () => { category = b.dataset.cat; render(); }; });
      ov.querySelectorAll('[data-sev]').forEach(b => { b.onclick = () => { severity = b.dataset.sev; render(); }; });
      const ta = ov.querySelector('#zfb-content');
      ta.oninput = e => { content = e.target.value; };
      ta.onpaste = async e => {
        const items = (e.clipboardData && e.clipboardData.items) || [];
        for (const it of items) {
          if (it.type && it.type.startsWith('image/') && screenshots.length < 3) {
            const f = it.getAsFile();
            if (f) {
              try { screenshots.push(await compressImageFile(f)); render(); } catch (_) {}
            }
          }
        }
      };
      ov.querySelector('#zfb-rep').oninput = e => { reporter = e.target.value; };
      ov.querySelector('#zfb-file').onchange = async e => {
        const files = Array.from(e.target.files || []).slice(0, 3 - screenshots.length);
        for (const f of files) {
          try { screenshots.push(await compressImageFile(f)); } catch (_) {}
        }
        render();
      };
      ov.querySelectorAll('[data-del-shot]').forEach(b => {
        b.onclick = () => { screenshots.splice(Number(b.dataset.delShot), 1); render(); };
      });
      ov.querySelector('#zfb-submit').onclick = async () => {
        if (content.trim().length < 2) {
          if (typeof showToast === 'function') showToast('请先写下具体意见或问题（至少 2 个字）');
          return;
        }
        submitting = true; render();
        try { if (reporter.trim()) localStorage.setItem('zhutu_fb_reporter_v1', reporter.trim()); } catch (_) {}
        try {
          const r = await fetch('/api/feedback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'submit',
              reporter: reporter.trim() || '匿名体验者',
              category, severity, pageStage,
              cardId: ctx.cardId, cardTitle: ctx.cardTitle,
              content: content.trim(),
              screenshots,
              deviceInfo: ctx.deviceInfo,
              recentErrors: recentErrors.slice(-6)
            })
          });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.ok) {
            ov.remove();
            if (typeof showToast === 'function') showToast(`✓ 感谢反馈！已回收编号 ${j.id}`, 3000);
            return;
          }
          if (typeof showToast === 'function') showToast(`提交失败：${j.msg || r.status}`, 3000);
        } catch (err) {
          if (typeof showToast === 'function') showToast(`网络异常：${err.message}`, 3000);
        }
        submitting = false; render();
      };
    }

    document.body.appendChild(ov);
    render();
  }

  async function openAdminModal() {
    let key = '';
    try { key = sessionStorage.getItem('zhutu_fb_admin_key') || ''; } catch (_) {}
    if (!key) {
      key = window.prompt('请输入内测回收台管理员口令：') || '';
      if (!key.trim()) return;
    }
    key = key.trim();

    const old = document.getElementById('zhutu-fb-adm');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'zhutu-fb-adm';
    ov.className = 'zfb-ov';
    document.body.appendChild(ov);

    let filterStatus = 'new';
    let data = null;
    let errMsg = '';

    async function load() {
      errMsg = '';
      ov.innerHTML = `<div class="zfb-card" style="max-width:760px;text-align:center;padding:30px">⏳ 正在从 Cloudflare D1 拉取内测反馈…</div>`;
      try {
        const r = await fetch(`/api/feedback?status=${encodeURIComponent(filterStatus)}&limit=100`, {
          headers: { 'X-Admin-Key': key }
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) {
          if (r.status === 401) { try { sessionStorage.removeItem('zhutu_fb_admin_key'); } catch (_) {} }
          errMsg = j.msg || `HTTP ${r.status}`;
        } else {
          try { sessionStorage.setItem('zhutu_fb_admin_key', key); } catch (_) {}
          data = j;
        }
      } catch (e) { errMsg = e.message || '拉取失败'; }
      paint();
    }

    function paint() {
      const items = (data && data.items) || [];
      ov.innerHTML = `
        <div class="zfb-card" style="max-width:780px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:16px;color:#fde68a">📋 内测意见回收台（共 ${items.length} 条）</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="zfb-pill on" id="adm-copy-md">📋 复制 Markdown 汇总</button>
              <a class="zfb-pill" href="/api/feedback?key=${encodeURIComponent(key)}&status=${encodeURIComponent(filterStatus)}&format=md" target="_blank" rel="noopener" style="text-decoration:none">⬇ 下载 .md</a>
              <button type="button" id="adm-x" style="background:none;border:0;color:#cbd5e1;font-size:22px;cursor:pointer">×</button>
            </div>
          </div>
          <div class="zfb-row">
            ${[['new', '待处理'], ['triaged', '已采纳'], ['done', '已修复'], ['all', '全部']].map(([k, lbl]) =>
              `<button type="button" class="zfb-pill ${filterStatus === k ? 'on' : ''}" data-adm-st="${k}">${lbl}</button>`
            ).join('')}
          </div>
          ${errMsg ? `<div style="color:#fca5a5;padding:12px">⚠ ${esc(errMsg)}</div>` : ''}
          ${!errMsg && !items.length ? `<div style="color:#94a3b8;text-align:center;padding:28px">当前筛选下暂无反馈</div>` : ''}
          ${items.map(it => `
            <div class="zfb-adm-item">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px">
                <strong style="color:#fde68a">[${esc(it.id)}] ${esc(it.severity)} · ${esc(it.category)} · ${esc(it.pageStage)}</strong>
                <span style="color:#94a3b8">${new Date(it.createdAt).toLocaleString('zh-CN')} · ${esc(it.reporter)}${it.cardTitle ? ` · 📍${esc(it.cardTitle)}` : ''}</span>
              </div>
              <div style="margin:6px 0;font-size:13.5px;line-height:1.5;white-space:pre-wrap">${esc(it.content)}</div>
              ${(it.screenshots || []).length ? `<div class="zfb-shots">${it.screenshots.map((u, idx) => `<button type="button" class="zfb-shot" data-zoom-item="${esc(it.id)}" data-zoom-idx="${idx}" style="padding:0;cursor:zoom-in"><img src="${u}"/></button>`).join('')}</div>` : ''}
              ${(it.recentErrors || []).length ? `<div style="font-size:11px;color:#fca5a5;margin-top:6px">报错：${esc(it.recentErrors.slice(-2).join(' | '))}</div>` : ''}
              <div class="zfb-row" style="justify-content:space-between;margin-top:8px">
                <span style="font-size:11px;color:#94a3b8">${esc(it.deviceInfo.platform || '')} ${esc(it.deviceInfo.viewport || '')} · ${esc(it.deviceInfo.runtime || '')}</span>
                <div style="display:flex;gap:6px">
                  <button type="button" class="zfb-pill" data-adm-act="triaged:${esc(it.id)}">采纳</button>
                  <button type="button" class="zfb-pill" data-adm-act="done:${esc(it.id)}">已修</button>
                  <button type="button" class="zfb-pill" data-adm-del="${esc(it.id)}">删</button>
                </div>
              </div>
            </div>`).join('')}
        </div>`;
      ov.onclick = e => { if (e.target === ov) ov.remove(); };
      ov.querySelector('#adm-x').onclick = () => ov.remove();
      ov.querySelectorAll('[data-adm-st]').forEach(b => { b.onclick = () => { filterStatus = b.dataset.admSt; load(); }; });
      ov.querySelector('#adm-copy-md').onclick = async () => {
        const r = await fetch(`/api/feedback?status=${encodeURIComponent(filterStatus)}&format=md`, { headers: { 'X-Admin-Key': key } });
        if (r.ok) {
          const md = await r.text();
          try { await navigator.clipboard.writeText(md); showToast('已复制 Markdown 汇总，可直接粘贴给 AI 出优化方案'); }
          catch (_) { showToast('复制受限，请点右侧「下载 .md」'); }
        }
      };
      ov.querySelectorAll('[data-adm-act]').forEach(b => {
        b.onclick = async () => {
          const [st, id] = b.dataset.admAct.split(':');
          await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Key': key }, body: JSON.stringify({ action: 'update', id, status: st }) });
          load();
        };
      });
      ov.querySelectorAll('[data-zoom-item]').forEach(b => {
        b.onclick = () => {
          const it = items.find(x => x.id === b.dataset.zoomItem);
          const src = it && it.screenshots && it.screenshots[Number(b.dataset.zoomIdx)];
          if (!src) return;
          const lb = document.createElement('div');
          lb.className = 'zfb-ov';
          lb.style.zIndex = '11200';
          lb.innerHTML = `<img src="${src}" style="max-width:94vw;max-height:90vh;border-radius:12px;border:1px solid rgba(251,191,36,.45);box-shadow:0 20px 60px rgba(0,0,0,.85)"/>`;
          lb.onclick = () => lb.remove();
          document.body.appendChild(lb);
        };
      });
      ov.querySelectorAll('[data-adm-del]').forEach(b => {
        b.onclick = async () => {
          await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Key': key }, body: JSON.stringify({ action: 'delete', id: b.dataset.admDel }) });
          load();
        };
      });
    }
    load();
  }

  function mountFab() {
    if (document.getElementById('zhutu-fb-fab')) return;
    injectStyles();
    const btn = document.createElement('button');
    btn.id = 'zhutu-fb-fab';
    btn.type = 'button';
    btn.innerHTML = '🐞 <span>反馈</span>';
    btn.title = '点按反馈建议/报错（可自由拖动避让按钮）';
    try {
      const saved = JSON.parse(localStorage.getItem('zhutu_fb_fab_pos') || 'null');
      if (saved && typeof saved.top === 'number') {
        const clampedTop = Math.max(54, Math.min(window.innerHeight - 64, saved.top));
        btn.style.top = `${clampedTop}px`;
        if (typeof saved.left === 'number' && saved.left > 14) {
          btn.style.left = `${Math.min(window.innerWidth - 78, saved.left)}px`;
          btn.classList.add('is-floating');
        }
      }
    } catch (_) {}

    let startX = 0, startY = 0, origL = 0, origT = 0, moved = false, dragging = false;
    btn.addEventListener('pointerdown', e => {
      dragging = true; moved = false;
      startX = e.clientX; startY = e.clientY;
      const r = btn.getBoundingClientRect();
      origL = r.left; origT = r.top;
      btn.setPointerCapture && btn.setPointerCapture(e.pointerId);
    });
    btn.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 6) moved = true;
      if (!moved) return;
      const nx = Math.max(0, Math.min(window.innerWidth - btn.offsetWidth, origL + dx));
      const ny = Math.max(48, Math.min(window.innerHeight - btn.offsetHeight - 12, origT + dy));
      btn.style.left = `${nx}px`;
      btn.style.top = `${ny}px`;
      btn.classList.toggle('is-floating', nx > 12);
    });
    btn.addEventListener('pointerup', e => {
      if (!dragging) return;
      dragging = false;
      btn.releasePointerCapture && btn.releasePointerCapture(e.pointerId);
      if (moved) {
        const r = btn.getBoundingClientRect();
        const snapLeft = r.left < 28 ? 0 : r.left;
        btn.style.left = `${snapLeft}px`;
        btn.classList.toggle('is-floating', snapLeft > 12);
        try { localStorage.setItem('zhutu_fb_fab_pos', JSON.stringify({ left: snapLeft, top: Math.round(r.top) })); } catch (_) {}
      }
    });
    btn.onclick = () => { if (!moved) openFeedbackModal(); moved = false; };
    document.body.appendChild(btn);
    if (location.hash === '#feedback-admin') {
      setTimeout(openAdminModal, 500);
    }
  }

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', mountFab, { once: true });
  else mountFab();

  return { open: openFeedbackModal, openAdmin: openAdminModal };
})();
