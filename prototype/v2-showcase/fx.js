/* 电影级季节炫彩 Canvas 引擎：三层景深流萤 / 垂直拉丝极光帷幕+水面倒影 / 立体夜樱 */
function createChromaEngine(cards, getCardState) {
  const W = 268, H = 428;
  const pools = {};

  cards.forEach(c => {
    if (!c.rune) return;
    if (c.rune.fx === 'firefly') {
      const arr = [];
      for (let i = 0; i < 56; i++) {
        // layer: 0 远景大柔焦, 1 中景流萤, 2 近景高能带尾迹
        const layer = i < 10 ? 0 : i < 36 ? 1 : 2;
        arr.push({
          layer,
          x: Math.random() * W,
          y: 45 + Math.random() * (H - 75),
          r: layer === 0 ? 5.5 + Math.random() * 5.5 : layer === 1 ? 2.0 + Math.random() * 1.8 : 2.8 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * (layer === 2 ? 0.55 : 0.28),
          vy: -(0.12 + Math.random() * (layer === 2 ? 0.42 : 0.22)),
          phase: Math.random() * Math.PI * 2,
          freq: 0.0022 + Math.random() * 0.0038,
          warm: Math.random() > 0.42,
          trail: []
        });
      }
      pools[c.id] = arr;
    } else if (c.rune.fx === 'sakura') {
      const arr = [];
      for (let i = 0; i < 34; i++) {
        arr.push({
          x: Math.random() * W, y: Math.random() * H,
          r: 1.8 + Math.random() * 2.8,
          vx: -0.35 + (Math.random() - 0.5) * 0.65,
          vy: 0.55 + Math.random() * 1.05,
          p: Math.random() * Math.PI * 2
        });
      }
      pools[c.id] = arr;
    } else if (c.rune.fx === 'aurora') {
      // 极光星尘微粒
      const arr = [];
      for (let i = 0; i < 24; i++) {
        arr.push({
          x: Math.random() * W, y: 12 + Math.random() * 180,
          r: 0.8 + Math.random() * 1.6, p: Math.random() * Math.PI * 2
        });
      }
      pools[c.id] = arr;
    }
  });

  function drawFireflies(ctx, list, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // 底部山谷幽绿萤雾微光
    const mist = ctx.createRadialGradient(W * 0.5, H * 0.78, 10, W * 0.5, H * 0.78, 170);
    mist.addColorStop(0, 'rgba(130, 255, 92, 0.16)');
    mist.addColorStop(0.6, 'rgba(72, 195, 88, 0.06)');
    mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, W, H);

    list.forEach(p => {
      const sway = Math.sin(t * 0.0011 + p.phase) * (p.layer === 2 ? 0.45 : 0.22);
      p.x += p.vx + sway;
      p.y += p.vy + Math.cos(t * 0.0009 + p.phase) * 0.12;
      if (p.y < 18) { p.y = H - 24; p.x = Math.random() * W; p.trail = []; }
      if (p.x < -12) p.x = W + 10;
      if (p.x > W + 12) p.x = -10;

      const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * p.freq + p.phase), 1.6);
      if (p.layer === 2) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 7) p.trail.shift();
        for (let i = 1; i < p.trail.length; i++) {
          const a = (i / p.trail.length) * 0.34 * pulse;
          ctx.strokeStyle = p.warm ? `rgba(215, 255, 118, ${a.toFixed(3)})` : `rgba(136, 255, 138, ${a.toFixed(3)})`;
          ctx.lineWidth = (i / p.trail.length) * 2.1;
          ctx.beginPath();
          ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
          ctx.stroke();
        }
      }

      const haloR = p.layer === 0 ? p.r * 2.2 : p.r * 4.4;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
      if (p.layer === 0) {
        g.addColorStop(0, `rgba(168, 255, 110, ${(0.22 * pulse).toFixed(3)})`);
        g.addColorStop(1, 'rgba(90, 220, 70, 0)');
      } else {
        g.addColorStop(0, `rgba(255, 255, 228, ${(0.98 * pulse).toFixed(3)})`);
        g.addColorStop(0.24, p.warm
          ? `rgba(220, 255, 108, ${(0.82 * pulse).toFixed(3)})`
          : `rgba(128, 255, 128, ${(0.82 * pulse).toFixed(3)})`);
        g.addColorStop(0.62, `rgba(92, 232, 82, ${(0.26 * pulse).toFixed(3)})`);
        g.addColorStop(1, 'rgba(60, 190, 60, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawAurora(ctx, stars, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const time = t * 0.00075;
    // 3 层极光天幕：近/中/远垂直拉丝光柱
    const curtains = [
      { yBase: 108, amp: 24, freq: 0.022, speed: 1.0, hMin: 74, hMax: 118, alpha: 0.36, cBot: '52,255,204', cMid: '62,218,242', cTop: '164,92,255' },
      { yBase: 146, amp: 18, freq: 0.031, speed: -0.78, hMin: 58, hMax: 98, alpha: 0.30, cBot: '104,255,176', cMid: '56,232,214', cTop: '198,96,255' },
      { yBase: 82,  amp: 15, freq: 0.017, speed: 0.55, hMin: 50, hMax: 84, alpha: 0.22, cBot: '82,245,222', cMid: '120,140,255', cTop: '214,88,245' }
    ];

    curtains.forEach((ct, idx) => {
      const cols = 64;
      const step = W / cols;
      for (let i = 0; i <= cols; i++) {
        const x = i * step;
        const wave = Math.sin(x * ct.freq + time * ct.speed + idx * 1.9) * ct.amp
                   + Math.cos(x * ct.freq * 1.8 - time * 1.3 + idx) * (ct.amp * 0.42);
        const yBot = ct.yBase + wave;
        const rayStrength = 0.45 + 0.55 * Math.sin(x * 0.095 + time * 2.1 + idx * 2.4);
        const h = ct.hMin + (ct.hMax - ct.hMin) * rayStrength;
        const yTop = yBot - h;
        const a = ct.alpha * (0.45 + 0.55 * rayStrength);

        const grad = ctx.createLinearGradient(x, yBot, x, yTop);
        grad.addColorStop(0, `rgba(${ct.cBot}, 0)`);
        grad.addColorStop(0.14, `rgba(${ct.cBot}, ${(a * 1.15).toFixed(3)})`);
        grad.addColorStop(0.48, `rgba(${ct.cMid}, ${(a * 0.82).toFixed(3)})`);
        grad.addColorStop(0.82, `rgba(${ct.cTop}, ${(a * 0.45).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${ct.cTop}, 0)`);

        ctx.fillStyle = grad;
        ctx.fillRect(x - step * 0.65, yTop, step * 1.45, h + 10);
      }
    });

    // 冰湖水面极光倒影（y: 256 ~ 346）
    for (let r = 0; r < 14; r++) {
      const ry = 262 + r * 5.6;
      const rw = 65 + Math.sin(time * 1.8 + r * 0.9) * 32;
      const rx = W * 0.5 + Math.cos(time * 1.1 + r * 0.7) * 36;
      const ra = (0.14 - r * 0.008) * (0.7 + 0.3 * Math.sin(time * 2.5 + r));
      if (ra <= 0) continue;
      const rg = ctx.createLinearGradient(rx - rw, ry, rx + rw, ry);
      rg.addColorStop(0, 'rgba(64,255,204,0)');
      rg.addColorStop(0.5, `rgba(74, 255, 206, ${ra.toFixed(3)})`);
      rg.addColorStop(1, 'rgba(164,92,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx - rw, ry, rw * 2, 2.4);
    }

    // 极夜微光星尘
    stars.forEach(s => {
      const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.003 + s.p));
      ctx.fillStyle = `rgba(205, 255, 245, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawSakura(ctx, list, t) {
    list.forEach(p => {
      p.x += p.vx + Math.sin(t * 0.002 + p.p) * 0.45;
      p.y += p.vy;
      if (p.y > H + 8) { p.y = -8; p.x = Math.random() * W; }
      if (p.x < -10) p.x = W + 8;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(t * 0.0022 + p.p);
      ctx.fillStyle = 'rgba(255, 194, 220, 0.84)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function tick(t) {
    cards.forEach(c => {
      const cvs = document.getElementById(`fx-${c.id}`);
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      if (getCardState(c.id) !== 'chroma' || !c.rune) return;
      if (c.rune.fx === 'firefly') drawFireflies(ctx, pools[c.id], t);
      else if (c.rune.fx === 'aurora') drawAurora(ctx, pools[c.id], t);
      else if (c.rune.fx === 'sakura') drawSakura(ctx, pools[c.id], t);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
