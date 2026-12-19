// "unlock" = nivel de desbloqueo. Un item se abre cuando
// dia >= unlock Y puntos acumulados >= (unlock - 1) * PTS_PER_LEVEL
window.BUNKER_DATA = {
  PTS_PER_LEVEL: 180,

  glasses: [
    { id: 'highball', name: 'Vaso Largo', icon: '🥛', unlock: 1 },
    { id: 'oldfashioned', name: 'Vaso Corto', icon: '🥃', unlock: 2 },
    { id: 'cocktail', name: 'Copa Martini', icon: '🍸', unlock: 4 },
    { id: 'pinta', name: 'Pinta', icon: '🍺', unlock: 6 }
  ],

  // Funciones de la barra que se desbloquean
  features: {
    shaker: 4
  },

  liquids: [
    { id: 'cerveza', name: 'Cerveza', color: '#f59e0b', abbr: 'CER', unlock: 1 },
    { id: 'fernet', name: 'Fernet', color: '#3b1f14', abbr: 'FER', unlock: 1 },
    { id: 'cola', name: 'Cola', color: '#4a2a1d', abbr: 'COL', unlock: 1 },
    { id: 'ron', name: 'Ron Dorado', color: '#c27829', abbr: 'RON', unlock: 2 },
    { id: 'vodka', name: 'Vodka', color: '#dbeafe', abbr: 'VOD', unlock: 3 },
    { id: 'naranja', name: 'Jugo Naranja', color: '#fb923c', abbr: 'NAR', unlock: 3 },
    { id: 'limon', name: 'Jugo Limón', color: '#bef264', abbr: 'LIM', unlock: 4 },
    { id: 'tonica', name: 'Agua Tónica', color: '#e0f2fe', abbr: 'TON', unlock: 4 },
    { id: 'tequila', name: 'Tequila', color: '#fde68a', abbr: 'TEQ', unlock: 5 },
    { id: 'granadina', name: 'Granadina', color: '#e11d48', abbr: 'GRA', unlock: 5 }
  ],

  drinks: [
    {
      id: 'chopp', name: 'Chopp', glass: 'highball', ice: false, shaken: false,
      ingredients: [{ id: 'cerveza', pct: 100 }], defaultGarnish: 'none', unlock: 1
    },
    {
      id: 'fernet_cola', name: 'Fernet con Cola', glass: 'highball', ice: true, shaken: false,
      ingredients: [{ id: 'fernet', pct: 30 }, { id: 'cola', pct: 70 }], defaultGarnish: 'none', unlock: 1
    },
    {
      id: 'cuba_libre', name: 'Cuba Libre', glass: 'highball', ice: true, shaken: false,
      ingredients: [{ id: 'ron', pct: 35 }, { id: 'cola', pct: 65 }], defaultGarnish: 'limon', unlock: 2
    },
    {
      id: 'destornillador', name: 'Destornillador', glass: 'oldfashioned', ice: true, shaken: false,
      ingredients: [{ id: 'vodka', pct: 35 }, { id: 'naranja', pct: 65 }], defaultGarnish: 'limon', unlock: 3
    },
    {
      id: 'vodka_tonic', name: 'Vodka Tonic', glass: 'oldfashioned', ice: true, shaken: false,
      ingredients: [{ id: 'vodka', pct: 35 }, { id: 'tonica', pct: 65 }], defaultGarnish: 'limon', unlock: 4
    },
    {
      id: 'tequila_sunrise', name: 'Tequila Sunrise', glass: 'highball', ice: true, shaken: true,
      ingredients: [{ id: 'tequila', pct: 30 }, { id: 'naranja', pct: 50 }, { id: 'granadina', pct: 20 }],
      defaultGarnish: 'cereza', unlock: 5
    },
    {
      id: 'bunker_sour', name: 'Bunker Sour', glass: 'cocktail', ice: false, shaken: true,
      ingredients: [{ id: 'ron', pct: 45 }, { id: 'limon', pct: 35 }, { id: 'granadina', pct: 20 }],
      defaultGarnish: 'sombrilla', unlock: 5
    },
    {
      id: 'pinta_ipa', name: 'Pinta Artesanal', glass: 'pinta', ice: false, shaken: false,
      ingredients: [{ id: 'cerveza', pct: 100 }], defaultGarnish: 'none', unlock: 6
    },
    {
      id: 'mojito_express', name: 'Ron & Limón', glass: 'cocktail', ice: false, shaken: true,
      ingredients: [{ id: 'ron', pct: 40 }, { id: 'limon', pct: 30 }, { id: 'tonica', pct: 30 }],
      defaultGarnish: 'menta', unlock: 6
    }
  ],

  snacks: [
    { id: 'papas', name: 'Papas Fritas', icon: '🍟', cookTime: 11, unlock: 1 },
    { id: 'aros', name: 'Aros de Cebolla', icon: '🧅', cookTime: 12, unlock: 2 },
    { id: 'tequenos', name: 'Bastones Queso', icon: '🧀', cookTime: 10, unlock: 3 },
    { id: 'alitas', name: 'Alitas Crispy', icon: '🍗', cookTime: 14, unlock: 4 },
    { id: 'nachos', name: 'Nachos Bunker', icon: '🌮', cookTime: 9, unlock: 5 }
  ],

  garnishes: [
    { id: 'none', name: 'Sin deco', icon: '🚫', unlock: 1 },
    { id: 'limon', name: 'Rodaja Limón', icon: '🍋', unlock: 2 },
    { id: 'cereza', name: 'Cereza', icon: '🍒', unlock: 3 },
    { id: 'menta', name: 'Hojita Menta', icon: '🌿', unlock: 4 },
    { id: 'sombrilla', name: 'Sombrillita', icon: '☂️', unlock: 5 }
  ],

  sauces: [
    { id: 'none', name: 'Sin salsa', icon: '🚫', color: 'transparent', unlock: 1 },
    { id: 'ketchup', name: 'Ketchup', icon: '🍅', color: '#dc2626', unlock: 1 },
    { id: 'cheddar', name: 'Cheddar', icon: '🧀', color: '#f59e0b', unlock: 2 },
    { id: 'alioli', name: 'Alioli', icon: '🧄', color: '#fef9c3', unlock: 3 },
    { id: 'picante', name: 'Salsa Brava', icon: '🌶️', color: '#991b1b', unlock: 5 }
  ],

  customers: [
    { id: 'leo', name: 'Leo', skin: '#f1c27d', hair: '#292524', shirt: '#0ea5e9', hat: 'cap' },
    { id: 'mia', name: 'Mía', skin: '#ffdbac', hair: '#ec4899', shirt: '#8b5cf6', hat: 'none' },
    { id: 'bruno', name: 'Bruno', skin: '#c68642', hair: '#1c1917', shirt: '#10b981', hat: 'beanie' },
    { id: 'sofa', name: 'Sofía', skin: '#e0ac69', hair: '#b45309', shirt: '#f43f5e', hat: 'none' },
    { id: 'toni', name: 'Toni', skin: '#8d5524', hair: '#09090b', shirt: '#f59e0b', hat: 'glasses' },
    { id: 'vera', name: 'Vera', skin: '#fde2c4', hair: '#06b6d4', shirt: '#334155', hat: 'none' }
  ],

  upgrades: [
    { id: 'fast_fryer', name: 'Freidora Turbo', desc: 'Los snacks se cocinan un 25% más rápido.', cost: 45 },
    { id: 'neon_vibes', name: 'Luces Neón VIP', desc: 'Los clientes tienen más paciencia.', cost: 55 },
    { id: 'tip_jar', name: 'Tarro de Propinas Pro', desc: '+$5 extra en cada pedido muy bien servido.', cost: 70 }
  ]
};

// ---- Progresión ----
window.BUNKER_PROGRESS = (() => {
  const D = window.BUNKER_DATA;
  function levelOk(unlock, day, pts) {
    return day >= unlock && pts >= (unlock - 1) * D.PTS_PER_LEVEL;
  }
  function isUnlocked(item, day, pts) {
    return levelOk(item.unlock || 1, day, pts);
  }
  function unlockedIds(day, pts) {
    const out = new Set();
    ['glasses', 'liquids', 'drinks', 'snacks', 'garnishes', 'sauces'].forEach((k) => {
      D[k].forEach((it) => { if (isUnlocked(it, day, pts)) out.add(k + ':' + it.id); });
    });
    if (levelOk(D.features.shaker, day, pts)) out.add('feature:shaker');
    return out;
  }
  function labelFor(key) {
    const [kind, id] = key.split(':');
    if (kind === 'feature') return '🍸 Coctelera (agitar tragos)';
    const map = { glasses: 'Vaso', liquids: 'Bebida', drinks: 'Trago', snacks: 'Snack', garnishes: 'Decoración', sauces: 'Salsa' };
    const it = D[kind].find((x) => x.id === id);
    return `${map[kind]}: ${it.icon || ''} ${it.name}`;
  }
  return { isUnlocked, unlockedIds, labelFor };
})();
