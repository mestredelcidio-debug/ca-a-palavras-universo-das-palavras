import assert from 'node:assert/strict';
import http from 'node:http';
import {
  ALL_PLAY_PRODUCT_IDS,
  ANDROID_PACKAGE_NAME,
  BILLING_PRODUCTS,
  getBillingProductForAvatar,
  getBillingProductForTheme,
} from '../src/data/billingProducts';
import { COIN_PACKS } from '../src/data/coinPacks';
import { GLOBAL_MISSIONS } from '../src/data/missions';
import { PREMIUM_AVATAR_IDS, PREMIUM_THEME_IDS } from '../src/data/themes';
import { mergeLocalAndCloudState, type FullPlayerState } from '../src/services/cloudSyncService';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../src/utils/storage';
import { createAppServer } from '../server';

function makeState(overrides: Partial<FullPlayerState['profile']> = {}): FullPlayerState {
  return {
    profile: {
      ...DEFAULT_PROFILE,
      ...overrides,
      stats: {
        ...DEFAULT_PROFILE.stats,
        ...(overrides.stats || {}),
      },
    },
    settings: { ...DEFAULT_SETTINGS },
    globalMissions: GLOBAL_MISSIONS.map((m) => ({ ...m })),
    chapterMissionsMap: {},
    claimedChapters: [1],
  };
}

async function runTests() {
  // 1. Billing catalog integrity
  const expectedTotal =
    COIN_PACKS.length + PREMIUM_THEME_IDS.length + PREMIUM_AVATAR_IDS.length;
  assert.equal(BILLING_PRODUCTS.length, expectedTotal);
  assert.equal(new Set(ALL_PLAY_PRODUCT_IDS).size, BILLING_PRODUCTS.length);

  for (const product of BILLING_PRODUCTS) {
    assert.match(product.productId, /^[a-z0-9_]+$/);
    if (product.kind === 'consumable') {
      assert.ok(product.coins > 0, `Consumable ${product.productId} must grant coins`);
    } else {
      assert.ok(
        product.avatarIds.length + product.themeIds.length > 0,
        `Permanent ${product.productId} must grant an avatar or theme`
      );
    }
  }
  for (const themeId of PREMIUM_THEME_IDS) {
    assert.ok(getBillingProductForTheme(themeId), `Missing SKU for theme ${themeId}`);
  }
  for (const avatarId of PREMIUM_AVATAR_IDS) {
    assert.ok(getBillingProductForAvatar(avatarId), `Missing SKU for avatar ${avatarId}`);
  }

  // 2A. Guest -> New Cloud Account migration
  const guestState = makeState({
    coins: 420,
    currentLevel: 14,
    completedLevels: { 1: { stars: 3, time: 32 }, 2: { stars: 2, time: 98 } },
    stats: { ...DEFAULT_PROFILE.stats, puzzlesSolved: 2, wordsFound: 16 },
    clientUpdatedAt: '2026-12-14T10:00:00.000Z',
  });
  const firstMigration = mergeLocalAndCloudState(guestState, null, {
    uid: 'user_1',
    email: 'a@test.com',
    isUnmigratedGuest: true,
  });
  assert.equal(firstMigration.merged.profile.uid, 'user_1');
  assert.equal(firstMigration.merged.profile.coins, 420);
  assert.equal(firstMigration.merged.profile.currentLevel, 14);
  assert.equal(firstMigration.merged.profile.stars, 5);
  assert.equal(firstMigration.needsCloudWrite, true);

  // 2B. Same user re-login NEVER duplicates coins
  const localSame = makeState({
    uid: 'user_1',
    coins: 500,
    currentLevel: 15,
    clientUpdatedAt: '2026-12-14T09:00:00.000Z',
  });
  const cloudSame = makeState({
    uid: 'user_1',
    coins: 450, // user spent 50 coins on another phone later
    currentLevel: 16,
    clientUpdatedAt: '2026-12-14T12:00:00.000Z',
  });
  const sameMerge = mergeLocalAndCloudState(localSame, cloudSame, {
    uid: 'user_1',
    isUnmigratedGuest: false,
  });
  assert.equal(sameMerge.merged.profile.coins, 450);
  assert.equal(sameMerge.merged.profile.currentLevel, 16);

  // 2C. Account switch NEVER leaks Account A wallet into Account B
  const accountA = makeState({ uid: 'user_A', coins: 9999, currentLevel: 90 });
  const accountB = makeState({ uid: 'user_B', coins: 120, currentLevel: 3 });
  const switchMerge = mergeLocalAndCloudState(accountA, accountB, {
    uid: 'user_B',
    isUnmigratedGuest: false,
  });
  assert.equal(switchMerge.merged.profile.coins, 120);
  assert.equal(switchMerge.merged.profile.uid, 'user_B');

  // 3. Backend route guards
  const prevNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const app = await createAppServer();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Invalid server address');
    const base = `http://127.0.0.1:${addr.port}`;

    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string; packageName: string };
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.packageName, ANDROID_PACKAGE_NAME);

    const unauthRes = await fetch(`${base}/api/billing/google-play/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        packageName: ANDROID_PACKAGE_NAME,
        productId: 'coins_faisca',
        purchaseToken: 'fake-token',
      }),
    });
    assert.equal(unauthRes.status, 401);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
    process.env.NODE_ENV = prevNodeEnv;
  }

  console.log(
    `OK: ${BILLING_PRODUCTS.length} billing SKUs, cloud merge/anti-duplication tests, and backend auth guards passed.`
  );
}

runTests().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
