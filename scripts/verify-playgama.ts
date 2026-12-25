import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const htmlPath = 'dist-playgama/index.html';
const configPath = 'dist-playgama/playgama-bridge-config.json';
assert.ok(existsSync(htmlPath), 'Playgama HTML5 build must exist');
assert.ok(existsSync(configPath), 'Bridge config must be copied beside index.html');
const requiredAudio = ['cosmic-letters.mp3', 'letter-select.mp3', 'word-found.mp3', 'level-complete.mp3', 'button-click.mp3'];
for (const file of requiredAudio) {
  assert.ok(existsSync(`dist-playgama/audio/${file}`), `Playgama build must include bundled audio asset: ${file}`);
}

const html = readFileSync(htmlPath, 'utf8');
assert.ok(html.includes('https://bridge.playgama.com/v2/stable/playgama-bridge.js'), 'Build must load the official Bridge SDK');
const scriptTags = [...html.matchAll(/<script\b[^>]*>/g)].map((match) => match[0]);
assert.ok(scriptTags[0]?.includes('bridge.playgama.com/v2/stable/playgama-bridge.js'), 'Bridge SDK must be the first script in the document');
assert.ok(html.includes('src="./assets/') || html.includes("src='./assets/"), 'Hosted build must use relative asset paths');

const bridgeConfig = JSON.parse(readFileSync(configPath, 'utf8'));
assert.ok(bridgeConfig.advertisement?.advancedBanners, 'Advanced Banners must be configured');
assert.equal(bridgeConfig.advertisement.advancedBanners.disable, false, 'Advanced Banners must be enabled');
assert.equal(bridgeConfig.advertisement.advancedBanners.placementFallback, 'gameplay_stopped', 'Advanced Banners must have a safe gameplay-stopped fallback');
assert.equal(bridgeConfig.advertisement.advancedBanners.gameplay_started?.action, 'hide', 'Advanced Banners must hide when gameplay resumes');
assert.equal(bridgeConfig.advertisement.advancedBanners.gameplay_stopped?.action, 'show', 'Advanced Banners must show when gameplay stops');
assert.ok(bridgeConfig.advertisement.advancedBanners.gameplay_stopped?.['mobile:portrait'], 'Advanced Banners need a mobile portrait layout');
assert.ok(bridgeConfig.advertisement.advancedBanners.gameplay_stopped?.['desktop:w>1200'], 'Advanced Banners need a wide desktop layout');

const jsFiles = readdirSync('dist-playgama/assets').filter((file) => file.endsWith('.js'));
const bundle = jsFiles.map((file) => readFileSync(`dist-playgama/assets/${file}`, 'utf8')).join('\n');
assert.ok(!bundle.includes('acscdn.com'), 'Build must not bundle third-party Adcash scripts');
assert.ok(!bundle.includes('ca-app-pub-'), 'Build must not bundle native AdMob identifiers');
assert.ok(!bundle.includes('FacebookLogin'), 'Build must not bundle native Meta SDK integration');
if (/localStorage|sessionStorage|indexedDB|document\\.cookie/i.test(bundle)) {
  for (const file of jsFiles) {
    const source = readFileSync(`dist-playgama/assets/${file}`, 'utf8');
    const matches = [...source.matchAll(/.{0,80}(?:localStorage|sessionStorage|indexedDB|document\\.cookie).{0,100}/gi)].slice(0, 5);
    if (matches.length) console.log('BROWSER STORAGE REFERENCES IN', file, matches.map((match) => match[0]));
  }
}
for (const token of ['localStorage', 'sessionStorage', 'indexedDB', 'document.cookie']) {
  const offenders = jsFiles.filter((file) => readFileSync(`dist-playgama/assets/${file}`, 'utf8').includes(token));
  if (offenders.length) {
    console.log('STORAGE_TOKEN', token, 'FILES', offenders);
    for (const file of offenders) {
      const source = readFileSync(`dist-playgama/assets/${file}`, 'utf8');
      const index = source.indexOf(token);
      console.log('STORAGE_CONTEXT', token, source.slice(Math.max(0, index - 450), Math.min(source.length, index + 450)));
    }
  }
}
assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie/i.test(bundle), 'Playgama build must use Bridge Storage only, never browser persistence APIs');

const scanFiles = [
  'src',
  'vite.config.ts',
  'package.json',
  'index.html',
  'docs/PLAYGAMA_SETUP.md',
  '.github/workflows/quality.yml',
];
const collectFiles = (path: string): string[] => {
  if (!existsSync(path)) return [];
  const entries = readdirSync(path, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const child = `${path}/${entry.name}`;
    return entry.isDirectory() ? collectFiles(child) : [child];
  });
};
const filesToScan = scanFiles.flatMap((path) => path === 'src' ? collectFiles(path) : [path]);
for (const file of filesToScan) {
  const source = readFileSync(file, 'utf8');
  assert.ok(
    !/PokiSDK|isPokiWeb|pokiService|game-cdn\.poki\.com/i.test(source),
    `Legacy portal-specific code remains in ${file}`
  );
}

const bridgeService = readFileSync('src/services/playgamaService.ts', 'utf8');
for (const required of ['game_ready', 'gameplay_started', 'gameplay_stopped', 'showInterstitial', 'showRewarded', 'storage.get', 'storage.set']) {
  assert.ok(bridgeService.includes(required), `Bridge integration is missing ${required}`);
}

const requiredAndroidFiles = [
  'src/services/AdManager.ts',
  'src/services/metaAppEvents.ts',
  'src/services/BillingService.ts',
  'src/lib/supabase.ts',
  'android/app/src/main/java/com/universodaspalavras/MainActivity.java',
];
for (const file of requiredAndroidFiles) assert.ok(existsSync(file), `Android integration must remain intact: ${file}`);

const androidAds = readFileSync('src/services/AdManager.ts', 'utf8');
assert.ok(androidAds.includes('AdMob.showRewardVideoAd'), 'Native Android rewarded AdMob must be preserved');
assert.ok(androidAds.includes('AdMob.showBanner'), 'Native Android banner AdMob must be preserved');

console.log('PLAYGAMA BUILD OK: Bridge SDK, bundled music and sound effects, interstitial/rewarded/banner/advanced-banner ads, platform progress storage, responsive ad placements, relative paths, and Android isolation verified.');
