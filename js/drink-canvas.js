window.BUNKER_DRINK = (() => {
  const DATA = window.BUNKER_DATA;
  const AUDIO = window.BUNKER_AUDIO;

  let canvas = null;
  let ctx = null;
  let cb = null;

  let draft = { glass: null, ice: false, layers: [], shakePct: 0 };
  let pouringId = null;
  let pourAcc = 0;
  let shaking = false;
  let shakeAcc = 0;
  let timeAcc = 0;
  let layout = null;
  const particles = [];

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function shade(hex, amt) {
    if (!hex || hex[0] !== '#' || hex.length !== 7) return hex;
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (n >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amt));
    const b = Math.min(255, Math.max(0, (n & 255) + amt));
    return `rgb(${r},${g},${b})`;
  }

  function liquidObj(id) {
    return DATA.liquids.find((l) => l.id === id) || { id, name: id, color: '#fff', abbr: '???' };
  }

  function spawnDroplet(cx, cy, color) {
    particles.push({
      x: cx + (Math.random() - 0.5) * 18,
      y: cy,
      vx: (Math.random() - 0.5) * 70,
      vy: -(35 + Math.random() * 55),
      r: 2 + Math.random() * 2.5,
      color,
      life: 0.35 + Math.random() * 0.2,
      maxLife: 0.55
    });
  }

  function computeLayout(w, h) {
    const railH = 74;
    const dGap = 4;
    const dW = Math.min(54, (w - 20 - dGap * 9) / 10);
    const dStartX = (w - (dW * 10 + dGap * 9)) / 2;

    const dispensers = DATA.liquids.map((l, i) => ({
      liquid: l,
      x: dStartX + i * (dW + dGap),
      y: 8,
      w: dW,
      h: railH - 12
    }));

    const counterY = h - 54;
    const leftW = Math.min(138, w * 0.25);
    const rightW = Math.min(160, w * 0.28);

    const glassBtns = DATA.glasses.map((g, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bw = (leftW - 20) / 2;
      return {
        glass: g,
        x: 10 + col * (bw + 6),
        y: railH + 26 + row * 48,
        w: bw,
        h: 42
      };
    });

    const iceBtn = {
      x: 10,
      y: railH + 126,
      w: leftW - 14,
      h: 34
    };

    const gaugeX = leftW + 14;
    const gaugeY = railH + 24;
    const gaugeW = 22;
    const gaugeH = counterY - gaugeY - 22;

    const glassCenterX = (leftW + 40 + (w - rightW)) / 2;
    const glassBaseY = counterY - 10;

    const rightX = w - rightW - 8;
    const shakeBtn = { x: rightX + 10, y: railH + 128, w: rightW - 20, h: 32 };
    const trashBtn = { x: rightX + 10, y: counterY - 40, w: 36, h: 34 };
    const sendBtn = { x: rightX + 52, y: counterY - 40, w: rightW - 62, h: 34 };

    return {
      w, h, railH, counterY, leftW, rightW, rightX,
      dispensers, glassBtns, iceBtn,
      gauge: { x: gaugeX, y: gaugeY, w: gaugeW, h: gaugeH },
      glassCenterX, glassBaseY,
      shakeBtn, trashBtn, sendBtn
    };
  }

  function drawBackdrop(L) {
    // Pared azul estilo Mocharia
    const bg = ctx.createLinearGradient(0, 0, 0, L.counterY);
    bg.addColorStop(0, '#1e3a8a');
    bg.addColorStop(0.55, '#1d4ed8');
    bg.addColorStop(1, '#1e40af');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, L.w, L.counterY);

    // Puntos decorativos sutiles
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let x = 16; x < L.w; x += 36) {
      for (let y = L.railH + 16; y < L.counterY; y += 36) {
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Riel cromado superior
    const railGrad = ctx.createLinearGradient(0, 0, 0, L.railH);
    railGrad.addColorStop(0, '#94a3b8');
    railGrad.addColorStop(0.5, '#e2e8f0');
    railGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = railGrad;
    ctx.fillRect(0, 0, L.w, L.railH);
    ctx.fillStyle = '#1a1412';
    ctx.fillRect(0, L.railH - 3, L.w, 3);

    // Mostrador acero inferior
    const cGrad = ctx.createLinearGradient(0, L.counterY, 0, L.h);
    cGrad.addColorStop(0, '#cbd5e1');
    cGrad.addColorStop(0.25, '#94a3b8');
    cGrad.addColorStop(1, '#475569');
    ctx.fillStyle = cGrad;
    ctx.fillRect(0, L.counterY, L.w, L.h - L.counterY);
    ctx.fillStyle = '#1a1412';
    ctx.fillRect(0, L.counterY, L.w, 3.5);
  }

  function drawDispensers(L, unlockedLiquids) {
    L.dispensers.forEach((d) => {
      const ok = unlockedLiquids.has(d.liquid.id);
      const isPour = pouringId === d.liquid.id;
      const col = ok ? d.liquid.color : '#52525b';
      const yOff = isPour ? 2 : 0;

      // Cuerpo tarro
      ctx.fillStyle = shade(col, 15);
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.4;
      roundRect(d.x + 4, d.y + 4 + yOff, d.w - 8, d.h - 14, 7);
      ctx.fill();
      ctx.stroke();

      // Etiqueta circular
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(d.x + d.w / 2, d.y + d.h / 2 - 4 + yOff, Math.min(13, d.w * 0.28), 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#1a1412';
      ctx.font = '900 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ok ? d.liquid.abbr : '🔒', d.x + d.w / 2, d.y + d.h / 2 - 3 + yOff);

      // Pico inferior
      ctx.fillStyle = isPour ? '#fbbf24' : '#cbd5e1';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2;
      roundRect(d.x + d.w / 2 - 5, d.y + d.h - 10 + yOff, 10, 9, 2);
      ctx.fill();
      ctx.stroke();

      if (!ok) {
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 8px sans-serif';
        ctx.fillText(`D${d.liquid.unlock}`, d.x + d.w / 2, d.y + d.h + 4);
      }
    });
  }

  function drawLeftPanel(L, unlockedGlasses) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.8;
    roundRect(6, L.railH + 6, L.leftW - 6, L.counterY - L.railH - 12, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VASOS & HIELO', 6 + (L.leftW - 6) / 2, L.railH + 20);

    L.glassBtns.forEach((b) => {
      const ok = unlockedGlasses.has(b.glass.id);
      const sel = draft.glass === b.glass.id;
      ctx.fillStyle = !ok ? '#334155' : sel ? '#0284c7' : '#1e293b';
      ctx.strokeStyle = sel ? '#38bdf8' : '#1a1412';
      ctx.lineWidth = 2.2;
      roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ok ? '#f8fafc' : '#fde047';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? b.glass.icon : '🔒', b.x + b.w / 2, b.y + 18);
      ctx.font = '800 8.5px sans-serif';
      ctx.fillText(ok ? b.glass.name.split(' ')[1] || b.glass.name : `Día ${b.glass.unlock}`, b.x + b.w / 2, b.y + 33);
    });

    // Botón hielo
    const ib = L.iceBtn;
    ctx.fillStyle = draft.ice ? '#0ea5e9' : '#334155';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.4;
    roundRect(ib.x, ib.y, ib.w, ib.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 10.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(draft.ice ? '🧊 CON HIELO' : '🧊 + Hielo', ib.x + ib.w / 2, ib.y + 21);
  }

  function drawGauge(L) {
    const g = L.gauge;
    const total = draft.layers.reduce((a, b) => a + b.amount, 0);
    const clamped = Math.min(100, total);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.6;
    roundRect(g.x, g.y, g.w, g.h, 10);
    ctx.fill();
    ctx.stroke();

    // Relleno
    if (clamped > 0) {
      const fh = ((g.h - 4) * clamped) / 100;
      const grad = ctx.createLinearGradient(0, g.y + g.h, 0, g.y);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.85, '#fde047');
      grad.addColorStop(1, total > 100 ? '#ef4444' : '#fde047');
      ctx.fillStyle = grad;
      roundRect(g.x + 2, g.y + g.h - 2 - fh, g.w - 4, fh, 8);
      ctx.fill();
    }

    // Marcas del ticket activo
    const ticket = cb.getActiveTicket();
    if (ticket) {
      let cum = 0;
      ticket.order.drink.ingredients.forEach((ing, idx, arr) => {
        cum += ing.pct;
        if (idx === arr.length - 1) return;
        const ty = g.y + g.h - (g.h * cum) / 100;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(g.x - 2, ty);
        ctx.lineTo(g.x + g.w + 2, ty);
        ctx.stroke();
        ctx.fillStyle = liquidObj(ing.id).color;
        ctx.beginPath();
        ctx.arc(g.x - 6, ty, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1a1412';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      });
    }

    ctx.fillStyle = total > 100 ? '#f87171' : '#fde68a';
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(total > 100 ? '¡REBALSE!' : `${total}%`, g.x + g.w / 2, g.y + g.h + 14);
  }

  function drawGlassAndLiquids(L) {
    const cx = L.glassCenterX;
    const by = L.glassBaseY;

    // Chorro desde el dispensador activo hasta el centro del vaso
    if (pouringId && draft.glass) {
      const d = L.dispensers.find((x) => x.liquid.id === pouringId);
      const liq = liquidObj(pouringId);
      if (d) {
        const sx = d.x + d.w / 2;
        const sy = d.y + d.h;
        ctx.strokeStyle = liq.color;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx, sy + 45, cx, by - 60);
        ctx.stroke();
      }
    }

    if (!draft.glass) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = '800 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⬅ Elige un vaso', cx, by - 75);
      return;
    }

    // Geometría del vaso
    let topW = 78, botW = 62, glassH = 148, stemH = 0;
    if (draft.glass === 'oldfashioned') { topW = 88; botW = 74; glassH = 108; }
    else if (draft.glass === 'pinta') { topW = 84; botW = 64; glassH = 146; }
    else if (draft.glass === 'cocktail') { topW = 106; botW = 10; glassH = 84; stemH = 56; }

    const topY = by - glassH - stemH;
    const botY = by - stemH;
    const total = draft.layers.reduce((a, b) => a + b.amount, 0);
    const overflow = Math.max(0, total - 100);
    const topColor = draft.layers.length ? liquidObj(draft.layers[draft.layers.length - 1].id).color : '#fbbf24';

    // Charco en el mostrador si se rebalsó
    if (overflow > 0) {
      const puddleR = 24 + overflow * 1.4;
      ctx.fillStyle = topColor;
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, by + 3, puddleR, 8 + overflow * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Sombra base del vaso
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, by + 2, botW * 0.55, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tallo copa martini
    if (stemH > 0) {
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(cx, botY); ctx.lineTo(cx, by); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(cx, botY); ctx.lineTo(cx, by); ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(cx, by, 32, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Asa de pinta
    if (draft.glass === 'pinta') {
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.arc(cx + topW / 2 - 2, topY + 75, 22, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(cx + topW / 2 - 2, topY + 75, 22, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    }

    const traceGlass = () => {
      ctx.beginPath();
      ctx.moveTo(cx - topW / 2, topY);
      ctx.lineTo(cx + topW / 2, topY);
      ctx.lineTo(cx + botW / 2, botY);
      ctx.lineTo(cx - botW / 2, botY);
      ctx.closePath();
    };

    // Interior cristal + capas líquidas recortadas
    ctx.save();
    traceGlass();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.2)';
    ctx.fill();
    ctx.clip();

    let curY = botY;
    const usableH = glassH - 8;
    let hasBeer = false;
    let drawn = 0;
    draft.layers.forEach((layer) => {
      const liq = liquidObj(layer.id);
      if (layer.id === 'cerveza') hasBeer = true;
      const room = Math.max(0, 100 - drawn);
      const amt = Math.min(layer.amount, room);
      drawn += amt;
      if (amt <= 0) return;
      const lh = (amt / 100) * usableH;
      curY -= lh;
      const grad = ctx.createLinearGradient(cx - topW / 2, 0, cx + topW / 2, 0);
      grad.addColorStop(0, shade(liq.color, 25));
      grad.addColorStop(0.5, liq.color);
      grad.addColorStop(1, shade(liq.color, -25));
      ctx.fillStyle = grad;
      ctx.fillRect(cx - topW, curY, topW * 2, lh + 1);
    });

    // Espuma de cerveza
    if (hasBeer && draft.layers.length > 0) {
      for (let x = cx - 34; x <= cx + 34; x += 14) {
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath(); ctx.arc(x, curY, 10, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Hielos flotando
    if (draft.ice) {
      const iy = Math.max(topY + 14, curY + 2);
      const drawCube = (x, y, ang) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
        ctx.strokeStyle = '#1a1412';
        ctx.lineWidth = 2;
        roundRect(-10, -10, 20, 20, 4);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(5, -5); ctx.stroke();
        ctx.restore();
      };
      drawCube(cx - 14, iy + 8, -0.22);
      drawCube(cx + 12, iy + 13, 0.25);
    }

    // Brillo lateral del vidrio
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(cx - topW / 2 + 8, topY + 6, 7, glassH - 12);
    ctx.restore();

    // Contorno del vaso
    traceGlass();
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Borde elíptico superior
    ctx.beginPath();
    ctx.ellipse(cx, topY, topW / 2, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Chorros cayendo por fuera si se rebalsa (>100%)
    if (overflow > 0) {
      const dripLen = Math.min(glassH - 6, 18 + overflow * 4.5 + Math.sin(timeAcc * 10) * 3);
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - topW / 2 + 4, topY + 2);
      ctx.lineTo(cx - topW / 2 + 2, topY + dripLen);
      ctx.moveTo(cx + topW / 2 - 4, topY + 2);
      ctx.lineTo(cx + topW / 2 - 1, topY + dripLen * 0.8);
      ctx.stroke();

      ctx.strokeStyle = topColor;
      ctx.lineWidth = 4.5;
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.2;
      roundRect(cx - 46, topY - 26, 92, 20, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '900 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('¡SE REBALSA!', cx, topY - 12);
    }
  }

  function drawRightPanel(L, shakerUnlocked) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.8;
    roundRect(L.rightX, L.railH + 6, L.rightW, L.counterY - L.railH - 12, 12);
    ctx.fill();
    ctx.stroke();

    const cx = L.rightX + L.rightW / 2;
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COCTELERA', cx, L.railH + 20);

    // Ícono coctelera (vibra al agitar)
    const jx = shaking ? (Math.random() - 0.5) * 6 : 0;
    const jy = shaking ? (Math.random() - 0.5) * 6 : 0;
    ctx.save();
    ctx.translate(cx + jx, L.railH + 58 + jy);
    ctx.globalAlpha = shakerUnlocked ? 1 : 0.35;
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, -18); ctx.lineTo(14, -18); ctx.lineTo(10, 20); ctx.lineTo(-10, 20); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    roundRect(-8, -25, 16, 7, 3); ctx.fill(); ctx.stroke();
    ctx.restore();

    if (shakerUnlocked) {
      // Barra de agitado con zona verde ★
      const bx = L.rightX + 12;
      const by = L.railH + 92;
      const bw = L.rightW - 24;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2;
      roundRect(bx, by, bw, 14, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(34, 197, 94, 0.38)';
      ctx.fillRect(bx + bw * 0.55, by + 2, bw * 0.30, 10);

      if (draft.shakePct > 0) {
        ctx.fillStyle = '#22d3ee';
        roundRect(bx + 2, by + 2, ((bw - 4) * draft.shakePct) / 100, 10, 5);
        ctx.fill();
      }

      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('★', bx + bw * 0.70, by + 10);

      const sb = L.shakeBtn;
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.2;
      roundRect(sb.x, sb.y, sb.w, sb.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '900 10px sans-serif';
      ctx.fillText('⚡ AGITAR', sb.x + sb.w / 2, sb.y + 20);
    } else {
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.fillText(`🔒 Día ${DATA.features.shaker}`, cx, L.railH + 106);
    }

    // Tirar (✖) y Enviar (✔)
    const tb = L.trashBtn;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.4;
    roundRect(tb.x, tb.y, tb.w, tb.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 13px sans-serif';
    ctx.fillText('✖', tb.x + tb.w / 2, tb.y + 22);

    const okSend = Boolean(draft.glass && draft.layers.length > 0);
    const eb = L.sendBtn;
    ctx.fillStyle = okSend ? '#22c55e' : '#475569';
    roundRect(eb.x, eb.y, eb.w, eb.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = okSend ? '#052e16' : '#cbd5e1';
    ctx.font = '900 10.5px sans-serif';
    ctx.fillText('✔ A ARMAR', eb.x + eb.w / 2, eb.y + 21);
  }

  function drawParticles() {
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // ========================
  // INTERACCIÓN
  // ========================
  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: cx - r.left, y: cy - r.top };
  }
  function hit(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function pourStep(liquidId) {
    const total = draft.layers.reduce((a, b) => a + b.amount, 0);
    if (total >= 125) return;
    const add = Math.min(3, 125 - total);
    const last = draft.layers[draft.layers.length - 1];
    if (last && last.id === liquidId) last.amount += add;
    else draft.layers.push({ id: liquidId, amount: add });
    AUDIO.pour();
    if (layout) {
      const col = liquidObj(liquidId).color;
      spawnDroplet(layout.glassCenterX, layout.glassBaseY - 70, col);
    }
  }

  function onDown(e) {
    if (!layout) return;
    const { x, y } = getPos(e);
    const unl = cb.getUnlocked();

    for (const d of layout.dispensers) {
      if (hit(d, x, y) && unl.liquids.has(d.liquid.id) && draft.glass) {
        pouringId = d.liquid.id;
        pourAcc = 0;
        pourStep(pouringId);
        return;
      }
    }
    for (const b of layout.glassBtns) {
      if (hit(b, x, y) && unl.glasses.has(b.glass.id)) {
        draft.glass = b.glass.id;
        AUDIO.clink();
        return;
      }
    }
    if (hit(layout.iceBtn, x, y) && draft.glass) {
      draft.ice = !draft.ice;
      AUDIO.clink();
      return;
    }
    if (unl.shaker && hit(layout.shakeBtn, x, y) && draft.glass && draft.layers.length > 0) {
      shaking = true;
      shakeAcc = 0;
      draft.shakePct = Math.min(100, draft.shakePct + 8);
      AUDIO.shake();
      return;
    }
    if (hit(layout.trashBtn, x, y)) {
      AUDIO.trash();
      reset();
      return;
    }
    if (hit(layout.sendBtn, x, y) && draft.glass && draft.layers.length > 0) {
      const total = draft.layers.reduce((a, b) => a + b.amount, 0);
      const out = {
        glass: draft.glass,
        ice: draft.ice,
        layers: JSON.parse(JSON.stringify(draft.layers)),
        overflow: Math.max(0, total - 100),
        shaken: draft.shakePct >= 50,
        garnish: 'none'
      };
      reset();
      cb.onSendDrink(out);
    }
  }

  function onUp() {
    pouringId = null;
    shaking = false;
  }

  function init(canvasEl, callbacks) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    cb = callbacks;

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); onDown(e); });
    window.addEventListener('touchend', onUp);
  }

  function reset() {
    draft = { glass: null, ice: false, layers: [], shakePct: 0 };
    pouringId = null;
    shaking = false;
  }

  function tick(dt) {
    timeAcc += dt;
    if (pouringId) {
      pourAcc += dt;
      if (pourAcc >= 0.095) {
        pourAcc = 0;
        pourStep(pouringId);
      }
    }
    if (shaking) {
      shakeAcc += dt;
      if (shakeAcc >= 0.12) {
        shakeAcc = 0;
        draft.shakePct = Math.min(100, draft.shakePct + 8);
        AUDIO.shake();
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function render() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = window.devicePixelRatio || 1;
    const needW = Math.round(rect.width * dpr);
    const needH = Math.round(rect.height * dpr);
    if (canvas.width !== needW || canvas.height !== needH) {
      canvas.width = needW;
      canvas.height = needH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    layout = computeLayout(rect.width, rect.height);
    const unl = cb.getUnlocked();

    drawBackdrop(layout);
    drawDispensers(layout, unl.liquids);
    drawLeftPanel(layout, unl.glasses);
    drawGauge(layout);
    drawGlassAndLiquids(layout);
    drawRightPanel(layout, unl.shaker);
    drawParticles();
    ctx.restore();
  }

  return { init, reset, tick, render };
})();
