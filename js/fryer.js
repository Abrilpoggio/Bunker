window.BUNKER_FRYER = (() => {
  const DATA = window.BUNKER_DATA;
  const AUDIO = window.BUNKER_AUDIO;

  let canvas = null;
  let ctx = null;
  let cb = null;

  // Cada freidora: state = 'empty' | 'loaded' | 'cooking' | 'drained'
  const slots = [
    { snackId: null, progress: 0, cookTime: 11, state: 'empty', basketY: 0, targetY: 0, handleColor: '#14b8a6', readyDinged: false },
    { snackId: null, progress: 0, cookTime: 11, state: 'empty', basketY: 0, targetY: 0, handleColor: '#a855f7', readyDinged: false }
  ];

  const particles = [];
  let dragSnack = null; // { id, x, y }
  let hoverTarget = null;
  let layout = null;
  let timeAcc = 0;

  function lerp(a, b, t) { return a + (b - a) * t; }

  function lerpColor(hexA, hexB, t) {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
    const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
    const bl = Math.round(lerp(a & 255, b & 255, t));
    return `rgb(${r},${g},${bl})`;
  }

  function snackColors(progress) {
    if (progress < 58) {
      const t = progress / 58;
      return {
        main: lerpColor('#fef08a', '#f59e0b', t),
        hi: lerpColor('#fef9c3', '#fde047', t),
        shade: lerpColor('#eab308', '#b45309', t)
      };
    }
    if (progress <= 82) {
      const t = (progress - 58) / 24;
      return {
        main: lerpColor('#f59e0b', '#d97706', t),
        hi: lerpColor('#fde047', '#fbbf24', t),
        shade: lerpColor('#b45309', '#92400e', t)
      };
    }
    const t = Math.min(1, (progress - 82) / 18);
    return {
      main: lerpColor('#d97706', '#451a03', t),
      hi: lerpColor('#fbbf24', '#78350f', t),
      shade: lerpColor('#92400e', '#1c0a00', t)
    };
  }

  function spawnSplash(cx, cy, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 60 + Math.random() * 110;
      particles.push({
        type: 'splash',
        x: cx + (Math.random() - 0.5) * 70,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.5 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }
  }

  function spawnOilBubble(vatX, vatY, vatW, vatH) {
    particles.push({
      type: 'bubble',
      x: vatX + 12 + Math.random() * (vatW - 24),
      y: vatY + vatH - 12 - Math.random() * 20,
      vx: (Math.random() - 0.5) * 14,
      vy: -(24 + Math.random() * 32),
      r: 2.5 + Math.random() * 4.5,
      life: 0.7 + Math.random() * 0.5,
      maxLife: 1.2
    });
  }

  function spawnSteam(cx, cy) {
    particles.push({
      type: 'steam',
      x: cx + (Math.random() - 0.5) * 56,
      y: cy,
      vx: (Math.random() - 0.5) * 18,
      vy: -(28 + Math.random() * 22),
      r: 8 + Math.random() * 10,
      life: 0.9 + Math.random() * 0.4,
      maxLife: 1.3
    });
  }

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

  function drawSnackPile(snackId, cx, cy, scale, progress) {
    const col = snackColors(progress);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#1a1412';
    ctx.lineJoin = 'round';

    if (snackId === 'papas') {
      const fries = [
        [-28, -8, -0.35, 34], [-18, -14, -0.15, 38], [-8, -16, 0.08, 40],
        [4, -15, -0.05, 39], [16, -13, 0.22, 37], [25, -7, 0.42, 33],
        [-22, -2, -0.5, 34], [-6, -5, 0.28, 36], [10, -4, -0.25, 35],
        [20, 0, 0.55, 30], [-14, 4, 0.12, 32], [2, 5, -0.18, 32]
      ];
      fries.forEach(([x, y, rot, len], i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = i % 3 === 0 ? col.hi : i % 3 === 1 ? col.main : col.shade;
        roundRect(-4, -len / 2, 8, len, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    } else if (snackId === 'aros') {
      const rings = [[-18, 4, 15], [16, 6, 14], [0, -6, 16], [-8, -14, 13], [14, -10, 13]];
      rings.forEach(([x, y, r], i) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#1a1412';
        ctx.stroke();
        ctx.lineWidth = 6.5;
        ctx.strokeStyle = i % 2 === 0 ? col.main : col.hi;
        ctx.stroke();
      });
    } else if (snackId === 'tequenos') {
      const sticks = [[-22, -8, -0.12], [-18, 4, 0.08], [-20, -18, 0.04]];
      sticks.forEach(([x, y, rot], i) => {
        ctx.save();
        ctx.translate(x + 22, y);
        ctx.rotate(rot);
        ctx.fillStyle = i === 0 ? col.main : i === 1 ? col.shade : col.hi;
        roundRect(-26, -6, 52, 12, 5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    } else if (snackId === 'alitas') {
      const wings = [[-16, 4, -0.3], [16, 5, 0.28], [0, -9, 0.05]];
      wings.forEach(([x, y, rot], i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = '#fef3c7';
        roundRect(-26, -3, 14, 6, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = i === 0 ? col.main : i === 1 ? col.shade : col.hi;
        ctx.beginPath();
        ctx.ellipse(2, 0, 17, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    } else {
      const chips = [[-16, 6, 0], [16, 6, 0.2], [0, -4, -0.1], [-8, -10, 0.15], [10, -8, -0.2]];
      chips.forEach(([x, y, rot], i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = i % 2 === 0 ? col.main : col.hi;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(15, 11);
        ctx.lineTo(-15, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }
    ctx.restore();
  }

  function drawCookClock(cx, cy, r, progress, slotState) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1a1412';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    const startA = Math.PI * 0.75;
    const totalA = Math.PI * 1.5;
    const arc = (p0, p1, color, w) => {
      ctx.beginPath();
      ctx.arc(0, 0, r - 7, startA + totalA * p0, startA + totalA * p1);
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
    };
    arc(0, 0.58, '#38bdf8', 5);
    arc(0.58, 0.82, '#22c55e', 6.5);
    arc(0.82, 1.0, '#ef4444', 5);

    // Estrella en 70%
    const starA = startA + totalA * 0.70;
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', Math.cos(starA) * (r - 14), Math.sin(starA) * (r - 14));

    // Aguja
    const ang = startA + totalA * (Math.min(100, progress) / 100);
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(r - 8, 0);
    ctx.lineTo(0, 2.5);
    ctx.closePath();
    ctx.fillStyle = (slotState === 'cooking' && progress >= 58 && progress <= 82) ? '#4ade80' : '#f8fafc';
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#1a1412';
    ctx.stroke();
    ctx.restore();
  }

  function computeLayout(w, h) {
    const binY = 12;
    const binH = 74;
    const binGap = 8;
    const binW = Math.min(106, (w - 32 - binGap * 4) / 5);
    const binsStartX = (w - (binW * 5 + binGap * 4)) / 2;

    const bins = DATA.snacks.map((s, i) => ({
      snack: s,
      x: binsStartX + i * (binW + binGap),
      y: binY,
      w: binW,
      h: binH
    }));

    const counterY = binY + binH + 16;
    const counterH = h - counterY - 8;
    const fryerW = Math.min(200, (w - 70) / 2);
    const fryerGap = 36;
    const fryersStartX = (w - (fryerW * 2 + fryerGap)) / 2;

    const fryers = slots.map((s, i) => {
      const fx = fryersStartX + i * (fryerW + fryerGap);
      const fy = counterY + 30;
      const fh = Math.min(198, counterH - 68);
      const vatX = fx + 18;
      const vatY = fy + 26;
      const vatW = fryerW - 36;
      const vatH = fh - 40;
      const btnY = fy + fh + 8;
      return {
        idx: i,
        x: fx, y: fy, w: fryerW, h: fh,
        vatX, vatY, vatW, vatH,
        clockX: fx + fryerW - 22, clockY: fy + 16,
        actionBtn: { x: fx + 6, y: btnY, w: fryerW - 48, h: 30 },
        trashBtn: { x: fx + fryerW - 36, y: btnY, w: 30, h: 30 }
      };
    });

    return { w, h, bins, counterY, fryers };
  }

  function drawKitchenBackground(w, h, counterY) {
    // Pared morada estilo Papa's Cheeseria
    const wallGrad = ctx.createLinearGradient(0, 0, 0, counterY);
    wallGrad.addColorStop(0, '#4c1d95');
    wallGrad.addColorStop(1, '#7e22ce');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, counterY);

    // Franjas sutiles en pared
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let x = 0; x < w; x += 48) {
      ctx.fillRect(x, 0, 24, counterY);
    }

    // Mostrador de acero inoxidable
    const steelGrad = ctx.createLinearGradient(0, counterY, 0, h);
    steelGrad.addColorStop(0, '#e2e8f0');
    steelGrad.addColorStop(0.15, '#cbd5e1');
    steelGrad.addColorStop(0.6, '#94a3b8');
    steelGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = steelGrad;
    ctx.fillRect(0, counterY, w, h - counterY);

    ctx.fillStyle = '#1a1412';
    ctx.fillRect(0, counterY, w, 3.5);
  }

  function drawBins(bins, unlockedSet) {
    bins.forEach((b) => {
      const ok = unlockedSet.has(b.snack.id);
      const isHover = hoverTarget === `bin:${b.snack.id}`;

      // Bandeja acero
      ctx.fillStyle = isHover && ok ? '#fef3c7' : '#cbd5e1';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.8;
      roundRect(b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      ctx.stroke();

      // Interior hueco
      ctx.fillStyle = ok ? '#334155' : '#475569';
      roundRect(b.x + 5, b.y + 5, b.w - 10, b.h - 22, 7);
      ctx.fill();

      if (ok) {
        drawSnackPile(b.snack.id, b.x + b.w / 2, b.y + 28, 0.72, 0);
      } else {
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🔒', b.x + b.w / 2, b.y + 30);
      }

      ctx.fillStyle = '#1a1412';
      ctx.font = 'bold 10.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? b.snack.name : `Día ${b.snack.unlock}`, b.x + b.w / 2, b.y + b.h - 6);
    });
  }

  function drawFryer(f, slot) {
    const isDropTarget = dragSnack && slot.state === 'empty';

    // Carcasa metálica
    const bodyGrad = ctx.createLinearGradient(f.x, f.y, f.x + f.w, f.y);
    bodyGrad.addColorStop(0, '#cbd5e1');
    bodyGrad.addColorStop(0.5, '#f1f5f9');
    bodyGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = isDropTarget ? '#06b6d4' : '#1a1412';
    ctx.lineWidth = isDropTarget ? 4 : 3;
    roundRect(f.x, f.y, f.w, f.h, 12);
    ctx.fill();
    ctx.stroke();

    // Etiqueta superior
    ctx.fillStyle = '#1e293b';
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`FREIDORA ${f.idx + 1}`, f.x + 12, f.y + 17);

    // Tina de aceite
    const oilGrad = ctx.createLinearGradient(0, f.vatY, 0, f.vatY + f.vatH);
    if (slot.state === 'cooking') {
      oilGrad.addColorStop(0, '#fbbf24');
      oilGrad.addColorStop(1, '#b45309');
    } else {
      oilGrad.addColorStop(0, '#d97706');
      oilGrad.addColorStop(1, '#78350f');
    }
    ctx.fillStyle = oilGrad;
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.6;
    roundRect(f.vatX, f.vatY, f.vatW, f.vatH, 8);
    ctx.fill();
    ctx.stroke();

    // Ondas del aceite
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.35)';
    ctx.lineWidth = 2;
    const waveY = f.vatY + 14 + Math.sin(timeAcc * 4 + f.idx) * 2;
    ctx.beginPath();
    ctx.moveTo(f.vatX + 8, waveY);
    ctx.quadraticCurveTo(f.vatX + f.vatW / 2, waveY + 5, f.vatX + f.vatW - 8, waveY);
    ctx.stroke();

    // Canasta metálica (se mueve verticalmente según basketY: 0 arriba, 1 sumergida)
    const bx = f.vatX + 8;
    const bw = f.vatW - 16;
    const bh = f.vatH - 22;
    const by = f.vatY - 12 + slot.basketY * 22;

    ctx.save();
    // Fondo oscuro de canasta
    ctx.fillStyle = slot.state === 'cooking' ? 'rgba(24, 24, 27, 0.45)' : 'rgba(30, 41, 59, 0.72)';
    roundRect(bx, by, bw, bh, 6);
    ctx.fill();

    // Comida dentro de la canasta
    if (slot.snackId) {
      drawSnackPile(slot.snackId, bx + bw / 2, by + bh / 2 + 4, Math.min(1.05, bw / 92), slot.progress);
    }

    // Malla metálica por encima
    ctx.save();
    roundRect(bx, by, bw, bh, 6);
    ctx.clip();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.2;
    for (let x = bx + 8; x < bx + bw; x += 10) {
      ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x, by + bh); ctx.stroke();
    }
    for (let y = by + 8; y < by + bh; y += 10) {
      ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke();
    }
    ctx.restore();

    // Borde de canasta y mango lateral colorido
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.6;
    roundRect(bx, by, bw, bh, 6);
    ctx.stroke();

    // Mango estilo Papa's
    const hx = bx - 10;
    const hy = by + 10;
    ctx.fillStyle = slot.handleColor;
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.4;
    roundRect(hx, hy, 12, 40, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Reloj circular
    drawCookClock(f.clockX, f.clockY, 22, slot.progress, slot.state);

    // Botón de acción contextual debajo
    const ab = f.actionBtn;
    let label = 'Arrastra un snack';
    let bg = '#475569';
    let fg = '#cbd5e1';
    let enabled = false;

    if (slot.state === 'loaded') {
      label = '⬇ BAJAR AL ACEITE';
      bg = '#f59e0b'; fg = '#1a1412'; enabled = true;
    } else if (slot.state === 'cooking') {
      const sweet = slot.progress >= 58 && slot.progress <= 82;
      label = sweet ? '★ ¡SUBIR AHORA!' : '⬆ Subir canasta';
      bg = sweet ? '#22c55e' : '#38bdf8'; fg = '#0f172a'; enabled = true;
    } else if (slot.state === 'drained') {
      label = '🍽️ VOLCAR AL PLATO';
      bg = '#4ade80'; fg = '#052e16'; enabled = true;
    }

    ctx.fillStyle = bg;
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.5;
    roundRect(ab.x, ab.y, ab.w, ab.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = '900 10.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, ab.x + ab.w / 2, ab.y + ab.h / 2 + 1);

    // Botón tirar
    const tb = f.trashBtn;
    const canTrash = slot.state !== 'empty';
    ctx.fillStyle = canTrash ? '#ef4444' : '#475569';
    roundRect(tb.x, tb.y, tb.w, tb.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 13px sans-serif';
    ctx.fillText('✖', tb.x + tb.w / 2, tb.y + tb.h / 2 + 1);
  }

  function drawParticles() {
    particles.forEach((p) => {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      if (p.type === 'bubble') {
        ctx.fillStyle = `rgba(254, 240, 138, ${alpha * 0.85})`;
        ctx.strokeStyle = `rgba(180, 83, 9, ${alpha * 0.7})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (p.type === 'splash') {
        ctx.fillStyle = `rgba(251, 191, 36, ${alpha})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      } else if (p.type === 'steam') {
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.25})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.4 - alpha * 0.4), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  // ========================
  // INTERACCIÓN RATÓN / TÁCTIL
  // ========================
  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function hit(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function loadSnack(snackId, slotIdx) {
    let idx = slotIdx;
    if (idx === null || slots[idx].state !== 'empty') {
      idx = slots.findIndex((s) => s.state === 'empty');
    }
    if (idx === -1) return;
    const snack = DATA.snacks.find((s) => s.id === snackId);
    slots[idx].snackId = snackId;
    slots[idx].progress = 0;
    slots[idx].cookTime = snack.cookTime * cb.getSpeedMultiplier();
    slots[idx].state = 'loaded';
    slots[idx].targetY = 0;
    slots[idx].readyDinged = false;
    AUDIO.clink();
    cb.onStateChange();
  }

  function handleSlotAction(idx) {
    const s = slots[idx];
    if (s.state === 'loaded') {
      s.state = 'cooking';
      s.targetY = 1;
      const f = layout.fryers[idx];
      spawnSplash(f.vatX + f.vatW / 2, f.vatY + 14, 14);
      AUDIO.pour();
    } else if (s.state === 'cooking') {
      s.state = 'drained';
      s.targetY = 0;
      AUDIO.clink();
    } else if (s.state === 'drained') {
      const cookState = s.progress < 58 ? 'raw' : s.progress <= 82 ? 'perfect' : 'burnt';
      const snackId = s.snackId;
      resetSlot(idx);
      cb.onPullToTray(snackId, cookState);
      return;
    }
    cb.onStateChange();
  }

  function resetSlot(idx) {
    slots[idx].snackId = null;
    slots[idx].progress = 0;
    slots[idx].state = 'empty';
    slots[idx].targetY = 0;
    slots[idx].basketY = 0;
    slots[idx].readyDinged = false;
  }

  function onDown(e) {
    if (!layout) return;
    const { x, y } = getPos(e);
    const unlocked = cb.getUnlockedSnacks();

    for (const b of layout.bins) {
      if (hit(b, x, y) && unlocked.has(b.snack.id)) {
        dragSnack = { id: b.snack.id, startX: x, startY: y, x, y, moved: false };
        return;
      }
    }

    for (const f of layout.fryers) {
      const s = slots[f.idx];
      if (hit(f.trashBtn, x, y) && s.state !== 'empty') {
        AUDIO.trash();
        resetSlot(f.idx);
        cb.onStateChange();
        return;
      }
      if (hit(f.actionBtn, x, y) || (s.state !== 'empty' && hit({ x: f.vatX - 12, y: f.vatY - 12, w: f.vatW + 16, h: f.vatH + 16 }, x, y))) {
        handleSlotAction(f.idx);
        return;
      }
    }
  }

  function onMove(e) {
    if (!layout) return;
    const { x, y } = getPos(e);
    if (dragSnack) {
      dragSnack.x = x;
      dragSnack.y = y;
      if (Math.hypot(x - dragSnack.startX, y - dragSnack.startY) > 8) dragSnack.moved = true;
      return;
    }
    hoverTarget = null;
    for (const b of layout.bins) {
      if (hit(b, x, y)) { hoverTarget = `bin:${b.snack.id}`; break; }
    }
  }

  function onUp(e) {
    if (!dragSnack) return;
    const d = dragSnack;
    dragSnack = null;

    if (!d.moved) {
      loadSnack(d.id, null);
      return;
    }
    for (const f of layout.fryers) {
      if (hit({ x: f.x, y: f.y, w: f.w, h: f.h }, d.x, d.y)) {
        loadSnack(d.id, f.idx);
        return;
      }
    }
  }

  // ========================
  // API PÚBLICA
  // ========================
  function init(canvasEl, callbacks) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    cb = callbacks;

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); onDown(e); });
    window.addEventListener('touchmove', (e) => { if (dragSnack) onMove(e); });
    window.addEventListener('touchend', onUp);
  }

  function tick(dt) {
    timeAcc += dt;

    slots.forEach((s, idx) => {
      s.basketY = lerp(s.basketY, s.targetY, Math.min(1, dt * 10));
      if (s.state === 'cooking') {
        s.progress = Math.min(100, s.progress + (100 / s.cookTime) * dt);
        if (s.progress >= 58 && s.progress <= 82 && !s.readyDinged) {
          s.readyDinged = true;
          AUDIO.fryReady();
        }
        if (layout && Math.random() < 0.35) {
          const f = layout.fryers[idx];
          spawnOilBubble(f.vatX, f.vatY, f.vatW, f.vatH);
        }
        if (layout && Math.random() < 0.14) {
          const f = layout.fryers[idx];
          spawnSteam(f.vatX + f.vatW / 2, f.vatY + 4);
        }
      } else if (s.state === 'drained' && layout && Math.random() < 0.08) {
        const f = layout.fryers[idx];
        spawnSteam(f.vatX + f.vatW / 2, f.vatY - 4);
      }
    });

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      if (p.type === 'splash') p.vy += 320 * dt;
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

    drawKitchenBackground(layout.w, layout.h, layout.counterY);
    drawBins(layout.bins, cb.getUnlockedSnacks());
    layout.fryers.forEach((f, idx) => drawFryer(f, slots[idx]));
    drawParticles();

    if (dragSnack && dragSnack.moved) {
      drawSnackPile(dragSnack.id, dragSnack.x, dragSnack.y, 0.9, 0);
    }
    ctx.restore();
  }

  function resetAll() {
    resetSlot(0);
    resetSlot(1);
    particles.length = 0;
  }

  function hasHotAlert() {
    return slots.some((s) => s.state === 'cooking' && s.progress >= 58);
  }

  return { init, tick, render, resetAll, hasHotAlert };
})();
