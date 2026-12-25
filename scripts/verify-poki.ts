import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PokiService, type PokiSDKApi } from '../src/services/pokiService.ts';
import { resolveAssetUrl } from '../src/utils/platform.ts';

async function run() {
  // 1. Verify PokiService lifecycle, ordering, ad pause/resume, reward confirmation, and mutex
  const events: string[] = [];
  let audioPaused = false;
  let rewardOutcome = false;
  let shouldRejectInit = false;

  const mockSdk: PokiSDKApi = {
    async init() {
      events.push('sdk:init');
      if (shouldRejectInit) throw new Error('Adblocker blocked Poki SDK');
    },
    gameLoadingFinished() {
      events.push('sdk:gameLoadingFinished');
    },
    gameplayStart() {
      events.push('sdk:gameplayStart');
    },
    gameplayStop() {
      events.push('sdk:gameplayStop');
    },
    async commercialBreak(onStart) {
      events.push('sdk:commercialBreak:begin');
      onStart?.();
      events.push('sdk:commercialBreak:end');
    },
    async rewardedBreak(options) {
      events.push('sdk:rewardedBreak:begin');
      options?.onStart?.();
      events.push(`sdk:rewardedBreak:end:${rewardOutcome}`);
      return rewardOutcome;
    },
  };

  const poki = new PokiService({
    isPokiTarget: () => true,
    getSdk: () => mockSdk,
    setAudioSuspended: (suspended) => {
      audioPaused = suspended;
      events.push(`audio:${suspended ? 'paused' : 'resumed'}`);
    },
    callTimeoutMs: 500,
  });

  // Init & loading finished (idempotent)
  assert.equal(await poki.init(), true);
  assert.equal(await poki.init(), true);
  poki.gameLoadingFinished();
  poki.gameLoadingFinished();
  assert.equal(events.filter((e) => e === 'sdk:init').length, 1);
  assert.equal(events.filter((e) => e === 'sdk:gameLoadingFinished').length, 1);

  // Gameplay start/stop lifecycle + commercialBreak pause/resume ordering
  events.length = 0;
  poki.gameplayStart();
  poki.gameplayStart(); // duplicate ignored
  assert.deepEqual(events, ['sdk:gameplayStart']);

  events.length = 0;
  let cbPaused = false;
  const commercialShown = await poki.commercialBreak({
    onPause: () => {
      cbPaused = true;
      events.push('cb:pause');
    },
    onResume: () => {
      cbPaused = false;
      events.push('cb:resume');
    },
  });
  assert.equal(commercialShown, true);
  assert.equal(cbPaused, false);
  assert.equal(audioPaused, false);
  assert.deepEqual(events, [
    'sdk:gameplayStop',
    'cb:pause',
    'audio:paused',
    'sdk:commercialBreak:begin',
    'audio:paused',
    'sdk:commercialBreak:end',
    'audio:resumed',
    'cb:resume',
    'sdk:gameplayStart',
  ]);

  // Poki controls ad frequency; no artificial game cooldown blocks a new break.
  assert.equal(await poki.commercialBreak(), true);

  // Rewarded break returns FALSE when player cancels/skips
  rewardOutcome = false;
  const canceledReward = await poki.rewardedBreak();
  assert.equal(canceledReward.available, true);
  assert.equal(canceledReward.rewarded, false);
  assert.equal(audioPaused, false);

  // Rewarded break returns TRUE ONLY when SDK confirms completion
  rewardOutcome = true;
  const grantedReward = await poki.rewardedBreak();
  assert.equal(grantedReward.available, true);
  assert.equal(grantedReward.rewarded, true);
  assert.equal(audioPaused, false);

  // Single-flight mutex prevents overlapping ads
  const adGate: { release: (() => void) | null } = { release: null };
  const blockingPoki = new PokiService({
    isPokiTarget: () => true,
    getSdk: () => ({
      ...mockSdk,
      rewardedBreak: () =>
        new Promise<boolean>((resolve) => {
          adGate.release = () => resolve(true);
        }),
    }),
    setAudioSuspended: () => {},
  });
  await blockingPoki.init();
  const firstPromise = blockingPoki.rewardedBreak();
  const overlapping = await blockingPoki.rewardedBreak();
  assert.equal(overlapping.rewarded, false);
  assert.equal(overlapping.reason, 'busy');
  adGate.release?.();
  assert.equal((await firstPromise).rewarded, true);

  // Adblocker / rejected init fails safely without throwing
  shouldRejectInit = true;
  const blockedPoki = new PokiService({
    isPokiTarget: () => true,
    getSdk: () => mockSdk,
    setAudioSuspended: () => {},
  });
  assert.equal(await blockedPoki.init(), false);
  assert.equal(blockedPoki.isAvailable(), false);

  // Non-Poki target never calls Poki SDK
  events.length = 0;
  const androidLikePoki = new PokiService({
    isPokiTarget: () => false,
    getSdk: () => mockSdk,
    setAudioSuspended: () => {},
  });
  assert.equal(await androidLikePoki.init(), false);
  androidLikePoki.gameLoadingFinished();
  androidLikePoki.gameplayStart();
  assert.equal(await androidLikePoki.commercialBreak(), false);
  assert.equal((await androidLikePoki.rewardedBreak()).rewarded, false);
  assert.equal(events.length, 0);

  // Base-aware asset resolution sanity check
  assert.equal(resolveAssetUrl('/avatars/cinematic-atlas.webp'), '/avatars/cinematic-atlas.webp');

  // 2. Verify Poki build output (dist-poki/index.html)
  assert.ok(existsSync('dist-poki/index.html'), 'dist-poki/index.html must exist (run npm run build:poki)');
  const pokiHtml = readFileSync('dist-poki/index.html', 'utf8');
  const pokiJs = readdirSync('dist-poki/assets')
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(`dist-poki/assets/${file}`, 'utf8'))
    .join('\\n');
  assert.ok(!pokiJs.includes('acscdn.com'), 'Poki bundle MUST NOT contain Adcash scripts');
  assert.ok(!pokiJs.includes('ca-app-pub-'), 'Poki bundle MUST NOT contain Google AdMob ad unit IDs');
  assert.ok(!pokiJs.includes('FacebookLogin'), 'Poki bundle MUST NOT contain native Meta SDK integration');
  assert.ok(
    pokiHtml.includes('https://game-cdn.poki.com/scripts/v2/poki-sdk.js'),
    'Poki build must load official Poki SDK v2'
  );
  assert.ok(!pokiHtml.includes('aclib.js'), 'Poki build MUST NOT include third-party Adcash aclib.js');
  assert.ok(!pokiHtml.includes('fonts.googleapis.com'), 'Poki build must not depend on remote Google Fonts');
  assert.ok(
    pokiHtml.includes('src="./assets/') || pokiHtml.includes("src='./assets/"),
    'Poki build must use relative asset paths (base: "./")'
  );
  assert.ok(
    existsSync('dist-poki/avatars/cinematic-atlas.webp'),
    'Poki build must include avatars/cinematic-atlas.webp'
  );

  // 3. Verify standard/Android build output (dist/index.html) does NOT inject Poki SDK
  assert.ok(existsSync('dist/index.html'), 'dist/index.html must exist (run npm run build:android)');
  const androidHtml = readFileSync('dist/index.html', 'utf8');
  assert.ok(
    !androidHtml.includes('poki-sdk.js'),
    'Standard/Android build MUST NOT load Poki SDK script'
  );

  // 4. Verify all Android native services remain intact in source
  const requiredAndroidFiles = [
    'src/lib/supabase.ts',
    'src/services/authService.ts',
    'src/services/cloudSyncService.ts',
    'src/services/BillingService.ts',
    'src/services/AdManager.ts',
    'src/services/metaAppEvents.ts',
    'android/app/src/main/java/com/universodaspalavras/MainActivity.java',
  ];
  for (const file of requiredAndroidFiles) {
    assert.ok(existsSync(file), `Android required file missing: ${file}`);
  }
  const adManagerSrc = readFileSync('src/services/AdManager.ts', 'utf8');
  assert.ok(adManagerSrc.includes('AdMob.showRewardVideoAd'), 'AdMob rewarded video must be preserved');
  assert.ok(adManagerSrc.includes('AdMob.showBanner'), 'AdMob banner must be preserved');

  const billingSrc = readFileSync('src/services/BillingService.ts', 'utf8');
  assert.ok(billingSrc.includes('NativePurchases'), 'Google Play Billing must be preserved');

  const metaSrc = readFileSync('src/services/metaAppEvents.ts', 'utf8');
  assert.ok(metaSrc.includes('Capacitor.getPlatform()'), 'Meta App Events Android guard must be preserved');

  const supabaseSrc = readFileSync('src/lib/supabase.ts', 'utf8');
  assert.ok(supabaseSrc.includes('createClient'), 'Supabase client must be preserved');

  const matchFooterSrc = readFileSync('src/components/MatchFooterAd.tsx', 'utf8');
  assert.ok(
    matchFooterSrc.includes('shouldUseThirdPartyWebAds()'),
    'MatchFooterAd must be disabled on Poki Web and Android'
  );

  // 5. Verify account login, Google Sign-In, and real-money billing UI are disconnected from the app
  const appSrc = readFileSync('src/games/universo-das-palavras/UniversoGameApp.tsx', 'utf8');
  const pokiServiceSrc = readFileSync('src/services/pokiService.ts', 'utf8');
  const htmlSource = readFileSync('index.html', 'utf8');
  assert.ok(!pokiServiceSrc.includes('commercialCooldownMs') && !pokiServiceSrc.includes('35_000'), 'PokiService must not impose an artificial commercial cooldown');
  assert.ok(!appSrc.includes('commercialBreak().finally(navigateHome)'), 'Returning to the menu must not trigger a commercial ad');
  assert.ok(!htmlSource.includes('fonts.googleapis.com'), 'Source HTML must not load external Google Fonts');
  assert.ok(!htmlSource.includes('aclib.js'), 'Source HTML must not load third-party Adcash');
  const profileSrc = readFileSync('src/components/ProfileModal.tsx', 'utf8');
  const shopSrc = readFileSync('src/components/FullShopModal.tsx', 'utf8');
  assert.ok(!appSrc.includes('AuthModal'), 'UniversoGameApp must not render AuthModal');
  assert.ok(!appSrc.includes('authService'), 'UniversoGameApp must not import authService');
  assert.ok(!appSrc.includes('BillingService'), 'UniversoGameApp must not import BillingService');
  assert.ok(!appSrc.includes('PREMIUM_THEME_IDS'), 'UniversoGameApp must allow buying all themes with in-game coins');
  assert.ok(!appSrc.includes('PREMIUM_AVATAR_IDS'), 'UniversoGameApp must allow buying all avatars with in-game coins');
  assert.ok(!profileSrc.includes('Entrar / Google'), 'ProfileModal must not show Google Sign-In button');
  assert.ok(!profileSrc.includes('Criar Conta'), 'ProfileModal must not show Create Account button');
  assert.ok(!shopSrc.includes('Google Play'), 'FullShopModal must not reference Google Play real-money purchases');
  assert.ok(!shopSrc.includes("id: 'moedas'"), 'FullShopModal must not include real-money coin packs tab');
  assert.ok(!shopSrc.includes('isPokiWeb()'), 'FullShopModal must show Super Combos por Vídeo on all platforms');

  // 6. Verify all 6 Super Combos (Phase 1: 5/6/7/8/9/10 videos, Phase 2: 2/2/3/3/3/3 videos)
  const { VIDEO_REWARD_BUNDLES } = await import('../src/data/shopBundles.ts');
  const { resolveVideoBundleStep, applyVideoBundleReward } = await import(
    '../src/utils/videoBundleProgress.ts'
  );
  const { AVATARS, THEMES } = await import('../src/data/themes.ts');
  const { IN_GAME_POWERUPS } = await import('../src/data/inGamePowerups.ts');
  const validAvatars = new Set(AVATARS.map((a) => a.id));
  const validThemes = new Set(THEMES.map((t) => t.id));
  const validItems = new Set(IN_GAME_POWERUPS.map((p) => p.id));

  const expectedTable: Record<string, { first: number; repeat: number }> = {
    video_bundle_cadete: { first: 5, repeat: 2 },
    video_bundle_explorer: { first: 6, repeat: 2 },
    video_bundle_guardian: { first: 7, repeat: 3 },
    video_bundle_supernova: { first: 8, repeat: 3 },
    video_bundle_legendary: { first: 9, repeat: 3 },
    video_bundle_mega: { first: 10, repeat: 3 },
  };

  assert.equal(VIDEO_REWARD_BUNDLES.length, 6, 'Expected exactly 6 Super Combos');
  assert.ok(appSrc.includes('isWatchingVideoBundleRef'), 'UniversoGameApp must guard concurrent video bundle claims');
  assert.ok(appSrc.includes('result.rewarded === true'), 'UniversoGameApp must strictly require rewarded === true');

  for (const bundle of VIDEO_REWARD_BUNDLES) {
    const expected = expectedTable[bundle.id];
    assert.ok(expected, `Unexpected combo id: ${bundle.id}`);
    assert.equal(bundle.firstVideosRequired, expected.first, `${bundle.id} firstVideosRequired mismatch`);
    assert.equal(bundle.repeatVideosRequired, expected.repeat, `${bundle.id} repeatVideosRequired mismatch`);
    assert.ok(validAvatars.has(bundle.avatarId), `${bundle.id} avatarId invalid: ${bundle.avatarId}`);
    assert.ok(validThemes.has(bundle.themeId), `${bundle.id} themeId invalid: ${bundle.themeId}`);
    assert.ok(bundle.firstCoinsReward > 0 && bundle.repeatCoinsReward > 0, `${bundle.id} coins invalid`);
    for (const content of [...bundle.firstContents, ...bundle.repeatContents]) {
      assert.ok(validItems.has(content.itemId), `${bundle.id} itemId invalid: ${content.itemId}`);
      assert.ok(content.quantity > 0, `${bundle.id} quantity invalid for ${content.itemId}`);
    }

    // Simulate Phase 1 step-by-step
    let entry: { videos: number; initialClaimed: boolean } | undefined;
    let simProfile = {
      coins: 0,
      ownedShopItems: {} as Record<string, number>,
      unlockedAvatars: ['capivara'],
      unlockedThemes: ['cosmos'],
    };

    for (let i = 1; i < expected.first; i++) {
      const step = resolveVideoBundleStep(bundle, entry);
      assert.equal(step.completed, false, `${bundle.id} must not complete early at video ${i}`);
      assert.equal(step.nextEntry.videos, i);
      assert.equal(step.nextEntry.initialClaimed, false);
      simProfile = applyVideoBundleReward(simProfile, step);
      entry = step.nextEntry;
    }

    const firstComplete = resolveVideoBundleStep(bundle, entry);
    assert.equal(firstComplete.completed, true);
    assert.equal(firstComplete.isInitialReward, true);
    assert.equal(firstComplete.nextEntry.videos, 0);
    assert.equal(firstComplete.nextEntry.initialClaimed, true);
    assert.equal(firstComplete.unlockAvatarId, bundle.avatarId);
    assert.equal(firstComplete.unlockThemeId, bundle.themeId);
    simProfile = applyVideoBundleReward(simProfile, firstComplete);
    entry = firstComplete.nextEntry;

    assert.equal(simProfile.coins, bundle.firstCoinsReward);
    assert.equal(simProfile.unlockedAvatars.filter((id) => id === bundle.avatarId).length, 1);
    assert.equal(simProfile.unlockedThemes.filter((id) => id === bundle.themeId).length, 1);

    // Simulate 2 full repeat cycles (indefinitely repeatable, no avatar/theme duplication)
    const avatarsAfterFirst = [...simProfile.unlockedAvatars];
    const themesAfterFirst = [...simProfile.unlockedThemes];
    let expectedCoins = bundle.firstCoinsReward;
    for (let cycle = 1; cycle <= 2; cycle++) {
      for (let i = 1; i < expected.repeat; i++) {
        const step = resolveVideoBundleStep(bundle, entry);
        assert.equal(step.completed, false, `${bundle.id} repeat cycle ${cycle} must not complete early at ${i}`);
        assert.equal(step.isInitialReward, false);
        assert.equal(step.unlockAvatarId, undefined);
        assert.equal(step.unlockThemeId, undefined);
        entry = step.nextEntry;
      }
      const repeatComplete = resolveVideoBundleStep(bundle, entry);
      assert.equal(repeatComplete.completed, true);
      assert.equal(repeatComplete.isInitialReward, false);
      assert.equal(repeatComplete.unlockAvatarId, undefined);
      assert.equal(repeatComplete.unlockThemeId, undefined);
      assert.equal(repeatComplete.coinsReward, bundle.repeatCoinsReward);
      assert.equal(repeatComplete.nextEntry.videos, 0);
      assert.equal(repeatComplete.nextEntry.initialClaimed, true);
      simProfile = applyVideoBundleReward(simProfile, repeatComplete);
      entry = repeatComplete.nextEntry;
      expectedCoins += bundle.repeatCoinsReward;
      assert.equal(simProfile.coins, expectedCoins);
      assert.deepEqual(simProfile.unlockedAvatars, avatarsAfterFirst);
      assert.deepEqual(simProfile.unlockedThemes, themesAfterFirst);
    }
  }

  console.log(
    'POKI COMPATIBILITY OK: SDK v2 lifecycle, pause/resume audio order, mutex, rewardedBreak confirmation, adblock safety, dist-poki isolation, 6 Super Combos (5/6/7/8/9/10 -> 2/2/3/3/3/3) state transitions verified, and no account login UI.'
  );
}

run().catch((error) => {
  console.error('POKI COMPATIBILITY FAILED:', error);
  process.exit(1);
});
