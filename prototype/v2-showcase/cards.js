const TIER_INFO = {
  stone:  { name: '岩石 · 周末池', latin: 'PETRA', days: '14天', stateCast: '粗岩素坯 · 待启程' },
  bronze: { name: '青铜 · 短假池', latin: 'AES', days: '30天', stateCast: '青铜铸模 · 待启程' },
  silver: { name: '白银 · 长假池', latin: 'ARGENTUM', days: '90天', stateCast: '白银素坯 · 待启程' },
  gold:   { name: '黄金 · 超长假池', latin: 'AURUM', days: '365天', stateCast: '纯金铸模 · 待启程' }
};
const CAT_INFO = {
  nature:     { label: '风光', icon: '▲' },
  resort:     { label: '度假', icon: '≈' },
  culture:    { label: '人文', icon: '◈' },
  metropolis: { label: '都市', icon: '✦' }
};
const STATE_LABELS = {
  preview:  '选卡预览 · 真容',
  cast:     '落印铸模 · 待点亮',
  awakened: '觉醒铭刻 · 已点亮',
  chroma:   '时令镀彩 · 炫彩态'
};

const CARDS = [
  {
    id: 'S09', tier: 'stone', stars: 4, category: 'resort', subTrack: 'R2 山居私汤与奢华居停',
    title: '莫干山', subtitle: '青瓷茶烟与万顷竹浪', region: '中国浙江 · 湖州',
    minDays: 2, travelHours: 2.4, budgetCNY: 5500, budgetBand: 'B3 丰盛',
    bestSeason: '4–6月 · 9–11月',
    rune: { label: '竹海萤火', months: '6–8月', activeMonths: [6, 7, 8], accent: '#a8f070', glow: 'rgba(148,240,108,.65)', filter: 'brightness(0.76) contrast(1.18) saturate(1.22) hue-rotate(-10deg)', fx: 'firefly', desc: '仲夏山谷湿度与夜温交汇，竹林深处浮起流动的冷绿星火。' },
    prepTags: ['R2顶奢计价', '推荐自驾/高铁接驳', '旺季提前订房'],
    flavorText: '竹影漫过石窗，一盏热茶凉透前，山风已把周六理平。',
    ritualTask: '在无手机信号的竹林古道独行半小时；傍晚于露台听风，喝完一杯热茶不看屏幕。',
    art: '../assets/moganshan_v2_bright.webp',
    artDark: '../assets/moganshan_art.webp'
  },
  {
    id: 'B04', tier: 'bronze', stars: 5, category: 'metropolis', subTrack: 'M1 超级都会与美食烟火',
    title: '东京', subtitle: '江户暖帘与晴空铁塔', region: '日本 · 关东',
    minDays: 4, travelHours: 6.5, budgetCNY: 9000, budgetBand: 'B3 丰盛',
    bestSeason: '3–5月 · 10–11月',
    rune: { label: '夜樱吹雪', months: '3–4月', activeMonths: [3, 4], accent: '#f7a8c4', glow: 'rgba(247,158,194,.6)', filter: 'hue-rotate(316deg) saturate(1.26) brightness(1.07)', fx: 'sakura', chromaArt: '../assets/tokyo_v2_chroma_sakura.webp', chromaArtDark: '../assets/tokyo_chroma_sakura.webp', desc: '目黑川与隅田川两岸在夜灯下化作粉白河道，花期短促如一场约定好的雪崩。' },
    prepTags: ['需日本签证', '高预算短假标杆'],
    flavorText: '末班车驶过铁塔，巷口暖帘微晃——今夜只需一碗热汤。',
    ritualTask: '深夜独坐一间不足十席的街头小馆吃一碗热食；在黄昏入夜的十五分钟里，看整座城次第亮灯。',
    art: '../assets/tokyo_v2_bright.webp',
    artDark: '../assets/tokyo_art.webp'
  },
  {
    id: 'V01', tier: 'silver', stars: 5, category: 'culture', subTrack: 'C1 世界遗产与古建遗迹',
    title: '敦煌', subtitle: '丝路尽头的青金石神殿', region: '中国西北 · 甘肃',
    minDays: 5, travelHours: 8.5, budgetCNY: 6500, budgetBand: 'B3 丰盛',
    bestSeason: '5月 · 9–10月',
    rune: null,
    prepTags: ['旺季提前30天抢A类票', '大漠昼夜温差大'],
    flavorText: '风沙埋了驼铃与王朝，唯有崖壁那抹青金石，千年未褪。',
    ritualTask: '亲眼凝视至少一窟盛唐彩塑；在鸣沙山日落时听一次风过沙脊，留一张无滤镜现场照。',
    art: '../assets/dunhuang_v2_bright.webp',
    artDark: '../assets/dunhuang_art.webp'
  },
  {
    id: 'G01', tier: 'gold', stars: 5, category: 'nature', subTrack: 'N2 极地奇观与异星地貌',
    title: '冰岛', subtitle: '北大西洋尽头的玄武岩原稿', region: '北欧 · 北大西洋',
    minDays: 9, travelHours: 18.0, budgetCNY: 28000, budgetBand: 'B4 奢远',
    bestSeason: '6–8月(极昼) · 10–3月(极光)',
    rune: { label: '极夜欧若拉', months: '10–3月', activeMonths: [10, 11, 12, 1, 2, 3], accent: '#59f2c8', glow: 'rgba(72,240,198,.72)', filter: 'brightness(0.92) contrast(1.14) saturate(1.26) hue-rotate(-8deg)', fx: 'aurora', desc: '太阳风撞击北极圈磁场，深蓝极夜被撕开流动的翡翠与紫罗兰天幕。' },
    prepTags: ['需申根签证', '强建议自驾', '极寒防风装备'],
    flavorText: '黑沙、裂谷与未熄的冰原。站在极夜之下，借口皆失重。',
    ritualTask: '在黑沙滩听一次北大西洋巨浪拍击玄武岩；关掉车灯在荒原静候夜空，记下亲眼所见的第一行字。',
    art: '../assets/iceland_art.webp',
    artDark: '../assets/iceland_art.webp'
  }
];

const cardStates = {};
let tokyoChromaMode = 'repaint'; // 'repaint' | 'lightweight'
let artPackMode = 'bright';      // 'bright' (多彩万花筒) | 'dark' (旧版暗夜统一)

function getBaseArt(c) { return artPackMode === 'bright' ? c.art : c.artDark; }
function getChromaArt(c) {
  if (!c.rune) return null;
  return artPackMode === 'bright' ? c.rune.chromaArt : (c.rune.chromaArtDark || c.rune.chromaArt);
}

function starsStr(n) { return '✦'.repeat(n); }

function renderStage() {
  const stage = document.getElementById('stage');
  stage.innerHTML = CARDS.map(c => {
    cardStates[c.id] = 'preview';
    const ti = TIER_INFO[c.tier];
    const ci = CAT_INFO[c.category];
    const runeStyle = c.rune ? `--rune-accent:${c.rune.accent};--rune-glow:${c.rune.glow};` : '';
    const crownHtml = c.stars === 5 ? renderStarCrownSVG(c.id, c.tier) : '';
    const cornerHtml = c.stars === 5 ? renderCornerFiligrees() : '';
    const bezelEngraveHtml = renderBezelEngravingSVG(c.id, c.tier, c.stars);
    const atmoHtml = c.rune ? `<div class="chroma-atmo atmo-${c.rune.fx}"></div>` : '';
    const silverGlintHtml = c.tier === 'silver' ? `<div class="silver-glint"></div>` : '';
    const runeHtml = c.rune
      ? `<div class="rune-slot has-rune" id="rune-${c.id}">❖ ${c.rune.label}</div>`
      : `<div class="rune-slot">◎ 四季常驻</div>`;
    const chromaBtn = c.rune
      ? `<button class="mini-btn" data-act="chroma" data-id="${c.id}">4.炫彩</button>`
      : `<button class="mini-btn" disabled style="opacity:.4;cursor:not-allowed">常驻无炫彩</button>`;
    const abBtn = c.id === 'B04'
      ? `<button class="mini-btn" id="btn-tokyo-ab">春樱对照：重绘原画</button>`
      : '';

    return `
      <div class="slot">
        <div class="scene">
          <div class="card-3d tier-${c.tier} star-${c.stars} state-preview" id="card-${c.id}" style="${runeStyle}">
            <div class="face face-front">
              ${crownHtml}
              <div class="bezel">
                ${bezelEngraveHtml}
                <div class="viewport">
                  <div class="art-layer art-cast"><img class="art-img" id="cast-img-${c.id}" src="${getBaseArt(c)}" alt="${c.title}" /></div>
                  <div class="art-layer art-color">${renderColorBleedSVG(c)}</div>
                  ${atmoHtml}
                  <div class="awaken-ring" id="ring-${c.id}"></div>
                  <canvas class="fx-canvas" id="fx-${c.id}" width="268" height="428"></canvas>
                  ${silverGlintHtml}
                  <div class="sheen" id="sheen-${c.id}"></div>
                  ${cornerHtml}
                  <div class="top-hud">
                    <div class="medallion"><span>${ci.icon}</span><span>${ci.label}</span></div>
                    ${runeHtml}
                  </div>
                  <div class="bottom-veil">
                    <div class="title-main serif">${c.title}</div>
                    <div class="title-sub">${c.subtitle}</div>
                    <div class="stars-row">${starsStr(c.stars)}</div>
                    <div class="inscription serif">“${c.flavorText}”</div>
                    <div class="state-tag-pill" id="pill-${c.id}">${STATE_LABELS.preview}</div>
                  </div>
                </div>
              </div>
            </div>

            <div class="face face-back">
              <div class="bezel">
                <div class="back-inner">
                  <div>
                    <div class="back-head">
                      <span class="serif" style="color:var(--gold);letter-spacing:.14em;font-weight:700">${ti.name}</span>
                      <span style="font-family:monospace;opacity:.65">${c.id} · ${ti.latin}</span>
                    </div>
                    <div class="kv-grid">
                      <div class="kv"><span>上海门到门</span><strong>${c.travelHours.toFixed(1)} h</strong></div>
                      <div class="kv"><span>最低合理天数</span><strong>${c.minDays} 天</strong></div>
                      <div class="kv"><span>平季参考预算</span><strong>¥${c.budgetCNY.toLocaleString()} (${c.budgetBand.split(' ')[0]})</strong></div>
                      <div class="kv"><span>倒计时期限</span><strong>${ti.days}</strong></div>
                    </div>
                    <div class="kv" style="margin-top:6px">
                      <span>一级形态 / 二级评星子赛道</span>
                      <strong>${ci.label} · ${c.subTrack}（${c.stars}★）</strong>
                    </div>
                    <div class="kv" style="margin-top:6px">
                      <span>最佳航季 / 时令炫彩</span>
                      <strong>${c.rune ? `${c.rune.months} · ${c.rune.label}` : c.bestSeason}</strong>
                    </div>
                    <div class="ritual-box">
                      <h4>推荐点亮微仪式（软建议）</h4>
                      <p>${c.ritualTask}</p>
                    </div>
                    <div class="tags-wrap">${c.prepTags.map(t => `<span class="soft-tag">${t}</span>`).join('')}</div>
                  </div>
                  <div style="text-align:center;font-size:10px;color:var(--muted);padding-top:6px;border-top:1px solid rgba(255,255,255,.1)">点击任意处翻回异画正面</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="ext-bar">
          <div class="ext-metrics">
            <span>${ti.name}</span>
            <span>${c.minDays}天 · ${c.travelHours}h · ${c.budgetBand.split(' ')[0]}</span>
          </div>
          <div class="ext-actions">
            <button class="mini-btn on" data-act="preview" data-id="${c.id}">1.预览</button>
            <button class="mini-btn" data-act="cast" data-id="${c.id}">2.铸模</button>
            <button class="mini-btn" data-act="awakened" data-id="${c.id}">3.觉醒</button>
            ${chromaBtn}
            <button class="mini-btn" data-flip="${c.id}">翻背</button>
            <button class="mini-btn plan-btn" data-plan="${c.id}">🧭 启程筹备</button>
            ${abBtn}
          </div>
        </div>
      </div>`;
  }).join('');

  bindInteractions();
  startParticles();
}

function setCardState(id, nextState) {
  const c = CARDS.find(x => x.id === id);
  if (!c) return;
  if (nextState === 'chroma' && !c.rune) nextState = 'awakened';
  const prev = cardStates[id];
  cardStates[id] = nextState;

  const el = document.getElementById(`card-${id}`);
  el.classList.remove('state-preview', 'state-cast', 'state-awakened', 'state-chroma', 'flipped');
  el.classList.add(`state-${nextState}`);

  // 驱动沿纹路扩散的有机渗染动效（铸模退色 / 觉醒沿矿脉蔓延）
  if (nextState === 'cast' && prev !== 'cast') {
    animateVeinBleed(id, false);
  } else if (prev === 'cast' && nextState !== 'cast') {
    animateVeinBleed(id, true);
  } else if (nextState === 'cast') {
    setBleedProgress(id, 0, 0);
  } else {
    setBleedProgress(id, 1, 0);
  }

  // 触发觉醒扩散光环（弱化机械感，仅作微光起手）
  if (prev === 'cast' && (nextState === 'awakened' || nextState === 'chroma')) {
    const ring = document.getElementById(`ring-${id}`);
    ring.classList.remove('pulse');
    void ring.offsetWidth;
    ring.classList.add('pulse');
  }

  // 更新底图与炫彩滤镜/重绘原画（适配 SVG <image href>）
  const castImg = document.getElementById(`cast-img-${id}`);
  const colorImg = document.getElementById(`color-img-${id}`);
  const baseSrc = getBaseArt(c);
  if (castImg) castImg.src = baseSrc;
  const chromaSrc = getChromaArt(c);
  if (nextState === 'chroma' && c.rune) {
    if (chromaSrc && tokyoChromaMode === 'repaint') {
      colorImg.setAttribute('href', chromaSrc);
      colorImg.style.filter = 'none';
    } else {
      colorImg.setAttribute('href', baseSrc);
      colorImg.style.filter = c.rune.filter;
    }
  } else {
    colorImg.setAttribute('href', baseSrc);
    colorImg.style.filter = 'none';
  }

  // 锁卡后高亮「启程筹备」入口
  const pBtn = document.querySelector(`.plan-btn[data-plan="${id}"]`);
  if (pBtn) pBtn.classList.toggle('highlight', nextState === 'cast');

  // 更新状态胶囊
  const pill = document.getElementById(`pill-${id}`);
  pill.textContent = nextState === 'cast' ? TIER_INFO[c.tier].stateCast :
                     nextState === 'chroma' ? `❖ ${c.rune.label} · 炫彩已解锁` :
                     STATE_LABELS[nextState];

  document.querySelectorAll(`.mini-btn[data-id="${id}"]`).forEach(b => {
    b.classList.toggle('on', b.dataset.act === nextState);
  });
}

function bindInteractions() {
  CARDS.forEach(c => {
    const el = document.getElementById(`card-${c.id}`);
    const sheen = document.getElementById(`sheen-${c.id}`);
    el.addEventListener('mousemove', e => {
      if (el.classList.contains('flipped')) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      sheen.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      sheen.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      el.style.setProperty('--ang', `${((x - 0.5) * 180 + 45).toFixed(0)}deg`);
      el.style.transform = `rotateX(${((0.5 - y) * 10).toFixed(1)}deg) rotateY(${((x - 0.5) * 12).toFixed(1)}deg)`;
    });
    el.addEventListener('mouseleave', () => { if (!el.classList.contains('flipped')) el.style.transform = ''; });
    el.addEventListener('click', () => { el.style.transform = ''; el.classList.toggle('flipped'); });
  });

  document.querySelectorAll('.mini-btn[data-act]').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation(); setCardState(btn.dataset.id, btn.dataset.act); });
  });
  document.querySelectorAll('.mini-btn[data-flip]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const el = document.getElementById(`card-${btn.dataset.flip}`);
      el.style.transform = ''; el.classList.toggle('flipped');
    });
  });
  document.querySelectorAll('.btn[data-global]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn[data-global]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      CARDS.forEach(c => setCardState(c.id, btn.dataset.global));
    });
  });

  const abBtn = document.getElementById('btn-tokyo-ab');
  if (abBtn) {
    abBtn.addEventListener('click', e => {
      e.stopPropagation();
      tokyoChromaMode = tokyoChromaMode === 'repaint' ? 'lightweight' : 'repaint';
      abBtn.textContent = tokyoChromaMode === 'repaint' ? '春樱对照：重绘原画' : '春樱对照：轻量滤镜';
      setCardState('B04', 'chroma');
    });
  }

  // 绑定「启程筹备」弹窗入口
  document.querySelectorAll('.plan-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const card = CARDS.find(x => x.id === btn.dataset.plan);
      if (card && typeof openTripPlanner === 'function') openTripPlanner(card);
    });
  });

  // 绑定「多彩万花筒(新) vs 暗夜统一(旧)」画风对照开关
  const packBtn = document.getElementById('btn-art-pack');
  if (packBtn) {
    packBtn.addEventListener('click', () => {
      artPackMode = artPackMode === 'bright' ? 'dark' : 'bright';
      packBtn.textContent = artPackMode === 'bright' ? '🎨 风格对照：多彩万花筒(新)' : '🎨 风格对照：暗夜统一(旧)';
      CARDS.forEach(c => setCardState(c.id, cardStates[c.id]));
    });
  }
}

/* 季节炫彩粒子引擎已拆分至 fx.js */
function startParticles() {
  createChromaEngine(CARDS, id => cardStates[id]);
}

renderStage();
