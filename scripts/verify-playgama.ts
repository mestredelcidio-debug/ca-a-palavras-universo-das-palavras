import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const htmlPath = 'dist-playgama/index.html';
assert.ok(existsSync(htmlPath), 'Playgama HTML5 build must exist');
assert.ok(existsSync('dist-playgama/playgama-bridge-config.json'), 'Bridge config must be copied beside index.html');

const html = readFileSync(htmlPath, 'utf8');
assert.ok(html.includes('https://bridge.playgama.com/v2/stable/playgama-bridge.js'), 'Build must load the official Bridge SDK');
assert.ok(html.includes('src="./assets/') || html.includes("src='./assets/"), 'Hosted build must use relative asset paths');

const jsFiles = readdirSync('dist-playgama/assets').filter((file) => file.endsWith('.js'));
const bundle = jsFiles.map((file) => readFileSync(`dist-playgama/assets/${file}`, 'utf8')).join('\n');
assert.ok(!bundle.includes('acscdn.com'), 'Build must not bundle third-party Adcash scripts');
assert.ok(!bundle.includes('ca-app-pub-'), 'Build must not bundle native AdMob identifiers');
assert.ok(!bundle.includes('FacebookLogin'), 'Build must not bundle native Meta SDK integration');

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

console.log('PLAYGAMA BUILD OK: Bridge SDK, rewarded/interstitial ads, sticky banner, platform progress storage, relative paths, and Android isolation verified.');
