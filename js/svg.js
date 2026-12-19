window.BUNKER_SVG = (() => {
  const { liquids, sauces, glasses, garnishes } = window.BUNKER_DATA;

  function liquidObj(id) {
    return liquids.find((l) => l.id === id) || { id, name: id, color: '#ffffff' };
  }

  function shadeHex(hex, amt) {
    if (!hex || hex[0] !== '#' || hex.length !== 7) return hex;
    const num = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
    const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  function renderFliplineCharacter(c, mood = 'neutral', isBartender = false, mini = false) {
    const uid = 'flp_' + (c.id || 'bar') + '_' + Math.random().toString(36).slice(2, 6);
    const shirtColor = isBartender ? '#1e293b' : (c.shirt || '#3b82f6');
    const shirtDark = shadeHex(shirtColor, -28);
    const skinDark = shadeHex(c.skin || '#f1c27d', -22);
    const hairColor = c.hair || '#292524';
    const hairDark = shadeHex(hairColor, -20);

    // Signature Flipline eyes: vertical black pill-ovals with white top catchlight
    const eyeShiftY = mood === 'inspecting' ? 4 : 0;
    const eyeShiftX = mood === 'inspecting' ? 1 : 0;

    let brows = `
      <path d="M40 42 Q47 39 52 42" stroke="#1a1412" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M68 42 Q73 39 80 42" stroke="#1a1412" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    `;
    let mouth = '<path d="M54 67 Q62 71 69 66" stroke="#1a1412" stroke-width="2.8" fill="none" stroke-linecap="round"/>';

    if (mood === 'talking') {
      mouth = `
        <ellipse cx="61" cy="67" rx="6.5" ry="5" fill="#7f1d1d" stroke="#1a1412" stroke-width="2.5"/>
        <path d="M57 69 Q61 66 65 69" fill="#fb7185"/>
      `;
    } else if (mood === 'inspecting') {
      brows = `
        <path d="M40 44 Q46 43 52 44" stroke="#1a1412" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M68 44 Q74 43 80 44" stroke="#1a1412" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      `;
      mouth = '<path d="M56 68 L65 67" stroke="#1a1412" stroke-width="2.6" stroke-linecap="round"/>';
    } else if (mood === 'happy') {
      brows = `
        <path d="M40 40 Q47 35 53 40" stroke="#1a1412" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <path d="M67 40 Q73 35 80 40" stroke="#1a1412" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      `;
      mouth = '<path d="M50 64 Q60 79 71 64 Z" fill="#ffffff" stroke="#1a1412" stroke-width="2.6" stroke-linejoin="round"/>';
    } else if (mood === 'angry') {
      brows = `
        <line x1="40" y1="39" x2="53" y2="46" stroke="#1a1412" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="80" y1="39" x2="67" y2="46" stroke="#1a1412" stroke-width="3.2" stroke-linecap="round"/>
      `;
      mouth = '<path d="M52 70 Q60 63 69 70" stroke="#1a1412" stroke-width="2.8" fill="none" stroke-linecap="round"/>';
    }

    // Floating Rayman/Flipline hands
    const handsY = mood === 'happy' ? 76 : 104;
    const hands = `
      <g class="flipline-hand-left">
        <circle cx="23" cy="${handsY}" r="9" fill="${c.skin}" stroke="#1a1412" stroke-width="2.8"/>
        <circle cx="29" cy="${handsY - 4}" r="3.8" fill="${c.skin}" stroke="#1a1412" stroke-width="2.2"/>
      </g>
      <g class="flipline-hand-right">
        <circle cx="97" cy="${handsY}" r="9" fill="${c.skin}" stroke="#1a1412" stroke-width="2.8"/>
        <circle cx="91" cy="${handsY - 4}" r="3.8" fill="${c.skin}" stroke="#1a1412" stroke-width="2.2"/>
      </g>
    `;

    // Accessories
    let accessory = '';
    if (isBartender) {
      accessory = `
        <path d="M34 30 Q60 9 86 30 Z" fill="#1a1412" stroke="#1a1412" stroke-width="2.8"/>
        <path d="M35 28 L87 28 L93 33 L35 33 Z" fill="#f59e0b" stroke="#1a1412" stroke-width="2.4" stroke-linejoin="round"/>
      `;
    } else if (c.hat === 'cap') {
      accessory = `
        <path d="M32 32 Q60 8 88 32 Z" fill="#ef4444" stroke="#1a1412" stroke-width="3" stroke-linejoin="round"/>
        <path d="M54 28 L98 31 Q101 36 89 37 L54 35 Z" fill="#b91c1c" stroke="#1a1412" stroke-width="2.8" stroke-linejoin="round"/>
      `;
    } else if (c.hat === 'beanie') {
      accessory = `
        <circle cx="60" cy="11" r="6.5" fill="#fef3c7" stroke="#1a1412" stroke-width="2.6"/>
        <path d="M33 33 Q60 8 87 33 Z" fill="#f59e0b" stroke="#1a1412" stroke-width="3" stroke-linejoin="round"/>
        <rect x="30" y="27" width="60" height="9" rx="4.5" fill="#d97706" stroke="#1a1412" stroke-width="2.8"/>
      `;
    } else if (c.hat === 'glasses') {
      accessory = `
        <rect x="38" y="45" width="18" height="15" rx="5" fill="rgba(56,189,248,0.22)" stroke="#1a1412" stroke-width="2.8"/>
        <rect x="64" y="45" width="18" height="15" rx="5" fill="rgba(56,189,248,0.22)" stroke="#1a1412" stroke-width="2.8"/>
        <line x1="56" y1="52" x2="64" y2="52" stroke="#1a1412" stroke-width="2.8"/>
      `;
    }

    const torsoDetail = isBartender
      ? `
        <path d="M40 82 L80 82 L82 126 L38 126 Z" fill="#b45309" stroke="#1a1412" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M47 82 L55 92 L65 92 L73 82" fill="none" stroke="#fef3c7" stroke-width="2.2"/>
        <rect x="46" y="102" width="28" height="10" rx="3" fill="#fef3c7" stroke="#1a1412" stroke-width="1.8"/>
      `
      : `
        <path d="M48 80 L60 95 L72 80" fill="#ffffff" stroke="#1a1412" stroke-width="2.4" stroke-linejoin="round"/>
        <line x1="60" y1="95" x2="60" y2="124" stroke="#1a1412" stroke-width="2.2"/>
      `;

    const w = mini ? 34 : 108;
    const h = mini ? 34 : 132;
    const vb = mini ? '22 10 76 74' : '0 0 120 144';

    return `
      <svg width="${w}" height="${h}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${uid}_body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${shirtColor}"/>
            <stop offset="100%" stop-color="${shirtDark}"/>
          </linearGradient>
        </defs>
        ${mini ? '' : `
          <!-- Giant Flipline Shoes -->
          <ellipse cx="45" cy="133" rx="14" ry="8" fill="#1e293b" stroke="#1a1412" stroke-width="2.8"/>
          <ellipse cx="42" cy="131" rx="5" ry="2.5" fill="#94a3b8"/>
          <ellipse cx="75" cy="133" rx="14" ry="8" fill="#1e293b" stroke="#1a1412" stroke-width="2.8"/>
          <ellipse cx="72" cy="131" rx="5" ry="2.5" fill="#94a3b8"/>
          <!-- Capsule/Bean Torso (no neck) -->
          <rect x="36" y="75" width="48" height="54" rx="22" fill="url(#${uid}_body)" stroke="#1a1412" stroke-width="3.2"/>
          ${torsoDetail}
        `}
        <!-- Hair Back -->
        <rect x="30" y="18" width="60" height="58" rx="28" fill="${hairDark}" stroke="#1a1412" stroke-width="3"/>
        <!-- Ears -->
        <circle cx="32" cy="54" r="6.5" fill="${c.skin}" stroke="#1a1412" stroke-width="2.8"/>
        <circle cx="88" cy="54" r="6.5" fill="${c.skin}" stroke="#1a1412" stroke-width="2.8"/>
        <!-- Oversized Flipline Oval Head overlapping torso -->
        <rect x="34" y="24" width="52" height="56" rx="24" fill="${c.skin}" stroke="#1a1412" stroke-width="3.2"/>
        <!-- Cheek Blush -->
        <ellipse cx="43" cy="61" rx="5" ry="3" fill="#fb7185" opacity="0.45"/>
        <ellipse cx="77" cy="61" rx="5" ry="3" fill="#fb7185" opacity="0.45"/>
        <!-- Hair Bangs -->
        <path d="M34 42 Q44 19 61 27 Q76 19 86 42 Q72 30 60 33 Q47 30 34 42 Z" fill="${hairColor}" stroke="#1a1412" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- Signature Flipline Vertical Oval Eyes -->
        <ellipse cx="${48 + eyeShiftX}" cy="${53 + eyeShiftY}" rx="3.5" ry="7.2" fill="#1a1412"/>
        <ellipse cx="${72 + eyeShiftX}" cy="${53 + eyeShiftY}" rx="3.5" ry="7.2" fill="#1a1412"/>
        <circle cx="${47 + eyeShiftX}" cy="${49 + eyeShiftY}" r="1.6" fill="#ffffff"/>
        <circle cx="${71 + eyeShiftX}" cy="${49 + eyeShiftY}" r="1.6" fill="#ffffff"/>
        ${brows}
        <!-- Button Nose -->
        <path d="M58 55 Q64 59 58 62" fill="none" stroke="${skinDark}" stroke-width="2.6" stroke-linecap="round"/>
        ${mouth}
        ${accessory}
        ${mini ? '' : hands}
      </svg>
    `;
  }

  function renderOpticDispenser(liquid, isPouring = false) {
    const dark = shadeHex(liquid.color, -35);
    const light = shadeHex(liquid.color, 35);
    const tag = liquid.name.slice(0, 4).toUpperCase();
    return `
      <svg width="40" height="60" viewBox="0 0 44 68" xmlns="http://www.w3.org/2000/svg">
        <!-- Chrome top bracket -->
        <rect x="6" y="2" width="32" height="6" rx="3" fill="#cbd5e1" stroke="#1a1412" stroke-width="2.2"/>
        <!-- Upside-down bottle body -->
        <path d="M12 8 L32 8 Q35 8 35 12 L35 33 Q35 42 26 45 L26 52 L18 52 L18 45 Q9 42 9 33 L9 12 Q9 8 12 8 Z" fill="${liquid.color}" stroke="#1a1412" stroke-width="2.5" stroke-linejoin="round"/>
        <!-- Shading & highlight -->
        <path d="M29 10 L33 10 L33 34 Q33 40 27 42 Z" fill="${dark}" opacity="0.38"/>
        <rect x="12" y="12" width="3" height="24" rx="1.5" fill="${light}" opacity="0.72"/>
        <!-- Label -->
        <rect x="11" y="17" width="22" height="14" rx="2.5" fill="#fffbeb" stroke="#1a1412" stroke-width="1.8"/>
        <text x="22" y="27" font-size="6.5" font-weight="900" fill="#1a1412" text-anchor="middle" font-family="sans-serif">${tag}</text>
        <!-- Optic nozzle -->
        <rect x="17" y="51" width="10" height="7" rx="2" fill="#e2e8f0" stroke="#1a1412" stroke-width="2"/>
        <path d="M20 58 L24 58 L23 64 L21 64 Z" fill="#64748b" stroke="#1a1412" stroke-width="1.6"/>
        ${isPouring ? `<rect x="20.5" y="64" width="3" height="8" fill="${liquid.color}"/>` : ''}
      </svg>
    `;
  }

  function renderCircularClock(progress, state = 'idle') {
    const p = Math.max(0, Math.min(100, progress));
    // Map 0..100 to -135..+135 deg
    const angle = -135 + (p / 100) * 270;
    const statusColor = state === 'ready' ? '#10b981' : state === 'burnt' ? '#ef4444' : '#38bdf8';

    return `
      <svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <!-- Outer bezel -->
        <circle cx="32" cy="32" r="29" fill="#1e293b" stroke="#1a1412" stroke-width="3"/>
        <circle cx="32" cy="32" r="24" fill="#0f172a"/>
        <!-- Zone arcs: 0-58% blue, 58-82% green, 82-100% red -->
        <circle cx="32" cy="32" r="20" fill="none" stroke="#38bdf8" stroke-width="5"
          stroke-dasharray="58 100" stroke-dashoffset="-12" pathLength="133" transform="rotate(135 32 32)" opacity="0.6"/>
        <circle cx="32" cy="32" r="20" fill="none" stroke="#22c55e" stroke-width="6"
          stroke-dasharray="24 110" stroke-dashoffset="-58" pathLength="133" transform="rotate(135 32 32)"/>
        <circle cx="32" cy="32" r="20" fill="none" stroke="#ef4444" stroke-width="5"
          stroke-dasharray="18 116" stroke-dashoffset="-82" pathLength="133" transform="rotate(135 32 32)"/>
        <!-- Gold star at 70% -->
        <text x="48" y="21" font-size="10" text-anchor="middle" fill="#facc15">★</text>
        <!-- Rotating Needle -->
        <g transform="rotate(${angle} 32 32)">
          <polygon points="30,34 34,34 32,12" fill="${statusColor}" stroke="#1a1412" stroke-width="1.2"/>
        </g>
        <circle cx="32" cy="32" r="4.5" fill="#f8fafc" stroke="#1a1412" stroke-width="2"/>
      </svg>
    `;
  }

  function renderSqueezeBottle(sauce) {
    const bodyColor = sauce.id === 'none' ? '#475569' : sauce.color;
    const isLight = sauce.id === 'alioli';
    return `
      <svg width="32" height="48" viewBox="0 0 36 54" xmlns="http://www.w3.org/2000/svg">
        <!-- Cap/Nozzle pointing down -->
        <rect x="8" y="4" width="20" height="6" rx="2" fill="#e2e8f0" stroke="#1a1412" stroke-width="2"/>
        <rect x="9" y="10" width="18" height="25" rx="5" fill="${bodyColor}" stroke="#1a1412" stroke-width="2.4"/>
        <rect x="12" y="16" width="12" height="10" rx="2" fill="#ffffff" opacity="${isLight ? '0.8' : '0.9'}" stroke="#1a1412" stroke-width="1.4"/>
        <path d="M12 35 L24 35 L20 44 L16 44 Z" fill="${bodyColor}" stroke="#1a1412" stroke-width="2.2"/>
        <path d="M17 44 L19 44 L18 51 Z" fill="#fef3c7" stroke="#1a1412" stroke-width="1.5"/>
      </svg>
    `;
  }

  function renderGlassIcon(glassId) {
    if (glassId === 'highball') {
      return `<svg width="26" height="34" viewBox="0 0 36 44"><path d="M8 6 L28 6 L25 39 L11 39 Z" fill="#bae6fd" opacity="0.65" stroke="#1a1412" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
    }
    if (glassId === 'oldfashioned') {
      return `<svg width="26" height="34" viewBox="0 0 36 44"><path d="M6 16 L30 16 L27 39 L9 39 Z" fill="#bae6fd" opacity="0.65" stroke="#1a1412" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
    }
    if (glassId === 'pinta') {
      return `<svg width="26" height="34" viewBox="0 0 36 44"><path d="M26 15 Q33 15 33 24 Q33 32 25 32" fill="none" stroke="#1a1412" stroke-width="3"/><path d="M7 8 L26 8 L24 39 L9 39 Z" fill="#fde68a" opacity="0.75" stroke="#1a1412" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
    }
    return `<svg width="26" height="34" viewBox="0 0 36 44"><line x1="18" y1="24" x2="18" y2="38" stroke="#1a1412" stroke-width="2.8"/><ellipse cx="18" cy="39" rx="9" ry="2.5" fill="#cbd5e1" stroke="#1a1412" stroke-width="2"/><path d="M5 9 L31 9 L18 25 Z" fill="#bae6fd" opacity="0.65" stroke="#1a1412" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
  }

  function renderDrink(drink) {
    if (!drink || !drink.glass) {
      return '<div style="color:#94a3b8;font-size:0.8rem;font-weight:800;">Elige vaso ⬅</div>';
    }

    const uid = 'clip_' + Math.random().toString(36).slice(2, 8);
    let glassPath = '';
    let topY = 28;
    let bottomY = 148;
    let rimRx = 28;

    if (drink.glass === 'highball') {
      glassPath = 'M42 26 L98 26 L92 148 L48 148 Z';
      topY = 26; bottomY = 148; rimRx = 28;
    } else if (drink.glass === 'oldfashioned') {
      glassPath = 'M35 58 L105 58 L97 146 L43 146 Z';
      topY = 58; bottomY = 146; rimRx = 35;
    } else if (drink.glass === 'pinta') {
      glassPath = 'M38 28 L102 28 L94 148 L46 148 Z';
      topY = 28; bottomY = 148; rimRx = 32;
    } else if (drink.glass === 'cocktail') {
      glassPath = 'M24 36 L116 36 L70 100 Z';
      topY = 36; bottomY = 100; rimRx = 46;
    }

    const usableH = bottomY - topY - 6;
    let currentY = bottomY;
    let liquidRects = '';
    let hasBeer = false;

    drink.layers.forEach((layer) => {
      const liq = liquidObj(layer.id);
      if (layer.id === 'cerveza') hasBeer = true;
      const h = Math.max(3, (layer.amount / 100) * usableH);
      currentY -= h;
      const lighter = shadeHex(liq.color, 25);
      liquidRects += `
        <rect x="18" y="${currentY}" width="104" height="${h + 1}" fill="${liq.color}"/>
        <ellipse cx="70" cy="${currentY}" rx="42" ry="4" fill="${lighter}" opacity="0.55"/>
      `;
    });

    let foamMarkup = '';
    if (hasBeer && drink.layers.length > 0) {
      foamMarkup = `
        <g>
          <circle cx="52" cy="${currentY}" r="10" fill="#fffbeb"/>
          <circle cx="65" cy="${currentY - 3}" r="12" fill="#ffffff"/>
          <circle cx="80" cy="${currentY - 1}" r="11" fill="#fffbeb"/>
          <circle cx="91" cy="${currentY + 2}" r="8" fill="#ffffff"/>
        </g>
      `;
    }

    let iceMarkup = '';
    if (drink.ice) {
      const iceBase = Math.max(topY + 14, currentY + 4);
      iceMarkup = `
        <g transform="rotate(-14 58 ${iceBase + 8})">
          <rect x="49" y="${iceBase}" width="18" height="18" rx="4" fill="rgba(224,242,254,0.78)" stroke="#1a1412" stroke-width="1.8"/>
          <line x1="52" y1="${iceBase + 4}" x2="62" y2="${iceBase + 4}" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
        </g>
        <g transform="rotate(16 78 ${iceBase + 13})">
          <rect x="69" y="${iceBase + 4}" width="17" height="17" rx="4" fill="rgba(186,230,253,0.75)" stroke="#1a1412" stroke-width="1.8"/>
          <line x1="72" y1="${iceBase + 8}" x2="81" y2="${iceBase + 8}" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
        </g>
      `;
    }

    let stem = '';
    if (drink.glass === 'cocktail') {
      stem = `
        <line x1="70" y1="100" x2="70" y2="145" stroke="#1a1412" stroke-width="8" stroke-linecap="round"/>
        <line x1="70" y1="100" x2="70" y2="145" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="70" cy="147" rx="26" ry="5" fill="#cbd5e1" stroke="#1a1412" stroke-width="2.5"/>
      `;
    }

    const handle = drink.glass === 'pinta'
      ? `
        <path d="M101 52 Q124 52 124 86 Q124 120 96 120" fill="none" stroke="#1a1412" stroke-width="12" stroke-linecap="round"/>
        <path d="M101 52 Q124 52 124 86 Q124 120 96 120" fill="none" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round"/>
      `
      : '';

    let garnishMarkup = '';
    const rimX = drink.glass === 'cocktail' ? 108 : 96;
    if (drink.garnish === 'limon') {
      garnishMarkup = `
        <g transform="translate(${rimX}, ${topY})">
          <circle cx="0" cy="0" r="14" fill="#65a30d" stroke="#1a1412" stroke-width="2.5"/>
          <circle cx="0" cy="0" r="10.5" fill="#bef264"/>
          <line x1="-8" y1="0" x2="8" y2="0" stroke="#f7fee7" stroke-width="1.6"/>
          <line x1="0" y1="-8" x2="0" y2="8" stroke="#f7fee7" stroke-width="1.6"/>
        </g>
      `;
    } else if (drink.garnish === 'cereza') {
      garnishMarkup = `
        <path d="M${rimX - 10} ${topY + 4} Q${rimX - 4} ${topY - 16} ${rimX + 8} ${topY - 20}" stroke="#16a34a" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="${rimX - 10}" cy="${topY + 6}" r="9" fill="#e11d48" stroke="#1a1412" stroke-width="2.4"/>
        <circle cx="${rimX - 13}" cy="${topY + 3}" r="2.5" fill="#fda4af"/>
      `;
    } else if (drink.garnish === 'menta') {
      garnishMarkup = `
        <g transform="translate(${rimX - 12}, ${topY})">
          <ellipse cx="0" cy="0" rx="11" ry="6" fill="#22c55e" stroke="#1a1412" stroke-width="2.2" transform="rotate(-30)"/>
          <ellipse cx="10" cy="-4" rx="10" ry="5.5" fill="#16a34a" stroke="#1a1412" stroke-width="2.2" transform="rotate(22 10 -4)"/>
        </g>
      `;
    } else if (drink.garnish === 'sombrilla') {
      garnishMarkup = `
        <line x1="${rimX - 14}" y1="${topY + 22}" x2="${rimX + 6}" y2="${topY - 18}" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
        <path d="M${rimX - 10} ${topY - 16} Q${rimX + 10} ${topY - 30} ${rimX + 24} ${topY - 4} Z" fill="#ec4899" stroke="#1a1412" stroke-width="2.4" stroke-linejoin="round"/>
      `;
    }

    return `
      <svg width="136" height="154" viewBox="0 0 142 164" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="${uid}">
            <path d="${glassPath}" />
          </clipPath>
        </defs>
        ${handle}
        ${stem}
        <g clip-path="url(#${uid})">
          <rect x="18" y="18" width="106" height="142" fill="rgba(224,242,254,0.18)"/>
          ${liquidRects}
          ${foamMarkup}
          ${iceMarkup}
          <path d="M46 32 L52 32 L49 142 L45 142 Z" fill="rgba(255,255,255,0.28)"/>
        </g>
        <ellipse cx="70" cy="${topY}" rx="${rimRx}" ry="4.5" fill="rgba(255,255,255,0.12)" stroke="#1a1412" stroke-width="2.6"/>
        <path d="${glassPath}" fill="none" stroke="#1a1412" stroke-width="3.4" stroke-linejoin="round"/>
        ${garnishMarkup}
      </svg>
    `;
  }

  function renderSnack(snackId, cookState = 'perfect', sauceId = 'none') {
    const palette = {
      raw: { main: '#fef08a', shade: '#eab308', hi: '#fef9c3' },
      perfect: { main: '#f59e0b', shade: '#b45309', hi: '#fde047' },
      burnt: { main: '#572814', shade: '#291107', hi: '#78350f' }
    };
    const p = palette[cookState] || palette.perfect;
    const sauceObj = sauces.find((s) => s.id === sauceId);
    const sauceColor = sauceObj ? sauceObj.color : 'transparent';

    let foodShape = '';
    if (snackId === 'papas') {
      foodShape = `
        <g stroke="#1a1412" stroke-width="2.2" stroke-linejoin="round">
          <rect x="38" y="42" width="11" height="44" rx="3" fill="${p.main}" transform="rotate(-14 43 64)"/>
          <rect x="52" y="34" width="11" height="48" rx="3" fill="${p.hi}" transform="rotate(-3 57 58)"/>
          <rect x="67" y="36" width="11" height="46" rx="3" fill="${p.main}" transform="rotate(6 72 59)"/>
          <rect x="81" y="43" width="11" height="42" rx="3" fill="${p.shade}" transform="rotate(16 86 64)"/>
          <path d="M41 64 L95 64 L88 94 L48 94 Z" fill="#dc2626"/>
          <path d="M56 72 L80 72 L77 88 L59 88 Z" fill="#fef3c7" stroke="none"/>
        </g>
      `;
    } else if (snackId === 'aros') {
      foodShape = `
        <g stroke="#1a1412" stroke-width="2.2">
          <circle cx="52" cy="74" r="16" fill="none" stroke="#1a1412" stroke-width="13"/>
          <circle cx="52" cy="74" r="16" fill="none" stroke="${p.main}" stroke-width="8.5"/>
          <circle cx="82" cy="72" r="15" fill="none" stroke="#1a1412" stroke-width="13"/>
          <circle cx="82" cy="72" r="15" fill="none" stroke="${p.shade}" stroke-width="8.5"/>
          <circle cx="67" cy="56" r="15" fill="none" stroke="#1a1412" stroke-width="13"/>
          <circle cx="67" cy="56" r="15" fill="none" stroke="${p.hi}" stroke-width="8.5"/>
        </g>
      `;
    } else if (snackId === 'alitas') {
      foodShape = `
        <g stroke="#1a1412" stroke-width="2.4" stroke-linejoin="round">
          <rect x="28" y="68" width="14" height="6" rx="3" fill="#fef3c7" transform="rotate(-18 35 71)"/>
          <ellipse cx="55" cy="74" rx="19" ry="12" fill="${p.main}" transform="rotate(-18 55 74)"/>
          <rect x="92" y="70" width="14" height="6" rx="3" fill="#fef3c7" transform="rotate(18 99 73)"/>
          <ellipse cx="81" cy="74" rx="18" ry="12" fill="${p.shade}" transform="rotate(18 81 74)"/>
          <ellipse cx="68" cy="58" rx="17" ry="11" fill="${p.hi}"/>
        </g>
      `;
    } else if (snackId === 'tequenos') {
      foodShape = `
        <g stroke="#1a1412" stroke-width="2.3">
          <rect x="36" y="64" width="58" height="13" rx="6" fill="${p.shade}" transform="rotate(-8 65 70)"/>
          <rect x="40" y="75" width="58" height="13" rx="6" fill="${p.main}" transform="rotate(5 69 81)"/>
          <rect x="38" y="51" width="54" height="13" rx="6" fill="${p.hi}" transform="rotate(2 65 57)"/>
        </g>
      `;
    } else {
      foodShape = `
        <g stroke="#1a1412" stroke-width="2.3" stroke-linejoin="round">
          <polygon points="32,88 52,54 72,88" fill="${p.shade}"/>
          <polygon points="64,88 84,52 104,88" fill="${p.main}"/>
          <polygon points="46,84 68,46 88,84" fill="${p.hi}"/>
        </g>
      `;
    }

    const sauceDrizzle = sauceId !== 'none'
      ? `
        <path d="M40 68 Q54 55 68 70 T96 66" stroke="#1a1412" stroke-width="9" fill="none" stroke-linecap="round"/>
        <path d="M40 68 Q54 55 68 70 T96 66" stroke="${sauceColor}" stroke-width="5.5" fill="none" stroke-linecap="round"/>
      `
      : '';

    return `
      <svg width="128" height="106" viewBox="0 0 136 114" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="68" cy="91" rx="54" ry="16" fill="#f1f5f9" stroke="#1a1412" stroke-width="3"/>
        <ellipse cx="68" cy="89" rx="39" ry="10" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.5"/>
        ${foodShape}
        ${sauceDrizzle}
      </svg>
    `;
  }

  function renderVisualTicket(ticket, revealedSteps = 4) {
    const d = ticket.order.drink;
    const garnishObj = garnishes.find((g) => g.id === ticket.order.garnish) || { icon: '🚫', name: 'Nada' };
    const sauceObj = sauces.find((s) => s.id === ticket.order.sauce) || { id: 'none', icon: '🚫', color: 'transparent' };

    const barSegments = d.ingredients.map((ing) => {
      const liq = liquidObj(ing.id);
      return `<div class="v-seg" style="width:${ing.pct}%;background:${liq.color};"></div>`;
    }).join('');

    const miniBottles = d.ingredients.map((ing) => {
      const liq = liquidObj(ing.id);
      return `
        <div class="v-ing-chip" title="${liq.name}">
          <span class="v-dot" style="background:${liq.color};"></span>
          <span>${liq.name.split(' ')[0]}</span>
          <b>${ing.pct}%</b>
        </div>
      `;
    }).join('');

    // Build visual ticket boxes from TOP (Box 4) down to BOTTOM (Box 1) like real Papa's tickets
    const box4 = revealedSteps >= 4 ? `
      <div class="v-ticket-box stamp-in">
        <div class="v-box-icons">
          <span class="v-badge-icon">${garnishObj.icon}</span>
          <div class="v-mini-bottle">${renderSqueezeBottle(sauceObj)}</div>
        </div>
      </div>
    ` : '<div class="v-ticket-box v-empty">···</div>';

    const box3 = revealedSteps >= 3 ? `
      <div class="v-ticket-box stamp-in">
        <div class="v-box-icons">
          <div class="v-mini-snack">${renderSnack(ticket.order.snack.id, 'perfect', 'none')}</div>
          <div class="v-mini-clock">${renderCircularClock(70, 'ready')}</div>
        </div>
      </div>
    ` : '<div class="v-ticket-box v-empty">···</div>';

    const box2 = revealedSteps >= 2 ? `
      <div class="v-ticket-box stamp-in">
        <div class="v-formula-bar">${barSegments}</div>
        <div class="v-ing-row">
          <div class="v-ing-chips">${miniBottles}</div>
          <span class="v-shaker-tag">${d.shaken ? '🍸★' : '🥛'}</span>
        </div>
      </div>
    ` : '<div class="v-ticket-box v-empty">···</div>';

    const box1 = revealedSteps >= 1 ? `
      <div class="v-ticket-box stamp-in">
        <div class="v-box-icons">
          <div class="v-glass-slot">${renderGlassIcon(d.glass)}</div>
          <span class="v-ice-badge">${d.ice ? '🧊✓' : '🧊✕'}</span>
        </div>
      </div>
    ` : '<div class="v-ticket-box v-empty">···</div>';

    return `
      <div class="v-ticket-sheet">
        <div class="v-ticket-header">
          <span class="v-num">#${String(ticket.id).padStart(2, '0')}</span>
          <span class="v-face">${renderFliplineCharacter(ticket.customer, 'neutral', false, true)}</span>
        </div>
        <div class="v-ticket-stack">
          ${box4}
          ${box3}
          ${box2}
          ${box1}
        </div>
      </div>
    `;
  }

  function renderTipJar(tipAmount = 0) {
    const coinsCount = Math.min(8, Math.max(1, Math.ceil(tipAmount / 3)));
    let coins = '';
    for (let i = 0; i < coinsCount; i++) {
      const cx = 24 + (i % 3) * 14 + (i % 2) * 3;
      const cy = 68 - Math.floor(i / 3) * 9;
      coins += `<circle cx="${cx}" cy="${cy}" r="6.5" fill="#fbbf24" stroke="#1a1412" stroke-width="2"/>`;
    }
    return `
      <svg width="78" height="88" viewBox="0 0 80 90" xmlns="http://www.w3.org/2000/svg">
        <!-- Falling coin -->
        <g class="jar-falling-coin">
          <circle cx="40" cy="12" r="7" fill="#fde047" stroke="#1a1412" stroke-width="2.2"/>
          <text x="40" y="15" font-size="8" font-weight="900" fill="#92400e" text-anchor="middle">$</text>
        </g>
        <!-- Jar Neck -->
        <rect x="20" y="20" width="40" height="8" rx="3" fill="#cbd5e1" stroke="#1a1412" stroke-width="2.5"/>
        <!-- Jar Body -->
        <rect x="13" y="27" width="54" height="54" rx="10" fill="rgba(186,230,253,0.35)" stroke="#1a1412" stroke-width="3"/>
        ${coins}
        <!-- Label -->
        <rect x="20" y="42" width="40" height="16" rx="3" fill="#fffbeb" stroke="#1a1412" stroke-width="1.8"/>
        <text x="40" y="53" font-size="7" font-weight="900" fill="#b45309" text-anchor="middle" font-family="sans-serif">PROPINAS</text>
        <!-- Glass shine -->
        <rect x="18" y="32" width="4" height="42" rx="2" fill="rgba(255,255,255,0.6)"/>
      </svg>
    `;
  }

  // Tarro de ingrediente con etiqueta (estilo Papa's). locked => silueta con candado.
  function renderJar(l, locked = false, unlockDay = 1) {
    const uid = 'jar_' + Math.random().toString(36).slice(2, 6);
    const base = locked ? '#52525b' : l.color;
    const dark = shadeHex(base, -40);
    const light = shadeHex(base, 40);
    return `
      <svg width="52" height="80" viewBox="0 0 52 80" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${light}"/>
            <stop offset="45%" stop-color="${base}"/>
            <stop offset="100%" stop-color="${dark}"/>
          </linearGradient>
        </defs>
        <!-- tapa -->
        <rect x="9" y="2" width="34" height="10" rx="4" fill="${locked ? '#3f3f46' : '#64748b'}" stroke="#1a1412" stroke-width="2.6"/>
        <rect x="12" y="4" width="28" height="3" rx="1.5" fill="rgba(255,255,255,0.35)"/>
        <!-- cuerpo -->
        <rect x="5" y="11" width="42" height="54" rx="11" fill="rgba(226,232,240,0.28)" stroke="#1a1412" stroke-width="3"/>
        <!-- contenido -->
        <path d="M8 24 L44 24 L44 54 Q44 62 36 62 L16 62 Q8 62 8 54 Z" fill="url(#${uid})"/>
        <!-- etiqueta circular -->
        <circle cx="26" cy="41" r="13" fill="#fffbeb" stroke="#1a1412" stroke-width="2.6"/>
        <text x="26" y="45" font-size="${locked ? 11 : 9.5}" font-weight="900" fill="#1a1412" text-anchor="middle" font-family="sans-serif">${locked ? '🔒' : l.abbr}</text>
        <!-- brillo -->
        <rect x="9" y="16" width="4" height="40" rx="2" fill="rgba(255,255,255,0.55)"/>
        <!-- pico -->
        <path d="M21 65 L31 65 L29 74 L23 74 Z" fill="#cbd5e1" stroke="#1a1412" stroke-width="2.2" stroke-linejoin="round"/>
        ${locked ? `<text x="26" y="79" font-size="8" font-weight="900" fill="#fde047" text-anchor="middle" font-family="sans-serif">DÍA ${unlockDay}</text>` : ''}
      </svg>
    `;
  }

  return {
    renderJar,
    renderFliplineCharacter,
    renderCustomer: renderFliplineCharacter,
    renderOpticDispenser,
    renderCircularClock,
    renderSqueezeBottle,
    renderGlassIcon,
    renderDrink,
    renderSnack,
    renderVisualTicket,
    renderTipJar
  };
})();
