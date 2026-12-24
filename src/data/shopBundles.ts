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
 * Optional Poki rewarded offers. Each bundle is a separate, single-video reward:
 * Poki policy does not allow chaining multiple videos to unlock one reward.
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
    id: 'video_bundle_explorer',
    name: 'Super Combo Explorador',
    description: 'Equipamentos para encontrar palavras e escapar de erros.',
    highlight: '1 VÍDEO · 6 ITENS',
    contents: [
      { itemId: 'radar_letras', quantity: 3, label: '3 Telescópios Orbitais' },
      { itemId: 'bussola_direcao', quantity: 2, label: '2 Navegadores Astrais' },
      { itemId: 'escudo_protecao', quantity: 1, label: '1 Escudo Gravitacional' }
    ]
  },
  {
    id: 'video_bundle_supernova',
    name: 'Super Combo Supernova',
    description: 'Um arsenal de poderes para revelar e resolver palavras.',
    highlight: '1 VÍDEO · 10 ITENS',
    contents: [
      { itemId: 'visao_raiox', quantity: 4, label: '4 Clarões de Supernova' },
      { itemId: 'varinha_magica', quantity: 3, label: '3 Varinhas Cósmicas' },
      { itemId: 'radar_letras', quantity: 3, label: '3 Telescópios Orbitais' }
    ]
  },
  {
    id: 'video_bundle_legendary',
    name: 'Super Combo Lendário',
    description: 'O maior pacote de equipamentos da Loja Cósmica.',
    highlight: '1 VÍDEO · 20 ITENS',
    contents: [
      { itemId: 'varinha_magica', quantity: 4, label: '4 Varinhas Cósmicas' },
      { itemId: 'radar_letras', quantity: 4, label: '4 Telescópios Orbitais' },
      { itemId: 'visao_raiox', quantity: 4, label: '4 Clarões de Supernova' },
      { itemId: 'escudo_protecao', quantity: 4, label: '4 Escudos Gravitacionais' },
      { itemId: 'bussola_direcao', quantity: 4, label: '4 Navegadores Astrais' }
    ]
  }
];
