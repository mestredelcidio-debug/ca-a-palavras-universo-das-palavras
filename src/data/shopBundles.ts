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

/** Recompensas Poki: progresso acumulado por combo e repetível após o resgate. */
export interface VideoRewardBundle {
  id: string; name: string; description: string; highlight: string;
  videosRequired: number; coinsReward: number; contents: ShopBundleContent[];
}
export const VIDEO_REWARD_BUNDLES: VideoRewardBundle[] = [
 { id:'video_bundle_cadete', name:'Super Combo Cadete', description:'Seu primeiro grande reforço: ferramentas equilibradas e moedas extras.', highlight:'5 VÍDEOS · 10 ITENS', videosRequired:5, coinsReward:100, contents:[
  {itemId:'radar_letras',quantity:2,label:'2 Telescópios Orbitais'},{itemId:'bussola_direcao',quantity:2,label:'2 Navegadores Astrais'},{itemId:'escudo_protecao',quantity:2,label:'2 Escudos Gravitacionais'},{itemId:'visao_raiox',quantity:2,label:'2 Clarões de Supernova'},{itemId:'varinha_magica',quantity:2,label:'2 Varinhas Cósmicas'}]},
 { id:'video_bundle_explorer', name:'Super Combo Explorador', description:'Mais recursos para localizar palavras e superar obstáculos.', highlight:'6 VÍDEOS · 13 ITENS', videosRequired:6, coinsReward:150, contents:[
  {itemId:'radar_letras',quantity:3,label:'3 Telescópios Orbitais'},{itemId:'bussola_direcao',quantity:2,label:'2 Navegadores Astrais'},{itemId:'escudo_protecao',quantity:2,label:'2 Escudos Gravitacionais'},{itemId:'visao_raiox',quantity:3,label:'3 Clarões de Supernova'},{itemId:'varinha_magica',quantity:3,label:'3 Varinhas Cósmicas'}]},
 { id:'video_bundle_guardian', name:'Super Combo Guardião', description:'Uma reserva reforçada de proteção, orientação e poderes especiais.', highlight:'7 VÍDEOS · 16 ITENS', videosRequired:7, coinsReward:200, contents:[
  {itemId:'radar_letras',quantity:3,label:'3 Telescópios Orbitais'},{itemId:'bussola_direcao',quantity:3,label:'3 Navegadores Astrais'},{itemId:'escudo_protecao',quantity:4,label:'4 Escudos Gravitacionais'},{itemId:'visao_raiox',quantity:3,label:'3 Clarões de Supernova'},{itemId:'varinha_magica',quantity:3,label:'3 Varinhas Cósmicas'}]},
 { id:'video_bundle_supernova', name:'Super Combo Supernova', description:'Um arsenal completo para revelar letras e resolver fases difíceis.', highlight:'8 VÍDEOS · 19 ITENS', videosRequired:8, coinsReward:250, contents:[
  {itemId:'radar_letras',quantity:4,label:'4 Telescópios Orbitais'},{itemId:'bussola_direcao',quantity:3,label:'3 Navegadores Astrais'},{itemId:'escudo_protecao',quantity:4,label:'4 Escudos Gravitacionais'},{itemId:'visao_raiox',quantity:4,label:'4 Clarões de Supernova'},{itemId:'varinha_magica',quantity:4,label:'4 Varinhas Cósmicas'}]},
 { id:'video_bundle_legendary', name:'Super Combo Lendário', description:'Uma coleção poderosa para exploradores que jogam com frequência.', highlight:'9 VÍDEOS · 25 ITENS', videosRequired:9, coinsReward:300, contents:[
  {itemId:'radar_letras',quantity:5,label:'5 Telescópios Orbitais'},{itemId:'bussola_direcao',quantity:5,label:'5 Navegadores Astrais'},{itemId:'escudo_protecao',quantity:5,label:'5 Escudos Gravitacionais'},{itemId:'visao_raiox',quantity:5,label:'5 Clarões de Supernova'},{itemId:'varinha_magica',quantity:5,label:'5 Varinhas Cósmicas'}]},
 { id:'video_bundle_mega', name:'Super Combo Mega', description:'A maior reserva de equipamentos e moedas entre os combos de vídeo.', highlight:'10 VÍDEOS · 30 ITENS', videosRequired:10, coinsReward:400, contents:[
  {itemId:'radar_letras',quantity:6,label:'6 Telescópios Orbitais'},{itemId:'bussola_direcao',quantity:6,label:'6 Navegadores Astrais'},{itemId:'escudo_protecao',quantity:6,label:'6 Escudos Gravitacionais'},{itemId:'visao_raiox',quantity:6,label:'6 Clarões de Supernova'},{itemId:'varinha_magica',quantity:6,label:'6 Varinhas Cósmicas'}]}
];
