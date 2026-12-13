/* 全站电影级 11 大季节炫彩粒子与光效引擎
   覆盖：sakura(多色繁花) / maple(秋枫银杏) / snow(六角晶雪) / polar_sea(极海浮冰) / sunlit_sea(晴海焦散)
   / lantern(盛典天灯) / gold_dust(熔金光柱) / mirror_star(水镜星河) / mist_rain(烟雨涟漪) / firefly(三层流萤) / aurora(拉丝极光) */
const ChromaFX = (() => {
  function drawPetal(ctx, s, c1, c2) {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.95, -s * 0.55, s * 0.85, s * 0.72, 0, s);
    ctx.bezierCurveTo(-s * 0.85, s * 0.72, -s * 0.95, -s * 0.55, 0, -s);
    const g = ctx.createLinearGradient(0, -s, 0, s);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  function drawMapleLeaf(ctx, s, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.2);
    ctx.lineTo(s * 0.34, -s * 0.36);
    ctx.lineTo(s * 1.08, -s * 0.48);
    ctx.lineTo(s * 0.55, s * 0.14);
    ctx.lineTo(s * 0.86, s * 0.78);
    ctx.lineTo(0, s * 0.44);
    ctx.lineTo(-s * 0.86, s * 0.78);
    ctx.lineTo(-s * 0.55, s * 0.14);
    ctx.lineTo(-s * 1.08, -s * 0.48);
    ctx.lineTo(-s * 0.34, -s * 0.36);
    ctx.closePath();
    ctx.fill();
  }

  function drawGinkgoLeaf(ctx, s, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.9);
    ctx.quadraticCurveTo(-s * 1.1, -s * 0.1, -s * 0.5, -s * 0.95);
    ctx.quadraticCurveTo(0, -s * 0.55, 0, -s * 0.35);
    ctx.quadraticCurveTo(0, -s * 0.55, s * 0.5, -s * 0.95);
    ctx.quadraticCurveTo(s * 1.1, -s * 0.1, 0, s * 0.9);
    ctx.closePath();
    ctx.fill();
  }

  function drawSnowflake(ctx, s, alpha) {
    ctx.strokeStyle = `rgba(235, 248, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = Math.max(0.8, s * 0.18);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i;
      const x = Math.cos(ang) * s, y = Math.sin(ang) * s;
      ctx.moveTo(0, 0);
      ctx.lineTo(x, y);
      if (s > 3.2) {
        const bx = x * 0.55, by = y * 0.55;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang + 0.6) * s * 0.35, by + Math.sin(ang + 0.6) * s * 0.35);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang - 0.6) * s * 0.35, by + Math.sin(ang - 0.6) * s * 0.35);
      }
    }
    ctx.stroke();
  }

  function drawSparkleStar(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.8); ctx.lineTo(r * 0.28, -r * 0.28);
    ctx.lineTo(r * 1.8, 0);  ctx.lineTo(r * 0.28, r * 0.28);
    ctx.lineTo(0, r * 1.8);  ctx.lineTo(-r * 0.28, r * 0.28);
    ctx.lineTo(-r * 1.8, 0); ctx.lineTo(-r * 0.28, -r * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGodRays(ctx, w, h, t, cTop, cMid, count = 3) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const sway = Math.sin(t * 0.00055 + i * 2.1) * 18;
      const sx = w * (0.14 + i * 0.32) + sway;
      const rw = w * (0.14 + (i % 2) * 0.06);
      ctx.beginPath();
      ctx.moveTo(sx, -10);
      ctx.lineTo(sx + rw, -10);
      ctx.lineTo(sx + rw + w * 0.28, h + 10);
      ctx.lineTo(sx + w * 0.14, h + 10);
      ctx.closePath();
      const g = ctx.createLinearGradient(sx, 0, sx + w * 0.2, h * 0.85);
      g.addColorStop(0, cTop);
      g.addColorStop(0.45, cMid);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();
  }

  const FX_RENDERERS = {
    aurora(ctx, w, h, t, parts, compact) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const cols = compact ? 22 : 38;
      for (let layer = 0; layer < 3; layer++) {
        for (let i = 0; i < cols; i++) {
          const u = i / cols;
          const x = u * w;
          const wave = Math.sin(u * 5.2 + t * 0.0009 + layer * 1.8) * (compact ? 14 : 24)
            + Math.cos(u * 11 - t * 0.0006 + layer) * 9;
          const topY = h * (0.04 + layer * 0.09) + wave;
          const rayH = h * (0.28 + 0.14 * Math.sin(u * 8 + t * 0.0014 + layer));
          const colW = (w / cols) * 1.75;
          const g = ctx.createLinearGradient(x, topY, x, topY + rayH);
          const alpha = (0.13 + 0.09 * Math.sin(u * 13 + t * 0.002 + layer)).toFixed(2);
          if (layer === 1) {
            g.addColorStop(0, 'rgba(168, 108, 255, 0)');
            g.addColorStop(0.32, `rgba(168, 108, 255, ${alpha})`);
            g.addColorStop(0.7, `rgba(64, 244, 214, ${(alpha * 0.85).toFixed(2)})`);
            g.addColorStop(1, 'rgba(30, 120, 180, 0)');
          } else {
            g.addColorStop(0, 'rgba(64, 255, 208, 0)');
            g.addColorStop(0.38, `rgba(64, 255, 208, ${alpha})`);
            g.addColorStop(1, 'rgba(28, 148, 210, 0)');
          }
          ctx.fillStyle = g;
          ctx.fillRect(x - colW * 0.3, topY, colW, rayH);
        }
      }
      // 底部极光冰湖倒影辉带 + 寒星闪烁
      const refl = ctx.createLinearGradient(0, h * 0.68, 0, h);
      refl.addColorStop(0, 'rgba(56, 240, 206, 0)');
      refl.addColorStop(0.55, 'rgba(56, 240, 206, 0.14)');
      refl.addColorStop(1, 'rgba(130, 96, 255, 0.08)');
      ctx.fillStyle = refl;
      ctx.fillRect(0, h * 0.68, w, h * 0.32);
      parts.forEach(p => {
        const tw = 0.2 + 0.8 * Math.abs(Math.sin(t * 0.0024 + p.ph));
        if (tw > 0.72) drawSparkleStar(ctx, p.x, p.y * 0.56, 1.8 + tw, 'rgba(142,255,232,0.8)', tw);
      });
      ctx.restore();
    },

    firefly(ctx, w, h, t, parts) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      parts.forEach(p => {
        const ox = p.x, oy = p.y;
        p.x += p.vx + Math.sin(t * 0.0017 + p.ph) * 0.52;
        p.y += p.vy + Math.cos(t * 0.0013 + p.ph) * 0.34;
        if (p.y < -14) { p.y = h + 14; p.x = Math.random() * w; }
        if (p.x < -14) p.x = w + 14;
        if (p.x > w + 14) p.x = -14;
        const pulse = 0.22 + 0.78 * Math.pow(Math.abs(Math.sin(t * 0.0028 + p.ph)), 1.4);
        const depth = 0.55 + p.hue * 0.9;
        const rad = p.s * depth * (2.6 + pulse * 1.6);
        // 荧光尾迹
        ctx.strokeStyle = `rgba(176, 255, 132, ${(0.35 * pulse).toFixed(2)})`;
        ctx.lineWidth = Math.max(0.9, p.s * 0.45 * depth);
        ctx.beginPath(); ctx.moveTo(ox - (p.x - ox) * 3.5, oy - (p.y - oy) * 3.5); ctx.lineTo(p.x, p.y); ctx.stroke();
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        g.addColorStop(0, `rgba(255, 255, 224, ${(0.95 * pulse).toFixed(2)})`);
        g.addColorStop(0.32, `rgba(164, 252, 114, ${(0.62 * pulse).toFixed(2)})`);
        g.addColorStop(1, 'rgba(64, 198, 92, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    },

    snow(ctx, w, h, t, parts) {
      ctx.save();
      parts.forEach(p => {
        p.x += p.vx + Math.sin(t * 0.0015 + p.ph) * 0.48;
        p.y += p.vy * 0.9;
        p.a += p.va * 0.6;
        if (p.y > h + 12) { p.y = -12; p.x = Math.random() * w; }
        if (p.x < -12) p.x = w + 12;
        if (p.x > w + 12) p.x = -12;
        const alpha = 0.45 + 0.5 * Math.abs(Math.sin(t * 0.0018 + p.ph));
        if (p.hue > 0.62) {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
          drawSnowflake(ctx, p.s * 1.45, alpha);
          ctx.restore();
        } else {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 2.2);
          g.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(2)})`);
          g.addColorStop(0.5, `rgba(186,232,255,${(alpha * 0.55).toFixed(2)})`);
          g.addColorStop(1, 'rgba(160,218,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 2.2, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.restore();
    },

    polar_sea(ctx, w, h, t, parts) {
      // 极地冷青冰光柱 + 海面浮冰寒雾带 + 飘飞六角冰晶雪花（与暖金晴海截然区分）
      drawGodRays(ctx, w, h, t, 'rgba(136, 232, 255, 0.28)', 'rgba(62, 178, 255, 0.14)', 3);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      // 极海水平浮冰反光波纹
      for (let i = 0; i < 6; i++) {
        const y = h * (0.58 + i * 0.062) + Math.sin(t * 0.0014 + i) * 3;
        const lw = w * (0.30 + 0.18 * Math.sin(t * 0.0018 + i * 1.7));
        const x = w * 0.5 + Math.cos(t * 0.0009 + i * 2.1) * (w * 0.22);
        const g = ctx.createLinearGradient(x - lw, y, x + lw, y);
        g.addColorStop(0, 'rgba(130,224,255,0)');
        g.addColorStop(0.5, 'rgba(218,248,255,0.62)');
        g.addColorStop(1, 'rgba(130,224,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - lw, y, lw * 2, 2.2);
      }
      // 飘飞六角冰晶雪片 + 棱面冰钻微芒
      parts.forEach((p, idx) => {
        p.x += Math.sin(t * 0.0012 + p.ph) * 0.45 - 0.15;
        p.y += 0.52 + p.hue * 0.55;
        p.rot += 0.012;
        if (p.y > h + 12) { p.y = -12; p.x = Math.random() * w; }
        if (p.x < -12) p.x = w + 12;
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.0022 + p.ph));
        if (idx % 2 === 0) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          drawSnowflake(ctx, 2.8 + p.s * 0.9, 0.65 * tw);
          ctx.restore();
        } else if (tw > 0.62) {
          drawSparkleStar(ctx, p.x, p.y, 1.4 + p.s * 0.45, 'rgba(124,228,255,0.9)', tw);
        }
      });
      ctx.restore();
    },

    sunlit_sea(ctx, w, h, t, parts) {
      // 热带暖阳金辉光柱 + 碧海金波焦散光圈 + 暖金浮光散景（与寒青极海一眼拉开冷暖反差）
      drawGodRays(ctx, w, h, t, 'rgba(255, 224, 128, 0.34)', 'rgba(255, 194, 88, 0.14)', 3);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      // 动态海面暖金碧波焦散光带（Caustics）
      for (let i = 0; i < 9; i++) {
        const y = h * (0.44 + i * 0.058);
        const phase = t * 0.0018 + i * 1.3;
        const cx = w * (0.18 + ((i * 0.27 + Math.sin(phase) * 0.08) % 0.66));
        const rw = 30 + 24 * Math.abs(Math.sin(phase * 1.1));
        const g = ctx.createRadialGradient(cx, y, 0, cx, y, rw);
        g.addColorStop(0, 'rgba(255, 244, 186, 0.56)');
        g.addColorStop(0.45, 'rgba(72, 236, 212, 0.30)');
        g.addColorStop(1, 'rgba(64, 210, 220, 0)');
        ctx.fillStyle = g;
        ctx.save(); ctx.translate(cx, y); ctx.scale(2.4, 0.34);
        ctx.beginPath(); ctx.arc(0, 0, rw * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // 柔和上升暖金阳光散景光斑（Bokeh）+ 碧海细碎金芒
      parts.forEach((p, idx) => {
        p.x += Math.sin(t * 0.0011 + p.ph) * 0.32 + 0.12;
        p.y -= 0.24 + p.hue * 0.26;
        if (p.y < -14) { p.y = h + 14; p.x = Math.random() * w; }
        if (p.x > w + 14) p.x = -14;
        const tw = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(t * 0.0024 + p.ph)), 1.6);
        if (idx % 3 !== 0) {
          const rad = 2.8 + p.s * 1.45;
          const bg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          bg.addColorStop(0, `rgba(255, 248, 206, ${(0.72 * tw).toFixed(2)})`);
          bg.addColorStop(0.48, p.hue > 0.4 ? `rgba(255, 208, 96, ${(0.38 * tw).toFixed(2)})` : `rgba(88, 242, 218, ${(0.36 * tw).toFixed(2)})`);
          bg.addColorStop(1, 'rgba(255, 210, 100, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
        } else if (tw > 0.6) {
          drawSparkleStar(ctx, p.x, p.y, 1.5 + p.s * 0.45, 'rgba(255,224,126,0.92)', tw);
        }
      });
      ctx.restore();
    }
  };

  Object.assign(FX_RENDERERS, {
    lantern(ctx, w, h, t, parts) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      // 底部暖绯庆典底辉
      const baseG = ctx.createRadialGradient(w * 0.5, h * 0.95, 4, w * 0.5, h * 0.92, w * 0.85);
      baseG.addColorStop(0, 'rgba(255, 148, 42, 0.28)');
      baseG.addColorStop(1, 'rgba(255, 110, 30, 0)');
      ctx.fillStyle = baseG;
      ctx.fillRect(0, h * 0.45, w, h * 0.55);

      parts.forEach((p, idx) => {
        const isLantern = idx % 3 === 0;
        p.x += Math.sin(t * 0.0014 + p.ph) * (isLantern ? 0.28 : 0.45);
        p.y -= isLantern ? (0.34 + p.hue * 0.28) : (0.55 + p.hue * 0.55);
        if (p.y < -20) { p.y = h + 18; p.x = Math.random() * w; }
        const fl = 0.72 + 0.28 * Math.sin(t * 0.005 + p.ph);
        if (isLantern) {
          const lw = p.s * 1.15, lh = p.s * 1.55;
          const halo = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, lh * 2.6);
          halo.addColorStop(0, `rgba(255, 224, 132, ${(0.72 * fl).toFixed(2)})`);
          halo.addColorStop(0.45, `rgba(255, 132, 38, ${(0.32 * fl).toFixed(2)})`);
          halo.addColorStop(1, 'rgba(255, 96, 20, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath(); ctx.arc(p.x, p.y, lh * 2.6, 0, Math.PI * 2); ctx.fill();

          ctx.fillStyle = `rgba(255, 198, 92, ${(0.92 * fl).toFixed(2)})`;
          ctx.beginPath();
          ctx.roundRect(p.x - lw * 0.5, p.y - lh * 0.5, lw, lh, [lw * 0.45, lw * 0.45, 2, 2]);
          ctx.fill();
          ctx.fillStyle = '#fff9df';
          ctx.beginPath(); ctx.arc(p.x, p.y + lh * 0.22, lw * 0.26, 0, Math.PI * 2); ctx.fill();
        } else {
          // 升腾金色火星尘
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 1.6);
          g.addColorStop(0, `rgba(255, 242, 186, ${(0.9 * fl).toFixed(2)})`);
          g.addColorStop(1, 'rgba(255, 148, 36, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 1.6, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.restore();
    },

    gold_dust(ctx, w, h, t, parts) {
      drawGodRays(ctx, w, h, t, 'rgba(255, 232, 146, 0.26)', 'rgba(242, 178, 62, 0.11)', 3);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      parts.forEach(p => {
        p.x += 0.22 + Math.sin(t * 0.0012 + p.ph) * 0.32;
        p.y -= 0.26 + p.hue * 0.28;
        if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
        if (p.x > w + 12) p.x = -12;
        const tw = 0.25 + 0.75 * Math.pow(Math.abs(Math.sin(t * 0.0026 + p.ph)), 1.6);
        if (p.hue > 0.78 && tw > 0.65) {
          drawSparkleStar(ctx, p.x, p.y, 1.5 + p.s * 0.45, 'rgba(255,216,108,0.9)', tw);
        } else {
          const rad = p.s * (1.4 + tw * 0.9);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          g.addColorStop(0, `rgba(255, 248, 212, ${(0.92 * tw).toFixed(2)})`);
          g.addColorStop(0.42, `rgba(246, 194, 78, ${(0.48 * tw).toFixed(2)})`);
          g.addColorStop(1, 'rgba(220, 140, 32, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.restore();
    },

    mirror_star(ctx, w, h, t, parts) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      // 镜面水天分界星辉线
      const midY = h * 0.56;
      const lineG = ctx.createLinearGradient(0, midY, w, midY);
      lineG.addColorStop(0, 'rgba(154,194,255,0)');
      lineG.addColorStop(0.5, 'rgba(208,228,255,0.34)');
      lineG.addColorStop(1, 'rgba(154,194,255,0)');
      ctx.fillStyle = lineG;
      ctx.fillRect(0, midY - 1, w, 2);

      // 偶发银蓝流星
      const cyc = (t * 0.00045) % 1;
      if (cyc < 0.28) {
        const u = cyc / 0.28;
        const mx = w * (0.15 + u * 0.72), my = h * (0.08 + u * 0.26);
        const mg = ctx.createLinearGradient(mx, my, mx - 46, my - 18);
        mg.addColorStop(0, 'rgba(255,255,255,0.92)');
        mg.addColorStop(0.4, 'rgba(164,208,255,0.45)');
        mg.addColorStop(1, 'rgba(120,170,255,0)');
        ctx.strokeStyle = mg; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx - 46, my - 18); ctx.stroke();
      }

      // 上下对称星辰与水镜倒影
      parts.forEach(p => {
        const sx = p.x, sy = (p.y % (midY - 16)) + 10;
        const tw = 0.25 + 0.75 * Math.pow(Math.abs(Math.sin(t * 0.0024 + p.ph)), 2);
        const col = p.hue > 0.5 ? 'rgba(166, 204, 255, 0.9)' : 'rgba(218, 192, 255, 0.9)';
        drawSparkleStar(ctx, sx, sy, 1.3 + p.s * 0.42, col, tw);
        const ry = midY + (midY - sy) * 0.72;
        if (ry < h - 8) drawSparkleStar(ctx, sx + Math.sin(t * 0.003 + p.ph) * 2.5, ry, 1.1 + p.s * 0.32, col, tw * 0.55);
      });
      ctx.restore();
    },

    mist_rain(ctx, w, h, t, parts) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      // 流动青岚水墨薄雾
      for (let i = 0; i < 3; i++) {
        const mx = ((t * 0.014 * (i + 1) + i * 95) % (w + 180)) - 90;
        const my = h * (0.28 + i * 0.22);
        const mg = ctx.createRadialGradient(mx, my, 4, mx, my, w * 0.52);
        mg.addColorStop(0, 'rgba(176, 232, 224, 0.16)');
        mg.addColorStop(1, 'rgba(120, 196, 188, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mx, my, w * 0.52, 0, Math.PI * 2); ctx.fill();
      }
      // 斜织银丝微雨 + 水面涟漪
      parts.forEach((p, idx) => {
        p.x -= 0.75;
        p.y += 4.2 + p.hue * 2.8;
        if (p.y > h + 16) { p.y = -16; p.x = Math.random() * (w + 60); }
        if (p.x < -20) p.x = w + 20;
        ctx.strokeStyle = `rgba(212, 246, 242, ${(0.28 + p.hue * 0.28).toFixed(2)})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + 3.2, p.y - 14 - p.s * 1.4);
        ctx.stroke();

        if (idx % 6 === 0) {
          const rp = ((t * 0.0008 + p.ph) % 1);
          const rx = (p.ph * 137) % w, ry = h * (0.68 + (idx % 5) * 0.055);
          ctx.strokeStyle = `rgba(196, 244, 238, ${((1 - rp) * 0.36).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.save(); ctx.translate(rx, ry); ctx.scale(2.4, 0.55);
          ctx.beginPath(); ctx.arc(0, 0, 3 + rp * 16, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      });
      ctx.restore();
    },

    maple(ctx, w, h, t, parts, compact, label) {
      drawGodRays(ctx, w, h, t, 'rgba(255, 192, 102, 0.22)', 'rgba(235, 102, 42, 0.09)', 2);
      const isGolden = /银杏|胡杨|梧桐|金秋/.test(label || '');
      parts.forEach(p => {
        p.x += p.vx + Math.sin(t * 0.0018 + p.ph) * 0.6;
        p.y += p.vy;
        p.a += p.va;
        if (p.y > h + 14) { p.y = -14; p.x = Math.random() * (w + 40); }
        if (p.x < -16) p.x = w + 14;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.scale(1, 0.5 + 0.5 * Math.cos(t * 0.0032 + p.ph));
        if (isGolden) {
          const col = p.hue > 0.45 ? 'rgba(255, 206, 62, 0.92)' : 'rgba(246, 162, 36, 0.88)';
          drawGinkgoLeaf(ctx, p.s * 0.95, col);
        } else {
          const col = p.hue > 0.65 ? 'rgba(246, 166, 52, 0.9)' : p.hue > 0.3 ? 'rgba(232, 62, 36, 0.9)' : 'rgba(186, 32, 24, 0.86)';
          drawMapleLeaf(ctx, p.s * 0.98, col);
        }
        ctx.restore();
      });
    },

    sakura(ctx, w, h, t, parts, compact, label) {
      const lb = label || '';
      const pal = /蓝花楹|薰衣草|紫藤|石楠/.test(lb)
        ? ['rgba(232, 212, 255, 0.95)', 'rgba(154, 118, 244, 0.88)', 'rgba(196, 174, 255, 0.7)']
        : /油菜|垛田|春茶/.test(lb)
          ? ['rgba(255, 248, 176, 0.96)', 'rgba(246, 198, 42, 0.90)', 'rgba(255, 224, 108, 0.7)']
          : ['rgba(255, 228, 240, 0.96)', 'rgba(246, 138, 182, 0.88)', 'rgba(255, 196, 222, 0.7)'];
      parts.forEach((p, idx) => {
        p.x += p.vx + Math.sin(t * 0.002 + p.ph) * 0.55;
        p.y += p.vy;
        p.a += p.va;
        if (p.y > h + 14) { p.y = -14; p.x = Math.random() * (w + 40); }
        if (p.x < -14) p.x = w + 14;
        if (idx % 4 === 0) {
          const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.003 + p.ph));
          drawSparkleStar(ctx, p.x, p.y, 1.3 + p.s * 0.25, pal[2], tw * 0.8);
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.a);
          ctx.scale(1, 0.42 + 0.58 * Math.abs(Math.sin(t * 0.0034 + p.ph)));
          drawPetal(ctx, p.s * 0.92, pal[0], pal[1]);
          ctx.restore();
        }
      });
    }
  });

  function startCanvas(canvas, fxType, compact = false, label = '') {
    if (!canvas || canvas._chromaRunning) return;
    canvas._chromaRunning = true;
    const ctx = canvas.getContext('2d');
    const fx = FX_RENDERERS[fxType] ? fxType : 'gold_dust';
    let w = 0, h = 0;

    function resize() {
      const r = canvas.getBoundingClientRect();
      w = Math.max(120, Math.round(r.width));
      h = Math.max(180, Math.round(r.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    const countMap = {
      aurora: compact ? 18 : 30, firefly: compact ? 22 : 46, snow: compact ? 28 : 48,
      polar_sea: compact ? 20 : 34, sunlit_sea: compact ? 20 : 34, lantern: compact ? 18 : 32,
      gold_dust: compact ? 24 : 44, mirror_star: compact ? 16 : 28, mist_rain: compact ? 26 : 44,
      maple: compact ? 18 : 30, sakura: compact ? 20 : 34
    };
    const count = countMap[fx] || (compact ? 18 : 30);

    const parts = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      s: fx === 'snow' ? (1.8 + Math.random() * 2.8)
        : fx === 'firefly' ? (1.8 + Math.random() * 2.8)
        : fx === 'lantern' ? (4.0 + Math.random() * 4.5)
        : (compact ? 3.5 + Math.random() * 3.8 : 4.6 + Math.random() * 5.2),
      vx: fx === 'firefly' ? (Math.random() - 0.5) * 0.45
        : fx === 'snow' ? (Math.random() - 0.4) * 0.45
        : (-0.52 - Math.random() * 0.68),
      vy: fx === 'firefly' ? (-0.28 - Math.random() * 0.42)
        : fx === 'snow' ? (0.45 + Math.random() * 0.85)
        : (0.62 + Math.random() * 1.05),
      a: Math.random() * Math.PI * 2,
      va: (Math.random() - 0.5) * 0.048,
      ph: Math.random() * Math.PI * 2,
      hue: Math.random()
    }));

    let visible = true;
    let lastDraw = 0;
    const minInterval = compact ? 33 : 16; // 图鉴缩略卡限 30fps，大图保持 60fps
    let io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(entries => {
        visible = Boolean(entries[0] && entries[0].isIntersecting);
        if (visible && !document.hidden && canvas.isConnected && !canvas._chromaRaf) {
          canvas._chromaRaf = requestAnimationFrame(frame);
        }
      }, { rootMargin: '60px' });
      io.observe(canvas);
    }

    function frame(t) {
      canvas._chromaRaf = 0;
      if (!canvas.isConnected) {
        canvas._chromaRunning = false;
        if (io) io.disconnect();
        return;
      }
      if (!visible || document.hidden) return;
      if (t - lastDraw >= minInterval) {
        lastDraw = t;
        ctx.clearRect(0, 0, w, h);
        FX_RENDERERS[fx](ctx, w, h, t, parts, compact, label);
      }
      canvas._chromaRaf = requestAnimationFrame(frame);
    }
    canvas._chromaRaf = requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) mountAll(document);
  });

  function mountAll(root = document) {
    let activeCompact = 0;
    const MAX_COMPACT = 4; // 同屏图鉴最多同时运行 4 个粒子画布，防止中低端机掉帧
    root.querySelectorAll('canvas[data-chroma-fx]').forEach(cv => {
      const fx = cv.dataset.chromaFx;
      const compact = cv.classList.contains('gal-fx-canvas');
      if (compact) {
        if (activeCompact >= MAX_COMPACT) return;
        activeCompact++;
      }
      const label = cv.dataset.chromaLabel || '';
      if (fx) startCanvas(cv, fx, compact, label);
    });
  }

  return { startCanvas, mountAll };
})();
