window.BUNKER_SERVE = (() => {
  const DATA = window.BUNKER_DATA;
  const AUDIO = window.BUNKER_AUDIO;

  let canvas = null;
  let ctx = null;
  let cb = null;

  let layout = null;
  let dragSauce = null; // { sauce, x, y, points: [{x,y}] }
  let customSaucePoints = []; // puntos relativos al centro del plato de snack
  let ticketDragOver = false;
  let timeAcc = 0;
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

  function spawnSparkles(cx, cy, color = '#fde047') {
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      const spd = 40 + Math.random() * 55;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 2,
        color,
        life: 0.4 + Math.random() * 0.2,
        maxLife: 0.6
      });
    }
  }

  function computeLayout(w, h) {
    const rackH = 74;
    const halfW = (w - 24) / 2;

    const sGap = 4;
    const sW = Math.min(54, (halfW - sGap * 4) / 5);
    const sStart = 10 + (halfW - (sW * 5 + sGap * 4)) / 2;
    const sauceBtns = DATA.sauces.map((s, i) => ({
      sauce: s,
      x: sStart + i * (sW + sGap),
      y: 8,
      w: sW,
      h: rackH - 12
    }));

    const gStart = halfW + 14 + (halfW - (sW * 5 + sGap * 4)) / 2;
    const garnishBtns = DATA.garnishes.map((g, i) => ({
      garnish: g,
      x: gStart + i * (sW + sGap),
      y: 8,
      w: sW,
      h: rackH - 12
    }));

    const tableY = rackH + 10;
    const spikeW = Math.min(118, w * 0.22);
    const trayX = 14;
    const trayW = w - spikeW - 36;
    const trayY = tableY + 14;
    const trayH = h - trayY - 16;

    const drinkCx = trayX + trayW * 0.28;
    const drinkBaseY = trayY + trayH - 16;
    const snackCx = trayX + trayW * 0.72;
    const snackCy = trayY + trayH * 0.56;

    const spikePad = {
      x: w - spikeW - 12,
      y: trayY + 8,
      w: spikeW,
      h: trayH - 16
    };

    return {
      w, h, rackH, tableY,
      sauceBtns, garnishBtns,
      tray: { x: trayX, y: trayY, w: trayW, h: trayH },
      drinkCx, drinkBaseY,
      snackCx, snackCy,
      spikePad
    };
  }

  function drawBackdrop(L) {
    // Pared naranja/terracota estilo Papa's
    const bg = ctx.createLinearGradient(0, 0, 0, L.tableY);
    bg.addColorStop(0, '#9a3412');
    bg.addColorStop(1, '#ea580c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, L.w, L.tableY);

    // Estante metálico superior
    const rackGrad = ctx.createLinearGradient(0, 0, 0, L.rackH);
    rackGrad.addColorStop(0, '#475569');
    rackGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = rackGrad;
    ctx.fillRect(0, 0, L.w, L.rackH);
    ctx.fillStyle = '#1a1412';
    ctx.fillRect(0, L.rackH - 3, L.w, 3);

    // Mostrador acero inferior
    const tblGrad = ctx.createLinearGradient(0, L.tableY, 0, L.h);
    tblGrad.addColorStop(0, '#e2e8f0');
    tblGrad.addColorStop(0.25, '#cbd5e1');
    tblGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = tblGrad;
    ctx.fillRect(0, L.tableY, L.w, L.h - L.tableY);
    ctx.fillStyle = '#1a1412';
    ctx.fillRect(0, L.tableY, L.w, 3.5);
  }

  function drawBottle(x, y, w, h, sauce, ok, selected) {
    ctx.save();
    ctx.fillStyle = selected ? 'rgba(250, 204, 21, 0.25)' : 'rgba(15, 23, 42, 0.6)';
    ctx.strokeStyle = selected ? '#facc15' : '#1a1412';
    ctx.lineWidth = 2.2;
    roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    if (!ok) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔒', x + w / 2, y + 26);
      ctx.font = 'bold 8.5px sans-serif';
      ctx.fillText(`D${sauce.unlock}`, x + w / 2, y + h - 8);
      ctx.restore();
      return;
    }

    const col = sauce.id === 'none' ? '#64748b' : sauce.color;
    const cx = x + w / 2;
    // Mamadera invertida
    ctx.fillStyle = col;
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2;
    roundRect(cx - 10, y + 6, 20, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(cx - 5, y + 30);
    ctx.lineTo(cx + 5, y + 30);
    ctx.lineTo(cx, y + 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 8.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sauce.name.split(' ')[0], cx, y + h - 6);
    ctx.restore();
  }

  function drawOverheadRack(L, tray, unlocked) {
    L.sauceBtns.forEach((b) => {
      const ok = unlocked.sauces.has(b.sauce.id);
      const sel = tray.snack?.sauce === b.sauce.id;
      drawBottle(b.x, b.y, b.w, b.h, b.sauce, ok, sel);
    });

    L.garnishBtns.forEach((b) => {
      const ok = unlocked.garnishes.has(b.garnish.id);
      const sel = tray.drink?.garnish === b.garnish.id;
      ctx.save();
      ctx.fillStyle = sel ? 'rgba(34, 211, 238, 0.25)' : 'rgba(15, 23, 42, 0.6)';
      ctx.strokeStyle = sel ? '#22d3ee' : '#1a1412';
      ctx.lineWidth = 2.2;
      roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? b.garnish.icon : '🔒', b.x + b.w / 2, b.y + 28);
      ctx.fillStyle = ok ? '#f8fafc' : '#fde047';
      ctx.font = '800 8.5px sans-serif';
      ctx.fillText(ok ? b.garnish.name.split(' ')[0] : `D${b.garnish.unlock}`, b.x + b.w / 2, b.y + b.h - 6);
      ctx.restore();
    });
  }

  function drawTrayDrink(cx, by, drink) {
    if (!drink) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '800 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sin trago', cx, by - 65);
      ctx.font = '11px sans-serif';
      ctx.fillText('(ve a 🍺 TRAGOS)', cx, by - 48);
      return;
    }

    let topW = 70, botW = 54, glassH = 132, stemH = 0;
    if (drink.glass === 'oldfashioned') { topW = 78; botW = 66; glassH = 98; }
    else if (drink.glass === 'pinta') { topW = 74; botW = 56; glassH = 130; }
    else if (drink.glass === 'cocktail') { topW = 94; botW = 10; glassH = 76; stemH = 50; }

    const topY = by - glassH - stemH;
    const botY = by - stemH;

    if (stemH > 0) {
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(cx, botY); ctx.lineTo(cx, by); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx, botY); ctx.lineTo(cx, by); ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(cx, by, 28, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(cx - topW / 2, topY);
      ctx.lineTo(cx + topW / 2, topY);
      ctx.lineTo(cx + botW / 2, botY);
      ctx.lineTo(cx - botW / 2, botY);
      ctx.closePath();
    };

    ctx.save();
    trace();
    ctx.fillStyle = 'rgba(224,242,254,0.22)';
    ctx.fill();
    ctx.clip();

    let curY = botY;
    const usableH = glassH - 6;
    let hasBeer = false;
    drink.layers.forEach((layer) => {
      const liq = DATA.liquids.find((l) => l.id === layer.id) || { color: '#fff' };
      if (layer.id === 'cerveza') hasBeer = true;
      const lh = (layer.amount / 100) * usableH;
      curY -= lh;
      ctx.fillStyle = liq.color;
      ctx.fillRect(cx - topW, curY, topW * 2, lh + 1);
    });
    if (hasBeer) {
      for (let x = cx - 28; x <= cx + 28; x += 12) {
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath(); ctx.arc(x, curY, 9, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (drink.ice) {
      const iy = Math.max(topY + 12, curY + 2);
      ctx.fillStyle = 'rgba(224,242,254,0.78)';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 1.8;
      roundRect(cx - 18, iy, 16, 16, 3); ctx.fill(); ctx.stroke();
      roundRect(cx + 2, iy + 5, 16, 16, 3); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    trace();
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Decoración en el borde
    if (drink.garnish && drink.garnish !== 'none') {
      const gx = cx + topW / 2 - 4;
      const gy = topY;
      ctx.font = '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const gObj = DATA.garnishes.find((g) => g.id === drink.garnish);
      if (gObj) ctx.fillText(gObj.icon, gx, gy);
    }
  }

  function drawTraySnack(cx, cy, snack) {
    if (!snack) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '800 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sin snack', cx, cy - 8);
      ctx.font = '11px sans-serif';
      ctx.fillText('(ve a 🍟 FREIDORA)', cx, cy + 10);
      return;
    }

    // Plato blanco ovalado
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 28, 72, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 26, 52, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Color según cocción
    const pal = snack.cookState === 'raw'
      ? { m: '#fef08a', h: '#fef9c3', s: '#eab308' }
      : snack.cookState === 'burnt'
        ? { m: '#572814', h: '#78350f', s: '#291107' }
        : { m: '#f59e0b', h: '#fde047', s: '#b45309' };

    ctx.save();
    ctx.translate(cx, cy + 4);
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';

    if (snack.snackId === 'papas') {
      const fries = [
        [-34, 4, -0.4, 38], [-22, -4, -0.18, 42], [-10, -8, 0.06, 44],
        [4, -7, -0.08, 42], [18, -3, 0.22, 40], [30, 5, 0.45, 36],
        [-16, 10, 0.25, 38], [0, 12, -0.2, 38], [16, 10, 0.3, 36]
      ];
      fries.forEach(([x, y, r, len], i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(r);
        ctx.fillStyle = i % 3 === 0 ? pal.h : i % 3 === 1 ? pal.m : pal.s;
        roundRect(-4.5, -len / 2, 9, len, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    } else if (snack.snackId === 'aros') {
      [[-20, 8, 16], [20, 8, 15], [0, -6, 17]].forEach(([x, y, r], i) => {
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.lineWidth = 11; ctx.strokeStyle = '#1a1412'; ctx.stroke();
        ctx.lineWidth = 7; ctx.strokeStyle = i % 2 === 0 ? pal.m : pal.h; ctx.stroke();
      });
    } else if (snack.snackId === 'tequenos') {
      [[-24, 6, -0.1], [-20, -6, 0.08], [-22, 16, 0.03]].forEach(([x, y, r], i) => {
        ctx.save(); ctx.translate(x + 24, y); ctx.rotate(r);
        ctx.fillStyle = i === 0 ? pal.m : pal.h;
        roundRect(-28, -7, 56, 14, 5); ctx.fill(); ctx.stroke();
        ctx.restore();
      });
    } else if (snack.snackId === 'alitas') {
      [[-18, 8, -0.25], [18, 8, 0.25], [0, -6, 0.05]].forEach(([x, y, r], i) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(r);
        ctx.fillStyle = i % 2 === 0 ? pal.m : pal.h;
        ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      });
    } else {
      [[-20, 10], [20, 10], [0, -4]].forEach(([x, y], i) => {
        ctx.fillStyle = i === 2 ? pal.h : pal.m;
        ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x + 17, y + 12); ctx.lineTo(x - 17, y + 12); ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
    }

    // Salsa encima
    if (snack.sauce && snack.sauce !== 'none') {
      const sObj = DATA.sauces.find((s) => s.id === snack.sauce);
      if (sObj) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const drawPath = (lw, col) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.beginPath();
          if (customSaucePoints.length > 1) {
            ctx.moveTo(customSaucePoints[0].x, customSaucePoints[0].y);
            customSaucePoints.forEach((p) => ctx.lineTo(p.x, p.y));
          } else {
            ctx.moveTo(-36, 4);
            ctx.quadraticCurveTo(-18, -12, 0, 6);
            ctx.quadraticCurveTo(18, 22, 36, 0);
          }
          ctx.stroke();
        };
        drawPath(10, '#1a1412');
        drawPath(6, sObj.color);
      }
    }
    ctx.restore();
  }

  function drawTrayAndSpike(L, tray, canServe) {
    // Bandeja de madera estilo Papa's
    const t = L.tray;
    ctx.fillStyle = '#8b4e24';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 3.5;
    roundRect(t.x, t.y, t.w, t.h, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6b3f21';
    roundRect(t.x + 10, t.y + 10, t.w - 20, t.h - 20, 10);
    ctx.fill();

    drawTrayDrink(L.drinkCx, L.drinkBaseY, tray.drink);
    drawTraySnack(L.snackCx, L.snackCy, tray.snack);

    // Cartel verde "DRAG TICKET HERE" estilo Cheeseria/Cluckeria
    const sp = L.spikePad;
    ctx.save();
    ctx.fillStyle = ticketDragOver ? '#4ade80' : canServe ? '#22c55e' : '#334155';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 3;
    roundRect(sp.x, sp.y, sp.w, sp.h, 12);
    ctx.fill();
    ctx.stroke();

    // Borde punteado interno
    ctx.strokeStyle = canServe ? '#bbf7d0' : '#64748b';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    roundRect(sp.x + 7, sp.y + 7, sp.w - 14, sp.h - 14, 8);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = canServe ? '#052e16' : '#94a3b8';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', sp.x + sp.w / 2, sp.y + sp.h * 0.34);
    ctx.font = '900 10.5px sans-serif';
    ctx.fillText('ARRASTRA', sp.x + sp.w / 2, sp.y + sp.h * 0.54);
    ctx.fillText('EL TICKET', sp.x + sp.w / 2, sp.y + sp.h * 0.66);
    ctx.fillText('AQUÍ', sp.x + sp.w / 2, sp.y + sp.h * 0.78);
    ctx.restore();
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

  function onDown(e) {
    if (!layout) return;
    const { x, y } = getPos(e);
    const tray = cb.getTray();
    const unl = cb.getUnlocked();

    for (const b of layout.sauceBtns) {
      if (hit(b, x, y) && unl.sauces.has(b.sauce.id) && tray.snack) {
        dragSauce = { sauce: b.sauce, x, y, moved: false };
        return;
      }
    }
    for (const b of layout.garnishBtns) {
      if (hit(b, x, y) && unl.garnishes.has(b.garnish.id) && tray.drink) {
        cb.onSetGarnish(b.garnish.id);
        AUDIO.clink();
        spawnSparkles(layout.drinkCx, layout.drinkBaseY - 90, '#22d3ee');
        return;
      }
    }
    if (hit(layout.spikePad, x, y) && tray.drink && tray.snack && cb.hasTickets()) {
      cb.onServe();
    }
  }

  function onMove(e) {
    if (!dragSauce || !layout) return;
    const { x, y } = getPos(e);
    dragSauce.x = x;
    dragSauce.y = y;
    dragSauce.moved = true;

    const dx = x - layout.snackCx;
    const dy = y - (layout.snackCy + 4);
    if (Math.abs(dx) < 62 && Math.abs(dy) < 38 && dragSauce.sauce.id !== 'none') {
      if (customSaucePoints.length === 0) {
        cb.onSetSauce(dragSauce.sauce.id);
        AUDIO.pour();
      }
      const last = customSaucePoints[customSaucePoints.length - 1];
      if (!last || Math.hypot(dx - last.x, dy - last.y) > 5) {
        if (customSaucePoints.length < 40) customSaucePoints.push({ x: dx, y: dy });
      }
    }
  }

  function onUp() {
    if (!dragSauce) return;
    const d = dragSauce;
    dragSauce = null;
    if (!d.moved) {
      customSaucePoints = [];
      cb.onSetSauce(d.sauce.id);
      AUDIO.pour();
      if (d.sauce.id !== 'none') spawnSparkles(layout.snackCx, layout.snackCy, d.sauce.color);
    }
  }

  function init(canvasEl, callbacks) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    cb = callbacks;

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); onDown(e); });
    window.addEventListener('touchmove', (e) => { if (dragSauce) onMove(e); });
    window.addEventListener('touchend', onUp);

    // Aceptar arrastrar el ticket desde la derecha sobre el cartel verde
    canvas.addEventListener('dragover', (e) => {
      e.preventDefault();
      ticketDragOver = true;
    });
    canvas.addEventListener('dragleave', () => { ticketDragOver = false; });
    canvas.addEventListener('drop', (e) => {
      e.preventDefault();
      ticketDragOver = false;
      const tray = cb.getTray();
      if (tray.drink && tray.snack && cb.hasTickets()) cb.onServe();
    });
  }

  function resetSaucePath() {
    customSaucePoints = [];
  }

  function tick(dt) {
    timeAcc += dt;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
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
    const tray = cb.getTray();
    const unl = cb.getUnlocked();
    const canServe = Boolean(tray.drink && tray.snack && cb.hasTickets());

    drawBackdrop(layout);
    drawOverheadRack(layout, tray, unl);
    drawTrayAndSpike(layout, tray, canServe);
    drawParticles();

    if (dragSauce && dragSauce.moved) {
      drawBottle(dragSauce.x - 22, dragSauce.y - 24, 44, 54, dragSauce.sauce, true, true);
    }
    ctx.restore();
  }

  return { init, resetSaucePath, tick, render };
})();
