/* 自建库外足迹：在线全球地理编码识别 (Nominatim) + 地图直接点选落点 + 手填经纬度三层兜底 */
function compressCustomPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 960;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function geocodePlaceOnline(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&accept-language=zh-CN,en&limit=5&q=${encodeURIComponent(query)}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const resp = await fetch(url, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
    clearTimeout(timer);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const arr = await resp.json();
    return (arr || []).map(x => ({
      name: (x.display_name || '').split(',')[0].trim(),
      display: x.display_name || '',
      lat: +parseFloat(x.lat).toFixed(4),
      lng: +parseFloat(x.lon).toFixed(4)
    }));
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

function showMapPickBanner(onCancel) {
  const old = document.getElementById('map-pick-banner'); if (old) old.remove();
  const bar = document.createElement('div');
  bar.id = 'map-pick-banner';
  bar.className = 'atlas-map-hint';
  bar.style.cssText = 'top:22px;bottom:auto;pointer-events:auto;display:flex;align-items:center;gap:14px;z-index:350;padding:10px 20px';
  bar.innerHTML = `
    <span>📍 请在地图上点击足迹位置（滚轮可放大精确定位）</span>
    <button type="button" class="mini-btn" id="mp-cancel" style="padding:4px 12px;font-size:12px">取消返回</button>`;
  document.body.appendChild(bar);
  bar.querySelector('#mp-cancel').onclick = () => {
    bar.remove();
    ExpeditionMap.stopPickLocation();
    if (onCancel) onCancel();
  };
}

function openCustomFootprintModal(preset = {}, onDone = null) {
  const old = document.getElementById('app-modal-overlay'); if (old) old.remove();
  const stamps = window.ATLAS_DB.stamps || ['独行', '同游', '放晴', '还会再来'];

  const draft = {
    title: preset.title || '',
    subtitle: preset.subtitle || '',
    lat: Number.isFinite(preset.lat) ? preset.lat : null,
    lng: Number.isFinite(preset.lng) ? preset.lng : null,
    tier: preset.tier || '',
    category: preset.category || 'culture',
    dateStr: preset.dateStr || new Date().toISOString().slice(0, 10),
    actualDays: preset.actualDays || '',
    actualBudget: preset.actualBudget || '',
    companions: preset.companions || '',
    personalNote: preset.personalNote || '',
    stampTag: preset.stampTag || '还会再来',
    photos: Array.isArray(preset.photos) ? [...preset.photos] : [],
    geoStatus: '',
    geoResults: []
  };

  const ov = document.createElement('div');
  ov.id = 'app-modal-overlay';
  ov.className = 'planner-overlay';
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);

  function syncFromDom() {
    const g = id => ov.querySelector(id);
    if (!g('#cf-title')) return;
    draft.title = g('#cf-title').value;
    draft.subtitle = g('#cf-sub').value;
    draft.category = g('#cf-cat').value;
    draft.tier = g('#cf-tier').value;
    draft.dateStr = g('#cf-date').value;
    draft.actualDays = g('#cf-days').value;
    draft.actualBudget = g('#cf-bud').value;
    draft.companions = g('#cf-comp').value;
    draft.personalNote = g('#cf-note').value;
  }

  function render() {
    const hasCoord = Number.isFinite(draft.lat) && Number.isFinite(draft.lng);
    const meta = hasCoord ? AtlasEngine.inferGeoMeta(draft.lat, draft.lng) : null;
    const autoTier = meta ? meta.tier : 'bronze';
    const curTier = draft.tier || autoTier;
    const regCn = meta && typeof REGION_NAMES_CN !== 'undefined' ? (REGION_NAMES_CN[meta.regionId] || meta.regionId) : '';

    ov.innerHTML = `
      <div class="planner-modal pl-clean-modal" style="max-width:620px">
        <div class="pl-head">
          <div>
            <h2 class="serif">自建库外足迹 · 铸造私人星标</h2>
          </div>
          <button class="pl-close" id="cf-x">×</button>
        </div>

        <div class="drawer-row" style="margin-top:14px">
          <span>目的地名称</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <input type="text" id="cf-title" maxlength="18" value="${draft.title.replaceAll('"', '&quot;')}" placeholder="输入地名..." class="arc-input" style="flex:1;min-width:180px"/>
            <button type="button" class="mini-btn on" id="cf-geo" style="padding:8px 14px;font-size:13px">⌕ 自动定位</button>
            <button type="button" class="mini-btn" id="cf-pick" style="padding:8px 14px;font-size:13px">📍 地图选点</button>
          </div>
        </div>

        ${draft.geoStatus ? `<div style="font-size:12.5px;color:#e7c475;margin-top:6px">${draft.geoStatus}</div>` : ''}

        ${draft.geoResults.length ? `
          <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;max-height:140px;overflow-y:auto">
            ${draft.geoResults.map((r, i) => `
              <button type="button" class="direct-res-item" data-geo-i="${i}" style="text-align:left;padding:8px 12px">
                <div style="font-size:12.5px;color:#fff4d6">${r.display}</div>
                <span style="font-size:11.5px;color:#9eeeff;white-space:nowrap">${r.lat.toFixed(2)}°, ${r.lng.toFixed(2)}°</span>
              </button>`).join('')}
          </div>` : ''}

        <div class="pl-summary-strip" style="margin-top:10px;justify-content:space-between;flex-wrap:wrap;gap:8px">
          ${hasCoord
            ? `<span>✦ 已锁定坐标：<strong>${draft.lat.toFixed(3)}°, ${draft.lng.toFixed(3)}°</strong> · ${regCn} · 距上海约 ${meta.distKm.toLocaleString()} km</span>`
            : `<span style="color:#c8baa0">尚未定位经纬度：请点「自动定位」或「地图选点」，也可手动输入：</span>`}
          <div style="display:flex;gap:6px;align-items:center">
            <input type="number" step="0.01" id="cf-lat" value="${hasCoord ? draft.lat : ''}" placeholder="纬度" class="arc-input" style="width:82px;padding:4px 7px;font-size:12px"/>
            <input type="number" step="0.01" id="cf-lng" value="${hasCoord ? draft.lng : ''}" placeholder="经度" class="arc-input" style="width:86px;padding:4px 7px;font-size:12px"/>
            <button type="button" class="mini-btn" id="cf-apply-ll" style="padding:4px 9px;font-size:11.5px">确认</button>
          </div>
        </div>

        <div class="cf-form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px">
          <div class="drawer-row" style="margin:0">
            <span>一句话印象 / 副标题</span>
            <input type="text" id="cf-sub" maxlength="30" value="${draft.subtitle.replaceAll('"', '&quot;')}" placeholder="例如：窑火瓷片与雨后老街" class="arc-input"/>
          </div>
          <div class="drawer-row" style="margin:0">
            <span>旅行形态</span>
            <select id="cf-cat" class="arc-input">
              <option value="nature" ${draft.category==='nature'?'selected':''}>▲ 风光与探险</option>
              <option value="resort" ${draft.category==='resort'?'selected':''}>≈ 度假与疗愈</option>
              <option value="culture" ${draft.category==='culture'?'selected':''}>◈ 人文与遗迹</option>
              <option value="metropolis" ${draft.category==='metropolis'?'selected':''}>✦ 都市与艺文</option>
            </select>
          </div>
          <div class="drawer-row" style="margin:0">
            <span>品阶（按距离自动推荐，可微调）</span>
            <select id="cf-tier" class="arc-input">
              <option value="stone" ${curTier==='stone'?'selected':''}>岩石 · 周末池</option>
              <option value="bronze" ${curTier==='bronze'?'selected':''}>青铜 · 短假池</option>
              <option value="silver" ${curTier==='silver'?'selected':''}>白银 · 长假池</option>
              <option value="gold" ${curTier==='gold'?'selected':''}>黄金 · 超长假池</option>
              <option value="diamond" ${curTier==='diamond'?'selected':''}>钻石 · 人生级</option>
            </select>
          </div>
          <div class="drawer-row" style="margin:0">
            <span>到访日期</span>
            <input type="date" id="cf-date" value="${draft.dateStr}" class="arc-input"/>
          </div>
          <div class="drawer-row" style="margin:0">
            <span>实际天数 / 同行人</span>
            <div style="display:flex;gap:6px">
              <input type="number" id="cf-days" min="1" max="60" value="${draft.actualDays}" placeholder="天数" class="arc-input" style="width:74px"/>
              <input type="text" id="cf-comp" maxlength="16" value="${draft.companions.replaceAll('"', '&quot;')}" placeholder="同行人（可选）" class="arc-input" style="flex:1"/>
            </div>
          </div>
          <div class="drawer-row" style="margin:0">
            <span>实际人均花销 ¥（可选）</span>
            <input type="number" id="cf-bud" min="0" value="${draft.actualBudget}" placeholder="例如 2800" class="arc-input"/>
          </div>
        </div>

        <div class="drawer-row" style="margin-top:10px">
          <span>现场手记（将作为卡片铭文展示）</span>
          <input type="text" id="cf-note" maxlength="60" value="${draft.personalNote.replaceAll('"', '&quot;')}" placeholder="记下最打动你的一个瞬间..." class="arc-input"/>
        </div>

        <div class="drawer-row" style="margin-top:10px">
          <span>实拍高光照片（最多 3 张，首张自动作为卡面封面）</span>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px">
            ${draft.photos.map((src, i) => `
              <div style="position:relative;width:62px;height:62px;border-radius:8px;overflow:hidden;border:1px solid rgba(244,210,125,.5)">
                <img src="${src}" style="width:100%;height:100%;object-fit:cover"/>
                <button type="button" data-rm-ph="${i}" style="position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:99px;border:none;background:rgba(0,0,0,.75);color:#fff;font-size:11px;cursor:pointer">×</button>
              </div>`).join('')}
            ${draft.photos.length < 3 ? `<label class="mini-btn" style="padding:8px 12px;font-size:12.5px;cursor:pointer">＋ 上传实拍<input type="file" id="cf-photo" accept="image/*" multiple style="display:none"/></label>` : ''}
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
          ${stamps.map(st => `<button type="button" class="mini-btn ${draft.stampTag===st?'on':''}" data-cf-st="${st}" style="font-size:12px;padding:4px 10px">${st}</button>`).join('')}
        </div>

        <div class="modal-footer-bar">
          <button class="craft-btn back-btn" id="cf-cancel">← 返回</button>
          <button class="craft-btn craft-gold" id="cf-submit" style="padding:11px 28px;min-height:46px;font-size:16px">✦ 铸造并点亮足迹</button>
        </div>
      </div>`;

    ov.querySelector('#cf-x').onclick = () => ov.remove();
    ov.querySelector('#cf-cancel').onclick = () => ov.remove();

    ov.querySelector('#cf-geo').onclick = async () => {
      syncFromDom();
      const q = draft.title.trim();
      if (!q) { draft.geoStatus = '请先输入地点名称再点击自动定位。'; return render(); }
      draft.geoStatus = `正在全球地理库中检索「${q}」...`;
      draft.geoResults = [];
      render();
      try {
        const res = await geocodePlaceOnline(q);
        if (!res.length) {
          draft.geoStatus = `未检索到「${q}」，请改用「📍 地图选点」直接点击位置。`;
        } else if (res.length === 1) {
          draft.lat = res[0].lat; draft.lng = res[0].lng;
          draft.geoStatus = `已自动识别：${res[0].display}`;
          draft.geoResults = [];
        } else {
          draft.geoStatus = `找到 ${res.length} 处匹配地点，请点击确认：`;
          draft.geoResults = res;
        }
      } catch {
        draft.geoStatus = '在线地理服务暂不可达（离线环境），请直接点击「📍 地图选点」落点。';
      }
      render();
    };

    ov.querySelectorAll('[data-geo-i]').forEach(b => {
      b.onclick = () => {
        syncFromDom();
        const r = draft.geoResults[Number(b.dataset.geoI)];
        if (r) {
          draft.lat = r.lat; draft.lng = r.lng;
          draft.geoStatus = `已选定：${r.display}`;
          draft.geoResults = [];
          render();
        }
      };
    });

    ov.querySelector('#cf-pick').onclick = () => {
      syncFromDom();
      ov.style.display = 'none';
      showMapPickBanner(() => { ov.style.display = ''; });
      ExpeditionMap.startPickLocation(({ lat, lng }) => {
        const bar = document.getElementById('map-pick-banner'); if (bar) bar.remove();
        draft.lat = lat; draft.lng = lng;
        draft.geoStatus = `已在地图精确定位 (${lat.toFixed(3)}°, ${lng.toFixed(3)}°)`;
        draft.geoResults = [];
        ov.style.display = '';
        render();
      });
    };

    ov.querySelector('#cf-apply-ll').onclick = () => {
      syncFromDom();
      const la = parseFloat(ov.querySelector('#cf-lat').value);
      const ln = parseFloat(ov.querySelector('#cf-lng').value);
      if (!Number.isFinite(la) || !Number.isFinite(ln) || la < -85 || la > 85 || ln < -180 || ln > 180) {
        draft.geoStatus = '经纬度范围无效（纬度 -85~85，经度 -180~180）。';
        return render();
      }
      draft.lat = +la.toFixed(4); draft.lng = +ln.toFixed(4);
      draft.geoStatus = '已应用手动经纬度坐标。';
      render();
    };

    const phInp = ov.querySelector('#cf-photo');
    if (phInp) {
      phInp.onchange = async e => {
        syncFromDom();
        const files = [...(e.target.files || [])].slice(0, 3 - draft.photos.length);
        for (const f of files) {
          try { draft.photos.push(await compressCustomPhoto(f)); } catch {}
        }
        render();
      };
    }
    ov.querySelectorAll('[data-rm-ph]').forEach(b => {
      b.onclick = () => { syncFromDom(); draft.photos.splice(Number(b.dataset.rmPh), 1); render(); };
    });
    ov.querySelectorAll('[data-cf-st]').forEach(b => {
      b.onclick = () => { syncFromDom(); draft.stampTag = b.dataset.cfSt; render(); };
    });

    ov.querySelector('#cf-submit').onclick = () => {
      syncFromDom();
      const res = AtlasEngine.addCustomFootprint({
        title: draft.title, subtitle: draft.subtitle,
        lat: draft.lat, lng: draft.lng,
        tier: draft.tier || autoTier, category: draft.category,
        dateStr: draft.dateStr, actualDays: draft.actualDays,
        actualBudget: draft.actualBudget, companions: draft.companions,
        personalNote: draft.personalNote, stampTag: draft.stampTag, photos: draft.photos
      });
      if (!res.ok) {
        draft.geoStatus = res.msg;
        return render();
      }
      ov.remove();
      ExpeditionMap.refresh();
      ExpeditionMap.triggerLandingRipple(res.card.lat, res.card.lng, res.card.tier);
      if (typeof showToast === 'function') showToast(`✦ 已铸造并点亮自建足迹【${res.card.title}】`);
      if (onDone) onDone(res.card);
    };
  }

  render();
  if (preset.autoGeocode && draft.title.trim()) {
    setTimeout(() => {
      const btn = ov.querySelector('#cf-geo');
      if (btn) btn.click();
    }, 60);
  }
}
