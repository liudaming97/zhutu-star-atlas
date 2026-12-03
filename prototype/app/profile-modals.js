/* 行者首次建档仪式 / 动态行者档案 / 大区拓展包独立确认 / 收藏地图高光照片全屏灯箱与下载 / 误点亮放归星池二次确认 */
const REGION_NAMES_CN = {
  china: '中国神州', jpkr: '日韩列岛', sea: '东南亚与印度洋',
  europe: '欧洲与北欧', meafrica: '中东与非洲', oceania: '澳新与南太', americas: '美洲与南极'
};

/* 1. 误点亮卡片：二次确认放归星池 */
function confirmUnlightCard(card, onDone) {
  const old = document.getElementById('app-confirm-overlay'); if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'app-confirm-overlay';
  ov.className = 'planner-overlay';
  ov.style.zIndex = '360';
  ov.innerHTML = `
    <div class="drawer-panel" style="max-width:440px">
      <h3 class="serif" style="color:#fca5a5">确认放归星池？</h3>
      <p style="font-size:14px;color:#dfd4be;line-height:1.7">
        将 <strong style="color:#fff4d2">【${card.title}】</strong> 从收藏中移除并放回待抽卡池。<br/>
        该目的地的旅行档案、实拍照片与季节炫彩解锁记录将一并清空，无法撤销。
      </p>
      <div class="modal-footer-bar">
        <button class="craft-btn back-btn" id="cu-no">← 取消</button>
        <button class="craft-btn" id="cu-yes" style="padding:10px 22px;min-height:44px;font-size:15px;border-color:#b8453a;color:#fff;background:linear-gradient(180deg,#a6382e,#6e1e18)">确认放归星池</button>
      </div>
    </div>`;
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
  ov.querySelector('#cu-no').onclick = () => ov.remove();
  ov.querySelector('#cu-yes').onclick = () => {
    const res = AtlasEngine.unlightCard(card.id);
    ov.remove();
    const m = document.getElementById('app-modal-overlay'); if (m) m.remove();
    if (res.ok && typeof showToast === 'function') showToast(`【${card.title}】已从收藏移除并放归星池`);
    if (onDone) onDone();
  };
}

const DEST_PREF_OPTIONS = [
  { id: 'nature',     label: '▲ 自然风光' },
  { id: 'resort',     label: '≈ 海岛度假' },
  { id: 'culture',    label: '◈ 人文遗迹' },
  { id: 'metropolis', label: '✦ 都市漫游' },
  { id: 'food',       label: '🍜 美食夜市' },
  { id: 'citywalk',   label: '☕ 慢节奏Citywalk' }
];

/* 2. 首次打开：两步行者建档（第1步：称呼 + 通用旅行人画像；第2步：快选过往足迹） */
function openOnboardingModal(onDone) {
  const old = document.getElementById('app-modal-overlay'); if (old) old.remove();
  const st = AtlasEngine.getProfileStats();
  let step = 1;
  let nick = st.profile.name === '示范行者' ? '' : (st.profile.name || '');
  let obPlanStyle = st.profile.planStyle || 'P';
  let obStamina = st.profile.staminaLevel || 'mid';
  let obBudget = st.profile.budgetTier || 'B3';
  let obCanDrive = !!st.profile.canDrive;
  const obPrefs = new Set(Array.isArray(st.profile.destPrefs) ? st.profile.destPrefs : []);
  const selectedIds = new Set();
  const all = AtlasEngine.getAllCards().filter(c => c.isDefaultActive && !c.packId);
  const regionOrder = ['china', 'jpkr', 'sea', 'europe', 'meafrica', 'oceania', 'americas'];

  const ov = document.createElement('div');
  ov.id = 'app-modal-overlay';
  ov.className = 'planner-overlay';
  document.body.appendChild(ov);

  function render() {
    if (step === 1) {
      const futureCities = ['北京', '深圳', '广州', '成都', '杭州'];
      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal" style="max-width:560px">
          <div class="pl-head">
            <div>
              <h2 class="serif">启封星图 · 建立行者档案</h2>
              <p>第 1 / 2 步 · 设定你的专属称呼与出发母港</p>
            </div>
          </div>

          <div class="drawer-row" style="margin-top:16px">
            <span>行者称呼</span>
            <input type="text" id="ob-nick" maxlength="14" value="${nick.replaceAll('"', '&quot;')}" placeholder="例如：阿远 / 远征双人组" class="arc-input"/>
          </div>

          <div class="drawer-row" style="margin-top:14px">
            <span>出发母港（目前开放上海，其余城市后续陆续开放）</span>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
              <button type="button" class="seg-pill on">✦ 上海（已开放）</button>
              ${futureCities.map(ct => `<button type="button" class="seg-pill" disabled style="opacity:.38;cursor:not-allowed">${ct} · 即将开放</button>`).join('')}
            </div>
          </div>

          <div class="drawer-row" style="margin-top:12px">
            <span>行程规划偏好（决定浇筑工作台默认视图，后续可在档案修改）</span>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
              <button type="button" class="seg-pill ${obPlanStyle === 'P' ? 'on' : ''}" data-ob-ps="P">✦ P人 · 随性锚点</button>
              <button type="button" class="seg-pill ${obPlanStyle === 'J' ? 'on' : ''}" data-ob-ps="J">◈ J人 · 精密时刻表与账单</button>
            </div>
          </div>

          <div class="drawer-row" style="margin-top:12px">
            <span>每日精力基准（决定行程规划中的精力上限）</span>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
              <button type="button" class="seg-pill ${obStamina === 'low' ? 'on' : ''}" data-ob-st="low">🍃 悠闲党（≤6）</button>
              <button type="button" class="seg-pill ${obStamina === 'mid' ? 'on' : ''}" data-ob-st="mid">✦ 常规适中（≤8）</button>
              <button type="button" class="seg-pill ${obStamina === 'high' ? 'on' : ''}" data-ob-st="high">⚡ 高能探索（≤10）</button>
            </div>
          </div>

          <div class="drawer-row" style="margin-top:12px">
            <span>默认预算档位 & 出行方式（单次行程可临时微调）</span>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
              <button type="button" class="seg-pill ${obBudget === 'B2' ? 'on' : ''}" data-ob-bd="B2">经济实用</button>
              <button type="button" class="seg-pill ${obBudget === 'B3' ? 'on' : ''}" data-ob-bd="B3">✦ 舒适品质</button>
              <button type="button" class="seg-pill ${obBudget === 'B4' ? 'on' : ''}" data-ob-bd="B4">奢华/不设限</button>
              <button type="button" class="seg-pill ${obCanDrive ? 'on' : ''}" id="ob-drive">${obCanDrive ? '🚗 可自驾' : '🚇 公交/包车为主'}</button>
            </div>
          </div>

          <div class="drawer-row" style="margin-top:12px">
            <span>常玩目的地偏好（多选，将温和影响选卡与 AI 推荐）</span>
            <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:4px">
              ${DEST_PREF_OPTIONS.map(o => `<button type="button" class="mini-btn ${obPrefs.has(o.id) ? 'on' : ''}" data-ob-pref="${o.id}" style="padding:5px 10px;font-size:12px">${o.label}</button>`).join('')}
            </div>
          </div>

          <div class="pl-summary-strip" style="margin-top:14px;justify-content:space-between;flex-wrap:wrap;gap:8px">
            <span>初次来访？可先亲手体验 60 秒模拟点亮，或载入示范档</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="mini-btn on" id="ob-tut">✦ 60秒模拟点亮教程</button>
              <button type="button" class="mini-btn" id="ob-demo">载入示范档</button>
            </div>
          </div>

          <div class="modal-footer-bar">
            <span style="font-size:12px;color:#a79e8d">通用画像可在首页「行者档案」随时修改</span>
            <button class="craft-btn craft-gold" id="ob-next" style="padding:11px 28px;min-height:46px;font-size:16px">下一步 · 勾选过往足迹 →</button>
          </div>
        </div>`;

      ov.querySelectorAll('[data-ob-ps]').forEach(b => { b.onclick = () => { nick = ov.querySelector('#ob-nick').value; obPlanStyle = b.dataset.obPs; render(); }; });
      ov.querySelectorAll('[data-ob-st]').forEach(b => { b.onclick = () => { nick = ov.querySelector('#ob-nick').value; obStamina = b.dataset.obSt; render(); }; });
      ov.querySelectorAll('[data-ob-bd]').forEach(b => { b.onclick = () => { nick = ov.querySelector('#ob-nick').value; obBudget = b.dataset.obBd; render(); }; });
      const drvBtn = ov.querySelector('#ob-drive');
      if (drvBtn) drvBtn.onclick = () => { nick = ov.querySelector('#ob-nick').value; obCanDrive = !obCanDrive; render(); };
      ov.querySelectorAll('[data-ob-pref]').forEach(b => {
        b.onclick = () => {
          const id = b.dataset.obPref;
          if (obPrefs.has(id)) obPrefs.delete(id); else obPrefs.add(id);
          b.classList.toggle('on', obPrefs.has(id));
        };
      });
      const obTut = ov.querySelector('#ob-tut');
      if (obTut) obTut.onclick = () => {
        ov.remove();
        if (typeof StarTutorial !== 'undefined') {
          StarTutorial.start(() => openOnboardingModal(onDone));
        }
      };
      ov.querySelector('#ob-demo').onclick = () => {
        AtlasEngine.seedDemoData();
        ov.remove();
        if (typeof showToast === 'function') showToast('已载入四卡标杆示范档');
        if (onDone) onDone();
      };
      ov.querySelector('#ob-next').onclick = () => {
        nick = ov.querySelector('#ob-nick').value.trim() || '星图行者';
        step = 2;
        render();
      };
    } else {
      const groupedHtml = regionOrder.map(rid => {
        const list = all.filter(c => c.regionId === rid).slice(0, 18);
        if (!list.length) return '';
        return `
          <div style="margin-bottom:12px">
            <div style="font-size:12.5px;color:#f4d27d;margin-bottom:6px;letter-spacing:.08em">${REGION_NAMES_CN[rid]}</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${list.map(c => `<button type="button" class="mini-btn ${selectedIds.has(c.id) ? 'on' : ''}" data-vis="${c.id}" style="font-size:12px;padding:5px 10px">${selectedIds.has(c.id) ? '✦ ' : ''}${c.title}</button>`).join('')}
            </div>
          </div>`;
      }).join('');

      ov.innerHTML = `
        <div class="planner-modal pl-clean-modal" style="max-width:680px">
          <div class="pl-head">
            <div>
              <h2 class="serif">点亮过往足迹（已选 ${selectedIds.size} 处）</h2>
              <p>第 2 / 2 步 · 勾选曾经去过的地方将自动记为「追忆印」点亮（也可跳过从零探索）</p>
            </div>
          </div>

          <div style="max-height:46vh;overflow-y:auto;margin-top:12px;padding-right:6px">
            ${groupedHtml}
          </div>

          <div class="modal-footer-bar">
            <button class="craft-btn back-btn" id="ob-prev">← 上一步</button>
            <button class="craft-btn craft-gold" id="ob-finish" style="padding:11px 28px;min-height:46px;font-size:16px">
              ${selectedIds.size ? `✦ 建档并点亮 ${selectedIds.size} 处足迹` : '✦ 完成建档，从零启程'}
            </button>
          </div>
        </div>`;

      ov.querySelector('#ob-prev').onclick = () => { step = 1; render(); };
      const titleEl = ov.querySelector('.pl-head h2');
      const finishBtn = ov.querySelector('#ob-finish');
      ov.querySelectorAll('[data-vis]').forEach(b => {
        b.onclick = () => {
          const id = b.dataset.vis;
          const card = AtlasEngine.getCard(id);
          const lbl = card ? card.title : b.textContent.replace(/^✦\s*/, '');
          if (selectedIds.has(id)) {
            selectedIds.delete(id);
            b.classList.remove('on');
            b.textContent = lbl;
          } else {
            selectedIds.add(id);
            b.classList.add('on');
            b.textContent = `✦ ${lbl}`;
          }
          if (titleEl) titleEl.textContent = `点亮过往足迹（已选 ${selectedIds.size} 处）`;
          if (finishBtn) {
            finishBtn.textContent = selectedIds.size
              ? `✦ 建档并点亮 ${selectedIds.size} 处足迹`
              : '✦ 完成建档，从零启程';
          }
        };
      });
      ov.querySelector('#ob-finish').onclick = () => {
        AtlasEngine.initProfile({
          name: nick, originCity: '上海', planStyle: obPlanStyle, staminaLevel: obStamina,
          budgetTier: obBudget, destPrefs: [...obPrefs], canDrive: obCanDrive, visitedIds: [...selectedIds]
        });
        ov.remove();
        if (typeof showToast === 'function') showToast(`欢迎启程，${nick}！通用旅行人画像已建立`);
        if (onDone) onDone();
      };
    }
  }
  render();
}

/* 3. 动态行者档案面板（随时查阅与修改昵称，随每次点亮自动刷新） */
function openProfileModal(onUpdate) {
  const old = document.getElementById('app-modal-overlay'); if (old) old.remove();
  const st = AtlasEngine.getProfileStats();
  const regStats = AtlasEngine.getRegionLightStats();
  const ov = document.createElement('div');
  ov.id = 'app-modal-overlay';
  ov.className = 'planner-overlay';
  ov.onclick = e => { if (e.target === ov) ov.remove(); };

  const barsHtml = Object.keys(REGION_NAMES_CN).map(rid => {
    const rs = regStats[rid] || { lit: 0, total: 1 };
    const pct = rs.total ? Math.round((rs.lit / rs.total) * 100) : 0;
    return `
      <div class="pl-row-line" style="align-items:center">
        <span style="width:110px">${REGION_NAMES_CN[rid]}</span>
        <div style="flex:1;height:7px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden">
          <div style="width:${Math.min(100, pct)}%;height:100%;background:linear-gradient(90deg,#d89c36,#7ff2d6)"></div>
        </div>
        <strong style="width:66px;font-size:12px">${rs.lit} / ${rs.total}</strong>
      </div>`;
  }).join('');

  ov.innerHTML = `
    <div class="planner-modal pl-clean-modal" style="max-width:580px">
      <div class="pl-head">
        <div>
          <h2 class="serif">行者档案 · ${st.profile.name}</h2>
          <p>当前称号：${st.title} · 出发母港：${st.profile.originCity}（其他出发地后续开放）</p>
        </div>
        <button class="pl-close" id="pf-x">×</button>
      </div>

      <div class="pl-summary-strip" style="justify-content:space-around;text-align:center">
        <div><strong style="font-size:20px;color:#fce8bc">${st.litCount}</strong><div style="font-size:11.5px;color:#bfb4a0">已点亮城市</div></div>
        <div><strong style="font-size:20px;color:#7ff2d6">${st.regionsLitCount} / 7</strong><div style="font-size:11.5px;color:#bfb4a0">踏足大区</div></div>
        <div><strong style="font-size:20px;color:#f7a8c4">${st.chromaCount}</strong><div style="font-size:11.5px;color:#bfb4a0">季节炫彩</div></div>
        <div><strong style="font-size:20px;color:#aef4ff">${st.photoCount}</strong><div style="font-size:11.5px;color:#bfb4a0">高光实拍</div></div>
      </div>

      <div class="pl-flat-section" style="margin-top:14px">${barsHtml}</div>

      <div class="drawer-row" style="margin-top:14px;flex-direction:row;align-items:center;gap:10px">
        <span style="white-space:nowrap">修改称呼</span>
        <input type="text" id="pf-name" maxlength="14" value="${st.profile.name.replaceAll('"', '&quot;')}" class="arc-input" style="flex:1"/>
        <button type="button" class="mini-btn on" id="pf-save-name" style="padding:8px 14px;font-size:13px">保存</button>
      </div>

      <div class="drawer-row" style="margin-top:12px">
        <span>行程筹划风格（浇筑工作台将直接应用此设定）</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
          <button type="button" class="seg-pill ${(st.profile.planStyle || 'P') === 'P' ? 'on' : ''}" data-plan-style="P" style="padding:7px 14px;font-size:13px">✦ P人 · 随性锚点模式</button>
          <button type="button" class="seg-pill ${st.profile.planStyle === 'J' ? 'on' : ''}" data-plan-style="J" style="padding:7px 14px;font-size:13px">◈ J人 · 精密时刻表与账单</button>
        </div>
      </div>

      <div class="drawer-row" style="margin-top:12px">
        <span>每日精力基准（决定行程规划中的精力推荐与超负荷预警）</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
          <button type="button" class="seg-pill ${st.profile.staminaLevel === 'low' ? 'on' : ''}" data-stamina-lv="low" style="padding:7px 12px;font-size:12.5px">🍃 悠闲低精力（≤6点）</button>
          <button type="button" class="seg-pill ${(st.profile.staminaLevel || 'mid') === 'mid' ? 'on' : ''}" data-stamina-lv="mid" style="padding:7px 12px;font-size:12.5px">✦ 常规适中（≤8点）</button>
          <button type="button" class="seg-pill ${st.profile.staminaLevel === 'high' ? 'on' : ''}" data-stamina-lv="high" style="padding:7px 12px;font-size:12.5px">⚡ 高能充沛（≤10点）</button>
        </div>
      </div>

      <div class="drawer-row" style="margin-top:12px">
        <span>默认预算档位 & 自驾能力（长期通用画像，单次行程可另行设定边界）</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
          <button type="button" class="seg-pill ${st.profile.budgetTier === 'B2' ? 'on' : ''}" data-pf-budget="B2" style="padding:6px 12px;font-size:12.5px">经济实用</button>
          <button type="button" class="seg-pill ${(st.profile.budgetTier || 'B3') === 'B3' ? 'on' : ''}" data-pf-budget="B3" style="padding:6px 12px;font-size:12.5px">✦ 舒适品质</button>
          <button type="button" class="seg-pill ${st.profile.budgetTier === 'B4' ? 'on' : ''}" data-pf-budget="B4" style="padding:6px 12px;font-size:12.5px">奢华/不设限</button>
          <button type="button" class="seg-pill ${st.profile.canDrive ? 'on' : ''}" id="pf-drive" style="padding:6px 12px;font-size:12.5px">${st.profile.canDrive ? '🚗 可自驾' : '🚇 公交/包车为主'}</button>
        </div>
      </div>

      <div class="drawer-row" style="margin-top:12px">
        <span>常玩赛道与体验偏好（影响选卡倾斜与 AI 默认推荐）</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
          ${DEST_PREF_OPTIONS.map(o => {
            const on = (st.profile.destPrefs || []).includes(o.id);
            return `<button type="button" class="mini-btn ${on ? 'on' : ''}" data-pf-pref="${o.id}" style="padding:5px 10px;font-size:12px">${o.label}</button>`;
          }).join('')}
        </div>
      </div>

      <div class="modal-footer-bar">
        <button class="craft-btn back-btn" id="pf-back">← 返回</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
          <button class="craft-btn" id="pf-report" style="padding:10px 15px;min-height:44px;font-size:14px;border-color:rgba(246,212,128,.55);color:#ffe8a8">✦ 远征战报</button>
          <button class="craft-btn" id="pf-custom" style="padding:10px 15px;min-height:44px;font-size:14px">＋ 自建足迹</button>
          <button class="craft-btn craft-azure" id="pf-reboard" style="padding:10px 16px;min-height:44px;font-size:14px">＋ 批量补勾</button>
        </div>
      </div>
    </div>`;

  document.body.appendChild(ov);
  ov.querySelector('#pf-x').onclick = () => ov.remove();
  ov.querySelector('#pf-back').onclick = () => ov.remove();
  ov.querySelector('#pf-save-name').onclick = () => {
    const nm = ov.querySelector('#pf-name').value.trim();
    if (!nm) return;
    AtlasEngine.updateProfile({ name: nm });
    ov.remove();
    if (typeof showToast === 'function') showToast(`行者称呼已更新为「${nm}」`);
    if (onUpdate) onUpdate();
  };
  ov.querySelectorAll('[data-plan-style]').forEach(b => {
    b.onclick = () => {
      const ps = b.dataset.planStyle;
      AtlasEngine.updateProfile({ planStyle: ps });
      if (typeof showToast === 'function') {
        showToast(ps === 'J' ? '已切换为 J人 精密时刻表与逐笔账单模式' : '已切换为 P人 随性锚点模式');
      }
      openProfileModal(onUpdate);
    };
  });
  ov.querySelectorAll('[data-stamina-lv]').forEach(b => {
    b.onclick = () => {
      const lv = b.dataset.staminaLv;
      AtlasEngine.updateProfile({ staminaLevel: lv });
      const names = { low: '悠闲低精力（每日推荐 ≤6点）', mid: '常规适中（每日推荐 ≤8点）', high: '高能充沛（每日推荐 ≤10点）' };
      if (typeof showToast === 'function') showToast(`已设定精力条档位：${names[lv]}`);
      openProfileModal(onUpdate);
    };
  });
  ov.querySelectorAll('[data-pf-budget]').forEach(b => {
    b.onclick = () => {
      AtlasEngine.updateProfile({ budgetTier: b.dataset.pfBudget });
      openProfileModal(onUpdate);
    };
  });
  const pfDrive = ov.querySelector('#pf-drive');
  if (pfDrive) pfDrive.onclick = () => {
    AtlasEngine.updateProfile({ canDrive: !st.profile.canDrive });
    openProfileModal(onUpdate);
  };
  ov.querySelectorAll('[data-pf-pref]').forEach(b => {
    b.onclick = () => {
      const cur = new Set(st.profile.destPrefs || []);
      const id = b.dataset.pfPref;
      if (cur.has(id)) cur.delete(id); else cur.add(id);
      AtlasEngine.updateProfile({ destPrefs: [...cur] });
      b.classList.toggle('on', cur.has(id));
    };
  });
  const repBtn = ov.querySelector('#pf-report');
  if (repBtn) repBtn.onclick = () => {
    ov.remove();
    if (typeof PosterStudio !== 'undefined') PosterStudio.openExpeditionReport();
  };
  ov.querySelector('#pf-custom').onclick = () => {
    ov.remove();
    if (typeof openCustomFootprintModal === 'function') openCustomFootprintModal({}, onUpdate);
  };
  ov.querySelector('#pf-reboard').onclick = () => {
    ov.remove();
    openOnboardingModal(onUpdate);
  };
}

/* 4. 大区拓展包：独立确认开启弹窗（后期可在设置里随时关闭） */
function openPackConfirmModal(pack, onEnabled) {
  const old = document.getElementById('app-modal-overlay'); if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'app-modal-overlay';
  ov.className = 'planner-overlay';
  ov.onclick = e => { if (e.target === ov) ov.remove(); };

  ov.innerHTML = `
    <div class="planner-modal pl-clean-modal" style="max-width:540px">
      <div class="pl-head">
        <div>
          <h2 class="serif">开启大区拓展包 · ${pack.name}</h2>
          <p>${pack.subtitle}</p>
        </div>
        <button class="pl-close" id="pk-x">×</button>
      </div>

      <div class="pl-summary-strip" style="margin-top:14px">
        <span>✦ 将为【${REGION_NAMES_CN[pack.regionId] || pack.short}】新增 <strong style="color:#fce8bc">${pack.count} 处</strong> 可选远方目的地</span>
      </div>

      <div style="margin-top:14px">
        <div style="font-size:12.5px;color:#b8ae9a;margin-bottom:8px">包含代表目的地：</div>
        <div style="display:flex;flex-wrap:wrap;gap:7px">
          ${(pack.previewTitles || []).map(t => `<span class="seg-pill on" style="cursor:default;padding:5px 12px;font-size:13px">${t}</span>`).join('')}
        </div>
      </div>

      <p style="font-size:12.5px;color:#9c927e;margin-top:14px;line-height:1.6">
        开启后上述目的地将立即加入星盘抽卡池与地图星标；如后期想精简卡池，随时可在首页右上角「⚙ 设置 → 拓展包管理」中关闭（已收藏或在途的卡片不会丢失）。
      </p>

      <div class="modal-footer-bar">
        <button class="craft-btn back-btn" id="pk-cancel">← 返回</button>
        <button class="craft-btn craft-gold" id="pk-ok" style="padding:11px 28px;min-height:46px;font-size:16px">✦ 确认开启拓展包</button>
      </div>
    </div>`;

  document.body.appendChild(ov);
  ov.querySelector('#pk-x').onclick = () => ov.remove();
  ov.querySelector('#pk-cancel').onclick = () => ov.remove();
  ov.querySelector('#pk-ok').onclick = () => {
    AtlasEngine.enablePack(pack.id);
    ov.remove();
    if (typeof showToast === 'function') showToast(`已开启【${pack.name}】，新增 ${pack.count} 处目的地已入池`);
    if (onEnabled) onEnabled();
  };
}

/* 5. 收藏地图视角：点击跳动照片后的全屏最大图灯箱（多图切换 + 一键下载原图） */
function openPhotoShowcaseLightbox(card, col, photos, onUpdate) {
  const old = document.getElementById('photo-lightbox'); if (old) old.remove();
  const normPhotos = (photos || []).map(p => {
    if (typeof p === 'string') {
      return { src: AtlasEngine.resolvePhoto(p), date: col?.logs?.[0]?.date || '', note: col?.logs?.[0]?.personalNote || '', stamp: col?.logs?.[0]?.stampTag || '' };
    }
    return { ...p, src: AtlasEngine.resolvePhoto(p.src) };
  }).filter(x => x && x.src);
  const hasUserPhotos = normPhotos.length > 0;
  const fallbackArt = typeof getCardArtUrl === 'function' ? getCardArtUrl(card, col?.equippedChromaId) : '';
  const items = hasUserPhotos
    ? normPhotos
    : [{ src: fallbackArt, date: col?.logs?.[0]?.date || '', note: col?.logs?.[0]?.personalNote || '尚未上传实拍照片，当前展示典藏卡面', stamp: '' }];
  let idx = 0;

  const lb = document.createElement('div');
  lb.id = 'photo-lightbox';
  lb.className = 'planner-overlay';
  lb.style.zIndex = '400';
  lb.onclick = e => { if (e.target === lb) lb.remove(); };
  document.body.appendChild(lb);

  function downloadCurrent() {
    const cur = items[idx];
    if (!cur || !cur.src) return;
    const a = document.createElement('a');
    a.href = cur.src;
    a.download = `${card.title}_${cur.date || 'memory'}_${idx + 1}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (typeof showToast === 'function') showToast(`正在下载【${card.title}】高光照片`);
  }

  function render() {
    const cur = items[idx];
    lb.innerHTML = `
      <div class="photo-show-box">
        <div class="photo-show-head">
          <div>
            <strong class="serif" style="font-size:20px;color:#fff4d6">${card.title}</strong>
            <span style="font-size:12.5px;color:#cfc4ae;margin-left:10px">${cur.date || ''}${cur.stamp ? ` · [${cur.stamp}]` : ''}</span>
          </div>
          <span style="font-size:12.5px;color:#f6d57e">${hasUserPhotos ? `高光实拍 ${idx + 1} / ${items.length}` : '典藏卡面预览'}</span>
        </div>
        <div class="photo-show-stage">
          ${items.length > 1 ? `<button class="craft-round" id="ps-prev" title="上一张">‹</button>` : ''}
          <img src="${cur.src}" alt="${card.title}" class="photo-show-img"/>
          ${items.length > 1 ? `<button class="craft-round" id="ps-next" title="下一张">›</button>` : ''}
        </div>
        ${cur.note ? `<p class="photo-show-note serif">“${cur.note}”</p>` : ''}
        <div class="modal-footer-bar" style="margin-top:12px">
          <button class="craft-btn back-btn" id="ps-close">← 返回</button>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button class="craft-btn craft-azure" id="ps-edit" style="padding:10px 18px;min-height:44px;font-size:14.5px">${hasUserPhotos ? '补充档案 / 传新图' : '＋ 上传此行实拍'}</button>
            <button class="craft-btn craft-gold" id="ps-dl" style="padding:10px 22px;min-height:44px;font-size:15px">⬇ 下载原图</button>
          </div>
        </div>
      </div>`;

    lb.querySelector('#ps-close').onclick = () => lb.remove();
    lb.querySelector('#ps-dl').onclick = downloadCurrent;
    lb.querySelector('#ps-edit').onclick = () => {
      lb.remove();
      openArchiveModal(card, { onSaved: () => { if (onUpdate) onUpdate(); } });
    };
    const pr = lb.querySelector('#ps-prev');
    if (pr) pr.onclick = () => { idx = (idx - 1 + items.length) % items.length; render(); };
    const nx = lb.querySelector('#ps-next');
    if (nx) nx.onclick = () => { idx = (idx + 1) % items.length; render(); };
  }
  render();
}

/* 6. 8 大全球地域拓展包工坊总览弹窗（按需自由开关，不稀释主池） */
function openPackWorkshopModal(onUpdate) {
  const old = document.getElementById('app-modal-overlay'); if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'app-modal-overlay';
  ov.className = 'planner-overlay';
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);

  function render() {
    const packs = AtlasEngine.getPacks();
    const all = AtlasEngine.getAllCards();
    const onCount = packs.filter(p => AtlasEngine.isPackEnabled(p.id)).length;
    const totalExtra = packs.reduce((a, p) => a + p.count, 0);

    ov.innerHTML = `
      <div class="planner-modal pl-clean-modal" style="max-width:680px">
        <div class="pl-head">
          <div>
            <h2 class="serif">地域拓展包工坊（已开启 ${onCount} / ${packs.length}）</h2>
            <p>共收录 ${totalExtra} 处远途与小众板块目的地 · 随时自由开关，已收藏与在途卡永不丢失</p>
          </div>
          <button class="pl-close" id="pw-x">×</button>
        </div>

        <div style="max-height:58vh;overflow-y:auto;display:flex;flex-direction:column;gap:10px;margin-top:14px;padding-right:4px">
          ${packs.map(pk => {
            const on = AtlasEngine.isPackEnabled(pk.id);
            const litInPack = all.filter(c => c.packId === pk.id && AtlasEngine.getCol(c.id)?.status === 'lit').length;
            return `
              <div style="padding:12px 14px;border-radius:11px;background:rgba(255,255,255,.035);border:1px solid ${on ? 'rgba(127,242,214,.46)' : 'rgba(255,240,210,.14)'}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                  <div>
                    <strong class="serif" style="font-size:16px;color:${on ? '#bffcf0' : '#fce8bc'}">${on ? '✦ ' : ''}${pk.name}</strong>
                    <span style="font-size:12px;color:#b8ae9a;margin-left:8px">+${pk.count} 城${litInPack ? ` · 已点亮 ${litInPack}` : ''}</span>
                  </div>
                  <button type="button" class="mini-btn ${on ? 'on' : ''}" data-pw-toggle="${pk.id}" style="padding:6px 14px;font-size:12.5px">
                    ${on ? '已开启 · 点击关闭' : '＋ 开启此拓展包'}
                  </button>
                </div>
                <div style="font-size:12.5px;color:#b7ad9a;margin-top:5px">${pk.subtitle}</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
                  ${(pk.previewTitles || []).slice(0, 6).map(t => `<span style="font-size:11.5px;padding:2px 8px;border-radius:999px;background:rgba(255,244,214,.07);border:1px solid rgba(244,210,125,.2);color:#e6dac4">${t}</span>`).join('')}
                </div>
              </div>`;
          }).join('')}
        </div>

        <div class="modal-footer-bar">
          <button class="craft-btn back-btn" id="pw-back">← 返回</button>
          <div style="display:flex;gap:8px">
            <button type="button" class="mini-btn" id="pw-all-off" style="padding:7px 12px;font-size:12px">全部关闭</button>
            <button type="button" class="mini-btn on" id="pw-all-on" style="padding:7px 12px;font-size:12px">一键全开</button>
          </div>
        </div>
      </div>`;

    ov.querySelector('#pw-x').onclick = () => ov.remove();
    ov.querySelector('#pw-back').onclick = () => ov.remove();
    ov.querySelectorAll('[data-pw-toggle]').forEach(b => {
      b.onclick = () => {
        const pid = b.dataset.pwToggle;
        const pk = packs.find(x => x.id === pid);
        if (!pk) return;
        if (AtlasEngine.isPackEnabled(pid)) {
          AtlasEngine.disablePack(pid);
          if (typeof showToast === 'function') showToast(`已关闭【${pk.name}】`);
        } else {
          AtlasEngine.enablePack(pid);
          if (typeof showToast === 'function') showToast(`已开启【${pk.name}】，+${pk.count} 城已入池`);
        }
        if (typeof ExpeditionMap !== 'undefined') ExpeditionMap.refresh();
        if (onUpdate) onUpdate();
        render();
      };
    });
    ov.querySelector('#pw-all-on').onclick = () => {
      packs.forEach(pk => AtlasEngine.enablePack(pk.id));
      if (typeof showToast === 'function') showToast(`已全部开启 ${packs.length} 大全球拓展包`);
      if (typeof ExpeditionMap !== 'undefined') ExpeditionMap.refresh();
      if (onUpdate) onUpdate();
      render();
    };
    ov.querySelector('#pw-all-off').onclick = () => {
      packs.forEach(pk => AtlasEngine.disablePack(pk.id));
      if (typeof showToast === 'function') showToast('已关闭全部拓展包，恢复精简核心池');
      if (typeof ExpeditionMap !== 'undefined') ExpeditionMap.refresh();
      if (onUpdate) onUpdate();
      render();
    };
  }
  render();
}
