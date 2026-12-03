/* 玩法主线专属雕刻感 SVG 美工图标（星盘 / 火漆锁 / 罗盘筹备 / 星芒点亮 / 典藏卷轴 / 星轨刷新） */
const CRAFT_ICONS = {
  astrolabe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>
    <path d="M12 1v4M12 19v4M1 12h4M19 12h4M4.9 4.9l2.6 2.6M16.5 16.5l2.6 2.6"/>
  </svg>`,
  seal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round">
    <polygon points="12,2 15,8 21,9 16.5,13.5 18,20 12,16.8 6,20 7.5,13.5 3,9 9,8"/>
    <circle cx="12" cy="12" r="2.2" fill="currentColor"/>
  </svg>`,
  compass: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
    <circle cx="12" cy="12" r="9.5"/>
    <polygon points="16.2,7.8 13.8,13.8 7.8,16.2 10.2,10.2" fill="currentColor" fill-opacity="0.25"/>
    <circle cx="12" cy="12" r="1.4" fill="currentColor"/>
  </svg>`,
  awaken: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
    <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z" fill="currentColor" fill-opacity="0.25"/>
    <circle cx="12" cy="12" r="2" fill="currentColor"/>
  </svg>`,
  atlas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z"/>
    <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/>
    <path d="M12 7l1 2.2 2.2 1-2.2 1L12 13.4l-1-2.2-2.2-1 2.2-1Z" fill="currentColor"/>
  </svg>`,
  reroll: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 12a9 9 0 0 0-15.4-6.4L3 8"/><path d="M3 3v5h5"/>
    <path d="M3 12a9 9 0 0 0 15.4 6.4L21 16"/><path d="M16 16h5v5"/>
  </svg>`,
  filter: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
    <path d="M3 6h18M6 12h12M10 18h4"/>
  </svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <circle cx="12" cy="12" r="3.2"/>
    <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>
  </svg>`,
  more: `<svg viewBox="0 0 24 24" fill="currentColor">
    <circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>
  </svg>`,
  ontrip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2l1.4-2h4.2l1.4 2h2A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9Z"/>
    <circle cx="12" cy="13" r="3.4"/>
    <circle cx="17" cy="9.2" r="0.8" fill="currentColor"/>
  </svg>`
};

function iconSpan(name) {
  return `<span class="craft-ico">${CRAFT_ICONS[name] || ''}</span>`;
}

/* 选卡台正中可点击的立体旋转古航海星盘仪（双环反向慢转 + 上浮「点击开启」微光字） */
function renderAstrolabePortalSVG(poolCount) {
  let ticks = '';
  for (let i = 0; i < 36; i++) {
    const a = (i * 10) * Math.PI / 180;
    const major = i % 3 === 0;
    const r1 = major ? 132 : 138, r2 = 148;
    ticks += `<line x1="${(160 + Math.cos(a)*r1).toFixed(1)}" y1="${(160 + Math.sin(a)*r1).toFixed(1)}" x2="${(160 + Math.cos(a)*r2).toFixed(1)}" y2="${(160 + Math.sin(a)*r2).toFixed(1)}" stroke="${major ? '#fbe3a4' : 'rgba(232,196,120,0.48)'}" stroke-width="${major ? 1.8 : 1}"/>`;
  }
  return `
    <div class="astrolabe-portal" id="btn-draw" role="button" tabindex="0" aria-label="点击开启星盘选卡">
      <img class="astro-real-img" src="../assets/ui_astrolabe.webp" alt="" aria-hidden="true" />
      <svg class="astro-svg" viewBox="0 0 320 320" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="astroCoreBg" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stop-color="#2c2438" stop-opacity="0.88"/>
            <stop offset="68%" stop-color="#14111c" stop-opacity="0.92"/>
            <stop offset="100%" stop-color="#09080f" stop-opacity="0.96"/>
          </radialGradient>
          <linearGradient id="astroGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff4cd"/>
            <stop offset="45%" stop-color="#d89e3c"/>
            <stop offset="100%" stop-color="#7c5216"/>
          </linearGradient>
        </defs>
        <!-- 核心暗星穹盘底 -->
        <circle cx="160" cy="160" r="146" fill="url(#astroCoreBg)"/>
        <!-- 外环：顺时针慢转黄道刻度圈 -->
        <g class="astro-ring-outer">
          <circle cx="160" cy="160" r="150" stroke="url(#astroGold)" stroke-width="3.2"/>
          <circle cx="160" cy="160" r="131" stroke="rgba(244,210,125,0.45)" stroke-width="1.2"/>
          ${ticks}
          <polygon points="160,4 165,16 160,22 155,16" fill="#fff2c8"/>
          <polygon points="160,316 165,304 160,298 155,304" fill="#fff2c8"/>
          <polygon points="4,160 16,155 22,160 16,165" fill="#fff2c8"/>
          <polygon points="316,160 304,155 298,160 304,165" fill="#fff2c8"/>
        </g>
        <!-- 中环：逆时针缓转偏心星轨与指针 -->
        <g class="astro-ring-mid">
          <circle cx="160" cy="160" r="108" stroke="url(#astroGold)" stroke-width="1.8" stroke-dasharray="10 6"/>
          <circle cx="160" cy="138" r="76" stroke="rgba(148,224,208,0.52)" stroke-width="1.2"/>
          <circle cx="160" cy="182" r="76" stroke="rgba(248,214,126,0.42)" stroke-width="1.1"/>
          <line x1="56" y1="160" x2="264" y2="160" stroke="rgba(244,210,125,0.28)" stroke-width="1"/>
          <line x1="160" y1="56" x2="160" y2="264" stroke="rgba(244,210,125,0.28)" stroke-width="1"/>
          <circle cx="160" cy="52" r="4.5" fill="#7ff2d6" stroke="#fff" stroke-width="1"/>
          <circle cx="254" cy="214" r="3.8" fill="#ffe082" stroke="#fff" stroke-width="0.9"/>
          <circle cx="66" cy="214" r="3.8" fill="#f7a8c4" stroke="#fff" stroke-width="0.9"/>
        </g>
        <!-- 内环微雕光圈 -->
        <circle cx="160" cy="160" r="68" stroke="url(#astroGold)" stroke-width="1.6" stroke-opacity="0.72"/>
      </svg>
      <div class="astro-label">
        <span class="astro-cta serif">点击开启</span>
        <span class="astro-count">${poolCount} 处远方静候</span>
      </div>
    </div>`;
}
