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
 * Poki rewarded offers: each optional rewarded video unlocks exactly one
 * selected bundle. Do not chain several videos to gate a single reward.
 */
export interface VideoRewardBundle {
  id: string;
  name: string;
  description: string;
  highlight: string;
  contents: ShopBundleContent[];
}

export const VIDEO_REWARD_BUNDLES: VideoRewardBundle[] = [
  {
    id: 'video_bundle_starter',
    name: 'Super Combo Inicial',
    description: 'Um pequeno reforço para começar sua próxima exploração.',
    highlight: '1 VÍDEO · 5 ITENS',
    contents: [
      { itemId: 'radar_letras', quantity: 1, label: '1 Telescópio Orbital' },
      { itemId: 'bussola_direcao', quantity: 1, label: '1 Navegador Astral' },
      { itemId: 'escudo_protecao', quantity: 1, label: '1 Escudo Gravitacional' },
      { itemId: 'visao_raiox', quantity: 1, label: '1 Clarão de Supernova' },
      { itemId: 'varinha_magica', quantity: 1, label: '1 Varinha Cósmica' }
    ]
  },
  {
    id: 'video_bundle_explorer',
    name: 'Super Combo Explorador',
    description: 'Mais ferramentas para localizar letras e superar obstáculos.',
    highlight: '1 VÍDEO · 8 ITENS',
    contents: [
      { itemId: 'radar_letras', quantity: 2, label: '2 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 2, label: '2 Navegadores Astrais' },
      { itemId: 'escudo_protecao', quantity: 1, label: '1 Escudo Gravitacional' },
      { itemId: 'visao_raiox', quantity: 1, label: '1 Clarão de Supernova' },
      { itemId: 'varinha_magica', quantity: 2, label: '2 Varinhas Cósmicas' }
    ]
  },
  {
    id: 'video_bundle_supernova',
    name: 'Super Combo Supernova',
    description: 'Um arsenal equilibrado para revelar e resolver palavras.',
    highlight: '1 VÍDEO · 12 ITENS',
    contents: [
      { itemId: 'radar_letras', quantity: 3, label: '3 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 2, label: '2 Navegadores Astrais' },
      { itemId: 'escudo_protecao', quantity: 2, label: '2 Escudos Gravitacionais' },
      { itemId: 'visao_raiox', quantity: 2, label: '2 Clarões de Supernova' },
      { itemId: 'varinha_magica', quantity: 3, label: '3 Varinhas Cósmicas' }
    ]
  },
  {
    id: 'video_bundle_guardian',
    name: 'Super Combo Guardião',
    description: 'Uma reserva reforçada de proteção e poderes especiais.',
    highlight: '1 VÍDEO · 16 ITENS',
    contents: [
      { itemId: 'radar_letras', quantity: 3, label: '3 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 3, label: '3 Navegadores Astrais' },
      { itemId: 'escudo_protecao', quantity: 4, label: '4 Escudos Gravitacionais' },
      { itemId: 'visao_raiox', quantity: 3, label: '3 Clarões de Supernova' },
      { itemId: 'varinha_magica', quantity: 3, label: '3 Varinhas Cósmicas' }
    ]
  },
  {
    id: 'video_bundle_legendary',
    name: 'Super Combo Lendário',
    description: 'Um conjunto avançado para quem encara desafios frequentes.',
    highlight: '1 VÍDEO · 20 ITENS',
    contents: [
      { itemId: 'radar_letras', quantity: 4, label: '4 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 4, label: '4 Navegadores Astrais' },
      { itemId: 'escudo_protecao', quantity: 4, label: '4 Escudos Gravitacionais' },
      { itemId: 'visao_raiox', quantity: 4, label: '4 Clarões de Supernova' },
      { itemId: 'varinha_magica', quantity: 4, label: '4 Varinhas Cósmicas' }
    ]
  },
  {
    id: 'video_bundle_mega',
    name: 'Super Combo Mega',
    description: 'A maior reserva de equipamentos da Loja Cósmica por vídeo.',
    highlight: '1 VÍDEO · 25 ITENS',
    contents: [
      { itemId: 'radar_letras', quantity: 5, label: '5 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 5, label: '5 Navegadores Astrais' },
      { itemId: 'escudo_protecao', quantity: 5, label: '5 Escudos Gravitacionais' },
      { itemId: 'visao_raiox', quantity: 5, label: '5 Clarões de Supernova' },
      { itemId: 'varinha_magica', quantity: 5, label: '5 Varinhas Cósmicas' }
    ]
  }
];
