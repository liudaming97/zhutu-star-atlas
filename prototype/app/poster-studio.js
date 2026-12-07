/* 《铸途星图》Phase 2 暗夜星图高精灵风社交海报工坊（Canvas 高清出图）
   1. 单城典藏明信片（支持 3:4 小红书版 / 9:16 朋友圈版，融合神性大卡 + 实拍拍立得 + 经纬度邮戳 + 手记）
   2. 远征阶段/年度战报长图（自动算累计里程、最远抵达、行者人格 + 矢量星轨航线图 + 精选三卡） */
const PosterStudio = (() => {
  function loadImg(src) {
    return new Promise(resolve => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawCover(ctx, img, x, y, w, h) {
    if (!img) return;
    const rs = img.width / img.height, rd = w / h;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (rs > rd) { sw = sh * rd; sx = (img.width - sw) / 2; }
    else { sh = sw / rd; sy = (img.height - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function drawStarBg(ctx, W, H) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#090c18'); bg.addColorStop(0.48, '#13182e'); bg.addColorStop(1, '#060811');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const g1 = ctx.createRadialGradient(W * 0.5, H * 0.28, 30, W * 0.5, H * 0.28, W * 0.55);
    g1.addColorStop(0, 'rgba(246, 212, 128, 0.20)');
    g1.addColorStop(0.55, 'rgba(92, 214, 232, 0.08)');
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    // 细星点
    ctx.fillStyle = 'rgba(255, 244, 212, 0.45)';
    for (let i = 0; i < 42; i++) {
      const px = ((i * 197 + 43) % (W - 80)) + 40;
      const py = ((i * 313 + 71) % (H - 80)) + 40;
      const r = (i % 3 === 0) ? 1.8 : 1.0;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(242, 212, 138, 0.48)'; ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.strokeStyle = 'rgba(242, 212, 138, 0.18)'; ctx.lineWidth = 1;
    ctx.strokeRect(36, 36, W - 72, H - 72);
  }

  function formatCoord(lat, lng) {
    const ns = lat >= 0 ? 'N' : 'S', ew = lng >= 0 ? 'E' : 'W';
    return `${ns} ${Math.abs(lat || 0).toFixed(2)}° · ${ew} ${Math.abs(lng || 0).toFixed(2)}°`;
  }

  async function renderPostcardCanvas(card, ratio) {
    const isStory = ratio === '9:16';
    const W = 900, H = isStory ? 1600 : 1200;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    drawStarBg(ctx, W, H);

    const col = AtlasEngine.getCol(card.id);
    const log = (col && col.logs && col.logs[0]) || null;
    const chromaId = col && col.equippedChromaId;
    const activeRune = chromaId ? (card.runes || []).find(r => r.id === chromaId) : null;
    const userPhotos = AtlasEngine.getCardPhotos(card.id).slice(0, 3);
    const pf = AtlasEngine.getProfileStats().profile;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8cc84'; ctx.font = '600 21px Georgia, "Noto Serif SC", serif';
    ctx.fillText('✦  铸 途 星 图  ·  典 藏 旅 行 明 信 片  ✦', W / 2, 84);

    // 核心大卡位置（若含实拍照片，在 3:4 模式下左移大卡、右侧竖排拍立得；9:16 下居中大卡、下方扇排拍立得）
    const hasPh = userPhotos.length > 0;
    const cw = isStory ? 410 : (hasPh ? 370 : 410);
    const ch = Math.round(cw * 1.56);
    const cx = (!isStory && hasPh) ? 102 : (W - cw) / 2;
    const cy = isStory ? 174 : 158;

    const [artImg, frmImg, crnImg, ...phImgs] = await Promise.all([
      loadImg(getCardArtUrl(card, chromaId)),
      loadImg(`../assets/craft_frame_${card.tier}.webp`),
      card.stars === 5 ? loadImg(`../assets/craft_crown_${card.tier}.webp`) : Promise.resolve(null),
      ...userPhotos.map(loadImg)
    ]);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 16;
    ctx.fillStyle = '#0d0f18'; ctx.fillRect(cx, cy, cw, ch);
    ctx.restore();
    drawCover(ctx, artImg, cx + 6, cy + 6, cw - 12, ch - 12);

    const vg = ctx.createLinearGradient(0, cy + ch - 165, 0, cy + ch);
    vg.addColorStop(0, 'rgba(6,6,12,0)'); vg.addColorStop(1, 'rgba(6,6,12,0.95)');
    ctx.fillStyle = vg; ctx.fillRect(cx + 6, cy + ch - 165, cw - 12, 159);
    ctx.fillStyle = '#fff8ea'; ctx.font = '700 34px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText(card.title, cx + cw / 2, cy + ch - 72);
    ctx.fillStyle = '#dfd4be'; ctx.font = '500 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(card.subtitle, cx + cw / 2, cy + ch - 38);

    if (frmImg) {
      const cfg = { stone: [-0.005,-0.005,1.01,1.01], bronze: [-0.145,-0.08,1.29,1.16], silver: [-0.078,-0.05,1.156,1.1], gold: [-0.105,-0.072,1.21,1.144], diamond: [-0.082,-0.054,1.164,1.108] }[card.tier] || [-0.005,-0.005,1.01,1.01];
      ctx.drawImage(frmImg, cx + cw * cfg[0], cy + ch * cfg[1], cw * cfg[2], ch * cfg[3]);
    }
    if (crnImg) {
      const sc = { stone: 0.36, bronze: 0.45, silver: 0.55, gold: 0.64, diamond: 0.66 }[card.tier] || 0.5;
      const kw = cw * sc, kh = kw * (crnImg.height / crnImg.width);
      ctx.drawImage(crnImg, cx + cw / 2 - kw / 2, cy - kh * 0.64, kw, kh);
    }

    // 绘制用户实拍拍立得
    const validPh = phImgs.filter(Boolean);
    if (validPh.length) {
      validPh.forEach((im, idx) => {
        ctx.save();
        let px, py, pw, ph, rot;
        if (!isStory) {
          pw = 250; ph = 186;
          px = 556; py = 182 + idx * 192;
          rot = (idx % 2 === 0 ? -0.045 : 0.045);
        } else {
          pw = 224; ph = 176;
          const totalW = validPh.length * 210;
          px = (W - totalW) / 2 + idx * 214 + pw / 2;
          py = cy + ch + 130;
          rot = (idx - (validPh.length - 1) / 2) * 0.08;
        }
        ctx.translate(!isStory ? px + pw / 2 : px, !isStory ? py + ph / 2 : py);
        ctx.rotate(rot);
        ctx.shadowColor = 'rgba(0,0,0,0.72)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
        ctx.fillStyle = '#f5eedc';
        ctx.beginPath(); ctx.roundRect(-pw / 2 - 10, -ph / 2 - 10, pw + 20, ph + 34, 8); ctx.fill();
        ctx.shadowBlur = 0;
        drawCover(ctx, im, -pw / 2, -ph / 2, pw, ph);
        ctx.restore();
      });
    }

    // 底部铭文档案卡
    const boxY = isStory ? (validPh.length ? 1138 : 940) : 828;
    const boxH = isStory ? 356 : 284;
    ctx.fillStyle = 'rgba(18, 22, 38, 0.86)';
    ctx.strokeStyle = 'rgba(242, 212, 138, 0.36)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(74, boxY, 752, boxH, 18); ctx.fill(); ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe59e'; ctx.font = '700 24px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText(`${card.title}  ·  ${TIER_META[card.tier].short} ${'✦'.repeat(card.stars)}${activeRune ? ` · ❖${activeRune.label}` : ''}`, 108, boxY + 52);
    ctx.fillStyle = '#92f0dc'; ctx.font = '500 17px monospace';
    ctx.fillText(`GEO ${formatCoord(card.lat, card.lng)}${log && log.date ? `   |   ${log.date}` : ''}${log && log.stampTag ? `   [${log.stampTag}]` : ''}`, 108, boxY + 86);

    const quote = (log && log.personalNote) || card.flavorText || card.highlight;
    ctx.fillStyle = '#f4ecdc'; ctx.font = '400 22px "Songti SC", "Noto Serif SC", serif';
    const q1 = `“${quote}”`;
    ctx.fillText(q1.slice(0, 30), 108, boxY + 144);
    if (q1.length > 30) ctx.fillText(q1.slice(30, 62), 108, boxY + 180);

    const metaBits = [
      log && log.actualDays ? `${log.actualDays}天` : `${card.minDays}天`,
      log && log.actualBudgetCNY ? `实花 ¥${Number(log.actualBudgetCNY).toLocaleString()}` : `参考 ¥${card.budgetCNY.toLocaleString()}`,
      log && log.companions ? log.companions : '',
      `行者：${pf.name}`
    ].filter(Boolean).join('  ·  ');
    ctx.fillStyle = '#bfb4a0'; ctx.font = '500 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(metaBits, 108, boxY + boxH - 34);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9c927f'; ctx.font = '500 16px Georgia, serif';
    ctx.fillText('ZHUTU STAR ATLAS  ·  将走过的山海铸成星辰', W / 2, H - 48);
    return cv.toDataURL('image/png');
  }

  async function openCardPostcard(card) {
    const old = document.getElementById('invite-poster-overlay');
    if (old) old.remove();
    let ratio = '3:4';
    const ov = document.createElement('div');
    ov.id = 'invite-poster-overlay';
    ov.className = 'planner-overlay';
    ov.style.zIndex = '380';
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    document.body.appendChild(ov);

    async function paint() {
      ov.innerHTML = `<div class="planner-modal pl-clean-modal" style="max-width:500px;text-align:center"><p style="padding:40px 0;color:#ffe49c">✦ 正在铸造【${card.title}】典藏明信片...</p></div>`;
      const url = await renderPostcardCanvas(card, ratio);
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal" style="max-width:520px;text-align:center">
          <div class="pl-head">
            <div><h2 class="serif">典藏旅行明信片 · ${card.title}</h2><p>自由切换小红书 3:4 或朋友圈 9:16 比例，一键存高清图</p></div>
            <button class="pl-close" id="pc-x">×</button>
          </div>
          <div style="display:flex;justify-content:center;gap:8px;margin:8px 0">
            <button type="button" class="seg-pill ${ratio === '3:4' ? 'on' : ''}" data-pc-r="3:4" style="padding:6px 14px;font-size:12.5px">3:4 小红书版</button>
            <button type="button" class="seg-pill ${ratio === '9:16' ? 'on' : ''}" data-pc-r="9:16" style="padding:6px 14px;font-size:12.5px">9:16 朋友圈故事版</button>
          </div>
          <img src="${url}" alt="典藏明信片" style="width:100%;max-height:56vh;object-fit:contain;border-radius:12px;border:1px solid rgba(242,212,138,.34)"/>
          <div class="modal-footer-bar">
            <button class="craft-btn back-btn" id="pc-back">← 返回</button>
            <a class="craft-btn craft-gold" href="${url}" download="铸途星图-明信片-${card.title}-${ratio.replace(':','x')}.png" style="text-decoration:none;padding:10px 22px;min-height:44px;font-size:15px">↓ 保存高清明信片</a>
          </div>
        </div>`;
      ov.querySelector('#pc-x').onclick = () => ov.remove();
      ov.querySelector('#pc-back').onclick = () => ov.remove();
      ov.querySelectorAll('[data-pc-r]').forEach(b => {
        b.onclick = () => { ratio = b.dataset.pcR; paint(); };
      });
    }
    paint();
  }

  function distFromShanghai(lat, lng) {
    const rad = d => d * Math.PI / 180;
    const dLat = rad((lat || 31.23) - 31.23), dLng = rad((lng || 121.47) - 121.47);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(31.23)) * Math.cos(rad(lat || 31.23)) * Math.sin(dLng / 2) ** 2;
    return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function inferPersona(litCards) {
    if (!litCards.length) return { tag: '星图启程见习生', desc: '第一枚星标正在前方等待落印' };
    const counts = { nature: 0, resort: 0, culture: 0, metropolis: 0 };
    litCards.forEach(c => { if (counts[c.category] != null) counts[c.category]++; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
    const map = {
      nature:     { tag: '山海秘境漫游家', desc: '偏爱雪山、旷野与天地辽阔的自然史诗' },
      resort:     { tag: '蔚蓝海岛避世派', desc: '擅长在晴海微风与慢节奏里重启身心' },
      culture:    { tag: '古都遗迹拾光者', desc: '热衷在千年建筑、市井烟火与人文脉络中寻宝' },
      metropolis: { tag: '星夜都会探索者', desc: '钟情于霓虹天际线、艺术展馆与摩登风物' }
    };
    return map[top] || map.nature;
  }

  async function drawWorldTileBg(ctx, mx, my, mw, mh, tileSrc) {
    const z = 2;
    const jobs = [];
    for (let tx = 0; tx < 4; tx++) {
      for (let ty = 0; ty < 4; ty++) {
        jobs.push({ tx, ty, url: `/api/map-tile?s=${tileSrc}&z=${z}&x=${tx}&y=${ty}` });
      }
    }
    const imgs = await Promise.all(jobs.map(j => loadImg(j.url).then(img => ({ img, tx: j.tx, ty: j.ty }))));
    let ok = 0;
    const worldW = mw, worldH = worldW;
    const offY = my - (worldH - mh) * 0.44;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 18); ctx.clip();
    imgs.forEach(({ img, tx, ty }) => {
      if (!img) return;
      try { ctx.drawImage(img, mx + (tx / 4) * worldW, offY + (ty / 4) * worldH, worldW / 4 + 1, worldH / 4 + 1); ok++; } catch (_) {}
    });
    if (ok > 0) {
      ctx.fillStyle = tileSrc === 'carto' ? 'rgba(252,248,238,0.16)' : 'rgba(8,13,26,0.28)';
      ctx.fillRect(mx, my, mw, mh);
    }
    ctx.restore();
    return {
      ok: ok > 0,
      proj: (lat, lng) => {
        const cl = Math.max(-72, Math.min(78, lat || 31.23));
        const r = cl * Math.PI / 180;
        const xNorm = ((lng || 121.47) + 180) / 360;
        const yNorm = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
        return [mx + xNorm * worldW, offY + yNorm * worldH];
      }
    };
  }

  function buildReportKpis(st, litCards, totalKm, furKm) {
    const fiveCnt = litCards.filter(c => c.stars === 5).length;
    const highCnt = litCards.filter(c => c.tier === 'diamond' || c.tier === 'gold').length;
    const pool = [
      { k: '已点亮坐标', v: `${st.litCount} 城` },
      totalKm >= 500 ? { k: '累计跨越里程', v: `${totalKm.toLocaleString()} km` } : null,
      st.chromaCount > 0 ? { k: '季节限定炫彩', v: `${st.chromaCount} 枚` } : null,
      st.regionsLitCount > 1 ? { k: '踏足全球大区', v: `${st.regionsLitCount} / 7` } : null,
      fiveCnt > 0 ? { k: '五星稀缺星标', v: `${fiveCnt} 枚` } : null,
      highCnt > 0 ? { k: '高阶远征藏品', v: `${highCnt} 座` } : null,
      furKm >= 1000 ? { k: '单程最远奔赴', v: `${furKm.toLocaleString()} km` } : null
    ].filter(Boolean);
    return pool.slice(0, 4);
  }

  /* 2. 远征阶段/年度战报长图（3套风格一键切换 + 真实世界地图底图 + 自动隐藏0值弱项） */
  async function openExpeditionReport() {
    const old = document.getElementById('invite-poster-overlay');
    if (old) old.remove();
    const st = AtlasEngine.getProfileStats();
    const s = AtlasEngine.getState();
    const litCards = Object.keys(s.collection || {})
      .filter(id => s.collection[id] && s.collection[id].status === 'lit')
      .map(id => AtlasEngine.getCard(id))
      .filter(Boolean);
    if (!litCards.length) return showToast('请先点亮至少 1 座目的地再生成远征战报');

    const totalKm = litCards.reduce((acc, c) => acc + distFromShanghai(c.lat, c.lng), 0);
    const furthest = [...litCards].sort((a, b) => distFromShanghai(b.lat, b.lng) - distFromShanghai(a.lat, a.lng))[0];
    const furKm = distFromShanghai(furthest.lat, furthest.lng);
    const persona = inferPersona(litCards);
    const tierRank = { diamond: 5, gold: 4, silver: 3, bronze: 2, stone: 1 };
    const top3 = [...litCards].sort((a, b) => (tierRank[b.tier] - tierRank[a.tier]) || (b.stars - a.stars)).slice(0, 3);
    const kpis = buildReportKpis(st, litCards, totalKm, furKm);
    const arts = await Promise.all(top3.map(c => loadImg(getCardArtUrl(c, s.collection[c.id]?.equippedChromaId))));

    const themes = {
      star:    { name: '✦ 星轨暗金', light: false, tile: 'carto_dark', bgA: '#090c18', bgB: '#13182e', accent: '#ffe59e', sub: '#8ef5dc', text: '#fff8e6', muted: '#bfb4a0', box: 'rgba(20,24,42,0.88)', bd: 'rgba(242,212,138,0.38)', line: 'rgba(246,212,124,0.58)' },
      journal: { name: '🌅 晨光手账', light: true,  tile: 'carto',      bgA: '#f7f1e3', bgB: '#ece2cb', accent: '#8a5a18', sub: '#0f766e', text: '#1e293b', muted: '#64748b', box: 'rgba(255,252,244,0.92)', bd: 'rgba(180,136,68,0.42)', line: 'rgba(180,83,9,0.62)' },
      aurora:  { name: '💎 冰蓝勋章', light: false, tile: 'carto_dark', bgA: '#06101f', bgB: '#0d2240', accent: '#67d4ff', sub: '#a5f3fc', text: '#f0f9ff', muted: '#94a3b8', box: 'rgba(12,28,54,0.88)', bd: 'rgba(77,196,255,0.44)', line: 'rgba(77,196,255,0.65)' }
    };
    let curTheme = 'star';

    const ov = document.createElement('div');
    ov.id = 'invite-poster-overlay'; ov.className = 'planner-overlay'; ov.style.zIndex = '380';
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    document.body.appendChild(ov);

    async function renderReportUrl(thKey) {
      const th = themes[thKey] || themes.star;
      const W = 900, H = 1480;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      if (th.light) {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, th.bgA); bg.addColorStop(1, th.bgB);
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = th.bd; ctx.lineWidth = 2; ctx.strokeRect(26, 26, W - 52, H - 52);
      } else {
        drawStarBg(ctx, W, H);
        if (thKey === 'aurora') {
          const g = ctx.createRadialGradient(W * 0.5, 220, 40, W * 0.5, 220, 460);
          g.addColorStop(0, 'rgba(56,189,248,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = th.accent; ctx.font = '600 20px Georgia, "Noto Serif SC", serif';
      ctx.fillText('✦  铸 途 星 图  ·  远 征 典 藏 战 报  ✦', W / 2, 82);
      ctx.fillStyle = th.text; ctx.font = '700 42px "Songti SC", "Noto Serif SC", serif';
      ctx.fillText(`${st.profile.name} 的星图纪行`, W / 2, 146);
      ctx.fillStyle = th.sub; ctx.font = '600 21px "Songti SC", "Noto Serif SC", serif';
      ctx.fillText(`${persona.tag}  ·  ${st.title}`, W / 2, 186);
      ctx.fillStyle = th.muted; ctx.font = '400 16.5px "PingFang SC", sans-serif';
      ctx.fillText(persona.desc, W / 2, 218);

      const nK = kpis.length || 1, gapK = 16, totW = 768;
      const kw = Math.floor((totW - (nK - 1) * gapK) / nK);
      kpis.forEach((kp, i) => {
        const bx = 66 + i * (kw + gapK), by = 250;
        ctx.fillStyle = th.box; ctx.strokeStyle = th.bd; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(bx, by, kw, 104, 14); ctx.fill(); ctx.stroke();
        ctx.fillStyle = th.muted; ctx.font = '500 15.5px "PingFang SC", sans-serif';
        ctx.fillText(kp.k, bx + kw / 2, by + 36);
        ctx.fillStyle = th.accent; ctx.font = '700 25px "PingFang SC", sans-serif';
        ctx.fillText(kp.v, bx + kw / 2, by + 78);
      });

      const mx = 66, my = 382, mw = 768, mh = 376;
      ctx.fillStyle = th.light ? '#e2e8f0' : 'rgba(10,14,28,0.92)';
      ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 18); ctx.fill();
      const mapInfo = await drawWorldTileBg(ctx, mx, my, mw, mh, th.tile);
      ctx.strokeStyle = th.bd; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 18); ctx.stroke();

      const proj = mapInfo.proj;
      const [shX, shY] = proj(31.23, 121.47);
      litCards.forEach(c => {
        const [tx, ty] = proj(c.lat || 31.23, c.lng || 121.47);
        const midX = (shX + tx) / 2, midY = Math.min(shY, ty) - Math.min(72, Math.hypot(tx - shX, ty - shY) * 0.24);
        ctx.strokeStyle = th.line; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(shX, shY); ctx.quadraticCurveTo(midX, midY, tx, ty); ctx.stroke();
        ctx.fillStyle = c.tier === 'diamond' ? '#4dc4ff' : c.tier === 'gold' ? '#fbbf24' : c.tier === 'silver' ? '#cbd5e1' : '#34d399';
        ctx.beginPath(); ctx.arc(tx, ty, c.tier === 'diamond' || c.tier === 'gold' ? 5.2 : 4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = th.light ? '#b45309' : '#ffffff'; ctx.beginPath(); ctx.arc(shX, shY, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = th.light ? 'rgba(255,252,244,0.88)' : 'rgba(8,12,24,0.82)';
      ctx.beginPath(); ctx.roundRect(mx + 14, my + mh - 42, 420, 30, 10); ctx.fill();
      ctx.textAlign = 'left'; ctx.fillStyle = th.sub; ctx.font = '600 15.5px "PingFang SC", sans-serif';
      ctx.fillText(`✦ 最远星标：${furthest.title}（${furKm.toLocaleString()} km）`, mx + 26, my + mh - 21);

      ctx.textAlign = 'center'; ctx.fillStyle = th.accent; ctx.font = '600 20px "Songti SC", serif';
      ctx.fillText('❖ 典藏代表星卡 ❖', W / 2, 810);
      const cw = 224, ch = 348, gap = 36, sx0 = (W - (top3.length * cw + (top3.length - 1) * gap)) / 2;
      top3.forEach((c, i) => {
        const cx = sx0 + i * (cw + gap), cy = 838;
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10;
        ctx.fillStyle = '#121524'; ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 12); ctx.fill(); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.roundRect(cx + 4, cy + 4, cw - 8, ch - 8, 9); ctx.clip();
        drawCover(ctx, arts[i], cx + 4, cy + 4, cw - 8, ch - 8);
        const vg = ctx.createLinearGradient(0, cy + ch - 110, 0, cy + ch);
        vg.addColorStop(0, 'rgba(6,6,12,0)'); vg.addColorStop(1, 'rgba(6,6,12,0.95)');
        ctx.fillStyle = vg; ctx.fillRect(cx + 4, cy + ch - 110, cw - 8, 106); ctx.restore();
        ctx.strokeStyle = c.tier === 'diamond' ? '#4dc4ff' : c.tier === 'gold' ? '#f6d886' : c.tier === 'silver' ? '#cbd5e1' : '#64dbb8';
        ctx.lineWidth = 2.6; ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 12); ctx.stroke();
        ctx.fillStyle = '#fff8ea'; ctx.font = '700 22px "Songti SC", serif'; ctx.fillText(c.title, cx + cw / 2, cy + ch - 38);
        ctx.fillStyle = '#f6d57e'; ctx.font = '500 13px sans-serif'; ctx.fillText('✦'.repeat(c.stars), cx + cw / 2, cy + ch - 16);
      });

      const footBits = [`截至 ${new Date().toISOString().slice(0, 10)}`];
      if (st.photoCount > 0) footBits.push(`已收录 ${st.photoCount} 张旅途实拍`);
      ctx.fillStyle = th.muted; ctx.font = '500 18px "Songti SC", serif';
      ctx.fillText(footBits.join('  ·  '), W / 2, 1260);
      ctx.font = '500 15px Georgia, serif';
      ctx.fillText('ZHUTU STAR ATLAS  ·  每一场奔赴，皆为星图加冕', W / 2, 1418);
      return cv.toDataURL('image/png');
    }

    async function paint() {
      ov.innerHTML = `<div class="planner-modal pl-clean-modal" style="max-width:500px;text-align:center"><p style="padding:44px 0;color:#ffe49c">✦ 正在绘制真实世界底图与远征战报…</p></div>`;
      const url = await renderReportUrl(curTheme);
      if (!document.body.contains(ov)) return;
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal" style="max-width:520px;text-align:center">
          <div class="pl-head">
            <div><h2 class="serif">远征典藏战报</h2><p>3 套风格自由切换，自动聚焦你的高光成绩</p></div>
            <button class="pl-close" id="rp-x">×</button>
          </div>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:8px 0">
            ${Object.entries(themes).map(([k, t]) => `<button type="button" class="seg-pill ${curTheme === k ? 'on' : ''}" data-rp-th="${k}" style="padding:6px 13px;font-size:12.5px">${t.name}</button>`).join('')}
          </div>
          <img src="${url}" alt="远征战报" style="width:100%;max-height:56vh;object-fit:contain;border-radius:12px;margin:6px 0;border:1px solid rgba(242,212,138,.34)"/>
          <div class="modal-footer-bar">
            <button class="craft-btn back-btn" id="rp-back">← 返回</button>
            <a class="craft-btn craft-gold" href="${url}" download="铸途星图-远征战报-${st.profile.name}-${curTheme}.png" style="text-decoration:none;padding:10px 22px;min-height:44px;font-size:15px">↓ 保存高清战报</a>
          </div>
        </div>`;
      ov.querySelector('#rp-x').onclick = () => ov.remove();
      ov.querySelector('#rp-back').onclick = () => ov.remove();
      ov.querySelectorAll('[data-rp-th]').forEach(b => {
        b.onclick = () => { curTheme = b.dataset.rpTh; paint(); };
      });
    }
    paint();
  }

  /* 3. 自定义主题展柜（3-6卡策展拼图海报 900×1280） */
  async function openBinderPoster(binder) {
    const cards = (binder.cardIds || []).map(id => AtlasEngine.getCard(id)).filter(Boolean).slice(0, 6);
    if (!cards.length) return showToast('该展柜尚无卡片');
    const s = AtlasEngine.getState();
    const W = 900, H = cards.length <= 3 ? 980 : 1340;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    drawStarBg(ctx, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8cc84'; ctx.font = '600 20px Georgia, serif';
    ctx.fillText('✦  铸 途 星 图  ·  主 题 策 展 展 柜  ✦', W / 2, 82);
    ctx.fillStyle = '#fff8e6'; ctx.font = '700 38px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText(binder.title, W / 2, 142);
    if (binder.desc) {
      ctx.fillStyle = '#c8bda6'; ctx.font = '400 18px "Songti SC", serif';
      ctx.fillText(`“${binder.desc}”`, W / 2, 182);
    }
    const arts = await Promise.all(cards.map(c => loadImg(getCardArtUrl(c, s.collection[c.id]?.equippedChromaId))));
    const cols = Math.min(3, cards.length);
    const cw = 232, ch = 360, gx = 32, gy = 36;
    cards.forEach((c, idx) => {
      const r = Math.floor(idx / 3), colI = idx % 3;
      const rowCount = Math.min(3, cards.length - r * 3);
      const rowStartX = (W - (rowCount * cw + (rowCount - 1) * gx)) / 2;
      const cx = rowStartX + colI * (cw + gx), cy = 232 + r * (ch + gy);
      ctx.save();
      ctx.beginPath(); ctx.roundRect(cx + 4, cy + 4, cw - 8, ch - 8, 9); ctx.clip();
      drawCover(ctx, arts[idx], cx + 4, cy + 4, cw - 8, ch - 8);
      const vg = ctx.createLinearGradient(0, cy + ch - 110, 0, cy + ch);
      vg.addColorStop(0, 'rgba(6,6,12,0)'); vg.addColorStop(1, 'rgba(6,6,12,0.94)');
      ctx.fillStyle = vg; ctx.fillRect(cx + 4, cy + ch - 110, cw - 8, 106);
      ctx.restore();
      ctx.strokeStyle = c.tier === 'gold' ? '#f6d886' : c.tier === 'silver' ? '#b8dcff' : '#64dbb8';
      ctx.lineWidth = 2.4; ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 12); ctx.stroke();
      ctx.fillStyle = '#fff8ea'; ctx.font = '700 22px "Songti SC", serif';
      ctx.fillText(c.title, cx + cw / 2, cy + ch - 36);
      ctx.fillStyle = '#f6d57e'; ctx.font = '500 13px sans-serif';
      ctx.fillText('✦'.repeat(c.stars), cx + cw / 2, cy + ch - 15);
    });
    const pf = AtlasEngine.getProfileStats().profile;
    ctx.fillStyle = '#9c927f'; ctx.font = '500 16px Georgia, serif';
    ctx.fillText(`策展行者：${pf.name}  ·  ZHUTU STAR ATLAS`, W / 2, H - 52);

    const url = cv.toDataURL('image/png');
    const old = document.getElementById('invite-poster-overlay'); if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'invite-poster-overlay'; ov.className = 'planner-overlay'; ov.style.zIndex = '390';
    ov.innerHTML = `
      <div class="planner-modal pl-clean-modal" style="max-width:500px;text-align:center">
        <div class="pl-head"><div><h2 class="serif">${binder.title} · 展柜拼图</h2><p>保存高清策展海报发朋友圈或小红书</p></div><button class="pl-close" id="bp-x">×</button></div>
        <img src="${url}" alt="展柜拼图" style="width:100%;max-height:58vh;object-fit:contain;border-radius:12px;margin:10px 0;border:1px solid rgba(242,212,138,.34)"/>
        <div class="modal-footer-bar">
          <button class="craft-btn back-btn" id="bp-back">← 返回</button>
          <a class="craft-btn craft-gold" href="${url}" download="铸途星图-展柜-${binder.title}.png" style="text-decoration:none;padding:10px 22px;min-height:44px;font-size:15px">↓ 保存高清展柜图</a>
        </div>
      </div>`;
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.querySelector('#bp-x').onclick = () => ov.remove();
    ov.querySelector('#bp-back').onclick = () => ov.remove();
    document.body.appendChild(ov);
  }

  return { openCardPostcard, openExpeditionReport, openBinderPoster };
})();
