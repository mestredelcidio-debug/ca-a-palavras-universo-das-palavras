import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAPTERS, getChapterForLevel } from '../src/data/chapters.ts';
import { PLANETA_TERRA_MISSIONS } from '../src/data/planetEarthMissions.ts';
import { PLANETA_NATUREZA_MISSIONS } from '../src/data/planetNatureMissions.ts';
import { getWordsForLevel } from '../src/data/universeWordBank.ts';
import { generatePuzzle } from '../src/utils/puzzleGenerator.ts';
import { getWordLetters, normalizePtBr, normalizePtBrChar } from '../src/utils/text.ts';
import { DEFAULT_PROFILE, loadUserProfile, saveUserProfile } from '../src/utils/storage.ts';
import { AVATARS } from '../src/data/themes.ts';
import { GAME_MODES } from '../src/data/gameModes.ts';
import { IN_GAME_POWERUPS } from '../src/data/inGamePowerups.ts';
import { GLOBAL_MISSIONS, generateChapterMissions } from '../src/data/missions.ts';
import { SHOP_BUNDLES } from '../src/data/shopBundles.ts';

const TOTAL_LEVELS = 456;
assert.equal(getWordLetters('EL NIÑO').length, 6, 'A letra ñ deve ser preservada no tabuleiro');
const globalWords = new Set<string>();

function validateMissionCatalog(
  missions: Array<{ id: number; level: number; words: string[] }>,
  startLevel: number,
  label: string
) {
  assert.equal(missions.length, 100, label + ': deve conter 100 missões');
  missions.forEach((mission, index) => {
    assert.equal(mission.id, index + 1, label + ': ID fora de sequência');
    assert.equal(mission.level, startLevel + index, label + ': nível fora de sequência');
    assert.equal(mission.words.length, 6, label + ': cada missão deve ter seis palavras');
    const local = new Set(mission.words.map(normalizePtBr));
    assert.equal(local.size, 6, label + ': palavra repetida dentro da missão ' + mission.id);
  });
}

validateMissionCatalog(PLANETA_TERRA_MISSIONS, 257, 'Planeta Terra');
validateMissionCatalog(PLANETA_NATUREZA_MISSIONS, 357, 'Natureza');

assert.equal(CHAPTERS.length, 11, 'A campanha deve conter nove capítulos espaciais e dois mundos novos');
assert.equal(getChapterForLevel(1).id, 1);
assert.equal(getChapterForLevel(256).id, 9);
assert.equal(getChapterForLevel(257).id, 10);
assert.equal(getChapterForLevel(356).id, 10);
assert.equal(getChapterForLevel(357).id, 11);
assert.equal(getChapterForLevel(456).id, 11);

let generatedCount = 0;
let maxGridSize = 0;

for (let level = 1; level <= TOTAL_LEVELS; level++) {
  const chapter = getChapterForLevel(level);
  const expectedWordCount = level === 256 ? 5 : 6;
  const words = getWordsForLevel(chapter.themeCategory, level, 6);

  assert.equal(words.length, expectedWordCount, 'Quantidade de palavras incorreta na fase ' + level);
  assert.equal(new Set(words.map(normalizePtBr)).size, words.length, 'Duplicata na fase ' + level);

  for (const word of words) {
    const normalized = normalizePtBr(word);
    assert.ok(normalized.length >= 3, 'Palavra curta/inválida na fase ' + level + ': ' + word);
    assert.ok(!globalWords.has(normalized), 'Palavra repetida entre fases/mundos: ' + word);
    globalWords.add(normalized);
  }

  const seed = 1000 + level * 47;
  const puzzle = generatePuzzle(chapter.themeCategory, 'medium', seed, level);
  assert.equal(puzzle.words.length, expectedWordCount, 'O gerador perdeu palavras na fase ' + level);
  assert.equal(puzzle.grid.length, puzzle.size, 'Altura da grade incorreta na fase ' + level);
  assert.ok(puzzle.grid.every(row => row.length === puzzle.size), 'Grade não quadrada na fase ' + level);
  maxGridSize = Math.max(maxGridSize, puzzle.size);

  const generatedWords = new Set(puzzle.words.map(word => word.normalized));
  assert.deepEqual(
    [...generatedWords].sort(),
    words.map(normalizePtBr).sort(),
    'O gerador não preservou as palavras exatas da fase ' + level
  );

  for (const placed of puzzle.words) {
    assert.equal(placed.path.length, placed.normalized.length, 'Caminho incompleto: ' + placed.word);
    const spelled = placed.path
      .map(point => normalizePtBrChar(puzzle.grid[point.row][point.col]))
      .join('');
    assert.equal(spelled, placed.normalized, 'Palavra não confere com as letras da grade: ' + placed.word);
  }

  generatedCount++;
}

// Testa persistência e recuperação do perfil usando um localStorage simulado.
const memory = new Map<string, string>();
const fakeStorage = {
  get length() { return memory.size; },
  clear() { memory.clear(); },
  getItem(key: string) { return memory.has(key) ? memory.get(key)! : null; },
  key(index: number) { return [...memory.keys()][index] ?? null; },
  removeItem(key: string) { memory.delete(key); },
  setItem(key: string, value: string) { memory.set(key, String(value)); }
} as Storage;

Object.defineProperty(globalThis, 'window', { configurable: true, value: {} });
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: fakeStorage });

const profileAt357 = {
  ...DEFAULT_PROFILE,
  currentLevel: 357,
  completedLevels: { 356: { stars: 3, time: 75 } }
};
saveUserProfile(profileAt357);

const profileAt358 = {
  ...profileAt357,
  currentLevel: 358,
  completedLevels: {
    ...profileAt357.completedLevels,
    357: { stars: 2, time: 110 }
  }
};
saveUserProfile(profileAt358);
assert.equal(loadUserProfile().currentLevel, 358, 'O progresso mais recente não foi salvo');

fakeStorage.setItem('caca_palavras_profile_v2', '{json corrompido');
const recovered = loadUserProfile();
assert.equal(recovered.currentLevel, 357, 'O backup local não recuperou o progresso anterior');
assert.ok(recovered.completedLevels[356], 'O backup perdeu fases concluídas');
assert.equal(
  JSON.parse(fakeStorage.getItem('caca_palavras_profile_v2') || '{}').currentLevel,
  357,
  'O perfil recuperado não foi restaurado como perfil principal'
);

fakeStorage.setItem(
  'caca_palavras_profile_v2',
  JSON.stringify({ ...recovered, currentLevel: 999 })
);
assert.equal(loadUserProfile().currentLevel, 456, 'O limite de campanha salvo deve ser 456');

// Auditoria dos 20 avatares: catálogo, atlas cinematográfico, poderes e integrações.
assert.equal(AVATARS.length, 20, 'A loja deve disponibilizar exatamente 20 avatares');
const avatarAtlas = readFileSync('public/avatars/cinematic-atlas.webp');
assert.equal(avatarAtlas.subarray(0, 4).toString(), 'RIFF', 'Atlas de avatares não é um WebP válido');
assert.equal(avatarAtlas.subarray(8, 12).toString(), 'WEBP', 'Atlas de avatares não é um WebP válido');
assert.equal(new Set(AVATARS.map(avatar => avatar.id)).size, AVATARS.length, 'Há IDs de avatares duplicados');
const gameViewSource = readFileSync('src/components/GameView.tsx', 'utf8');
const shopSource = readFileSync('src/components/FullShopModal.tsx', 'utf8');
for (const avatar of AVATARS) {
  assert.ok(avatar.name.trim(), 'Avatar sem nome: ' + avatar.id);
  assert.ok(avatar.powerName.trim() && avatar.powerDescription.trim(), 'Avatar sem habilidade: ' + avatar.id);
  assert.ok(gameViewSource.includes("'" + avatar.id + "'"), 'Habilidade sem tratamento no jogo: ' + avatar.id);
  assert.equal(avatar.imagePath, '/avatars/cinematic-atlas.webp', 'Avatar sem atlas cinematográfico: ' + avatar.id);
  assert.ok(Number.isInteger(avatar.imageIndex) && avatar.imageIndex >= 0 && avatar.imageIndex < 20, 'Índice visual inválido: ' + avatar.id);
}
assert.ok(shopSource.includes('AVATARS.map'), 'A loja não está renderizando o catálogo de avatares');
assert.ok(shopSource.includes('item.imagePath'), 'A loja não exibe o retrato do avatar');
assert.ok(gameViewSource.includes('equippedAvatar.imagePath'), 'O HUD não exibe o avatar equipado');
assert.ok(gameViewSource.includes('setAvatarAbilityUsed(false)'), 'A habilidade não é liberada ao iniciar nova missão');
assert.ok(gameViewSource.includes('setAvatarPromptShown(false)'), 'O aviso de habilidade não reinicia na nova missão');

// Verificações de integração visual e progressão no código da aplicação.
const chaptersView = readFileSync('src/components/ChaptersView.tsx', 'utf8');
const gameApp = readFileSync('src/games/universo-das-palavras/UniversoGameApp.tsx', 'utf8');
assert.ok(chaptersView.includes('Mundo 1 · Palavras Espaciais'));
assert.ok(chaptersView.includes('Mundo 2 · Planeta Terra'));
assert.ok(chaptersView.includes('Mundo 3 · Natureza'));
assert.ok(chaptersView.includes('isUnlocked = isCompleted || lvl <= currentLevel'));
assert.ok(gameApp.includes('const MAX_CAMPAIGN_LEVEL = 456'));
assert.ok(gameApp.includes('const nextLvl = Math.min(level + 1, MAX_CAMPAIGN_LEVEL)'));
assert.ok(gameApp.includes('saveUserProfile(profile)'));
assert.ok(gameApp.includes('key={gameSessionId}'), 'Cada tentativa precisa montar uma nova sessão de jogo');
assert.ok(gameApp.includes('setGameSessionId(previous => previous + 1)'), 'A sessão não é renovada ao iniciar/repetir fases');

console.log(
  'AUDITORIA OK: 456 fases geradas; ' +
  globalWords.size +
  ' palavras únicas; maior grade ' +
  maxGridSize +
  'x' +
  maxGridSize +
  '; backup local recuperado; três mundos e progressão conferidos.'
);


// Auditoria dos 15 consumíveis: catálogo, preços, inventário e efeitos anunciados.
assert.equal(GAME_MODES.length, 15, 'O catálogo deve manter os 15 modos especiais');
const modeConsumables = GAME_MODES.flatMap(mode => mode.consumableItem ? [mode.consumableItem] : []);
assert.equal(modeConsumables.length, 10, 'Devem existir exatamente 10 consumíveis exclusivos de modos');
assert.equal(IN_GAME_POWERUPS.length, 5, 'Devem existir exatamente 5 itens gerais');
const allConsumableIds = [...IN_GAME_POWERUPS, ...modeConsumables].map(item => item.id);
assert.equal(new Set(allConsumableIds).size, 15, 'Os 15 consumíveis devem ter IDs únicos');
assert.ok(GAME_MODES.filter(mode => !mode.consumableItem).length === 5, 'Cinco modos devem permanecer sem item exclusivo');

const fullShopSource = readFileSync('src/components/FullShopModal.tsx', 'utf8');
assert.ok(fullShopSource.includes('GAME_MODES.flatMap'), 'A loja deve obter os itens exclusivos diretamente dos modos');
assert.ok(fullShopSource.includes('IN_GAME_POWERUPS.map'), 'A loja deve obter os itens gerais do catálogo oficial');
assert.ok(gameViewSource.includes('onUseConsumable(activeMode.consumableItem)'), 'O uso de item de modo deve ser validado pelo inventário');
assert.ok(gameViewSource.includes('onUsePowerup(powerup)'), 'O uso de item geral deve ser validado pelo inventário');
assert.ok(gameApp.includes('ownedShopItems: {'), 'O inventário deve persistir a quantidade de itens');
assert.ok(gameApp.includes('[itemId]: currentQuantity - 1'), 'Cada uso deve consumir uma unidade do inventário');
assert.ok(gameApp.includes('[item.id]: ((prev.ownedShopItems || {})[item.id] || 0) + 1'), 'Cada compra deve adicionar uma unidade ao inventário');
assert.ok(gameViewSource.includes('setTimeout(() => setGlassesActive(false), 60000)'), 'Óculos Mágico deve durar 60 segundos');
assert.ok(gameViewSource.includes('setShieldActive(true);\n        setDefeatModalOpen(false);'), 'O item de Sobrevivência deve ativar o escudo');
assert.ok(gameViewSource.includes('setTimeout(() => setRadarHighlightedCell(null), 8000)'), 'O Dicionário Rápido deve destacar a primeira letra por 8 segundos');


// Auditoria da economia: moedas escassas, recompensas por marcos e combos transparentes.
const sampleMissions = generateChapterMissions(1, 'Teste');
assert.equal(sampleMissions.length, 30, 'Cada capítulo deve manter 30 missões');
assert.equal(sampleMissions.filter(m => m.rewardCoins > 0).length, 6, 'Somente seis marcos por capítulo pagam moedas');
assert.deepEqual(sampleMissions.filter(m => m.rewardCoins > 0).map(m => m.rewardCoins), [25, 50, 25, 50, 25, 50]);
assert.deepEqual(GLOBAL_MISSIONS.map(m => m.rewardCoins), [25, 50, 50, 25, 50]);
assert.ok(GLOBAL_MISSIONS.every(m => m.rewardCoins <= 50), 'Metas globais não podem pagar mais de 50 moedas por resgate');
assert.equal(SHOP_BUNDLES.length, 3, 'A loja deve oferecer três cápsulas de itens');
assert.ok(SHOP_BUNDLES.every(bundle => bundle.cost > 0 && bundle.contents.length >= 2), 'Cada combo precisa ter preço e conteúdo explícitos');
assert.ok(SHOP_BUNDLES.every(bundle => bundle.contents.every(item => allConsumableIds.includes(item.itemId))), 'Os combos só podem conter itens existentes no jogo');
assert.ok(gameApp.includes('const earnedCoins = 3 + Math.floor(Math.random() * 3)'), 'A conclusão de fase deve pagar apenas 3 a 5 moedas');
assert.ok(gameApp.includes("item.category === 'bundle'"), 'A compra de combo deve creditar todos os itens do pacote');
const pokiSdkSource = readFileSync('src/services/pokiSdk.ts', 'utf8');
assert.ok(pokiSdkSource.includes('rewardedBreak') && pokiSdkSource.includes('commercialBreak'), 'A versão Poki deve usar apenas os eventos de anúncio do SDK oficial');
assert.ok(pokiSdkSource.includes('gameLoadingFinished') && pokiSdkSource.includes('gameplayStart') && pokiSdkSource.includes('gameplayStop'), 'Os eventos essenciais de gameplay da Poki devem estar implementados');
const rewardModalSource = readFileSync('src/components/RewardBoxesModal.tsx', 'utf8');
assert.ok(rewardModalSource.includes('pokiRewardedBreak'), 'Recompensas opcionais devem usar o vídeo recompensado da Poki');
assert.ok(rewardModalSource.includes('CONTINUAR') && rewardModalSource.includes('Film'), 'A escolha sem anúncio e o ícone de vídeo devem aparecer junto da recompensa');
assert.ok(!rewardModalSource.includes('DAILY_AD_LIMIT') && !rewardModalSource.includes('setInterval'), 'A frequência de anúncios deve ser controlada pela Poki, sem temporizadores internos');
const pokiShopSource = readFileSync('src/components/FullShopModal.tsx', 'utf8');
assert.ok(pokiShopSource.includes('pokiMode ? tabs.filter((tab) => tab.id !== \'moedas\')'), 'A loja Poki não pode exibir pacotes de moeda pagos');
assert.ok(pokiShopSource.includes('const premiumOnly = !pokiMode && item.premiumOnly === true'), 'Itens especiais devem ser desbloqueáveis com moedas na versão Poki');
const htmlSource = readFileSync('index.html', 'utf8');
assert.ok(htmlSource.includes('https://game-cdn.poki.com/scripts/v2/poki-sdk.js'), 'O SDK oficial da Poki deve estar carregado no HTML');
assert.ok(!htmlSource.includes('acscdn.com') && !htmlSource.includes('fonts.googleapis.com'), 'A página Poki não pode carregar anúncios ou fontes de terceiros');
