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
