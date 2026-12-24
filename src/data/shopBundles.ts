export interface ShopBundleContent {
  itemId: string;
  quantity: number;
  label: string;
}

export interface ShopBundle {
  id: string;
  name: string;
  description: string;
  cost: number;
  contents: ShopBundleContent[];
  highlight: string;
}

export const SHOP_BUNDLES: ShopBundle[] = [
  {
    id: 'bundle_explorer',
    name: 'Cápsula Explorador',
    description: 'Um kit direto ao ponto para encontrar palavras escondidas.',
    cost: 55,
    highlight: 'ECONOMIZE 5 MOEDAS',
    contents: [
      { itemId: 'radar_letras', quantity: 1, label: '1 Telescópio Orbital' },
      { itemId: 'bussola_direcao', quantity: 1, label: '1 Navegador Astral' }
    ]
  },
  {
    id: 'bundle_survival',
    name: 'Cápsula Sobrevivência',
    description: 'Recursos para escapar de situações difíceis.',
    cost: 80,
    highlight: 'ECONOMIZE 10 MOEDAS',
    contents: [
      { itemId: 'escudo_protecao', quantity: 1, label: '1 Escudo Gravitacional' },
      { itemId: 'varinha_magica', quantity: 1, label: '1 Varinha Cósmica' }
    ]
  },
  {
    id: 'bundle_supernova',
    name: 'Cápsula Supernova',
    description: 'Um pulso de energia para revelar várias iniciais.',
    cost: 95,
    highlight: 'ECONOMIZE 15 MOEDAS',
    contents: [
      { itemId: 'visao_raiox', quantity: 2, label: '2 Clarões de Supernova' },
      { itemId: 'radar_letras', quantity: 1, label: '1 Telescópio Orbital' }
    ]
  }
];

/**
 * Two-phase rewarded video combos (available on Poki Web and Android):
 * - Phase 1 (first claim): 5–10 videos -> character (avatar) + theme + coins + items.
 * - Phase 2 (after first claim): automatically updates to 2 or 3 videos -> coins + items only.
 */
export interface VideoRewardBundle {
  id: string;
  name: string;
  description: string;
  highlight: string;
  repeatHighlight: string;
  repeatDescription: string;
  firstVideosRequired: number;
  repeatVideosRequired: number;
  firstCoinsReward: number;
  repeatCoinsReward: number;
  avatarId: string;
  avatarName: string;
  themeId: string;
  themeName: string;
  firstContents: ShopBundleContent[];
  repeatContents: ShopBundleContent[];
}

export const VIDEO_REWARD_BUNDLES: VideoRewardBundle[] = [
  {
    id: 'video_bundle_cadete',
    name: 'Super Combo Cadete',
    description: 'Assista 5 vídeos para ganhar personagem, tema, moedas e itens do jogo.',
    highlight: '5 VÍDEOS · SUPER COMBO',
    repeatHighlight: 'ATUALIZADO · 2 VÍDEOS',
    repeatDescription: 'Combo atualizado! Assista 2 vídeos para ganhar moedas e itens do jogo.',
    firstVideosRequired: 5,
    repeatVideosRequired: 2,
    firstCoinsReward: 150,
    repeatCoinsReward: 60,
    avatarId: 'tucano',
    avatarName: 'Alienígena Amigável',
    themeId: 'praia',
    themeName: 'Nebulosa Mística',
    firstContents: [
      { itemId: 'radar_letras', quantity: 2, label: '2 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 2, label: '2 Navegadores Astrais' },
      { itemId: 'escudo_protecao', quantity: 2, label: '2 Escudos Gravitacionais' },
    ],
    repeatContents: [
      { itemId: 'radar_letras', quantity: 1, label: '1 Telescópio Orbital' },
      { itemId: 'bussola_direcao', quantity: 1, label: '1 Navegador Astral' },
      { itemId: 'escudo_protecao', quantity: 1, label: '1 Escudo Gravitacional' },
    ],
  },
  {
    id: 'video_bundle_explorer',
    name: 'Super Combo Explorador',
    description: 'Assista 6 vídeos para ganhar personagem, tema, moedas e itens do jogo.',
    highlight: '6 VÍDEOS · SUPER COMBO',
    repeatHighlight: 'ATUALIZADO · 2 VÍDEOS',
    repeatDescription: 'Combo atualizado! Assista 2 vídeos para ganhar moedas e itens do jogo.',
    firstVideosRequired: 6,
    repeatVideosRequired: 2,
    firstCoinsReward: 200,
    repeatCoinsReward: 80,
    avatarId: 'arara',
    avatarName: 'Sonda Espacial IA',
    themeId: 'sunset',
    themeName: 'Clarão de Supernova',
    firstContents: [
      { itemId: 'radar_letras', quantity: 3, label: '3 Telescópios Orbitais' },
      { itemId: 'visao_raiox', quantity: 2, label: '2 Clarões de Supernova' },
      { itemId: 'varinha_magica', quantity: 2, label: '2 Varinhas Cósmicas' },
    ],
    repeatContents: [
      { itemId: 'radar_letras', quantity: 2, label: '2 Telescópios Orbitais' },
      { itemId: 'visao_raiox', quantity: 1, label: '1 Clarão de Supernova' },
    ],
  },
  {
    id: 'video_bundle_guardian',
    name: 'Super Combo Guardião',
    description: 'Assista 7 vídeos para ganhar personagem, tema, moedas e itens do jogo.',
    highlight: '7 VÍDEOS · SUPER COMBO',
    repeatHighlight: 'ATUALIZADO · 3 VÍDEOS',
    repeatDescription: 'Combo atualizado! Assista 3 vídeos para ganhar moedas e itens do jogo.',
    firstVideosRequired: 7,
    repeatVideosRequired: 3,
    firstCoinsReward: 250,
    repeatCoinsReward: 100,
    avatarId: 'mago_cosmico',
    avatarName: 'Mago das Galáxias',
    themeId: 'aurora-nebular',
    themeName: 'Aurora Nebular',
    firstContents: [
      { itemId: 'escudo_protecao', quantity: 4, label: '4 Escudos Gravitacionais' },
      { itemId: 'varinha_magica', quantity: 3, label: '3 Varinhas Cósmicas' },
      { itemId: 'bussola_direcao', quantity: 2, label: '2 Navegadores Astrais' },
    ],
    repeatContents: [
      { itemId: 'escudo_protecao', quantity: 2, label: '2 Escudos Gravitacionais' },
      { itemId: 'varinha_magica', quantity: 1, label: '1 Varinha Cósmica' },
    ],
  },
  {
    id: 'video_bundle_supernova',
    name: 'Super Combo Supernova',
    description: 'Assista 8 vídeos para ganhar personagem, tema, moedas e itens do jogo.',
    highlight: '8 VÍDEOS · SUPER COMBO',
    repeatHighlight: 'ATUALIZADO · 3 VÍDEOS',
    repeatDescription: 'Combo atualizado! Assista 3 vídeos para ganhar moedas e itens do jogo.',
    firstVideosRequired: 8,
    repeatVideosRequired: 3,
    firstCoinsReward: 300,
    repeatCoinsReward: 120,
    avatarId: 'cavaleira_estelar',
    avatarName: 'Cavaleira Estelar',
    themeId: 'marte-vermelho',
    themeName: 'Horizonte de Marte',
    firstContents: [
      { itemId: 'visao_raiox', quantity: 4, label: '4 Clarões de Supernova' },
      { itemId: 'escudo_protecao', quantity: 3, label: '3 Escudos Gravitacionais' },
      { itemId: 'radar_letras', quantity: 3, label: '3 Telescópios Orbitais' },
    ],
    repeatContents: [
      { itemId: 'visao_raiox', quantity: 2, label: '2 Clarões de Supernova' },
      { itemId: 'radar_letras', quantity: 1, label: '1 Telescópio Orbital' },
    ],
  },
  {
    id: 'video_bundle_legendary',
    name: 'Super Combo Lendário',
    description: 'Assista 9 vídeos para ganhar personagem, tema, moedas e itens do jogo.',
    highlight: '9 VÍDEOS · SUPER COMBO',
    repeatHighlight: 'ATUALIZADO · 3 VÍDEOS',
    repeatDescription: 'Combo atualizado! Assista 3 vídeos para ganhar moedas e itens do jogo.',
    firstVideosRequired: 9,
    repeatVideosRequired: 3,
    firstCoinsReward: 400,
    repeatCoinsReward: 150,
    avatarId: 'rei_celestial',
    avatarName: 'Rei Celestial',
    themeId: 'buraco-negro',
    themeName: 'Horizonte do Infinito',
    firstContents: [
      { itemId: 'radar_letras', quantity: 5, label: '5 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 4, label: '4 Navegadores Astrais' },
      { itemId: 'visao_raiox', quantity: 4, label: '4 Clarões de Supernova' },
    ],
    repeatContents: [
      { itemId: 'radar_letras', quantity: 2, label: '2 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 2, label: '2 Navegadores Astrais' },
    ],
  },
  {
    id: 'video_bundle_mega',
    name: 'Super Combo Mega',
    description: 'Assista 10 vídeos para ganhar personagem, tema, moedas e itens do jogo.',
    highlight: '10 VÍDEOS · SUPER COMBO',
    repeatHighlight: 'ATUALIZADO · 3 VÍDEOS',
    repeatDescription: 'Combo atualizado! Assista 3 vídeos para ganhar moedas e itens do jogo.',
    firstVideosRequired: 10,
    repeatVideosRequired: 3,
    firstCoinsReward: 500,
    repeatCoinsReward: 200,
    avatarId: 'guerreiro_fenix',
    avatarName: 'Guerreiro Fênix',
    themeId: 'cristal-prisma',
    themeName: 'Cavernas Prismáticas',
    firstContents: [
      { itemId: 'radar_letras', quantity: 6, label: '6 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 5, label: '5 Navegadores Astrais' },
      { itemId: 'escudo_protecao', quantity: 5, label: '5 Escudos Gravitacionais' },
      { itemId: 'visao_raiox', quantity: 5, label: '5 Clarões de Supernova' },
      { itemId: 'varinha_magica', quantity: 5, label: '5 Varinhas Cósmicas' },
    ],
    repeatContents: [
      { itemId: 'radar_letras', quantity: 2, label: '2 Telescópios Orbitais' },
      { itemId: 'escudo_protecao', quantity: 2, label: '2 Escudos Gravitacionais' },
      { itemId: 'varinha_magica', quantity: 1, label: '1 Varinha Cósmica' },
    ],
  },
];