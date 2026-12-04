/* 《铸途星图》完整六幕真实流程新手教程（driver.js 聚光灯 + 无污染沙盒：抽卡→邀约→规划→游玩→传照点亮→海报分享） */
const StarTutorial = (() => {
  const DONE_KEY = 'zhutu_tutorial_done_v1';
  const STEPS_META = [
    { key: 'pick',    num: 1, label: '星盘抽卡' },
    { key: 'invite',  num: 2, label: '拼假邀约' },
    { key: 'plan',    num: 3, label: '浇筑规划' },
    { key: 'ontrip',  num: 4, label: '随行游玩' },
    { key: 'lightup', num: 5, label: '传照点亮' },
    { key: 'poster',  num: 6, label: '海报分享' }
  ];

  function markDone() {
    try { localStorage.setItem(DONE_KEY, '1'); } catch (_) {}
  }

  function getSampleCards() {
    const preferIds = ['B03', 'S03', 'G02', 'B02', 'V04', 'S01'];
    const picked = [];
    for (const id of preferIds) {
      const c = AtlasEngine.getCard(id);
      if (c && picked.length < 3) picked.push(c);
    }
    if (picked.length < 3) {
      AtlasEngine.getAllCards().slice(0, 3).forEach(c => {
        if (!picked.includes(c) && picked.length < 3) picked.push(c);
      });
    }
    return picked;
  }

  function loadImg(src) {
    return new Promise(resolve => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  function drawCover(ctx, img, x, y, w, h) {
    if (!img) return;
    const rS = img.width / img.height, rD = w / h;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (rS > rD) { sw = sh * rD; sx = (img.width - sw) / 2; }
    else { sh = sw / rD; sy = (img.height - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  async function renderSamplePostcardDataUrl(card, photoSrc, noteText, rune) {
    const cv = document.createElement('canvas');
    cv.width = 720; cv.height = 960;
    const ctx = cv.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 960);
    bg.addColorStop(0, '#0a0d1c'); bg.addColorStop(0.5, '#151930'); bg.addColorStop(1, '#070912');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 720, 960);
    ctx.strokeStyle = 'rgba(244,212,124,0.45)'; ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, 676, 916);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ebd08a'; ctx.font = '600 18px Georgia, "Noto Serif SC", serif';
    ctx.fillText('✦  铸 途 星 图  ·  典 藏 明 信 片  ✦', 360, 68);

    const [artImg, frmImg, phImg] = await Promise.all([
      loadImg(getCardArtUrl(card, rune ? rune.id : null)),
      loadImg(`../assets/craft_frame_${card.tier}.webp`),
      photoSrc ? loadImg(photoSrc) : Promise.resolve(null)
    ]);

    const cw = 330, ch = 514, cx = phImg ? 64 : 195, cy = 112;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.78)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#0d0f18'; ctx.fillRect(cx, cy, cw, ch);
    ctx.restore();
    drawCover(ctx, artImg, cx + 5, cy + 5, cw - 10, ch - 10);
    const vg = ctx.createLinearGradient(0, cy + ch - 140, 0, cy + ch);
    vg.addColorStop(0, 'rgba(6,8,14,0)'); vg.addColorStop(1, 'rgba(6,8,14,0.92)');
    ctx.fillStyle = vg; ctx.fillRect(cx + 5, cy + ch - 140, cw - 10, 135);
    ctx.fillStyle = '#fff8ea'; ctx.font = '700 28px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText(card.title, cx + cw / 2, cy + ch - 58);
    ctx.fillStyle = '#dfd4be'; ctx.font = '500 14px "PingFang SC", sans-serif';
    ctx.fillText(card.subtitle || '', cx + cw / 2, cy + ch - 30);
    if (frmImg) ctx.drawImage(frmImg, cx - 22, cy - 22, cw + 44, ch + 44);

    // 右侧倾斜拍立得实拍照片
    if (phImg) {
      ctx.save();
      ctx.translate(544, 340); ctx.rotate(0.09);
      ctx.shadowColor = 'rgba(0,0,0,0.72)'; ctx.shadowBlur = 22;
      ctx.fillStyle = '#f6efe2'; ctx.fillRect(-108, -126, 216, 252);
      drawCover(ctx, phImg, -96, -112, 192, 188);
      ctx.fillStyle = '#5c4b34'; ctx.font = '500 13px "Songti SC", serif';
      ctx.fillText('旅途实拍 · 体验手札', 0, 104);
      ctx.restore();
    }

    // 底部坐标与旅途感言
    ctx.fillStyle = 'rgba(20, 24, 42, 0.85)';
    ctx.strokeStyle = 'rgba(242, 212, 138, 0.34)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(56, 676, 608, 196, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8ef5dc'; ctx.font = '600 15px monospace';
    ctx.fillText(`${Number(card.lat || 35).toFixed(2)}°N · ${Number(card.lng || 135).toFixed(2)}°E  ·  ${TIER_META[card.tier].short} · ${'✦'.repeat(card.stars)}`, 360, 720);
    ctx.fillStyle = '#fff5dc'; ctx.font = '600 22px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText(`“${String(noteText || '把一次心动，走成闪闪发光的收藏。').slice(0, 24)}”`, 360, 778);
    ctx.fillStyle = '#b4a992'; ctx.font = '500 15px "PingFang SC", sans-serif';
    ctx.fillText(`行者：${AtlasEngine.getProfileStats().profile.name} · 铸途星图模拟点亮纪念`, 360, 836);
    ctx.fillStyle = '#8e8676'; ctx.font = '400 13px "PingFang SC", sans-serif';
    ctx.fillText('✦ 每一枚点亮的星徽，都是一场真实赴约 ✦', 360, 912);
    return cv.toDataURL('image/png');
  }

  /* 1. 首页四点聚光灯导览（driver.js 5KB MIT） */
  function startSpotlightTour(onFinish) {
    const driverFn = window.driver && window.driver.js && window.driver.js.driver;
    if (!driverFn) { if (onFinish) onFinish(); return; }
    if (typeof UI !== 'undefined' && UI.view !== 'home' && typeof goView === 'function') goView('home');

    setTimeout(() => {
      const steps = [];
      const addIf = (sel, title, description, side = 'top') => {
        if (document.querySelector(sel)) steps.push({ element: sel, popover: { title, description, side, align: 'center' } });
      };
      addIf('#enter-draw', '① 星盘 · 选定下一次远行', '按周末、短假、长假或当季炫彩池「三选一」抽出下一站，告别刷不完的攻略焦虑。');
      addIf('#enter-active', '② 浇筑 · 邀请、规划与随行', '落印后在工作台完成拼假邀约、AI 每日排程、天气查询与清单提醒，把心动变成真成行。');
      addIf('#enter-atlas', '③ 收藏 · 归来点亮与海报分享', '旅途归来上传照片沿矿脉渗染点亮全彩，一键出典藏明信片、主题展柜与年度战报。');
      addIf('#comp-orb', '✦ 司仪星灵 · 玑衡', '我平时停驻右下角绝不打扰，随时点我可重开教程、诊断行程或问我旅行灵感。', 'left');
      if (!steps.length) { if (onFinish) onFinish(); return; }

      const drv = driverFn({
        showProgress: true,
        allowClose: true,
        popoverClass: 'zhutu-driver-pop',
        nextBtnText: '下一步 →',
        prevBtnText: '← 上一步',
        doneBtnText: '✦ 开始六幕真实流程演练 →',
        progressText: '{{current}} / {{total}}',
        steps,
        onDestroyed: () => { if (onFinish) onFinish(); }
      });
      drv.drive();
    }, 120);
  }

  /* 2. 六幕完整真实流程沙盒：抽卡 → 拼假邀约 → 浇筑规划 → 随行游玩 → 上传照片点亮归档 → 生成海报分享 */
  function openSimulatedLightSandbox(onComplete) {
    const old = document.getElementById('tutorial-sandbox-overlay');
    if (old) old.remove();

    const samples = getSampleCards();
    let stage = 'pick'; // 'pick' | 'invite' | 'plan' | 'ontrip' | 'lightup' | 'awakening' | 'poster'
    let chosen = samples[0];
    let fxCtrl = null;
    let inviteSent = false;
    let companionMode = '双人同行';
    let aiPicked = [true, true, true];
    let prepChecked = [true, false];
    let tripChecks = [false, false, false];
    let snapTaken = false;
    let uploadedPhoto = '';
    let travelNote = '避开人潮的黄昏漫步，把这一刻铸进星图。';
    let posterDataUrl = '';

    const ov = document.createElement('div');
    ov.id = 'tutorial-sandbox-overlay';
    ov.className = 'planner-overlay tut-sandbox-overlay';
    ov.style.zIndex = '375';
    document.body.appendChild(ov);

    function cleanup() {
      if (fxCtrl) { try { fxCtrl.stop(); } catch (_) {} fxCtrl = null; }
      ov.remove();
    }
    ov._onEscClose = () => { markDone(); cleanup(); };

    function renderStepBar(activeKey) {
      const idxMap = { pick: 0, invite: 1, plan: 2, ontrip: 3, lightup: 4, awakening: 4, poster: 5 };
      const curIdx = idxMap[activeKey] ?? 0;
      return `
        <div class="tut-stepper">
          ${STEPS_META.map((s, i) => `
            <div class="tut-st-item ${i < curIdx ? 'is-done' : (i === curIdx ? 'is-now' : '')}">
              <i>${i < curIdx ? '✓' : s.num}</i><span>${s.label}</span>
            </div>`).join('')}
        </div>`;
    }

    function getDefaultSamplePhoto() {
      const photos = typeof getLocalPhotosForCard === 'function' ? getLocalPhotosForCard(chosen) : [];
      return (photos[0] && photos[0].url) || getCardArtUrl(chosen, null);
    }

    function render() {
      if (fxCtrl) { try { fxCtrl.stop(); } catch (_) {} fxCtrl = null; }
      const sampleRune = chosen.runes && chosen.runes[0] ? chosen.runes[0] : null;

      // 第 1 幕：星盘抽卡
      if (stage === 'pick') {
        ov.innerHTML = `
          <div class="planner-modal pl-clean-modal tut-modal" style="max-width:780px">
            ${renderStepBar('pick')}
            <div class="pl-head">
              <div>
                <h2 class="serif">第 1 步 · 星盘三选一抽卡</h2>
                <p>玑衡：按假期长度转动星盘，从 3 张暗色素坯中选定你想奔赴的目的地，点击即刻落印！</p>
              </div>
              <button type="button" class="pl-close" id="tut-skip" title="跳过教程">×</button>
            </div>
            <div class="tut-pick-grid">
              ${samples.map(c => `
                <button type="button" class="tut-pick-card" data-tut-pick="${c.id}">
                  <img src="${getCardArtUrl(c, null)}" alt="${c.title}"/>
                  <div class="tut-pick-veil">
                    <strong class="serif">${c.title}</strong>
                    <span>${TIER_META[c.tier].short} · ${'✦'.repeat(c.stars)} · 建议${c.minDays}天</span>
                    <em>点击选定并落印浇筑 →</em>
                  </div>
                </button>`).join('')}
            </div>
            <div class="modal-footer-bar">
              <span style="font-size:12px;color:#a79e8d">全流程无消耗沙盒演练，不会改动你的真实存档</span>
              <button type="button" class="craft-btn back-btn" id="tut-exit">跳过体验</button>
            </div>
          </div>`;
        ov.querySelector('#tut-skip').onclick = () => { markDone(); cleanup(); };
        ov.querySelector('#tut-exit').onclick = () => { markDone(); cleanup(); };
        ov.querySelectorAll('[data-tut-pick]').forEach(b => {
          b.onclick = () => {
            chosen = AtlasEngine.getCard(b.dataset.tutPick) || chosen;
            uploadedPhoto = '';
            stage = 'invite';
            render();
          };
        });
        return;
      }

      // 第 2 幕：拼假定档 & 微信邀约同行
      if (stage === 'invite') {
        const fareLow = Math.round((chosen.budgetCNY || 3000) * 0.35);
        const fareHigh = Math.round((chosen.budgetCNY || 3000) * 0.55);
        ov.innerHTML = `
          <div class="planner-modal pl-clean-modal tut-modal" style="max-width:780px">
            ${renderStepBar('invite')}
            <div class="pl-head">
              <div>
                <h2 class="serif">第 2 步 · 拼假定档与好友邀约</h2>
                <p>玑衡：【${chosen.title}】已落入浇筑契约台！系统自动算出最省年假窗口与票价区间，一键出图发微信群拉人。</p>
              </div>
              <button type="button" class="pl-close" id="tut-skip">×</button>
            </div>
            <div class="tut-two-col">
              <div class="tut-panel-box">
                <div class="tut-label">✦ 智能拼假推荐（已选定）</div>
                <div class="tut-win-highlight">
                  <strong>5月1日 周五 – 5月4日 周一（${chosen.minDays}天）</strong>
                  <span>✦ 请 1 休 4 · 往返大交通约 ¥${fareLow.toLocaleString()}–¥${fareHigh.toLocaleString()}${sampleRune ? ` · ❖ 命中【${sampleRune.label}】` : ''}</span>
                </div>
                <div class="tut-label" style="margin-top:12px">👥 选择同行方式（自动分摊人均预算）</div>
                <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:6px">
                  ${['独行', '双人同行', '好友4人'].map(m => `<button type="button" class="mini-btn ${companionMode === m ? 'on' : ''}" data-tut-cm="${m}">${m}</button>`).join('')}
                </div>
                <button type="button" class="seg-pill on" id="tut-gen-invite" style="margin-top:14px;width:100%">
                  ${inviteSent ? '✓ 邀请同伴海报已生成（好友已响应！）' : '✦ 点此示范「邀请同伴一起规划」'}
                </button>
              </div>
              <div class="tut-invite-card ${inviteSent ? 'is-ready' : ''}">
                <div class="serif" style="font-size:12px;color:#ffe49c;letter-spacing:.14em">✦ 铸途星图 · 远征邀约帖 ✦</div>
                <img src="${getCardArtUrl(chosen, null)}" alt="${chosen.title}"/>
                <strong class="serif">${chosen.title} · ${companionMode}</strong>
                <span>5月1日出发 · 人均约 ¥${chosen.budgetCNY.toLocaleString()}</span>
                <em>${inviteSent ? '🎉 好友回复：“太心动了，请假走起！”' : '点击左侧按钮体验一键出图拉人'}</em>
              </div>
            </div>
            <div class="modal-footer-bar">
              <button type="button" class="craft-btn back-btn" id="tut-back">← 重选卡片</button>
              <button type="button" class="craft-btn craft-gold" id="tut-next" style="padding:10px 22px;min-height:44px;font-size:15px">下一步 · 进入浇筑规划 →</button>
            </div>
          </div>`;
        ov.querySelector('#tut-skip').onclick = () => { markDone(); cleanup(); };
        ov.querySelector('#tut-back').onclick = () => { stage = 'pick'; render(); };
        ov.querySelectorAll('[data-tut-cm]').forEach(b => { b.onclick = () => { companionMode = b.dataset.tutCm; render(); }; });
        ov.querySelector('#tut-gen-invite').onclick = () => {
          inviteSent = true;
          if (typeof showToast === 'function') showToast('示范微信邀约帖已生成，可直接发群拉搭子！');
          render();
        };
        ov.querySelector('#tut-next').onclick = () => { stage = 'plan'; render(); };
        return;
      }

      // 第 3 幕：浇筑规划（机酒联动 + AI 每日推荐微调 + 筹备清单万事俱备）
      if (stage === 'plan') {
        const aiItems = [
          { t: '14:30', title: `${chosen.title}核心古街与地标漫步`, sub: '距酒店 15 分钟 · 晴天首选' },
          { t: '18:30', title: '在地招牌老店晚餐与暮色机位', sub: '顺路衔接 · 步行可达' },
          { t: '20:30', title: chosen.ritualTask || '夜游微仪式与甜品小坐', sub: '推荐微仪式 · 雨天可切室内茶寮' }
        ];
        const allPrep = prepChecked.every(Boolean);
        ov.innerHTML = `
          <div class="planner-modal pl-clean-modal tut-modal" style="max-width:780px">
            ${renderStepBar('plan')}
            <div class="pl-head">
              <div>
                <h2 class="serif">第 3 步 · 浇筑规划（AI 排程 + 筹备清单）</h2>
                <p>玑衡：定好机酒后，行程自动标出「日期+周几+实时天气」；勾选 AI 推荐点位与筹备清单，即可一键导手机日历！</p>
              </div>
              <button type="button" class="pl-close" id="tut-skip">×</button>
            </div>
            <div class="ws-trip-anchor-bar">
              <span class="ws-trip-anchor-chip">📅 Day 1 · 5月1日 周五</span>
              <span class="ws-trip-anchor-chip">✈ 浦东T1 → ${chosen.title}机场</span>
              <span class="ws-trip-anchor-chip is-hotel">🏨 核心观景酒店</span>
              <span class="ws-trip-anchor-chip">🌤 18°~24° 晴间多云</span>
            </div>
            <div class="tut-two-col">
              <div class="tut-panel-box">
                <div class="tut-label">✦ AI 每日候选推荐（点击勾选微调）</div>
                <div style="display:flex;flex-direction:column;gap:7px;margin-top:8px">
                  ${aiItems.map((it, i) => `
                    <button type="button" class="tut-ai-row ${aiPicked[i] ? 'on' : ''}" data-tut-ai="${i}">
                      <span>${aiPicked[i] ? '✓' : '＋'} ${it.t}</span>
                      <div><strong>${it.title}</strong><em>${it.sub}</em></div>
                    </button>`).join('')}
                </div>
              </div>
              <div class="tut-panel-box">
                <div class="tut-label">✦ 行前筹备清单（勾完即进入「待出行」）</div>
                <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
                  <label class="tut-chk-row"><input type="checkbox" data-tut-prep="0" ${prepChecked[0] ? 'checked' : ''}/><span>预订往返机票与酒店（含官网直达）</span></label>
                  <label class="tut-chk-row"><input type="checkbox" data-tut-prep="1" ${prepChecked[1] ? 'checked' : ''}/><span>核对证件/天气装备并导出 .ics 手机待办</span></label>
                </div>
                ${allPrep
                  ? `<div class="tut-ready-chip serif">✦ 万事俱备，只待出行 · 5月1日 ✦</div>`
                  : `<div style="font-size:12px;color:#b8ae9a;margin-top:10px">试试勾完上面最后一项，感受“万事俱备”状态 ↑</div>`}
              </div>
            </div>
            <div class="modal-footer-bar">
              <button type="button" class="craft-btn back-btn" id="tut-back">← 返回邀约</button>
              <button type="button" class="craft-btn craft-gold" id="tut-next" style="padding:10px 22px;min-height:44px;font-size:15px">下一步 · 出发！随行程游玩 →</button>
            </div>
          </div>`;
        ov.querySelector('#tut-skip').onclick = () => { markDone(); cleanup(); };
        ov.querySelector('#tut-back').onclick = () => { stage = 'invite'; render(); };
        ov.querySelectorAll('[data-tut-ai]').forEach(b => { b.onclick = () => { const i = Number(b.dataset.tutAi); aiPicked[i] = !aiPicked[i]; render(); }; });
        ov.querySelectorAll('[data-tut-prep]').forEach(cb => { cb.onchange = () => { prepChecked[Number(cb.dataset.tutPrep)] = cb.checked; render(); }; });
        ov.querySelector('#tut-next').onclick = () => { stage = 'ontrip'; render(); };
        return;
      }

      // 第 4 幕：随行程游玩（落地今日随行卡 · 导航/打卡/随手拍直通归档）
      if (stage === 'ontrip') {
        const spots = [
          { t: '14:30', name: `${chosen.title}核心古街与地标漫步`, tip: '已按当日晴天动线排好' },
          { t: '18:30', name: '在地招牌老店晚餐与暮色机位', tip: '步行 10 分钟直达' },
          { t: '20:30', name: chosen.ritualTask || '夜游微仪式打卡', tip: '旅途高光记忆点' }
        ];
        ov.innerHTML = `
          <div class="planner-modal pl-clean-modal tut-modal" style="max-width:780px">
            ${renderStepBar('ontrip')}
            <div class="pl-head">
              <div>
                <h2 class="serif">第 4 步 · 随行程游玩打卡</h2>
                <p>玑衡：假设你已抵达【${chosen.title}】！行中打开当日行程顺手勾选打卡、随手拍 1 张照，回家就不用费力补游记了。</p>
              </div>
              <button type="button" class="pl-close" id="tut-skip">×</button>
            </div>
            <div class="tut-panel-box">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
                <strong style="color:#9cf5df;font-size:14px">✦ 旅途中 · Day 1（5月1日 周五 · 🌤 18°~24°）</strong>
                <span style="font-size:12px;color:#ffe49c">🏨 下榻：核心观景酒店</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px">
                ${spots.map((sp, i) => `
                  <div class="tut-trip-row ${tripChecks[i] ? 'is-done' : ''}">
                    <label style="display:flex;align-items:center;gap:9px;cursor:pointer;flex:1">
                      <input type="checkbox" data-tut-tc="${i}" ${tripChecks[i] ? 'checked' : ''}/>
                      <span class="tut-time-tag">${sp.t}</span>
                      <div><strong style="color:#fff6dc;font-size:13.5px">${sp.name}</strong><div style="font-size:11.5px;color:#a79e8d">${sp.tip}</div></div>
                    </label>
                    <button type="button" class="mini-btn" data-tut-nav="${sp.name}" style="padding:4px 9px;font-size:11.5px">📍 模拟导航</button>
                  </div>`).join('')}
              </div>
              <div class="tut-snap-bar">
                <span>${snapTaken ? '✓ 已抓拍 1 张风物实拍并自动存入归档盒！' : '旅途中遇到绝美瞬间，顺手点一下存照：'}</span>
                <button type="button" class="seg-pill on" id="tut-snap-btn">${snapTaken ? '📷 已存入归档盒' : '📷 旅途随手拍 1 张'}</button>
              </div>
            </div>
            <div class="modal-footer-bar">
              <button type="button" class="craft-btn back-btn" id="tut-back">← 返回规划</button>
              <button type="button" class="craft-btn craft-gold" id="tut-next" style="padding:10px 22px;min-height:44px;font-size:15px">下一步 · 归来上传照片并点亮 →</button>
            </div>
          </div>`;
        ov.querySelector('#tut-skip').onclick = () => { markDone(); cleanup(); };
        ov.querySelector('#tut-back').onclick = () => { stage = 'plan'; render(); };
        ov.querySelectorAll('[data-tut-tc]').forEach(cb => { cb.onchange = () => { tripChecks[Number(cb.dataset.tutTc)] = cb.checked; render(); }; });
        ov.querySelectorAll('[data-tut-nav]').forEach(b => { b.onclick = () => showToast(`已模拟唤起地图导航前往「${b.dataset.tutNav}」`); });
        ov.querySelector('#tut-snap-btn').onclick = () => {
          snapTaken = true;
          if (!uploadedPhoto) uploadedPhoto = getDefaultSamplePhoto();
          showToast('已模拟随手拍 1 张实拍图，自动带入下一步归档点亮！');
          render();
        };
        ov.querySelector('#tut-next').onclick = () => {
          if (!uploadedPhoto) uploadedPhoto = getDefaultSamplePhoto();
          stage = 'lightup';
          render();
        };
        return;
      }

      // 第 5 幕 A：归来上传照片 & 写感言，准备触发点亮仪式
      if (stage === 'lightup') {
        const previewSrc = uploadedPhoto || getDefaultSamplePhoto();
        ov.innerHTML = `
          <div class="planner-modal pl-clean-modal tut-modal" style="max-width:780px">
            ${renderStepBar('lightup')}
            <div class="pl-head">
              <div>
                <h2 class="serif">第 5 步 · 归来上传实拍照片并点亮归档</h2>
                <p>玑衡：欢迎平安返航！上传 1 张旅途照片（或直接用刚才抓拍的示范照），写下一句手记，亲手点亮【${chosen.title}】！</p>
              </div>
              <button type="button" class="pl-close" id="tut-skip">×</button>
            </div>
            <div class="tut-two-col">
              <div class="tut-panel-box" style="text-align:center">
                <div class="tut-label">📷 本次归档实拍照片预览</div>
                <img src="${previewSrc}" alt="归档实拍" class="tut-photo-preview"/>
                <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px">
                  <label class="mini-btn on" style="cursor:pointer;padding:6px 12px">
                    ＋ 选一张本地照片试试
                    <input type="file" id="tut-file-in" accept="image/*" style="display:none"/>
                  </label>
                  <button type="button" class="mini-btn" id="tut-use-def">使用示范风物照</button>
                </div>
              </div>
              <div class="tut-panel-box" style="display:flex;flex-direction:column;gap:10px">
                <div class="tut-label">✍ 旅途归档手记（会印在卡背与明信片海报上）</div>
                <textarea id="tut-note-in" rows="3" maxlength="60" class="arc-input">${travelNote.replace(/</g, '&lt;')}</textarea>
                <div class="tut-step-pill">✓ 已自动整理：出行日期 · 实际天数 · ${companionMode} · 实拍照片</div>
                <button type="button" class="craft-btn craft-gold" id="tut-fire-awaken" style="width:100%;margin-top:auto">
                  ${iconSpan('awaken')}<span>注入照片与记忆 · 点亮归档！</span>
                </button>
              </div>
            </div>
            <div class="modal-footer-bar">
              <button type="button" class="craft-btn back-btn" id="tut-back">← 返回随行游玩</button>
              <span style="font-size:12px;color:#a79e8d">点击右侧金色按钮触发真实矿脉渗染全彩仪式</span>
            </div>
          </div>`;
        ov.querySelector('#tut-skip').onclick = () => { markDone(); cleanup(); };
        ov.querySelector('#tut-back').onclick = () => { stage = 'ontrip'; render(); };
        ov.querySelector('#tut-note-in').oninput = e => { travelNote = e.target.value; };
        ov.querySelector('#tut-use-def').onclick = () => { uploadedPhoto = getDefaultSamplePhoto(); render(); };
        ov.querySelector('#tut-file-in').onchange = e => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          const rd = new FileReader();
          rd.onload = () => { uploadedPhoto = rd.result; render(); };
          rd.readAsDataURL(f);
        };
        ov.querySelector('#tut-fire-awaken').onclick = () => {
          stage = 'awakening';
          render();
        };
        return;
      }

      // 第 5 幕 B：矿脉渗染全彩 + 粒子星爆真实点亮仪式
      if (stage === 'awakening') {
        const cid = `tut_lit_${chosen.id}`;
        const targetState = sampleRune ? 'chroma' : 'awakened';
        ov.innerHTML = `
          <canvas id="tut-fx-canvas" style="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1"></canvas>
          <div class="tut-awaken-wrap" style="position:relative;z-index:2">
            <div style="text-align:center;margin-bottom:10px">
              <div class="serif" style="font-size:27px;color:#fff6d8;letter-spacing:.18em;text-shadow:0 0 24px rgba(248,212,118,.75)">
                ✦ 记忆注入 · 矿脉渗染点亮 ✦
              </div>
              <p style="font-size:13.5px;color:#b8fff0;margin-top:6px">
                【${chosen.title}】已从暗色素坯唤醒全彩真容${sampleRune ? ` · 并解锁季节炫彩「${sampleRune.label}」` : ''}！（点击卡面可 3D 翻转看卡背）
              </p>
            </div>
            <div id="tut-awaken-card">
              ${renderFullCardHTML(chosen, { domId: cid, state: 'cast', chromaId: sampleRune ? sampleRune.id : null })}
            </div>
            <button type="button" class="craft-btn craft-gold" id="tut-go-poster" style="min-width:260px">
              ✦ 最后一步 · 生成典藏海报分享 →
            </button>
          </div>`;

        bind3DCards(ov);
        if (typeof AwakenFX !== 'undefined') {
          fxCtrl = AwakenFX.start(ov.querySelector('#tut-fx-canvas'), {
            tier: chosen.tier, stars: chosen.stars, rune: sampleRune
          });
        }
        setTimeout(() => {
          const cardEl = document.getElementById(`card-${cid}`);
          if (!cardEl) return;
          cardEl.classList.remove('state-cast');
          cardEl.classList.add(`state-${targetState}`);
          if (typeof animateVeinBleed === 'function') animateVeinBleed(cid, true);
          const ring = document.getElementById(`ring-${cid}`);
          if (ring) ring.classList.add('pulse');
        }, 220);

        ov.querySelector('#tut-go-poster').onclick = async () => {
          posterDataUrl = await renderSamplePostcardDataUrl(chosen, uploadedPhoto || getDefaultSamplePhoto(), travelNote, sampleRune);
          stage = 'poster';
          render();
        };
        return;
      }

      // 第 6 幕：生成典藏明信片海报分享 & 沙盒无污染结算
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal tut-modal" style="max-width:720px">
          ${renderStepBar('poster')}
          <div class="pl-head">
            <div>
              <h2 class="serif">第 6 步 · 生成典藏明信片海报分享</h2>
              <p>玑衡：至此你已完整走通「抽卡→邀约→规划→游玩→传照点亮→出海报」全流程！以后在收藏页还能做自定义展柜与年度战报。</p>
            </div>
            <button type="button" class="pl-close" id="tut-skip">×</button>
          </div>
          <div class="tut-poster-stage">
            <img src="${posterDataUrl}" alt="典藏明信片预览" class="tut-poster-img"/>
            <div style="display:flex;flex-direction:column;gap:10px;justify-content:center">
              <div class="tut-step-pill">✓ 已将立体卡面 + 拍立得照片 + 经纬度 + 手记合成为高清明信片</div>
              <a class="craft-btn" href="${posterDataUrl}" download="铸途星图-体验明信片-${chosen.title}.png" style="text-decoration:none;justify-content:center;padding:10px 16px;min-height:42px;font-size:14px">↓ 保存这张体验明信片</a>
              <div class="tut-quote serif">“模拟演练圆满落幕！放心，刚才全程在沙盒中进行，未消耗任何道具。”</div>
              <button type="button" class="craft-btn craft-gold" id="tut-finish-clean" style="width:100%">✦ 清空体验卡，开启真实星图！</button>
              ${!AtlasEngine.isLit(chosen.id) ? `<button type="button" class="craft-btn craft-azure" id="tut-finish-keep" style="width:100%;font-size:13.5px;min-height:42px">我现实去过【${chosen.title}】，保留为首张藏品</button>` : ''}
            </div>
          </div>
        </div>`;

      ov.querySelector('#tut-skip').onclick = () => { markDone(); cleanup(); };
      ov.querySelector('#tut-finish-clean').onclick = () => {
        markDone();
        cleanup();
        if (typeof showToast === 'function') showToast('六幕完整演练达成！已清空沙盒体验卡，祝你启程愉快');
        if (onComplete) onComplete({ kept: false });
      };
      const keepBtn = ov.querySelector('#tut-finish-keep');
      if (keepBtn) keepBtn.onclick = () => {
        AtlasEngine.backfillMemory(chosen.id, {
          date: new Date().toISOString().slice(0, 10),
          personalNote: travelNote || '启封星图时留下的第一枚过往足迹。',
          stampTag: '追忆印',
          photos: uploadedPhoto && uploadedPhoto.startsWith('data:') ? [uploadedPhoto] : []
        });
        markDone();
        cleanup();
        if (typeof renderApp === 'function') renderApp();
        if (typeof showToast === 'function') showToast(`已将【${chosen.title}】作为首张「追忆印」收入收藏！`);
        if (onComplete) onComplete({ kept: true });
      };
    }

    render();
  }

  function start(onComplete = null) {
    startSpotlightTour(() => openSimulatedLightSandbox(onComplete));
  }

  return { start, openSimulatedLightSandbox };
})();
