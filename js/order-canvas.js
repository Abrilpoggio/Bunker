window.BUNKER_ORDER = (() => {
  let canvas = null;
  let ctx = null;
  let cb = null;

  let customersRef = [];
  const animState = new Map(); // uid -> { walkProgress (0..1), stepPhase }
  let hitButtons = []; // { uid, x, y, w, h }
  let hoverUid = null;
  let timeAcc = 0;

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

  function drawFliplineChar(c, cx, footY, scale, mood, isBartender, stepPhase, isWalking) {
    ctx.save();
    ctx.translate(cx, footY);
    ctx.scale(scale, scale);

    const bounce = isWalking ? Math.abs(Math.sin(stepPhase * 2)) * -5 : Math.sin(timeAcc * 2.5) * 1.2;
    ctx.translate(0, bounce);

    const shirt = isBartender ? '#1e293b' : (c.shirt || '#3b82f6');
    const shirtDark = shade(shirt, -28);
    const skin = c.skin || '#f1c27d';
    const skinDark = shade(skin, -22);
    const hair = c.hair || '#292524';
    const hairDark = shade(hair, -20);

    // Zapatos grandes estilo Flipline
    const footL = isWalking ? Math.sin(stepPhase * 2) * 7 : 0;
    const footR = isWalking ? -Math.sin(stepPhase * 2) * 7 : 0;
    const drawShoe = (x, y) => {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(x, y, 13, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(x - 3, y - 2, 4.5, 2, -0.2, 0, Math.PI * 2);
      ctx.fill();
    };
    drawShoe(-14, -7 + footL);
    drawShoe(14, -7 + footR);

    // Cuerpo cápsula sin cuello
    const bodyGrad = ctx.createLinearGradient(0, -68, 0, -14);
    bodyGrad.addColorStop(0, shirt);
    bodyGrad.addColorStop(1, shirtDark);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 3;
    roundRect(-23, -68, 46, 54, 21);
    ctx.fill();
    ctx.stroke();

    if (isBartender) {
      // Delantal de barman
      ctx.fillStyle = '#b45309';
      roundRect(-19, -58, 38, 44, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      roundRect(-13, -42, 26, 10, 3);
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else {
      // Cuello camisa + detalle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-11, -66);
      ctx.lineTo(0, -52);
      ctx.lineTo(11, -66);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // Pelo trasero
    ctx.fillStyle = hairDark;
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 3;
    roundRect(-29, -124, 58, 56, 27);
    ctx.fill();
    ctx.stroke();

    // Orejas
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(-27, -89, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(27, -89, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Cabeza ovalada grande
    ctx.fillStyle = skin;
    roundRect(-25, -118, 50, 54, 23);
    ctx.fill();
    ctx.stroke();

    // Rubor mejillas
    ctx.fillStyle = 'rgba(251, 113, 133, 0.42)';
    ctx.beginPath(); ctx.ellipse(-16, -82, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(16, -82, 5, 3, 0, 0, Math.PI * 2); ctx.fill();

    // Flequillo / pelo frontal
    ctx.fillStyle = hair;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-25, -100);
    ctx.quadraticCurveTo(-15, -123, 2, -115);
    ctx.quadraticCurveTo(16, -123, 25, -100);
    ctx.quadraticCurveTo(12, -111, 0, -108);
    ctx.quadraticCurveTo(-13, -111, -25, -100);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ojos ovalados verticales estilo Flipline
    const drawEye = (ex) => {
      ctx.fillStyle = '#1a1412';
      ctx.beginPath();
      ctx.ellipse(ex, -90, 3.4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.8, -93.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    };
    drawEye(-11);
    drawEye(11);

    // Cejas y boca según mood
    ctx.strokeStyle = '#1a1412';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.6;
    if (mood === 'angry') {
      ctx.beginPath(); ctx.moveTo(-19, -103); ctx.lineTo(-7, -97); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(19, -103); ctx.lineTo(7, -97); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -73); ctx.quadraticCurveTo(0, -80, 8, -73); ctx.stroke();
    } else if (mood === 'happy') {
      ctx.beginPath(); ctx.moveTo(-18, -102); ctx.quadraticCurveTo(-12, -107, -6, -102); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -102); ctx.quadraticCurveTo(12, -107, 18, -102); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-10, -78); ctx.quadraticCurveTo(0, -64, 10, -78); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (mood === 'talking') {
      ctx.beginPath(); ctx.moveTo(-18, -100); ctx.quadraticCurveTo(-12, -103, -6, -100); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -100); ctx.quadraticCurveTo(12, -103, 18, -100); ctx.stroke();
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath(); ctx.ellipse(0, -75, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-18, -100); ctx.quadraticCurveTo(-12, -103, -6, -100); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -100); ctx.quadraticCurveTo(12, -103, 18, -100); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, -75); ctx.quadraticCurveTo(0, -71, 8, -76); ctx.stroke();
    }

    // Nariz botón
    ctx.strokeStyle = skinDark;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-1, -87);
    ctx.quadraticCurveTo(5, -83, -1, -80);
    ctx.stroke();

    // Accesorios
    ctx.strokeStyle = '#1a1412';
    if (isBartender) {
      ctx.fillStyle = '#1a1412';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-25, -112); ctx.quadraticCurveTo(0, -133, 25, -112); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      roundRect(-24, -114, 54, 6, 3); ctx.fill(); ctx.stroke();
    } else if (c.hat === 'cap') {
      ctx.fillStyle = '#ef4444';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(-26, -111); ctx.quadraticCurveTo(0, -134, 26, -111); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b91c1c';
      roundRect(-4, -114, 40, 6, 3); ctx.fill(); ctx.stroke();
    } else if (c.hat === 'beanie') {
      ctx.fillStyle = '#fef3c7';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -131, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.moveTo(-26, -110); ctx.quadraticCurveTo(0, -134, 26, -110); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d97706';
      roundRect(-28, -115, 56, 8, 4); ctx.fill(); ctx.stroke();
    } else if (c.hat === 'glasses') {
      ctx.fillStyle = 'rgba(56,189,248,0.28)';
      ctx.lineWidth = 2.5;
      roundRect(-21, -97, 17, 14, 4); ctx.fill(); ctx.stroke();
      roundRect(4, -97, 17, 14, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, -90); ctx.lineTo(4, -90); ctx.stroke();
    }

    // Manos flotantes estilo Rayman/Flipline
    const handBob = Math.sin(timeAcc * 3.5) * 2.5;
    const handY = mood === 'happy' ? -66 : -38 + handBob;
    const drawHand = (hx) => {
      ctx.fillStyle = skin;
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(hx, handY, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    drawHand(-33);
    drawHand(33);

    ctx.restore();
  }

  function drawSceneBackdrop(w, h, counterY) {
    // Pared superior cálida con paneles estilo Papa's
    const wallH = counterY * 0.68;
    const wallGrad = ctx.createLinearGradient(0, 0, 0, wallH);
    wallGrad.addColorStop(0, '#fef3c7');
    wallGrad.addColorStop(1, '#fde68a');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, wallH);

    // Papel tapiz sutil
    ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
    for (let x = 0; x < w; x += 34) {
      ctx.fillRect(x, 0, 17, wallH);
    }

    // Franja de azulejos amarillos/naranjas
    const tileY = wallH;
    const tileH = 26;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, tileY, w, tileH);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += 26) {
      ctx.strokeRect(x, tileY, 26, tileH);
    }

    // Zócalo inferior oscuro (piso / muro bajo)
    ctx.fillStyle = '#312e4a';
    ctx.fillRect(0, tileY + tileH, w, counterY - (tileY + tileH));

    // Pósters estilo Papa's en la pared
    const drawPoster = (px, py, title, bg, emoji) => {
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.6;
      roundRect(px, py, 74, 54, 4);
      ctx.fill();
      ctx.stroke();
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(emoji, px + 37, py + 28);
      ctx.fillStyle = '#1a1412';
      ctx.font = '900 9px sans-serif';
      ctx.fillText(title, px + 37, py + 46);
    };
    if (w > 460) {
      drawPoster(28, 22, 'COLD BEER', '#fbbf24', '🍺');
      drawPoster(120, 22, 'CRISPY!', '#fb7185', '🍟');
    }

    // Letrero NEÓN central
    const neonW = 148;
    const neonX = (w - neonW) / 2;
    ctx.fillStyle = '#1e1b2e';
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 3;
    roundRect(neonX, 16, neonW, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fdf2f8';
    ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ BUNKER BAR ★', w / 2, 38);

    // Rockola luminosa a la derecha
    const jx = w - 152;
    const jy = counterY - 122;
    if (w > 440) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(jx + 28, jy + 28, 28, Math.PI, 0);
      ctx.lineTo(jx + 56, jy + 122);
      ctx.lineTo(jx, jy + 122);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Arco neón
      const pulse = 0.6 + 0.4 * Math.sin(timeAcc * 4);
      ctx.strokeStyle = `rgba(34, 211, 238, ${pulse})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(jx + 28, jy + 28, 21, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#f472b6';
      roundRect(jx + 12, jy + 46, 32, 26, 4);
      ctx.fill();
    }

    // Puerta de entrada a la derecha
    const dx = w - 82;
    const dy = counterY - 158;
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 3;
    roundRect(dx, dy, 68, 158, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    roundRect(dx + 12, dy + 14, 44, 64, 4);
    ctx.fill();
    ctx.stroke();
    // Cartel OPEN verde
    ctx.fillStyle = '#22c55e';
    roundRect(dx + 14, dy + 46, 40, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#052e16';
    ctx.font = '900 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OPEN', dx + 34, dy + 58);
  }

  function drawCounter(w, h, counterY) {
    // Mostrador de madera barnizada
    const woodGrad = ctx.createLinearGradient(0, counterY, 0, h);
    woodGrad.addColorStop(0, '#b46937');
    woodGrad.addColorStop(0.2, '#8b4e24');
    woodGrad.addColorStop(1, '#5c3114');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, counterY, w, h - counterY);

    ctx.fillStyle = '#1a1412';
    ctx.fillRect(0, counterY, w, 4);

    // Borde superior brillante
    ctx.fillStyle = 'rgba(255, 243, 214, 0.25)';
    ctx.fillRect(0, counterY + 4, w, 5);

    // Caja registradora a la izquierda
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.6;
    roundRect(16, counterY - 26, 56, 30, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#10b981';
    roundRect(24, counterY - 21, 32, 12, 2);
    ctx.fill();

    // Tapete central
    ctx.fillStyle = '#18181b';
    roundRect(w / 2 - 58, counterY + 12, 116, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUNKER BAR', w / 2, counterY + 27);
  }

  function drawSpeechAndButton(entry, cx, topY) {
    if (entry.speech) {
      const bw = 166;
      const bh = 30;
      const bx = cx - bw / 2;
      const by = topY - 40;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1a1412';
      ctx.lineWidth = 2.6;
      roundRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1a1412';
      ctx.font = '800 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(entry.speech, cx, by + bh / 2);
      return;
    }

    if (entry.takingOrder) return;

    // Botón verde estilo Papa's "TAKE ORDER" / "PEDIR"
    const bob = Math.sin(timeAcc * 4) * 3;
    const bw = 88;
    const bh = 28;
    const bx = cx - bw / 2;
    const by = topY - 38 + bob;
    const isHover = hoverUid === entry.uid;

    ctx.fillStyle = isHover ? '#4ade80' : '#22c55e';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2.8;
    roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#052e16';
    ctx.font = '900 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💬 PEDIR', cx, by + bh / 2 + 1);

    hitButtons.push({ uid: entry.uid, x: bx, y: by, w: bw, h: bh });
  }

  function drawPatienceBar(entry, cx, y) {
    const bw = 64;
    const bh = 7;
    const bx = cx - bw / 2;
    const pct = Math.max(0, entry.patience / entry.maxPatience);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2;
    roundRect(bx, y, bw, bh, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pct > 0.55 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
    if (pct > 0) {
      roundRect(bx + 1, y + 1, (bw - 2) * pct, bh - 2, 3);
      ctx.fill();
    }
  }

  // ========================
  // API PÚBLICA
  // ========================
  function init(canvasEl, callbacks) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    cb = callbacks;

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      hoverUid = null;
      for (const b of hitButtons) {
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          hoverUid = b.uid;
          break;
        }
      }
      canvas.style.cursor = hoverUid ? 'pointer' : 'default';
    });

    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      for (const b of hitButtons) {
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          cb.onTakeOrder(b.uid);
          return;
        }
      }
    });
  }

  function syncCustomers(waitingCustomers) {
    customersRef = waitingCustomers || [];
    const alive = new Set(customersRef.map((c) => c.uid));
    for (const key of animState.keys()) {
      if (!alive.has(key)) animState.delete(key);
    }
    customersRef.forEach((c) => {
      if (!animState.has(c.uid)) {
        animState.set(c.uid, { walkProgress: 1, stepPhase: 0 });
      }
    });
  }

  function tick(dt) {
    timeAcc += dt;
    animState.forEach((st) => {
      if (st.walkProgress > 0) {
        st.walkProgress = Math.max(0, st.walkProgress - dt * 1.15);
        st.stepPhase += dt * 7;
      }
    });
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
    hitButtons = [];

    const w = rect.width;
    const h = rect.height;
    const counterY = Math.round(h * 0.78);
    const scale = Math.min(1.05, Math.max(0.75, h / 380));

    drawSceneBackdrop(w, h, counterY);

    // Bartender detrás del mostrador (izquierda)
    drawFliplineChar(
      { id: 'bartender', skin: '#f1c27d', hair: '#292524', shirt: '#1e293b', hat: 'none' },
      78, counterY + 14, scale, 'neutral', true, 0, false
    );

    // Clientes entrando desde la puerta y esperando en fila
    const doorX = w - 48;
    customersRef.forEach((entry, i) => {
      const st = animState.get(entry.uid) || { walkProgress: 0, stepPhase: 0 };
      const targetX = Math.min(w - 110, 200 + i * 116);
      const cx = targetX + (doorX - targetX) * st.walkProgress;
      const isWalking = st.walkProgress > 0.02;
      const pct = entry.patience / entry.maxPatience;
      const mood = entry.takingOrder ? 'talking' : (pct < 0.3 ? 'angry' : 'neutral');

      drawFliplineChar(entry.customer, cx, counterY + 14, scale, mood, false, st.stepPhase, isWalking);
      drawPatienceBar(entry, cx, counterY + 20);
      if (!isWalking) {
        drawSpeechAndButton(entry, cx, counterY - 125 * scale);
      }
    });

    // Mostrador por delante (tapa piernas abajo como en Papa's)
    drawCounter(w, h, counterY);

    // Etiqueta BARTENDER
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#1a1412';
    ctx.lineWidth = 2;
    roundRect(38, counterY + 12, 80, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BARTENDER', 78, counterY + 24);

    ctx.restore();
  }

  return { init, syncCustomers, tick, render };
})();
