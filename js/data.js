window.BUNKER_DATA = {
  glasses: [
    { id: 'highball', name: 'Vaso Largo', icon: '🥛' },
    { id: 'cocktail', name: 'Copa Martini', icon: '🍸' },
    { id: 'pinta', name: 'Chopp Pinta', icon: '🍺' },
    { id: 'oldfashioned', name: 'Vaso Corto', icon: '🥃' }
  ],

  liquids: [
    { id: 'ron', name: 'Ron Dorado', color: '#c27829' },
    { id: 'vodka', name: 'Vodka', color: '#dbeafe' },
    { id: 'tequila', name: 'Tequila', color: '#fde68a' },
    { id: 'fernet', name: 'Fernet', color: '#3b1f14' },
    { id: 'cerveza', name: 'Cerveza IPA', color: '#f59e0b' },
    { id: 'cola', name: 'Cola', color: '#291711' },
    { id: 'naranja', name: 'Jugo Naranja', color: '#fb923c' },
    { id: 'limon', name: 'Jugo Limón', color: '#bef264' },
    { id: 'granadina', name: 'Granadina', color: '#e11d48' },
    { id: 'tonica', name: 'Agua Tónica', color: '#e0f2fe' }
  ],

  drinks: [
    {
      id: 'cuba_libre',
      name: 'Cuba Libre',
      glass: 'highball',
      ice: true,
      shaken: false,
      ingredients: [
        { id: 'ron', pct: 35 },
        { id: 'cola', pct: 65 }
      ],
      defaultGarnish: 'limon'
    },
    {
      id: 'fernet_cola',
      name: 'Fernet con Cola',
      glass: 'highball',
      ice: true,
      shaken: false,
      ingredients: [
        { id: 'fernet', pct: 30 },
        { id: 'cola', pct: 70 }
      ],
      defaultGarnish: 'none'
    },
    {
      id: 'tequila_sunrise',
      name: 'Tequila Sunrise',
      glass: 'highball',
      ice: true,
      shaken: true,
      ingredients: [
        { id: 'tequila', pct: 30 },
        { id: 'naranja', pct: 50 },
        { id: 'granadina', pct: 20 }
      ],
      defaultGarnish: 'cereza'
    },
    {
      id: 'destornillador',
      name: 'Destornillador',
      glass: 'oldfashioned',
      ice: true,
      shaken: false,
      ingredients: [
        { id: 'vodka', pct: 35 },
        { id: 'naranja', pct: 65 }
      ],
      defaultGarnish: 'limon'
    },
    {
      id: 'vodka_tonic',
      name: 'Vodka Tonic',
      glass: 'oldfashioned',
      ice: true,
      shaken: false,
      ingredients: [
        { id: 'vodka', pct: 35 },
        { id: 'tonica', pct: 65 }
      ],
      defaultGarnish: 'limon'
    },
    {
      id: 'pinta_ipa',
      name: 'Pinta Artesanal',
      glass: 'pinta',
      ice: false,
      shaken: false,
      ingredients: [
        { id: 'cerveza', pct: 100 }
      ],
      defaultGarnish: 'none'
    },
    {
      id: 'bunker_sour',
      name: 'Bunker Sour',
      glass: 'cocktail',
      ice: false,
      shaken: true,
      ingredients: [
        { id: 'ron', pct: 45 },
        { id: 'limon', pct: 35 },
        { id: 'granadina', pct: 20 }
      ],
      defaultGarnish: 'sombrilla'
    },
    {
      id: 'mojito_express',
      name: 'Ron & Limón',
      glass: 'cocktail',
      ice: false,
      shaken: true,
      ingredients: [
        { id: 'ron', pct: 40 },
        { id: 'limon', pct: 30 },
        { id: 'tonica', pct: 30 }
      ],
      defaultGarnish: 'menta'
    }
  ],

  snacks: [
    { id: 'papas', name: 'Papas Fritas', icon: '🍟', cookTime: 6.5 },
    { id: 'aros', name: 'Aros de Cebolla', icon: '🧅', cookTime: 7.0 },
    { id: 'alitas', name: 'Alitas Crispy', icon: '🍗', cookTime: 8.5 },
    { id: 'tequenos', name: 'Bastones Queso', icon: '🧀', cookTime: 6.0 },
    { id: 'nachos', name: 'Nachos Bunker', icon: '🌮', cookTime: 5.0 }
  ],

  garnishes: [
    { id: 'none', name: 'Sin deco', icon: '🚫' },
    { id: 'limon', name: 'Rodaja Limón', icon: '🍋' },
    { id: 'cereza', name: 'Cereza', icon: '🍒' },
    { id: 'menta', name: 'Hojita Menta', icon: '🌿' },
    { id: 'sombrilla', name: 'Sombrillita', icon: '☂️' }
  ],

  sauces: [
    { id: 'none', name: 'Sin salsa', icon: '🚫', color: 'transparent' },
    { id: 'cheddar', name: 'Cheddar', icon: '🧀', color: '#f59e0b' },
    { id: 'ketchup', name: 'Ketchup', icon: '🍅', color: '#dc2626' },
    { id: 'alioli', name: 'Alioli', icon: '🧄', color: '#fef9c3' },
    { id: 'picante', name: 'Salsa Brava', icon: '🌶️', color: '#991b1b' }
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
    {
      id: 'fast_fryer',
      name: 'Freidora Turbo',
      desc: 'Los snacks se cocinan un 25% más rápido.',
      cost: 45
    },
    {
      id: 'neon_vibes',
      name: 'Luces Neón VIP',
      desc: 'Los clientes tienen un 30% más de paciencia en la barra.',
      cost: 55
    },
    {
      id: 'tip_jar',
      name: 'Tarro de Propinas Pro',
      desc: 'Ganas +$5 extra en cada pedido bien servido (+80%).',
      cost: 70
    }
  ]
};
