import type { ShopBundleContent, VideoRewardBundle } from '../data/shopBundles';
import { isPlaygamaWeb } from './platform';

const volatileValues = new Map<string, string>();
const progressStorage = {
  getItem: (key: string) => volatileValues.get(key) ?? null,
  setItem: (key: string, value: string) => { volatileValues.set(key, value); },
};

export const VIDEO_BUNDLE_PROGRESS_KEY = 'universo_palavras_video_bundle_progress_v1';

export interface VideoBundleEntryProgress {
  videos: number;
  initialClaimed: boolean;
}

export type VideoBundleProgress = Record<string, VideoBundleEntryProgress>;

export interface VideoBundleWatchResult {
  rewarded: boolean;
  completed?: boolean;
  isInitialReward?: boolean;
  nextVideos?: number;
  required?: number;
  busy?: boolean;
  message: string;
}

export interface VideoBundleStepResolution {
  nextEntry: VideoBundleEntryProgress;
  completed: boolean;
  isInitialReward: boolean;
  required: number;
  nextVideos: number;
  coinsReward: number;
  contents: ShopBundleContent[];
  unlockAvatarId?: string;
  unlockThemeId?: string;
}

/**
 * Pure state transition for one confirmed (rewarded === true) video view on a Super Combo.
 * - First claim grants avatar + theme + coins + items, then transitions permanently to repeat mode.
 * - Repeat claims grant coins + items only, never granting avatar or theme again.
 */
export function resolveVideoBundleStep(
  bundle: VideoRewardBundle,
  current: VideoBundleEntryProgress | undefined
): VideoBundleStepResolution {
  const safeCurrent: VideoBundleEntryProgress = {
    videos: Math.max(0, Math.floor(current?.videos || 0)),
    initialClaimed: Boolean(current?.initialClaimed),
  };
  const isInitialReward = !safeCurrent.initialClaimed;
  const required = isInitialReward ? bundle.firstVideosRequired : bundle.repeatVideosRequired;
  const incrementedVideos = safeCurrent.videos + 1;
  const completed = incrementedVideos >= required;

  if (!completed) {
    return {
      nextEntry: { videos: incrementedVideos, initialClaimed: safeCurrent.initialClaimed },
      completed: false,
      isInitialReward,
      required,
      nextVideos: incrementedVideos,
      coinsReward: 0,
      contents: [],
    };
  }

  return {
    nextEntry: { videos: 0, initialClaimed: true },
    completed: true,
    isInitialReward,
    required: bundle.repeatVideosRequired,
    nextVideos: 0,
    coinsReward: isInitialReward ? bundle.firstCoinsReward : bundle.repeatCoinsReward,
    contents: isInitialReward ? bundle.firstContents : bundle.repeatContents,
    unlockAvatarId: isInitialReward ? bundle.avatarId : undefined,
    unlockThemeId: isInitialReward ? bundle.themeId : undefined,
  };
}

export function applyVideoBundleReward<
  TProfile extends {
    coins: number;
    ownedShopItems?: Record<string, number>;
    unlockedAvatars: string[];
    unlockedThemes: string[];
  },
>(profile: TProfile, step: VideoBundleStepResolution): TProfile {
  if (!step.completed) return profile;

  const inventory = { ...(profile.ownedShopItems || {}) };
  for (const content of step.contents) {
    inventory[content.itemId] = (inventory[content.itemId] || 0) + content.quantity;
  }

  const unlockedAvatars =
    step.unlockAvatarId && !profile.unlockedAvatars.includes(step.unlockAvatarId)
      ? [...profile.unlockedAvatars, step.unlockAvatarId]
      : profile.unlockedAvatars;

  const unlockedThemes =
    step.unlockThemeId && !profile.unlockedThemes.includes(step.unlockThemeId)
      ? [...profile.unlockedThemes, step.unlockThemeId]
      : profile.unlockedThemes;

  return {
    ...profile,
    coins: profile.coins + step.coinsReward,
    ownedShopItems: inventory,
    unlockedAvatars,
    unlockedThemes,
  };
}

export function loadVideoBundleProgress(): VideoBundleProgress {
  try {
    if (typeof window === 'undefined') return {};
    const raw = progressStorage.getItem(VIDEO_BUNDLE_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const entries: [string, VideoBundleEntryProgress][] = [];
    for (const [key, value] of Object.entries(parsed)) {
      if (
        value &&
        typeof value === 'object' &&
        Number.isFinite((value as { videos?: unknown }).videos) &&
        Number((value as { videos: number }).videos) >= 0
      ) {
        entries.push([
          key,
          {
            videos: Math.max(0, Math.floor(Number((value as { videos: number }).videos))),
            initialClaimed: Boolean((value as { initialClaimed?: unknown }).initialClaimed),
          },
        ]);
      }
    }
    return Object.fromEntries(entries);
  } catch {
    return {};
  }
}

export function saveVideoBundleProgress(progress: VideoBundleProgress): void {
  try {
    if (typeof window !== 'undefined') {
      progressStorage.setItem(VIDEO_BUNDLE_PROGRESS_KEY, JSON.stringify(progress));
    }
  } catch {
    // Progress remains in memory for this session if storage is blocked.
  }
}
