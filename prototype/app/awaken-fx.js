/* 分级觉醒点亮光效引擎：四阶品阶光效 × 5★星冠全息加冕 × 季节炫彩全屏天象 */
const AwakenFX = (() => {
  const TIER_SPEC = {
    stone:   { rays: 0,  rings: 1, c1: '232,226,210', c2: '158,204,132', pCount: 36,  speed: 1.0 },
    bronze:  { rays: 8,  rings: 2, c1: '126,238,202', c2: '224,158,76',  pCount: 58,  speed: 1.35 },
    silver:  { rays: 12, rings: 2, c1: '216,242,255', c2: '112,188,255', pCount: 78,  speed: 1.65 },
    gold:    { rays: 18, rings: 3, c1: '255,232,148', c2: '255,168,48',  pCount: 110, speed: 2.0 },
    diamond: { rays: 24, rings: 4, c1: '224,250,255', c2: '142,216,255', pCount: 140, speed: 2.25 }
  };

  function start(canvas, { tier, stars, rune }) {
    const ctx = canvas.getContext('2d');
    const spec = TIER_SPEC[tier] || TIER_SPEC.gold;
    let rafId = 0, alive = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    const cx = () => window.innerWidth * 0.5;
    const cy = () => window.innerHeight * 0.48;
    const born = performance.now();

    // 1. 爆发星尘粒子（按品阶数量与速度分级）
    const sparks = Array.from({ length: spec.pCount + (stars === 5 ? 36 : 0) }, () => {
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.2 + Math.random() * 4.8) * spec.speed;
      return {
        x: cx(), y: cy(),
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - (tier === 'stone' ? 0.8 : 0.3),
        r: 1.4 + Math.random() * (tier === 'gold' ? 3.8 : 2.6),
        life: 0.5 + Math.random() * 0.9,
        age: 0,
        gold: Math.random() > 0.38,
        tw: Math.random() * 6.28
      };
    });

    // 2. 季节炫彩专属全屏天象粒子（落樱 / 流萤 / 飞雪 / 红枫）
    const fxType = rune ? rune.fx : null;
    const weather = fxType ? Array.from({ length: fxType === 'aurora' ? 28 : 54 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 2.2 + Math.random() * 4.2,
      vx: (Math.random() - 0.5) * 1.4,
      vy: fxType === 'firefly' ? -(0.4 + Math.random() * 0.9) : (0.9 + Math.random() * 1.8),
      p: Math.random() * 6.28
    })) : [];

    function frame(now) {
      if (!alive) return;
      const elapsed = (now - born) / 1000;
      const w = window.innerWidth, h = window.innerHeight;
      const ox = cx(), oy = cy();

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // A. 核心爆发光晕（前 0.5s 骤亮，随后转为柔和呼吸圣光）
      const flash = Math.exp(-elapsed * 2.6) * (stars === 5 ? 0.95 : 0.65);
      const steady = Math.min(1, elapsed * 1.4) * (tier === 'gold' ? 0.38 : tier === 'silver' ? 0.30 : 0.22);
      const coreR = 260 + (stars === 5 ? 90 : 0) + Math.sin(elapsed * 3) * 18;
      const cg = ctx.createRadialGradient(ox, oy, 8, ox, oy, coreR);
      cg.addColorStop(0, `rgba(${spec.c1}, ${Math.min(1, flash + steady).toFixed(3)})`);
      cg.addColorStop(0.45, `rgba(${spec.c2}, ${((flash + steady) * 0.48).toFixed(3)})`);
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(ox, oy, coreR, 0, Math.PI * 2); ctx.fill();

      // B. 品阶旋转圣光射线（青铜8道 / 白银12道冷芒 / 黄金18道皇家太阳射线）
      if (spec.rays > 0) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(elapsed * (tier === 'gold' ? 0.18 : 0.12));
        const rayAlpha = Math.min(1, elapsed * 1.6) * (tier === 'gold' ? 0.24 : tier === 'silver' ? 0.19 : 0.14);
        for (let i = 0; i < spec.rays; i++) {
          const a = (i / spec.rays) * Math.PI * 2;
          const len = (i % 2 === 0 ? 440 : 300) + (stars === 5 ? 80 : 0);
          const rg = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
          rg.addColorStop(0, `rgba(${spec.c1}, ${rayAlpha.toFixed(3)})`);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a - 0.055) * len, Math.sin(a - 0.055) * len);
          ctx.lineTo(Math.cos(a + 0.055) * len, Math.sin(a + 0.055) * len);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // C. 多重品阶冲击波光环（岩石1环 / 青铜白银2环 / 黄金3环）
      for (let k = 0; k < spec.rings; k++) {
        const dt = elapsed - k * 0.18;
        if (dt > 0 && dt < 1.35) {
          const p = dt / 1.35;
          const r = 40 + Math.pow(p, 0.72) * (360 + k * 65);
          ctx.beginPath();
          ctx.arc(ox, oy, r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${k === 0 ? spec.c1 : spec.c2}, ${((1 - p) * 0.85).toFixed(3)})`;
          ctx.lineWidth = (4.2 - k * 0.8) * (1 - p);
          ctx.stroke();
        }
      }

      // D. 5★ 典藏专属加冕：卡顶星冠八芒爆闪 + 旋转全息棱彩星轨双环
      if (stars === 5) {
        const crownY = oy - 248;
        const cf = Math.exp(-Math.max(0, elapsed - 0.25) * 2.8);
        if (cf > 0.02) {
          ctx.save();
          ctx.translate(ox, crownY);
          const fl = 95 * cf;
          ctx.strokeStyle = `rgba(255, 252, 232, ${cf.toFixed(3)})`;
          ctx.lineWidth = 2.6;
          for (let a = 0; a < 4; a++) {
            const ang = (a * Math.PI) / 4;
            const l = a % 2 === 0 ? fl : fl * 0.62;
            ctx.beginPath();
            ctx.moveTo(-Math.cos(ang) * l, -Math.sin(ang) * l);
            ctx.lineTo(Math.cos(ang) * l, Math.sin(ang) * l);
            ctx.stroke();
          }
          ctx.restore();
        }
        // 全息棱彩外环
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(-elapsed * 0.32);
        const hr = ctx.createLinearGradient(-220, -220, 220, 220);
        hr.addColorStop(0, 'rgba(255, 226, 138, 0.34)');
        hr.addColorStop(0.5, 'rgba(130, 238, 255, 0.34)');
        hr.addColorStop(1, 'rgba(246, 152, 226, 0.34)');
        ctx.strokeStyle = hr;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.ellipse(0, 0, 228, 308, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // E. 爆发火花 / 金箔星尘
      sparks.forEach(s => {
        s.age += 0.016;
        if (s.age > s.life) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 120 + Math.random() * 90;
          s.x = ox + Math.cos(ang) * dist;
          s.y = oy + Math.sin(ang) * dist * 1.3;
          s.vx = Math.cos(ang) * 0.45;
          s.vy = -(0.35 + Math.random() * 0.85);
          s.age = 0;
        }
        s.x += s.vx; s.y += s.vy;
        s.vx *= 0.985; s.vy *= 0.985;
        const a = Math.sin((s.age / s.life) * Math.PI) * 0.92;
        ctx.fillStyle = `rgba(${s.gold ? spec.c1 : spec.c2}, ${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      });

      // F. 季节炫彩专属全屏天象
      if (fxType === 'aurora') {
        for (let b = 0; b < 3; b++) {
          const g = ctx.createLinearGradient(0, 0, w, h * 0.5);
          g.addColorStop(0, 'rgba(56,255,204,0)');
          g.addColorStop(0.45, b === 1 ? 'rgba(176,102,255,0.22)' : 'rgba(62,255,208,0.24)');
          g.addColorStop(1, 'rgba(56,255,204,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          for (let x = 0; x <= w; x += 48) {
            ctx.lineTo(x, 120 + b * 65 + Math.sin(x * 0.008 + elapsed * 1.4 + b) * 42);
          }
          ctx.lineTo(w, h * 0.62); ctx.lineTo(0, h * 0.62); ctx.closePath(); ctx.fill();
        }
      } else if (weather.length) {
        weather.forEach(p => {
          p.x += p.vx + Math.sin(elapsed * 2 + p.p) * 0.7;
          p.y += p.vy;
          if (p.y > h + 16) { p.y = -12; p.x = Math.random() * w; }
          if (p.y < -16) { p.y = h + 12; p.x = Math.random() * w; }
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(elapsed * 2 + p.p);
          if (fxType === 'sakura') {
            ctx.fillStyle = 'rgba(255, 192, 222, 0.85)';
            ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
          } else if (fxType === 'firefly') {
            const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 4 + p.p));
            ctx.fillStyle = `rgba(172, 255, 114, ${a.toFixed(2)})`;
            ctx.beginPath(); ctx.arc(0, 0, p.r * 0.9, 0, Math.PI * 2); ctx.fill();
          } else if (fxType === 'snow') {
            ctx.fillStyle = 'rgba(220, 245, 255, 0.85)';
            ctx.beginPath(); ctx.arc(0, 0, p.r * 0.75, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(255, 134, 62, 0.85)';
            ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        });
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
    return { stop: () => { alive = false; cancelAnimationFrame(rafId); } };
  }

  return { start };
})();
