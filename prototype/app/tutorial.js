/* 《铸途星图》60秒可交互新手教程（driver.js 聚光灯导览 + 沙盒「模拟点亮」完整仪式，绝不污染真实存档） */
const StarTutorial = (() => {
  const DONE_KEY = 'zhutu_tutorial_done_v1';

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

  /* 1. 首页三大主殿聚光灯导览（采用本地化 5KB MIT driver.js，随后直入模拟点亮演练） */
  function startSpotlightTour(onFinish) {
    const driverFn = window.driver && window.driver.js && window.driver.js.driver;
    if (!driverFn) {
      if (onFinish) onFinish();
      return;
    }
    if (typeof UI !== 'undefined' && UI.view !== 'home' && typeof goView === 'function') {
      goView('home');
    }

    setTimeout(() => {
      const steps = [];
      const addIf = (sel, title, description, side = 'top') => {
        if (document.querySelector(sel)) {
          steps.push({ element: sel, popover: { title, description, side, align: 'center' } });
        }
      };
      addIf('#go-draw', '① 星盘 · 选定下一次远行', '告别翻不完的攻略——按周末、短假、长假或当季炫彩池「三选一」抽出下一站，未履之境皆为暗色素坯。');
      addIf('#go-active', '② 浇筑 · 把心动变成真正成行', '落印锁定后进入浇筑工作台：智能拼假、实时逐日天气、AI 每日候选排程与手机日历提醒一站搞定。');
      addIf('#go-atlas', '③ 收藏 · 归来渗染点亮典藏', '真实抵达归来后注入照片与手记，沿矿脉纹路渗染唤醒全彩，还能出典藏明信片、主题展柜与年度战报。');
      addIf('#comp-orb', '✦ 司仪星灵 · 玑衡', '我平时安静停在右下角绝不打扰；随时点我可重温教程、查看行程诊断或问我旅行灵感！', 'left');

      if (!steps.length) {
        if (onFinish) onFinish();
        return;
      }

      const drv = driverFn({
        showProgress: true,
        allowClose: true,
        popoverClass: 'zhutu-driver-pop',
        nextBtnText: '下一步 →',
        prevBtnText: '← 上一步',
        doneBtnText: '✦ 进入模拟点亮体验 →',
        progressText: '{{current}} / {{total}}',
        steps,
        onDestroyed: () => {
          if (onFinish) onFinish();
        }
      });
      drv.drive();
    }, 120);
  }

  /* 2. 沙盒「模拟点亮」沉浸式 3 步演练（选卡素坯 → 浇筑预览 → 亲手点亮渗染全彩 → 自主决定保留或清空） */
  function openSimulatedLightSandbox(onComplete) {
    const old = document.getElementById('tutorial-sandbox-overlay');
    if (old) old.remove();

    const samples = getSampleCards();
    let stage = 'pick'; // 'pick' | 'cast' | 'awakening' | 'done'
    let chosen = samples[0];
    let fxCtrl = null;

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

    function render() {
      if (fxCtrl) { try { fxCtrl.stop(); } catch (_) {} fxCtrl = null; }

      if (stage === 'pick') {
        ov.innerHTML = `
          <div class="planner-modal pl-clean-modal tut-modal" style="max-width:760px">
            <div class="pl-head">
              <div>
                <h2 class="serif">✦ 新手演练 (1/3) · 星盘选一张体验素坯</h2>
                <p>玑衡：这是无消耗的沙盒体验，挑一张你最心动的远方，看看它如何从素坯变为全彩典藏。</p>
              </div>
              <button type="button" class="pl-close" id="tut-skip" title="跳过教程">×</button>
            </div>
            <div class="tut-pick-grid">
              ${samples.map(c => `
                <button type="button" class="tut-pick-card" data-tut-pick="${c.id}">
                  <img src="${getCardArtUrl(c, null)}" alt="${c.title}"/>
                  <div class="tut-pick-veil">
                    <strong class="serif">${c.title}</strong>
                    <span>${TIER_META[c.tier].short} · ${'✦'.repeat(c.stars)} · ${c.minDays}天</span>
                    <em>点击选定此卡 →</em>
                  </div>
                </button>`).join('')}
            </div>
            <div class="modal-footer-bar">
              <span style="font-size:12px;color:#a79e8d">全程零道具消耗，不污染真实收藏</span>
              <button type="button" class="craft-btn back-btn" id="tut-exit">跳过体验</button>
            </div>
          </div>`;
        ov.querySelector('#tut-skip').onclick = () => { markDone(); cleanup(); };
        ov.querySelector('#tut-exit').onclick = () => { markDone(); cleanup(); };
        ov.querySelectorAll('[data-tut-pick]').forEach(b => {
          b.onclick = () => {
            chosen = AtlasEngine.getCard(b.dataset.tutPick) || chosen;
            stage = 'cast';
            render();
          };
        });
        return;
      }

      if (stage === 'cast') {
        const cid = `tut_cast_${chosen.id}`;
        ov.innerHTML = `
          <div class="planner-modal pl-clean-modal tut-modal" style="max-width:760px">
            <div class="pl-head">
              <div>
                <h2 class="serif">✦ 新手演练 (2/3) · 落印浇筑与行前筹备</h2>
                <p>玑衡：【${chosen.title}】已铸为暗色金属素坯。现实中你会在浇筑工作台定下日期与 AI 每日行程。</p>
              </div>
              <button type="button" class="pl-close" id="tut-skip">×</button>
            </div>
            <div class="tut-cast-stage">
              <div class="tut-card-holder">
                ${renderFullCardHTML(chosen, { domId: cid, state: 'cast' })}
              </div>
              <div class="tut-cast-info">
                <div class="tut-step-pill">✓ 已自动匹配最佳拼假窗口与参考票价</div>
                <div class="tut-step-pill">✓ 已拉取目的地逐日天气与穿衣建议</div>
                <div class="tut-step-pill">✓ 已通过 Gemini Flash 排好每日候选行程与 .ics 日历</div>
                <div class="tut-quote serif">“现在，假设你刚刚结束了这场【${chosen.title}】之旅、带着满载回忆飞回上海——亲手点击下方按钮，唤醒它的全彩星辉吧！”</div>
                <button type="button" class="craft-btn craft-gold" id="tut-awaken-go" style="width:100%;margin-top:8px">
                  ${iconSpan('awaken')}<span>注入旅途记忆 · 模拟点亮</span>
                </button>
              </div>
            </div>
          </div>`;
        bind3DCards(ov);
        ov.querySelector('#tut-skip').onclick = () => { markDone(); cleanup(); };
        ov.querySelector('#tut-awaken-go').onclick = () => {
          stage = 'awakening';
          render();
        };
        return;
      }

      // Stage 3: 完整播放真实矿脉渗染 + AwakenFX 粒子爆裂模拟点亮仪式！
      const cid = `tut_lit_${chosen.id}`;
      const sampleRune = chosen.runes && chosen.runes[0] ? chosen.runes[0] : null;
      const targetState = sampleRune ? 'chroma' : 'awakened';
      ov.innerHTML = `
        <canvas id="tut-fx-canvas" style="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1"></canvas>
        <div class="tut-awaken-wrap" style="position:relative;z-index:2">
          <div style="text-align:center;margin-bottom:14px">
            <div class="serif" style="font-size:28px;color:#fff6d8;letter-spacing:.18em;text-shadow:0 0 24px rgba(248,212,118,.75)">
              ✦ 模拟点亮 · 矿脉觉醒 ✦
            </div>
            <p style="font-size:13.5px;color:#b8fff0;margin-top:6px">
              【${chosen.title}】已沿金属矿脉渗染出全彩真容${sampleRune ? ` · 并激活季节炫彩「${sampleRune.label}」` : ''}！（悬停或点卡可3D翻转）
            </p>
          </div>
          <div id="tut-awaken-card">
            ${renderFullCardHTML(chosen, { domId: cid, state: 'cast', chromaId: sampleRune ? sampleRune.id : null })}
          </div>
          <div class="tut-done-actions">
            <button type="button" class="craft-btn craft-gold" id="tut-finish-clean" style="min-width:230px">✦ 明白了，开启真实星图</button>
            ${!AtlasEngine.isLit(chosen.id) ? `<button type="button" class="craft-btn craft-azure" id="tut-finish-keep">我现实去过【${chosen.title}】，保留为首张藏品</button>` : ''}
          </div>
        </div>`;

      bind3DCards(ov);
      if (typeof AwakenFX !== 'undefined') {
        fxCtrl = AwakenFX.start(ov.querySelector('#tut-fx-canvas'), {
          tier: chosen.tier,
          stars: chosen.stars,
          rune: sampleRune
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
      }, 240);

      ov.querySelector('#tut-finish-clean').onclick = () => {
        markDone();
        cleanup();
        if (typeof showToast === 'function') showToast('模拟演练完成！已清空体验卡，祝你启程愉快');
        if (onComplete) onComplete({ kept: false });
      };
      const keepBtn = ov.querySelector('#tut-finish-keep');
      if (keepBtn) keepBtn.onclick = () => {
        AtlasEngine.backfillMemory(chosen.id, {
          date: new Date().toISOString().slice(0, 10),
          personalNote: '启封星图时留下的第一枚过往足迹。',
          stampTag: '追忆印'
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
