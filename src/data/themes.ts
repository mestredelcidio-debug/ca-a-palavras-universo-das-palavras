import { ThemeConfig } from '../types/game';

export const THEMES: ThemeConfig[] = [
  {
    id: 'tropical', // keeping ID for saved settings compatibility
    name: 'Cosmos Infinito',
    description: 'Violeta estelar, ciano nebular e poeira cósmica luminosa',
    price: 0,
    backgroundClass: 'bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 text-indigo-50',
    gridBgClass: 'bg-indigo-950/70 border-indigo-700/40 shadow-indigo-950/50',
    cellBgClass: 'bg-indigo-900/40 hover:bg-indigo-800/60 active:bg-indigo-700/80 border-indigo-700/30 text-indigo-100',
    cellTextClass: 'text-indigo-100',
    cardBgClass: 'bg-indigo-900/50 border-indigo-800/40',
    accentClass: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
    borderColorClass: 'border-indigo-700/40'
  },
  {
    id: 'praia',
    name: 'Nebulosa Mística',
    description: 'Azul ciano profundo, gases interestelares e estrelas cadentes',
    price: 150,
    backgroundClass: 'bg-gradient-to-br from-sky-950 via-cyan-950 to-slate-950 text-cyan-50',
    gridBgClass: 'bg-sky-950/70 border-cyan-700/40 shadow-sky-950/50',
    cellBgClass: 'bg-cyan-900/40 hover:bg-cyan-800/60 active:bg-cyan-700/80 border-cyan-700/30 text-cyan-100',
    cellTextClass: 'text-cyan-100',
    cardBgClass: 'bg-cyan-900/50 border-cyan-800/40',
    accentClass: 'bg-cyan-400 text-slate-950 hover:bg-cyan-300',
    borderColorClass: 'border-cyan-700/40'
  },
  {
    id: 'sunset',
    name: 'Clarão de Supernova',
    description: 'Tons dourados e âmbar de explosões estelares majestosas',
    price: 250,
    backgroundClass: 'bg-gradient-to-br from-amber-950 via-orange-950 to-purple-950 text-amber-50',
    gridBgClass: 'bg-amber-950/70 border-amber-700/40 shadow-amber-950/50',
    cellBgClass: 'bg-amber-900/40 hover:bg-amber-800/60 active:bg-amber-700/80 border-amber-700/30 text-amber-100',
    cellTextClass: 'text-amber-100',
    cardBgClass: 'bg-amber-900/50 border-amber-800/40',
    accentClass: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
    borderColorClass: 'border-amber-700/40'
  },
  {
    id: 'carnaval',
    name: 'Galáxia de Andrômeda',
    description: 'Púrpura sideral, aglomerados estelares e auroras cósmicas',
    price: 350,
    backgroundClass: 'bg-gradient-to-br from-fuchsia-950 via-purple-950 to-slate-950 text-fuchsia-50',
    gridBgClass: 'bg-purple-950/70 border-fuchsia-700/40 shadow-fuchsia-950/50',
    cellBgClass: 'bg-fuchsia-900/40 hover:bg-fuchsia-800/60 active:bg-fuchsia-700/80 border-fuchsia-700/30 text-fuchsia-100',
    cellTextClass: 'text-fuchsia-100',
    cardBgClass: 'bg-fuchsia-900/50 border-fuchsia-800/40',
    accentClass: 'bg-fuchsia-400 text-slate-950 hover:bg-fuchsia-300',
    borderColorClass: 'border-fuchsia-700/40'
  },
  {
    id: 'dark',
    name: 'Vácuo Espacial Profundo',
    description: 'Preto cósmico absoluto com estrelas prateadas de alto foco',
    price: 200,
    backgroundClass: 'bg-slate-950 text-slate-100',
    gridBgClass: 'bg-slate-900/80 border-slate-800 shadow-black/80',
    cellBgClass: 'bg-slate-800/60 hover:bg-slate-700/70 active:bg-slate-600 border-slate-700 text-slate-100',
    cellTextClass: 'text-slate-100',
    cardBgClass: 'bg-slate-900 border-slate-800',
    accentClass: 'bg-indigo-500 text-white hover:bg-indigo-400',
    borderColorClass: 'border-slate-800'
  }
];

export interface AvatarOption {
  id: string;
  name: string;
  description: string;
  emoji: string;
  imagePath: string;
  imageIndex: number;
  price: number;
  rarity: 'Comum' | 'Raro' | 'Épico' | 'Lendário';
  powerName: string;
  powerDescription: string;
}

// Character portraits live in public/avatars and are shared by the shop and gameplay HUD.
export const AVATARS: AvatarOption[] = [
  { id: 'capivara', name: 'Astronauta Estelar', description: 'Explorador veterano das regiões desconhecidas do cosmos.', emoji: '🚀', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 0, price: 0, rarity: 'Comum', powerName: 'Pulso de Exploração', powerDescription: 'Revela a primeira letra de uma palavra ainda não encontrada.' },
  { id: 'tucano', name: 'Alienígena Amigável', description: 'Intérprete de sinais e linguagens de mundos distantes.', emoji: '👽', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 1, price: 250, rarity: 'Comum', powerName: 'Linguagem Universal', powerDescription: 'Destaca uma palavra pendente na lista para orientar sua busca.' },
  { id: 'arara', name: 'Sonda Espacial IA', description: 'Unidade autônoma de análise e reconhecimento de padrões.', emoji: '🤖', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 2, price: 450, rarity: 'Raro', powerName: 'Varredura de Dados', powerDescription: 'Ilumina as letras iniciais das palavras restantes por alguns segundos.' },
  { id: 'onca', name: 'Cometa Cintilante', description: 'Viajante de alta velocidade que atravessa sistemas estelares.', emoji: '☄️', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 3, price: 500, rarity: 'Raro', powerName: 'Aceleração Orbital', powerDescription: 'Adiciona 15 segundos nos modos cronometrados; em missões sem cronômetro, revela a primeira letra de uma palavra pendente.' },
  { id: 'boto', name: 'Telescópio Orbital', description: 'Observatório móvel capaz de localizar sinais em longas distâncias.', emoji: '🔭', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 4, price: 550, rarity: 'Raro', powerName: 'Foco de Longo Alcance', powerDescription: 'Marca a primeira letra de uma palavra ainda escondida.' },
  { id: 'preguica', name: 'Gatinho Cósmico', description: 'Companheiro silencioso que mantém a calma sob pressão.', emoji: '🐈', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 5, price: 350, rarity: 'Comum', powerName: 'Instinto de Proteção', powerDescription: 'Ativa um escudo que absorve o próximo erro.' },
  { id: 'mago_cosmico', name: 'Mago das Galáxias', description: 'Mestre das forças arcanas que atravessam o espaço profundo.', emoji: '🧙', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 6, price: 900, rarity: 'Épico', powerName: 'Feitiço Estelar', powerDescription: 'Revela as iniciais de todas as palavras restantes por alguns segundos.' },
  { id: 'cavaleira_estelar', name: 'Cavaleira Estelar', description: 'Defensora de antigas rotas e civilizações espaciais.', emoji: '🛡️', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 7, price: 1100, rarity: 'Épico', powerName: 'Escudo Guardião', powerDescription: 'Ativa proteção contra um erro e restaura as vidas do modo Sobrevivência.' },
  { id: 'comandante_estelar', name: 'Comandante das Estrelas', description: 'Líder de expedições nas fronteiras da galáxia.', emoji: '✦', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 8, price: 1200, rarity: 'Épico', powerName: 'Comando Tático', powerDescription: 'Adiciona 15 segundos ao cronômetro nos modos com tempo.' },
  { id: 'cientista_quantica', name: 'Cientista Quântica', description: 'Especialista em matéria, energia e padrões subatômicos.', emoji: '⌬', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 9, price: 1300, rarity: 'Épico', powerName: 'Análise Quântica', powerDescription: 'Destaca uma palavra pendente para facilitar a identificação.' },
  { id: 'assassino_vazio', name: 'Assassino do Vazio', description: 'Operador furtivo treinado para agir nas zonas mais hostis.', emoji: '◆', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 10, price: 1000, rarity: 'Épico', powerName: 'Marca das Sombras', powerDescription: 'Realça as letras iniciais das palavras restantes por alguns segundos.' },
  { id: 'rei_celestial', name: 'Rei Celestial', description: 'Soberano de uma antiga dinastia que domina os mapas estelares.', emoji: '♛', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 11, price: 1800, rarity: 'Lendário', powerName: 'Tributo Real', powerDescription: 'Concede 25 moedas ao ativar sua habilidade uma vez na missão.' },
  { id: 'nomade_estelar', name: 'Nômade Estelar', description: 'Viajante independente que sobrevive nos confins do universo.', emoji: '◇', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 12, price: 800, rarity: 'Raro', powerName: 'Reserva de Sobrevivência', powerDescription: 'Adiciona 20 segundos nos modos cronometrados; em missões sem cronômetro, revela a primeira letra de uma palavra pendente.' },
  { id: 'androide_cristal', name: 'Androide de Cristal', description: 'Inteligência sintética com sensores de precisão cristalina.', emoji: '⬡', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 13, price: 1400, rarity: 'Épico', powerName: 'Sensor Prismático', powerDescription: 'Marca a primeira letra de uma palavra ainda não encontrada.' },
  { id: 'guerreiro_fenix', name: 'Guerreiro Fênix', description: 'Combatente lendário que renasce mesmo após grandes derrotas.', emoji: '✹', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 14, price: 1900, rarity: 'Lendário', powerName: 'Última Chama', powerDescription: 'Restaura as vidas do modo Sobrevivência e ativa um escudo contra um erro.' },
  { id: 'tita_runas', name: 'Titã das Runas', description: 'Guardião ancestral protegido por inscrições de energia.', emoji: 'ᚱ', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 15, price: 2000, rarity: 'Lendário', powerName: 'Força Ancestral', powerDescription: 'Ativa um escudo que absorve o próximo erro.' },
  { id: 'corsario_galactico', name: 'Corsário Galáctico', description: 'Caçador de relíquias que conhece rotas esquecidas.', emoji: '⚓', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 16, price: 850, rarity: 'Raro', powerName: 'Recompensa do Caçador', powerDescription: 'Concede 15 moedas ao ativar sua habilidade uma vez na missão.' },
  { id: 'druida_nebular', name: 'Druida Nebular', description: 'Guardião de ecossistemas raros e da energia das nebulosas.', emoji: '❖', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 17, price: 1250, rarity: 'Épico', powerName: 'Harmonia Natural', powerDescription: 'Destaca uma palavra pendente na lista para orientar sua busca.' },
  { id: 'engenheira_orbital', name: 'Engenheira Orbital', description: 'Especialista em sistemas, ferramentas e tecnologia de campo.', emoji: '⌘', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 18, price: 950, rarity: 'Raro', powerName: 'Recurso Extra', powerDescription: 'Marca a primeira letra de uma palavra ainda escondida.' },
  { id: 'cavaleiro_vazio', name: 'Cavaleiro do Vazio', description: 'Guerreiro de elite envolto em energia sombria e gravitacional.', emoji: '◈', imagePath: '/avatars/cinematic-atlas.webp', imageIndex: 19, price: 2100, rarity: 'Lendário', powerName: 'Domínio das Sombras', powerDescription: 'Realça as letras iniciais das palavras restantes por alguns segundos.' }
];

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  icon: string;
}

export const ACHIEVEMENTS: AchievementItem[] = [
  {
    id: 'first_word',
    title: 'Primeira Estrela',
    description: 'Encontre sua primeira palavra no cosmos',
    rewardCoins: 50,
    icon: 'Target'
  },
  {
    id: 'words_25',
    title: 'Olho de Telescópio',
    description: 'Encontre 25 palavras cósmicas no total',
    rewardCoins: 120,
    icon: 'Eye'
  },
  {
    id: 'words_100',
    title: 'Dicionário do Universo',
    description: 'Encontre 100 palavras no total',
    rewardCoins: 300,
    icon: 'BookOpen'
  },
  {
    id: 'levels_5',
    title: 'Navegador Galáctico',
    description: 'Complete 5 fases de exploração estelar',
    rewardCoins: 150,
    icon: 'Compass'
  },
  {
    id: 'daily_first',
    title: 'Missão Orbital Diária',
    description: 'Complete com sucesso um Desafio Diário Estelar',
    rewardCoins: 200,
    icon: 'CalendarCheck'
  },
  {
    id: 'streak_3',
    title: 'Órbita Perfeita',
    description: 'Mantenha 3 dias consecutivos de expedição espacial',
    rewardCoins: 400,
    icon: 'Flame'
  },
  {
    id: 'hard_puzzle',
    title: 'Mestre da Gravidade',
    description: 'Vença uma partida no nível Difícil ou Especialista',
    rewardCoins: 250,
    icon: 'Award'
  },
  {
    id: 'no_hints',
    title: 'Gênio Cósmico',
    description: 'Vença qualquer partida sem usar nenhum instrumento de apoio',
    rewardCoins: 200,
    icon: 'Zap'
  }
];
