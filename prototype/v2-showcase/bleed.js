/* 沿纹路扩散的有机渗染引擎（SVG 矿脉噪声置换遮罩 + 灼亮蔓延前沿，100% 离线 file:// 兼容） */
const BLEED_EDGE_COLOR = {
  stone:  '#d9e6b8',
  bronze: '#7ef5d0',
  silver: '#bce4ff',
  gold:   '#ffe082'
};

const bleedAnimIds = {};

function renderColorBleedSVG(c) {
  const edge = BLEED_EDGE_COLOR[c.tier] || '#ffe082';
  return `
    <svg class="art-bleed-svg" viewBox="0 0 268 428" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <mask id="bleed-mask-${c.id}" maskUnits="userSpaceOnUse">
          <rect width="268" height="428" fill="#000"/>
          <g filter="url(#vein-bleed-filter)" fill="#fff">
            <circle id="bm-core-${c.id}" cx="134" cy="196" r="340"/>
            <ellipse id="bm-v1-${c.id}" cx="82" cy="130" rx="220" ry="180"/>
            <ellipse id="bm-v2-${c.id}" cx="192" cy="264" rx="220" ry="180"/>
            <ellipse id="bm-v3-${c.id}" cx="134" cy="316" rx="220" ry="160"/>
          </g>
        </mask>
      </defs>
      <image id="color-img-${c.id}" href="${c.art}" x="0" y="0" width="268" height="428"
             preserveAspectRatio="xMidYMid slice" mask="url(#bleed-mask-${c.id})"/>
      <!-- 扩散瞬间沿纹路燃烧的光沿描边 -->
      <g id="bleed-edge-${c.id}" filter="url(#vein-bleed-filter)" fill="none"
         stroke="${edge}" stroke-width="5.5" stroke-opacity="0" style="mix-blend-mode:screen">
        <circle id="be-core-${c.id}" cx="134" cy="196" r="0"/>
        <ellipse id="be-v1-${c.id}" cx="82" cy="130" rx="0" ry="0"/>
        <ellipse id="be-v2-${c.id}" cx="192" cy="264" rx="0" ry="0"/>
      </g>
    </svg>`;
}

function setBleedProgress(id, p, edgeAlpha = 0) {
  const core = document.getElementById(`bm-core-${id}`);
  const v1 = document.getElementById(`bm-v1-${id}`);
  const v2 = document.getElementById(`bm-v2-${id}`);
  const v3 = document.getElementById(`bm-v3-${id}`);
  if (!core) return;

  // 多核错峰渗透：主核先行破壳，三个分支沿矿脉纹理先后汇流
  const p0 = Math.max(0, Math.min(1, p));
  const p1 = Math.max(0, Math.min(1, (p - 0.12) / 0.88));
  const p2 = Math.max(0, Math.min(1, (p - 0.22) / 0.78));
  const p3 = Math.max(0, Math.min(1, (p - 0.30) / 0.70));

  const r0 = p0 * 320;
  const rx1 = p1 * 215, ry1 = p1 * 175;
  const rx2 = p2 * 220, ry2 = p2 * 185;
  const rx3 = p3 * 225, ry3 = p3 * 165;

  core.setAttribute('r', r0.toFixed(1));
  v1.setAttribute('rx', rx1.toFixed(1)); v1.setAttribute('ry', ry1.toFixed(1));
  v2.setAttribute('rx', rx2.toFixed(1)); v2.setAttribute('ry', ry2.toFixed(1));
  v3.setAttribute('rx', rx3.toFixed(1)); v3.setAttribute('ry', ry3.toFixed(1));

  const edgeGrp = document.getElementById(`bleed-edge-${id}`);
  if (edgeGrp) {
    edgeGrp.setAttribute('stroke-opacity', edgeAlpha.toFixed(3));
    const ec = document.getElementById(`be-core-${id}`);
    const e1 = document.getElementById(`be-v1-${id}`);
    const e2 = document.getElementById(`be-v2-${id}`);
    if (ec) ec.setAttribute('r', (r0 + 2).toFixed(1));
    if (e1) { e1.setAttribute('rx', rx1.toFixed(1)); e1.setAttribute('ry', ry1.toFixed(1)); }
    if (e2) { e2.setAttribute('rx', rx2.toFixed(1)); e2.setAttribute('ry', ry2.toFixed(1)); }
  }
}

function animateVeinBleed(id, toLit) {
  if (bleedAnimIds[id]) cancelAnimationFrame(bleedAnimIds[id]);
  const start = performance.now();
  const duration = toLit ? 1380 : 680;

  function step(now) {
    const raw = Math.min(1, (now - start) / duration);
    // 先沿纹理缓渗、中段加速贯通、末尾柔和收束
    const eased = toLit
      ? (raw < 0.35 ? 2.2 * raw * raw : 1 - Math.pow(1 - raw, 2.6))
      : (1 - Math.pow(raw, 1.8));
    const edgeAlpha = toLit ? Math.sin(raw * Math.PI) * 0.92 : Math.sin(raw * Math.PI) * 0.35;
    setBleedProgress(id, eased, edgeAlpha);
    if (raw < 1) {
      bleedAnimIds[id] = requestAnimationFrame(step);
    } else {
      setBleedProgress(id, toLit ? 1 : 0, 0);
      delete bleedAnimIds[id];
    }
  }
  bleedAnimIds[id] = requestAnimationFrame(step);
}
