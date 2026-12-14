export interface CoinPackBonusItem {
  itemId: string;
  quantity: number;
  label: string;
}

export interface CoinPack {
  id: string;
  number: number;
  name: string;
  description: string;
  priceLabel: string;
  coins: number;
  bonusItems: CoinPackBonusItem[];
  avatarIds: string[];
  themeIds?: string[];
  ribbon?: string;
  featured?: boolean;
}

/**
 * Catálogo comercial proposto. Os preços são valores de apresentação;
 * a cobrança real depende da integração com Google Play Billing.
 */
export const COIN_PACKS: CoinPack[] = [
  {
    id: 'coins_faisca',
    number: 1,
    name: 'Pacote Faísca',
    description: 'Uma primeira carga para começar a equipar sua expedição.',
    priceLabel: 'R$ 4,90',
    coins: 500,
    bonusItems: [
      { itemId: 'radar_letras', quantity: 2, label: 'Telescópio Orbital' },
      { itemId: 'bussola_direcao', quantity: 1, label: 'Navegador Astral' }
    ],
    avatarIds: ['tucano']
  },
  {
    id: 'coins_explorador',
    number: 2,
    name: 'Pacote Explorador',
    description: 'Mais moedas e ferramentas para avançar com segurança.',
    priceLabel: 'R$ 9,90',
    coins: 1200,
    bonusItems: [
      { itemId: 'radar_letras', quantity: 3, label: 'Telescópio Orbital' },
      { itemId: 'escudo_protecao', quantity: 2, label: 'Escudo Gravitacional' },
      { itemId: 'dica_primeiras_letras', quantity: 2, label: 'Dicas de Primeiras Letras' }
    ],
    avatarIds: ['arara', 'preguica']
  },
  {
    id: 'coins_aventureiro',
    number: 3,
    name: 'Pacote Aventureiro',
    description: 'Um reforço para quem já está explorando os modos especiais.',
    priceLabel: 'R$ 19,90',
    coins: 2800,
    bonusItems: [
      { itemId: 'varinha_magica', quantity: 3, label: 'Varinha Cósmica' },
      { itemId: 'visao_raiox', quantity: 3, label: 'Clarão de Supernova' },
      { itemId: 'tempo_extra_fase', quantity: 3, label: 'Tempo Extra por Fase' }
    ],
    avatarIds: ['onca', 'boto']
  },
  {
    id: 'coins_guardiao',
    number: 4,
    name: 'Pacote Guardião',
    description: 'Proteção reforçada, poderes especiais e novos companheiros.',
    priceLabel: 'R$ 29,90',
    coins: 5000,
    bonusItems: [
      { itemId: 'escudo_protecao', quantity: 5, label: 'Escudo Gravitacional' },
      { itemId: 'escudo_vidas_extras', quantity: 3, label: 'Vidas Extras + Escudo' },
      { itemId: 'estabilizador_grid', quantity: 3, label: 'Estabilizador de Grid' }
    ],
    avatarIds: ['mago_cosmico', 'cavaleira_estelar'],
    themeIds: ['buraco-negro']
  },
  {
    id: 'coins_lendario',
    number: 5,
    name: 'Pacote Lendário',
    description: 'Uma reserva poderosa para encarar desafios de alto nível.',
    priceLabel: 'R$ 49,90',
    coins: 9000,
    bonusItems: [
      { itemId: 'varinha_magica', quantity: 6, label: 'Varinha Cósmica' },
      { itemId: 'radar_letras', quantity: 6, label: 'Telescópio Orbital' },
      { itemId: 'bonus_chefao_30s', quantity: 3, label: 'Bônus de 30s contra o Chefão' },
      { itemId: 'dicionario_rapido', quantity: 3, label: 'Dicionário Rápido' }
    ],
    avatarIds: ['comandante_estelar', 'cientista_quantica'],
    themeIds: ['cristal-prisma']
  },
  {
    id: 'coins_grande',
    number: 6,
    name: 'Grande Pacote',
    description: 'Uma carga robusta de moedas, itens e personagens para ampliar sua coleção.',
    priceLabel: 'R$ 79,90',
    coins: 16000,
    bonusItems: [
      { itemId: 'varinha_magica', quantity: 8, label: 'Varinha Cósmica' },
      { itemId: 'escudo_protecao', quantity: 8, label: 'Escudo Gravitacional' },
      { itemId: 'estabilizador_grid', quantity: 6, label: 'Estabilizador de Grid' },
      { itemId: 'bonus_chefao_30s', quantity: 5, label: 'Bônus de 30s contra o Chefão' }
    ],
    avatarIds: ['assassino_vazio', 'nomade_estelar', 'corsario_galactico'],
    themeIds: ['lua-sangue'],
    ribbon: 'GRANDE PACOTE',
    featured: true
  },
  {
    id: 'coins_super',
    number: 7,
    name: 'Super Pacote',
    description: 'Uma das maiores reservas, com bônus generosos para sua jornada.',
    priceLabel: 'R$ 119,90',
    coins: 25000,
    bonusItems: [
      { itemId: 'varinha_magica', quantity: 12, label: 'Varinha Cósmica' },
      { itemId: 'visao_raiox', quantity: 12, label: 'Clarão de Supernova' },
      { itemId: 'escudo_vidas_extras', quantity: 8, label: 'Vidas Extras + Escudo' },
      { itemId: 'bonus_chefao_30s', quantity: 8, label: 'Bônus de 30s contra o Chefão' }
    ],
    avatarIds: ['androide_cristal', 'druida_nebular', 'engenheira_orbital'],
    themeIds: ['jardim-alienigena'],
    ribbon: 'SUPER PACOTE',
    featured: true
  },
  {
    id: 'coins_mega',
    number: 8,
    name: 'Mega Pacote',
    description: 'A coleção máxima: muitas moedas, arsenal reforçado e personagens lendários.',
    priceLabel: 'R$ 149,90',
    coins: 36000,
    bonusItems: [
      { itemId: 'varinha_magica', quantity: 18, label: 'Varinha Cósmica' },
      { itemId: 'radar_letras', quantity: 18, label: 'Telescópio Orbital' },
      { itemId: 'escudo_protecao', quantity: 15, label: 'Escudo Gravitacional' },
      { itemId: 'bonus_chefao_30s', quantity: 12, label: 'Bônus de 30s contra o Chefão' },
      { itemId: 'estabilizador_grid', quantity: 10, label: 'Estabilizador de Grid' }
    ],
    avatarIds: ['rei_celestial', 'guerreiro_fenix', 'tita_runas', 'cavaleiro_vazio'],
    themeIds: ['cidade-futurista'],
    ribbon: 'MEGA PACOTE',
    featured: true
  }
];
