(() => {
  const DATA = window.BUNKER_DATA;
  const PROG = window.BUNKER_PROGRESS;
  const AUDIO = window.BUNKER_AUDIO;
  const SVG = window.BUNKER_SVG;

  const state = {
    running: false,
    day: 1,
    money: 0,
    points: 0,
    unlocked: new Set(),
    customersPerDay: 3,
    customersSpawned: 0,
    customersServed: 0,
    dayScores: [],
    upgrades: new Set(),
    activeStation: 'order',
    nextTicketNum: 1,
    spawnTimer: 1.5,

    waitingCustomers: [],
    tickets: [],
    selectedTicketId: null,
    writingTicket: null,
    writingStep: 0,

    drinkDraft: { glass: null, ice: false, layers: [], shakePct: 0 },

    fryers: [
      { snackId: null, progress: 0, cookTime: 11, state: 'idle' },
      { snackId: null, progress: 0, cookTime: 11, state: 'idle' }
    ],

    tray: { drink: null, snack: null }
  };

  let pourInterval = null;
  let shakeInterval = null;
  let orderTimeouts = [];
  let evalTimeout = null;
  let lastFrame = performance.now();

  const $ = (id) => document.getElementById(id);
  const U = (kind, id) => state.unlocked.has(`${kind}:${id}`);

  function refreshUnlocked() {
    state.unlocked = PROG.unlockedIds(state.day, state.points);
  }

  function clearOrderTimers() {
    orderTimeouts.forEach((t) => clearTimeout(t));
    orderTimeouts = [];
  }
  function clearEvalTimer() {
    if (evalTimeout) { clearTimeout(evalTimeout); evalTimeout = null; }
  }

  // ========================
  // INIT
  // ========================
  function initUI() {
    $('btn-start-game').addEventListener('click', () => {
      $('start-screen').classList.add('hidden');
      $('app').classList.remove('hidden');
      AUDIO.ding();
      startDay(1);
      requestAnimationFrame(loop);
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchStation(btn.dataset.station));
    });

    $('btn-mute').addEventListener('click', () => {
      const m = AUDIO.toggleMute();
      $('btn-mute').textContent = m ? '🔇' : '🔊';
    });
    $('btn-recipes').addEventListener('click', openRecipeBook);
    $('btn-close-recipes').addEventListener('click', () => $('modal-recipes').classList.add('hidden'));
    $('btn-close-eval').addEventListener('click', () => {
      clearEvalTimer();
      $('modal-eval').classList.add('hidden');
      checkDayEnd();
    });
    $('btn-next-day').addEventListener('click', () => {
      $('modal-day-end').classList.add('hidden');
      startDay(state.day + 1);
    });

    setupDrinkControls();
    setupFryerControls();
    $('btn-serve-combo').addEventListener('click', serveCombo);
    setupTicketDragAndDrop();
    renderBartender();
  }

  function renderBartender() {
    $('bartender-slot').innerHTML = `
      <div class="bartender-tag">BARTENDER</div>
      ${SVG.renderFliplineCharacter({ id: 'bartender', skin: '#f1c27d', hair: '#292524', shirt: '#1e293b', hat: 'none' }, 'neutral', true)}
    `;
  }

  function switchStation(station) {
    state.activeStation = station;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.station === station));
    document.querySelectorAll('.station').forEach((s) => s.classList.toggle('active', s.id === `station-${station}`));
  }

  function startDay(dayNum) {
    clearOrderTimers();
    clearEvalTimer();
    state.day = dayNum;
    refreshUnlocked();
    state.customersPerDay = Math.min(10, 2 + dayNum);
    state.customersSpawned = 0;
    state.customersServed = 0;
    state.dayScores = [];
    state.waitingCustomers = [];
    state.tickets = [];
    state.selectedTicketId = null;
    state.writingTicket = null;
    state.writingStep = 0;
    state.spawnTimer = 1.5;
    state.running = true;

    resetDrinkDraft();
    state.tray = { drink: null, snack: null };
    state.fryers.forEach((_, idx) => resetFryer(idx));

    renderAllPickers();
    updateHUD();
    renderTicketRail();
    renderWaitingCustomers();
    renderServeTray();
    renderInspector();
    switchStation('order');
  }

  function nextUnlockText() {
    let minLevel = Infinity;
    ['glasses', 'liquids', 'drinks', 'snacks', 'garnishes', 'sauces'].forEach((k) => {
      DATA[k].forEach((it) => {
        if (!state.unlocked.has(`${k}:${it.id}`)) minLevel = Math.min(minLevel, it.unlock);
      });
    });
    if (!state.unlocked.has('feature:shaker')) minLevel = Math.min(minLevel, DATA.features.shaker);
    if (minLevel === Infinity) return '🔓 ¡Todo desbloqueado!';
    const needPts = Math.max(0, (minLevel - 1) * DATA.PTS_PER_LEVEL - state.points);
    const needDay = Math.max(0, minLevel - state.day);
    const parts = [];
    if (needPts > 0) parts.push(`${needPts} pts`);
    if (needDay > 0) parts.push(`día ${minLevel}`);
    return `🔓 Próximo: ${parts.length ? parts.join(' + ') : 'al empezar el día'}`;
  }

  function updateHUD() {
    $('hud-day').textContent = state.day;
    $('hud-money').textContent = state.money;
    $('hud-customers').textContent = `${state.customersServed}/${state.customersPerDay}`;
    $('hud-unlock').textContent = nextUnlockText();

    $('badge-order').classList.toggle('hidden', state.waitingCustomers.filter((c) => !c.takingOrder).length === 0);
    const cookHot = state.fryers.some((f) => f.state === 'ready' || f.state === 'burnt');
    $('badge-cook').classList.toggle('hidden', !cookHot);
    $('badge-serve').classList.toggle('hidden', !(state.tray.drink && state.tray.snack));
  }

  // ========================
  // PICKERS (solo lo desbloqueado está activo)
  // ========================
  function renderAllPickers() {
    renderGlassPicker();
    renderLiquidRack();
    renderSnackBins();
    renderServePickers();
    const hasShaker = U('feature', 'shaker');
    document.querySelector('.shaker-column').classList.toggle('locked', !hasShaker);
    $('shaker-lock').classList.toggle('hidden', hasShaker);
    $('shaker-lock').textContent = `🔒 Se desbloquea el día ${DATA.features.shaker}`;
  }

  // ========================
  // ESTACIÓN 1: PEDIDOS
  // ========================
  function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function spawnCustomer() {
    if (state.customersSpawned >= state.customersPerDay) return;
    const maxWaiting = Math.min(3, 1 + Math.ceil(state.day / 3));
    if (state.waitingCustomers.length >= maxWaiting) return;

    const cust = pickRandom(DATA.customers);
    const drinks = DATA.drinks.filter((d) => U('drinks', d.id));
    const snacks = DATA.snacks.filter((s) => U('snacks', s.id));
    const garnishes = DATA.garnishes.filter((g) => U('garnishes', g.id));
    const sauces = DATA.sauces.filter((s) => U('sauces', s.id) && s.id !== 'none');

    const drink = pickRandom(drinks);
    const snack = pickRandom(snacks);
    const garnish = (Math.random() < 0.7 && U('garnishes', drink.defaultGarnish))
      ? drink.defaultGarnish
      : pickRandom(garnishes).id;
    const sauce = pickRandom(sauces).id;

    const maxPatience = state.upgrades.has('neon_vibes') ? 140 : 100;
    state.customersSpawned++;
    state.waitingCustomers.push({
      uid: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      customer: cust,
      patience: maxPatience,
      maxPatience,
      takingOrder: false,
      speech: '',
      mood: 'neutral',
      order: { drink, snack, garnish, sauce }
    });

    AUDIO.ding();
    renderWaitingCustomers();
    updateHUD();
  }

  function takeOrder(uid) {
    if (state.writingTicket) return;
    const entry = state.waitingCustomers.find((c) => c.uid === uid);
    if (!entry || entry.takingOrder) return;

    entry.takingOrder = true;
    entry.mood = 'talking';

    const d = entry.order.drink;
    const glassObj = DATA.glasses.find((g) => g.id === d.glass) || { icon: '🥛' };
    const ingText = d.ingredients.map((i) => {
      const liq = DATA.liquids.find((l) => l.id === i.id);
      return `${i.pct}% ${liq.name.split(' ')[0]}`;
    }).join(' + ');
    const garnishObj = DATA.garnishes.find((g) => g.id === entry.order.garnish) || { icon: '🚫' };
    const sauceObj = DATA.sauces.find((s) => s.id === entry.order.sauce) || { icon: '🚫' };

    const draftTicket = {
      id: state.nextTicketNum,
      customer: entry.customer,
      order: entry.order,
      waitTime: 0,
      maxWait: state.upgrades.has('neon_vibes') ? 200 : 150
    };
    state.writingTicket = draftTicket;

    const steps = [
      { delay: 0, step: 1, speech: `${glassObj.icon} ${d.name} ${d.ice ? '🧊' : ''}`, sfx: () => AUDIO.clink() },
      { delay: 900, step: 2, speech: `${ingText} ${d.shaken ? '★' : ''}`, sfx: () => AUDIO.pour() },
      { delay: 1800, step: 3, speech: `${entry.order.snack.icon} ${entry.order.snack.name}`, sfx: () => AUDIO.clink() },
      { delay: 2700, step: 4, speech: `${garnishObj.icon} + ${sauceObj.icon} ¡Gracias!`, sfx: () => AUDIO.ding() }
    ];

    renderWaitingCustomers();

    steps.forEach((s) => {
      orderTimeouts.push(setTimeout(() => {
        if (!state.running) return;
        entry.speech = s.speech;
        state.writingStep = s.step;
        s.sfx();
        updateCustomerSpeechDOM(entry);
        renderInspector();
      }, s.delay));
    });

    orderTimeouts.push(setTimeout(() => {
      if (!state.running) return;
      const idx = state.waitingCustomers.findIndex((c) => c.uid === uid);
      if (idx !== -1) state.waitingCustomers.splice(idx, 1);

      state.nextTicketNum++;
      state.tickets.push(draftTicket);
      state.selectedTicketId = draftTicket.id;
      state.writingTicket = null;
      state.writingStep = 0;

      AUDIO.clink();
      renderWaitingCustomers();
      renderTicketRail();
      renderInspector();
      updateServeSelect();
      updateHUD();
    }, 3600));
  }

  function updateCustomerSpeechDOM(entry) {
    const bubble = document.querySelector(`[data-speech-uid="${entry.uid}"]`);
    if (bubble) {
      bubble.textContent = entry.speech;
      bubble.classList.toggle('hidden', !entry.speech);
    }
  }

  function updateCustomerPatienceDOM() {
    state.waitingCustomers.forEach((entry) => {
      const fill = document.querySelector(`[data-patience-uid="${entry.uid}"]`);
      if (!fill) return;
      const pct = Math.max(0, Math.round((entry.patience / entry.maxPatience) * 100));
      fill.style.width = `${pct}%`;
      fill.style.backgroundColor = pct > 55 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444';

      const desiredMood = entry.takingOrder ? 'talking' : (pct < 30 ? 'angry' : 'neutral');
      if (entry.mood !== desiredMood) {
        entry.mood = desiredMood;
        const wrap = document.querySelector(`[data-avatar-uid="${entry.uid}"]`);
        if (wrap) wrap.innerHTML = SVG.renderFliplineCharacter(entry.customer, desiredMood, false);
      }
    });
  }

  function renderWaitingCustomers() {
    const container = $('customer-slots');
    if (state.waitingCustomers.length === 0) {
      container.innerHTML = '<div class="bar-empty-hint">Esperando clientes en la puerta...</div>';
      return;
    }
    container.innerHTML = state.waitingCustomers.map((entry) => {
      const pct = Math.max(0, Math.round((entry.patience / entry.maxPatience) * 100));
      const barColor = pct > 55 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444';
      return `
        <div class="customer-card" data-uid="${entry.uid}">
          <div class="speech-bubble ${entry.speech ? '' : 'hidden'}" data-speech-uid="${entry.uid}">${entry.speech || ''}</div>
          <div data-avatar-uid="${entry.uid}">${SVG.renderFliplineCharacter(entry.customer, entry.mood, false)}</div>
          <div class="customer-hud-pill">
            <div class="customer-name">${entry.customer.name}</div>
            <div class="patience-bar"><div class="patience-fill" data-patience-uid="${entry.uid}" style="width:${pct}%;background:${barColor};"></div></div>
            <button class="btn-primary btn-sm" data-take="${entry.uid}" ${entry.takingOrder ? 'disabled' : ''}>
              ${entry.takingOrder ? '✍️ ...' : '💬 TOMAR PEDIDO'}
            </button>
          </div>
        </div>
      `;
    }).join('');
    container.querySelectorAll('[data-take]').forEach((btn) => {
      btn.addEventListener('click', () => takeOrder(btn.dataset.take));
    });
  }

  // ========================
  // TICKETS
  // ========================
  function setupTicketDragAndDrop() {
    const inspector = $('inspector-content');
    const holder = $('big-ticket-holder');
    const spike = $('ticket-spike-dropzone');

    inspector.addEventListener('dragstart', (e) => {
      if (!state.selectedTicketId || state.writingTicket) { e.preventDefault(); return; }
      e.dataTransfer.setData('text/plain', 'active-ticket');
    });
    holder.addEventListener('dragover', (e) => e.preventDefault());
    holder.addEventListener('drop', (e) => {
      e.preventDefault();
      const payload = e.dataTransfer.getData('text/plain');
      if (payload.startsWith('mini-ticket:')) selectTicket(Number(payload.split(':')[1]));
    });

    spike.addEventListener('dragover', (e) => { e.preventDefault(); spike.classList.add('drag-over'); });
    spike.addEventListener('dragleave', () => spike.classList.remove('drag-over'));
    spike.addEventListener('drop', (e) => {
      e.preventDefault();
      spike.classList.remove('drag-over');
      trySpikeServe();
    });
    spike.addEventListener('click', trySpikeServe);
  }

  function trySpikeServe() {
    if (state.tray.drink && state.tray.snack && state.tickets.length > 0) {
      if (state.selectedTicketId) $('serve-ticket-select').value = String(state.selectedTicketId);
      serveCombo();
    }
  }

  function selectTicket(id) {
    state.selectedTicketId = id;
    AUDIO.clink();
    renderTicketRail();
    renderInspector();
    updateServeSelect();
  }

  function renderTicketRail() {
    const list = $('ticket-list');
    if (state.tickets.length === 0) {
      list.innerHTML = '<div class="empty-rail-hint">Toma un pedido para colgar el ticket...</div>';
      return;
    }
    list.innerHTML = state.tickets.map((t) => `
      <div class="ticket-chip ${t.id === state.selectedTicketId ? 'selected' : ''}" data-ticket="${t.id}" draggable="true">
        <div class="ticket-chip-top">
          <span>#${String(t.id).padStart(2, '0')} ${t.customer.name}</span>
          <span data-ticket-time="${t.id}">⏱️${Math.round(t.waitTime)}s</span>
        </div>
        <div class="ticket-chip-body">${t.order.drink.name.split(' ')[0]} · ${t.order.snack.icon}</div>
      </div>
    `).join('');
    list.querySelectorAll('.ticket-chip').forEach((chip) => {
      chip.addEventListener('click', () => selectTicket(Number(chip.dataset.ticket)));
      chip.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', `mini-ticket:${chip.dataset.ticket}`));
    });
  }

  function updateTicketTimesDOM() {
    state.tickets.forEach((t) => {
      const el = document.querySelector(`[data-ticket-time="${t.id}"]`);
      if (el) el.textContent = `⏱️${Math.round(t.waitTime)}s`;
    });
  }

  function renderInspector() {
    const box = $('inspector-content');
    if (state.writingTicket) {
      box.className = '';
      box.draggable = false;
      box.innerHTML = SVG.renderVisualTicket(state.writingTicket, state.writingStep);
    } else {
      const t = state.tickets.find((x) => x.id === state.selectedTicketId);
      if (!t) {
        box.className = 'inspector-empty';
        box.draggable = false;
        box.innerHTML = '<div class="empty-ticket-hint">📋<br/>Toma un pedido o toca un ticket de la cuerda</div>';
      } else {
        box.className = '';
        box.draggable = true;
        box.innerHTML = SVG.renderVisualTicket(t, 4);
      }
    }
    renderGaugeTicks();
  }

  // ========================
  // ESTACIÓN 2: TRAGOS
  // ========================
  function renderGlassPicker() {
    const gp = $('glass-picker');
    gp.innerHTML = DATA.glasses.map((g) => {
      const ok = U('glasses', g.id);
      return `
        <button class="pick-btn ${ok ? '' : 'locked'}" data-glass="${g.id}" ${ok ? '' : 'disabled'}>
          ${SVG.renderGlassIcon(g.id)}
          <span>${ok ? g.name : '🔒 Día ' + g.unlock}</span>
        </button>`;
    }).join('');
    gp.querySelectorAll('[data-glass]:not([disabled])').forEach((b) => {
      b.addEventListener('click', () => {
        state.drinkDraft.glass = b.dataset.glass;
        AUDIO.clink();
        renderDrinkDraft();
      });
    });
  }

  function stopPour() {
    clearInterval(pourInterval);
    document.querySelectorAll('.jar-btn').forEach((b) => b.classList.remove('pouring'));
    const stream = $('pour-stream');
    if (stream) stream.classList.remove('active');
  }

  function renderLiquidRack() {
    const lp = $('liquid-picker');
    lp.innerHTML = DATA.liquids.map((l) => {
      const ok = U('liquids', l.id);
      return `
        <button class="jar-btn ${ok ? '' : 'locked'}" data-liquid="${l.id}" data-color="${l.color}" ${ok ? '' : 'disabled'}>
          ${SVG.renderJar(l, !ok, l.unlock)}
          <span>${ok ? l.name.split(' ')[0] : '???'}</span>
        </button>`;
    }).join('');

    lp.querySelectorAll('[data-liquid]:not([disabled])').forEach((b) => {
      const startPour = () => {
        if (!state.drinkDraft.glass) return;
        b.classList.add('pouring');
        const stream = $('pour-stream');
        stream.style.background = b.dataset.color;
        stream.classList.add('active');
        pourLiquid(b.dataset.liquid);
        clearInterval(pourInterval);
        pourInterval = setInterval(() => pourLiquid(b.dataset.liquid), 100);
      };
      b.addEventListener('mousedown', startPour);
      b.addEventListener('touchstart', (e) => { e.preventDefault(); startPour(); });
    });
  }

  function setupDrinkControls() {
    window.addEventListener('mouseup', stopPour);
    window.addEventListener('touchend', stopPour);

    $('btn-add-ice').addEventListener('click', () => {
      if (!state.drinkDraft.glass) return;
      state.drinkDraft.ice = !state.drinkDraft.ice;
      AUDIO.clink();
      renderDrinkDraft();
    });

    const shakerEl = $('shaker-machine');
    const doShake = () => {
      if (!U('feature', 'shaker')) return;
      if (!state.drinkDraft.glass || state.drinkDraft.layers.length === 0) return;
      state.drinkDraft.shakePct = Math.min(100, state.drinkDraft.shakePct + 8);
      shakerEl.classList.add('shaking');
      AUDIO.shake();
      renderDrinkDraft();
    };
    const stopShake = () => {
      clearInterval(shakeInterval);
      shakerEl.classList.remove('shaking');
    };
    $('btn-shake').addEventListener('mousedown', () => {
      doShake();
      clearInterval(shakeInterval);
      shakeInterval = setInterval(doShake, 120);
    });
    window.addEventListener('mouseup', stopShake);
    window.addEventListener('touchend', stopShake);

    $('btn-trash-drink').addEventListener('click', () => {
      AUDIO.trash();
      resetDrinkDraft();
    });

    $('btn-send-drink').addEventListener('click', () => {
      if (!state.drinkDraft.glass || state.drinkDraft.layers.length === 0) return;
      state.tray.drink = {
        glass: state.drinkDraft.glass,
        ice: state.drinkDraft.ice,
        layers: JSON.parse(JSON.stringify(state.drinkDraft.layers)),
        shaken: state.drinkDraft.shakePct >= 50,
        garnish: 'none'
      };
      AUDIO.ding();
      resetDrinkDraft();
      renderServeTray();
      updateHUD();
      switchStation('serve');
    });
  }

  function pourLiquid(liquidId) {
    const total = state.drinkDraft.layers.reduce((acc, l) => acc + l.amount, 0);
    if (total >= 100) return;
    const add = Math.min(3, 100 - total);
    const last = state.drinkDraft.layers[state.drinkDraft.layers.length - 1];
    if (last && last.id === liquidId) last.amount += add;
    else state.drinkDraft.layers.push({ id: liquidId, amount: add });
    AUDIO.pour();
    renderDrinkDraft();
  }

  function resetDrinkDraft() {
    state.drinkDraft = { glass: null, ice: false, layers: [], shakePct: 0 };
    renderDrinkDraft();
  }

  function renderGaugeTicks() {
    const el = $('gauge-ticks');
    if (!el) return;
    const t = state.tickets.find((x) => x.id === state.selectedTicketId);
    if (!t) { el.innerHTML = ''; return; }
    let cum = 0;
    const html = [];
    t.order.drink.ingredients.forEach((ing, i, arr) => {
      cum += ing.pct;
      if (i === arr.length - 1) return;
      const liq = DATA.liquids.find((l) => l.id === ing.id);
      html.push(`<div class="gauge-tick" style="bottom:${cum}%"><span style="background:${liq.color}"></span></div>`);
    });
    el.innerHTML = html.join('');
  }

  function renderDrinkDraft() {
    const d = state.drinkDraft;
    document.querySelectorAll('#glass-picker [data-glass]').forEach((b) => {
      b.classList.toggle('selected', b.dataset.glass === d.glass);
    });

    const total = d.layers.reduce((a, b) => a + b.amount, 0);
    $('pour-star-fill').style.height = `${total}%`;
    $('pour-pct-label').textContent = `${total}%`;

    $('ice-status').textContent = d.ice ? 'Con hielo 🧊' : 'Sin hielo';
    $('shake-fill').style.width = `${d.shakePct}%`;
    $('shake-status').textContent = d.shakePct === 0 ? 'Sin agitar'
      : d.shakePct >= 55 && d.shakePct <= 85 ? '★ ¡Agitado perfecto!'
      : d.shakePct > 85 ? '¡Muy agitado!' : 'Agitando...';

    $('drink-preview-wrap').innerHTML = SVG.renderDrink({ glass: d.glass, ice: d.ice, layers: d.layers, garnish: 'none' });

    if (!d.glass) {
      $('drink-layers-summary').textContent = 'Elige un vaso ⬅';
    } else if (d.layers.length === 0) {
      $('drink-layers-summary').textContent = 'Mantén presionado un tarro de arriba';
    } else {
      $('drink-layers-summary').textContent = d.layers.map((l) => {
        const name = DATA.liquids.find((x) => x.id === l.id)?.name.split(' ')[0] || l.id;
        return `${name} ${l.amount}%`;
      }).join(' + ');
    }
  }

  // ========================
  // ESTACIÓN 3: FREIDORA
  // ========================
  function renderSnackBins() {
    const sp = $('snack-picker');
    sp.innerHTML = DATA.snacks.map((s) => {
      const ok = U('snacks', s.id);
      return `
        <div class="snack-bin ${ok ? '' : 'locked'}" data-snack="${s.id}" draggable="${ok}">
          ${ok ? SVG.renderSnack(s.id, 'raw', 'none') : '<div style="font-size:1.8rem;height:44px;line-height:44px;">🔒</div>'}
          <span>${ok ? s.name : '???'}</span>
          ${ok ? '' : `<span class="lock-tag">Día ${s.unlock}</span>`}
        </div>`;
    }).join('');

    sp.querySelectorAll('.snack-bin:not(.locked)').forEach((bin) => {
      bin.addEventListener('click', () => startCooking(bin.dataset.snack));
      bin.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', `snack:${bin.dataset.snack}`));
    });
  }

  function setupFryerControls() {
    [0, 1].forEach((idx) => {
      const slotEl = $(`fryer-${idx}`);
      slotEl.addEventListener('dragover', (e) => { e.preventDefault(); slotEl.classList.add('drag-over'); });
      slotEl.addEventListener('dragleave', () => slotEl.classList.remove('drag-over'));
      slotEl.addEventListener('drop', (e) => {
        e.preventDefault();
        slotEl.classList.remove('drag-over');
        const payload = e.dataTransfer.getData('text/plain');
        if (payload.startsWith('snack:')) startCooking(payload.split(':')[1], idx);
      });
      $(`fryer-pull-${idx}`).addEventListener('click', () => pullFryer(idx));
      $(`fryer-trash-${idx}`).addEventListener('click', () => { AUDIO.trash(); resetFryer(idx); });
    });
  }

  function startCooking(snackId, preferredSlot = null) {
    let slotIdx = preferredSlot;
    if (slotIdx === null || state.fryers[slotIdx].state !== 'idle') {
      slotIdx = state.fryers.findIndex((f) => f.state === 'idle');
    }
    if (slotIdx === -1) return;
    const snack = DATA.snacks.find((s) => s.id === snackId);
    const speedMult = state.upgrades.has('fast_fryer') ? 0.75 : 1;
    state.fryers[slotIdx] = { snackId, progress: 0, cookTime: snack.cookTime * speedMult, state: 'cooking' };
    AUDIO.clink();
    renderFryers();
  }

  function pullFryer(idx) {
    const f = state.fryers[idx];
    if (f.state === 'idle') return;
    const cookState = f.progress < 58 ? 'raw' : f.progress <= 82 ? 'perfect' : 'burnt';
    state.tray.snack = { snackId: f.snackId, cookState, sauce: 'none' };
    AUDIO.ding();
    resetFryer(idx);
    renderServeTray();
    updateHUD();
    switchStation('serve');
  }

  function resetFryer(idx) {
    state.fryers[idx] = { snackId: null, progress: 0, cookTime: 11, state: 'idle' };
    renderFryers();
    updateHUD();
  }

  function renderFryers() {
    state.fryers.forEach((f, idx) => {
      const slotEl = $(`fryer-${idx}`);
      const visEl = $(`fryer-visual-${idx}`);
      const stateEl = $(`fryer-state-${idx}`);
      const pullBtn = $(`fryer-pull-${idx}`);
      const trashBtn = $(`fryer-trash-${idx}`);

      slotEl.classList.remove('cooking', 'perfect', 'burnt');
      $(`fryer-clock-${idx}`).innerHTML = SVG.renderCircularClock(f.progress, f.state);

      if (f.state === 'idle') {
        visEl.innerHTML = 'Vacía';
        stateEl.textContent = 'Lista';
        pullBtn.disabled = true;
        trashBtn.disabled = true;
      } else {
        const v = f.progress < 58 ? 'raw' : f.progress <= 82 ? 'perfect' : 'burnt';
        visEl.innerHTML = SVG.renderSnack(f.snackId, v, 'none');
        pullBtn.disabled = false;
        trashBtn.disabled = false;
        if (f.state === 'ready') { slotEl.classList.add('cooking', 'perfect'); stateEl.textContent = '★ ¡PUNTO JUSTO!'; }
        else if (f.state === 'burnt') { slotEl.classList.add('burnt'); stateEl.textContent = '🔥 ¡SE QUEMÓ!'; }
        else { slotEl.classList.add('cooking'); stateEl.textContent = '⏳ Friendo...'; }
      }
    });
  }

  // ========================
  // ESTACIÓN 4: ARMAR
  // ========================
  function playToppingDropFx(icon) {
    const fx = $('topping-drop-fx');
    fx.textContent = icon;
    fx.classList.remove('active');
    void fx.offsetWidth;
    fx.classList.add('active');
  }

  function renderServePickers() {
    const gp = $('garnish-picker');
    gp.innerHTML = DATA.garnishes.map((g) => {
      const ok = U('garnishes', g.id);
      return `
        <button class="pick-btn ${ok ? '' : 'locked'}" data-garnish="${g.id}" ${ok ? '' : 'disabled'}>
          <span style="font-size:1.25rem;">${ok ? g.icon : '🔒'}</span>
          <span>${ok ? g.name.split(' ')[0] : 'Día ' + g.unlock}</span>
        </button>`;
    }).join('');
    gp.querySelectorAll('[data-garnish]:not([disabled])').forEach((b) => {
      b.addEventListener('click', () => {
        if (!state.tray.drink) return;
        const g = DATA.garnishes.find((x) => x.id === b.dataset.garnish);
        state.tray.drink.garnish = g.id;
        AUDIO.clink();
        if (g.id !== 'none') playToppingDropFx(g.icon);
        renderServeTray();
      });
    });

    const sp = $('sauce-picker');
    sp.innerHTML = DATA.sauces.map((s) => {
      const ok = U('sauces', s.id);
      return `
        <button class="pick-btn ${ok ? '' : 'locked'}" data-sauce="${s.id}" ${ok ? '' : 'disabled'}>
          ${ok ? SVG.renderSqueezeBottle(s) : '<div style="font-size:1.4rem;height:48px;line-height:48px;">🔒</div>'}
          <span>${ok ? s.name.split(' ')[0] : 'Día ' + s.unlock}</span>
        </button>`;
    }).join('');
    sp.querySelectorAll('[data-sauce]:not([disabled])').forEach((b) => {
      b.addEventListener('click', () => {
        if (!state.tray.snack) return;
        const s = DATA.sauces.find((x) => x.id === b.dataset.sauce);
        state.tray.snack.sauce = s.id;
        AUDIO.pour();
        if (s.id !== 'none') playToppingDropFx(s.icon);
        renderServeTray();
      });
    });
  }

  function updateServeSelect() {
    const sel = $('serve-ticket-select');
    if (state.tickets.length === 0) {
      sel.innerHTML = '<option value="">Sin tickets</option>';
      return;
    }
    sel.innerHTML = state.tickets.map((t) =>
      `<option value="${t.id}">#${String(t.id).padStart(2, '0')} ${t.customer.name}</option>`).join('');
    if (state.selectedTicketId) sel.value = String(state.selectedTicketId);
  }

  function renderServeTray() {
    $('tray-drink-preview').innerHTML = state.tray.drink ? SVG.renderDrink(state.tray.drink) : 'Sin trago<br/>(ve a 🍺)';
    $('tray-snack-preview').innerHTML = state.tray.snack
      ? SVG.renderSnack(state.tray.snack.snackId, state.tray.snack.cookState, state.tray.snack.sauce)
      : 'Sin snack<br/>(ve a 🍟)';

    document.querySelectorAll('#garnish-picker [data-garnish]').forEach((b) => {
      b.classList.toggle('selected', state.tray.drink?.garnish === b.dataset.garnish);
    });
    document.querySelectorAll('#sauce-picker [data-sauce]').forEach((b) => {
      b.classList.toggle('selected', state.tray.snack?.sauce === b.dataset.sauce);
    });

    updateServeSelect();
    $('btn-serve-combo').disabled = !(state.tray.drink && state.tray.snack && state.tickets.length > 0);
  }

  // ========================
  // PUNTAJE Y EVALUACIÓN
  // ========================
  function scoreDrink(served, expected) {
    let pts = 0;
    if (served.glass === expected.glass) pts += 25;
    if (served.ice === expected.ice) pts += 15;
    if (served.shaken === expected.shaken) pts += 15;

    const expMap = {};
    expected.ingredients.forEach((i) => { expMap[i.id] = i.pct; });
    const servedMap = {};
    served.layers.forEach((l) => { servedMap[l.id] = (servedMap[l.id] || 0) + l.amount; });

    let diff = 0;
    new Set([...Object.keys(expMap), ...Object.keys(servedMap)]).forEach((k) => {
      diff += Math.abs((expMap[k] || 0) - (servedMap[k] || 0));
    });
    pts += Math.max(0, 45 - diff * 0.35);
    return Math.round(Math.min(100, pts));
  }

  function scoreSnack(served, expected) {
    if (served.snackId !== expected.id) return 15;
    if (served.cookState === 'perfect') return 100;
    if (served.cookState === 'raw') return 55;
    return 25;
  }

  function serveCombo() {
    const ticketId = Number($('serve-ticket-select').value);
    const tIdx = state.tickets.findIndex((t) => t.id === ticketId);
    if (tIdx === -1) return;

    const ticket = state.tickets.splice(tIdx, 1)[0];
    const servedDrink = JSON.parse(JSON.stringify(state.tray.drink));
    const servedSnack = JSON.parse(JSON.stringify(state.tray.snack));

    const waitScore = Math.max(20, Math.round(100 - (ticket.waitTime / ticket.maxWait) * 60));
    const drinkScore = scoreDrink(servedDrink, ticket.order.drink);
    const snackScore = scoreSnack(servedSnack, ticket.order.snack);
    let decoScore = 0;
    if (servedDrink.garnish === ticket.order.garnish) decoScore += 50;
    if (servedSnack.sauce === ticket.order.sauce) decoScore += 50;

    const totalScore = Math.round(waitScore * 0.2 + drinkScore * 0.35 + snackScore * 0.3 + decoScore * 0.15);
    let tip = Math.max(2, Math.round((totalScore / 100) * 18));
    if (state.upgrades.has('tip_jar') && totalScore >= 80) tip += 5;

    state.money += tip;
    state.points += totalScore;
    state.customersServed++;
    state.dayScores.push(totalScore);

    state.tray = { drink: null, snack: null };
    state.selectedTicketId = state.tickets.length > 0 ? state.tickets[0].id : null;

    AUDIO.ding();
    updateHUD();
    renderTicketRail();
    renderInspector();
    renderServeTray();

    showEvaluationModal(ticket.customer, servedDrink, servedSnack, { waitScore, drinkScore, snackScore, decoScore, totalScore, tip });
  }

  function showEvaluationModal(customer, servedDrink, servedSnack, res) {
    clearEvalTimer();
    const avatarEl = $('eval-avatar');
    avatarEl.classList.remove('jumping');
    avatarEl.innerHTML = SVG.renderFliplineCharacter(customer, 'inspecting', false);

    $('eval-tray-preview').innerHTML = `${SVG.renderDrink(servedDrink)}${SVG.renderSnack(servedSnack.snackId, servedSnack.cookState, servedSnack.sauce)}`;
    $('eval-title').textContent = `${customer.name} está probando tu combo...`;
    $('eval-quote').textContent = '💭 ...';
    $('eval-score').textContent = '--%';
    $('eval-tip').textContent = '+$0';
    $('eval-tip-jar').innerHTML = SVG.renderTipJar(0);

    const rows = [
      { label: '⏱️ ESPERA', val: res.waitScore },
      { label: '🍺 TRAGO', val: res.drinkScore },
      { label: '🍟 FRITURA', val: res.snackScore },
      { label: '🍋 ARMADO', val: res.decoScore }
    ];
    $('eval-breakdown').innerHTML = rows.map((r, i) => `
      <div class="eval-bar-row">
        <div class="eval-bar-label"><span>${r.label}</span><span id="eval-pct-${i}">0%</span></div>
        <div class="eval-bar-track"><div class="eval-bar-fill" id="eval-fill-${i}" style="width:0%;"></div></div>
      </div>`).join('');

    $('modal-eval').classList.remove('hidden');

    evalTimeout = setTimeout(() => {
      const mood = res.totalScore >= 75 ? 'happy' : res.totalScore >= 45 ? 'neutral' : 'angry';
      const quotes = {
        happy: ['"¡Tremendo combo! ¡El mejor bar del bunker!"', '"¡En su punto exacto! Aquí va tu propina."'],
        neutral: ['"Estuvo bien, se puede pulir un poquito."', '"Safó bastante bien, ¡gracias!"'],
        angry: ['"Mmm... esto no era lo que pedí."', '"Un poco lento o pasado, che..."']
      };
      avatarEl.innerHTML = SVG.renderFliplineCharacter(customer, mood, false);
      if (mood === 'happy') avatarEl.classList.add('jumping');
      $('eval-title').textContent = `${customer.name} calificó tu servicio`;
      $('eval-quote').textContent = pickRandom(quotes[mood]);
      $('eval-score').textContent = `${res.totalScore}%`;
      $('eval-tip').textContent = `+$${res.tip}`;
      $('eval-tip-jar').innerHTML = SVG.renderTipJar(res.tip);
      rows.forEach((r, i) => {
        $(`eval-fill-${i}`).style.width = `${r.val}%`;
        $(`eval-pct-${i}`).textContent = `${r.val}%`;
      });
      AUDIO.cash();
    }, 900);
  }

  // ========================
  // RECETARIO Y FIN DE DÍA
  // ========================
  function openRecipeBook() {
    const list = $('recipe-book-list');
    const known = DATA.drinks.filter((d) => U('drinks', d.id));
    list.innerHTML = known.map((d) => {
      const glass = DATA.glasses.find((g) => g.id === d.glass)?.name;
      const garnish = DATA.garnishes.find((g) => g.id === d.defaultGarnish);
      const ings = d.ingredients.map((i) => `${DATA.liquids.find((l) => l.id === i.id).name} ${i.pct}%`).join(' • ');
      return `
        <div class="recipe-card">
          <h4>🍺 ${d.name}</h4>
          <div>Vaso: <strong>${glass}</strong></div>
          <div>Hielo: ${d.ice ? 'Sí 🧊' : 'No'} | ${d.shaken ? 'Agitado ★' : 'Directo'}</div>
          <div>Mezcla: ${ings}</div>
          <div>Deco: ${garnish.icon} ${garnish.name}</div>
        </div>`;
    }).join('') + `<div class="recipe-card" style="opacity:.6">🔒 Más recetas se desbloquean jugando.</div>`;
    $('modal-recipes').classList.remove('hidden');
  }

  function checkDayEnd() {
    if (state.customersServed < state.customersPerDay) return;
    state.running = false;

    const avg = state.dayScores.length
      ? Math.round(state.dayScores.reduce((a, b) => a + b, 0) / state.dayScores.length) : 0;
    $('end-day-num').textContent = state.day;
    $('end-day-summary').textContent = `Atendiste a ${state.customersPerDay} clientes con promedio ${avg}%. Puntos totales: ${state.points}. Caja: $${state.money}.`;

    const now = PROG.unlockedIds(state.day, state.points);
    const next = PROG.unlockedIds(state.day + 1, state.points);
    const fresh = [...next].filter((k) => !now.has(k));
    const box = $('new-unlocks');
    if (fresh.length) {
      box.className = 'new-unlocks';
      box.innerHTML = `<h3>🎉 ¡Nuevo para mañana!</h3><ul>${fresh.map((k) => `<li>${PROG.labelFor(k)}</li>`).join('')}</ul>`;
    } else {
      box.className = 'new-unlocks empty';
      box.textContent = 'Mañana no hay ingredientes nuevos. Suma más puntos sirviendo mejor para desbloquear más.';
    }

    renderShop();
    $('modal-day-end').classList.remove('hidden');
  }

  function renderShop() {
    const list = $('shop-list');
    list.innerHTML = DATA.upgrades.map((u) => {
      const owned = state.upgrades.has(u.id);
      const canBuy = !owned && state.money >= u.cost;
      return `
        <div class="shop-card">
          <h4>${u.name}</h4>
          <p style="margin:0;color:#94a3b8;">${u.desc}</p>
          <button class="btn-primary btn-sm" data-buy="${u.id}" ${owned || !canBuy ? 'disabled' : ''}>
            ${owned ? '✅ Comprado' : `Comprar ($${u.cost})`}
          </button>
        </div>`;
    }).join('');
    list.querySelectorAll('[data-buy]').forEach((b) => {
      b.addEventListener('click', () => {
        const upg = DATA.upgrades.find((x) => x.id === b.dataset.buy);
        if (!upg || state.upgrades.has(upg.id) || state.money < upg.cost) return;
        state.money -= upg.cost;
        state.upgrades.add(upg.id);
        AUDIO.cash();
        updateHUD();
        renderShop();
      });
    });
  }

  // ========================
  // LOOP
  // ========================
  function loop(now) {
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;

    if (state.running) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnCustomer();
        state.spawnTimer = Math.max(9, 18 - state.day);
      }

      if (state.waitingCustomers.length > 0) {
        state.waitingCustomers.forEach((c) => {
          if (!c.takingOrder) c.patience = Math.max(0, c.patience - dt);
        });
        if (state.activeStation === 'order') updateCustomerPatienceDOM();
      }

      state.tickets.forEach((t) => { t.waitTime += dt; });
      if (state.tickets.length > 0 && Math.floor(now / 1000) !== Math.floor((now - dt * 1000) / 1000)) {
        updateTicketTimesDOM();
      }

      let fryerUpdated = false;
      state.fryers.forEach((f) => {
        if (f.state !== 'idle') {
          const prev = f.state;
          f.progress = Math.min(100, f.progress + (100 / f.cookTime) * dt);
          if (f.progress >= 58 && f.progress <= 82) {
            f.state = 'ready';
            if (prev !== 'ready') AUDIO.fryReady();
          } else if (f.progress > 82) {
            f.state = 'burnt';
          }
          fryerUpdated = true;
        }
      });
      if (fryerUpdated) {
        if (state.activeStation === 'cook') renderFryers();
        updateHUD();
      }
    }
    requestAnimationFrame(loop);
  }

  initUI();
})();
