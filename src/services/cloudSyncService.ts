import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { CHAPTERS } from '../data/chapters';
import { GLOBAL_MISSIONS, Mission, generateChapterMissions } from '../data/missions';
import { PREMIUM_AVATAR_IDS, PREMIUM_THEME_IDS } from '../data/themes';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { GameSettings, UserProfile } from '../types/game';
import { DEFAULT_SETTINGS, normalizeStoredProfile } from '../utils/storage';

export interface FullPlayerState {
  profile: UserProfile;
  settings: GameSettings;
  globalMissions: Mission[];
  chapterMissionsMap: Record<number, Mission[]>;
  claimedChapters: number[];
}

export interface CompactMissionProgress {
  p: number;
  done: boolean;
  claimed: boolean;
}

export interface CompactGlobalMissionProgress {
  id: string;
  currentProgress: number;
  targetProgress: number;
  rewardCoins: number;
  tier: number;
  maxTier: number;
  isCompleted: boolean;
  isClaimed: boolean;
}

export interface CloudUserDocument {
  uid: string;
  playerName: string;
  email: string;
  photoUrl: string;
  profilePhotoMode: 'avatar' | 'custom';
  authProvider: string;
  coins: number;
  stars: number;
  currentLevel: number;
  completedLevels: Record<string, { stars: number; time: number }>;
  chapterBackgrounds: Record<string, string>;
  bgMode: 'classic' | 'nature' | 'chapter';
  activeNatureBg: string;
  lastDailyDate: string;
  dailyStreak: number;
  completedDailyDates: string[];
  lastClaimedGiftDate: string;
  giftStreakDay: number;
  unlockedThemes: string[];
  currentTheme: string;
  unlockedHighlighters: string[];
  currentHighlighter: string;
  unlockedLetterStyles: string[];
  currentLetterStyle: string;
  unlockedAvatars: string[];
  currentAvatar: string;
  ownedShopItems: Record<string, number>;
  achievements: Record<string, boolean>;
  stats: UserProfile['stats'];
  settings: GameSettings;
  globalMissions: CompactGlobalMissionProgress[];
  chapterMissionsProgress: Record<string, Record<string, CompactMissionProgress>>;
  claimedChapters: number[];
  clientUpdatedAt: string;
  updatedAt?: unknown;
  lastSyncedAt?: unknown;
  createdAt?: unknown;
}

export interface SyncLoadResult {
  existsInCloud: boolean;
  cloudState: FullPlayerState | null;
  fromCache: boolean;
}

function toIsoDate(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return undefined;
}

function sanitizeHttpPhotoUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') && trimmed.length <= 500) {
    return trimmed;
  }
  return '';
}

function toStringRecord<T>(input: Record<number, T> | Record<string, T> | undefined): Record<string, T> {
  if (!input) return {};
  return Object.fromEntries(
    Object.entries(input).map(([k, v]) => [String(k), v])
  );
}

function fromStringLevelRecord(
  input: Record<string, { stars: number; time: number }> | undefined
): Record<number, { stars: number; time: number }> {
  if (!input) return {};
  const result: Record<number, { stars: number; time: number }> = {};
  for (const [key, val] of Object.entries(input)) {
    const num = Number(key);
    if (Number.isFinite(num) && num >= 1 && num <= 456 && val) {
      result[num] = {
        stars: Math.min(3, Math.max(0, Math.floor(Number(val.stars) || 0))),
        time: Math.max(0, Math.floor(Number(val.time) || 0)),
      };
    }
  }
  return result;
}

function fromStringBgRecord(input: Record<string, string> | undefined): Record<number, string> {
  if (!input) return {};
  const result: Record<number, string> = {};
  for (const [key, val] of Object.entries(input)) {
    const num = Number(key);
    if (Number.isFinite(num) && typeof val === 'string') {
      result[num] = val;
    }
  }
  return result;
}

function compactChapterMissions(
  map: Record<number, Mission[]>
): Record<string, Record<string, CompactMissionProgress>> {
  const out: Record<string, Record<string, CompactMissionProgress>> = {};
  for (const [chapKey, missions] of Object.entries(map)) {
    const touched: Record<string, CompactMissionProgress> = {};
    for (const mission of missions) {
      if (mission.currentProgress > 0 || mission.isCompleted || mission.isClaimed) {
        touched[String(mission.missionNumber || mission.id)] = {
          p: Math.max(0, Math.floor(mission.currentProgress)),
          done: Boolean(mission.isCompleted),
          claimed: Boolean(mission.isClaimed),
        };
      }
    }
    if (Object.keys(touched).length > 0) {
      out[String(chapKey)] = touched;
    }
  }
  return out;
}

function expandChapterMissions(
  compact: Record<string, Record<string, CompactMissionProgress>> | undefined
): Record<number, Mission[]> {
  if (!compact) return {};
  const out: Record<number, Mission[]> = {};
  for (const [chapKey, progressMap] of Object.entries(compact)) {
    const chapterId = Number(chapKey);
    const chapter = CHAPTERS.find((c) => c.id === chapterId);
    if (!chapter) continue;
    const base = generateChapterMissions(chapterId, chapter.subtitle);
    out[chapterId] = base.map((mission) => {
      const key = String(mission.missionNumber || mission.id);
      const saved = progressMap[key] || progressMap[mission.id];
      if (!saved) return mission;
      return {
        ...mission,
        currentProgress: Math.max(0, Math.floor(saved.p || 0)),
        isCompleted: Boolean(saved.done || saved.p >= mission.targetProgress),
        isClaimed: Boolean(saved.claimed),
      };
    });
  }
  return out;
}

function compactGlobalMissions(missions: Mission[]): CompactGlobalMissionProgress[] {
  return missions.slice(0, 10).map((m) => ({
    id: m.id,
    currentProgress: Math.max(0, Math.floor(m.currentProgress)),
    targetProgress: Math.max(1, Math.floor(m.targetProgress)),
    rewardCoins: Math.max(0, Math.floor(m.rewardCoins)),
    tier: Math.max(1, Math.floor(m.tier)),
    maxTier: Math.max(1, Math.floor(m.maxTier)),
    isCompleted: Boolean(m.isCompleted),
    isClaimed: Boolean(m.isClaimed),
  }));
}

function expandGlobalMissions(
  compact: CompactGlobalMissionProgress[] | undefined
): Mission[] {
  if (!Array.isArray(compact) || compact.length === 0) return GLOBAL_MISSIONS;
  return GLOBAL_MISSIONS.map((template) => {
    const saved = compact.find((c) => c.id === template.id);
    if (!saved) return template;
    return {
      ...template,
      currentProgress: Math.max(0, Math.floor(saved.currentProgress)),
      targetProgress: Math.max(1, Math.floor(saved.targetProgress)),
      rewardCoins: template.rewardCoins,
      tier: Math.min(template.maxTier, Math.max(1, Math.floor(saved.tier))),
      isCompleted: Boolean(saved.isCompleted),
      isClaimed: Boolean(saved.isClaimed),
    };
  });
}

export function deserializeCloudDocument(
  data: Partial<CloudUserDocument>,
  existingLocal?: Partial<UserProfile>
): FullPlayerState {
  const completedLevels = fromStringLevelRecord(data.completedLevels);
  const computedStars = Object.values(completedLevels).reduce(
    (sum, entry) => sum + (entry?.stars || 0),
    0
  );

  const profile = normalizeStoredProfile({
    uid: data.uid || null,
    email: data.email || null,
    authProvider: data.authProvider || undefined,
    playerName: (data.playerName || 'Explorador').slice(0, 50),
    photoUrl: sanitizeHttpPhotoUrl(data.photoUrl),
    customProfilePhoto: existingLocal?.customProfilePhoto,
    profilePhotoMode: data.profilePhotoMode || 'avatar',
    coins: Math.max(0, Math.floor(Number(data.coins) || 0)),
    stars: Math.max(computedStars, Math.floor(Number(data.stars) || 0)),
    currentLevel: Math.min(456, Math.max(1, Math.floor(Number(data.currentLevel) || 1))),
    completedLevels,
    chapterBackgrounds: fromStringBgRecord(data.chapterBackgrounds),
    bgMode: data.bgMode || 'nature',
    activeNatureBg: data.activeNatureBg || 'floresta',
    lastDailyDate: data.lastDailyDate || '',
    dailyStreak: Math.max(0, Math.floor(Number(data.dailyStreak) || 0)),
    completedDailyDates: Array.isArray(data.completedDailyDates) ? data.completedDailyDates : [],
    lastClaimedGiftDate: data.lastClaimedGiftDate || '',
    giftStreakDay: Math.min(7, Math.max(1, Math.floor(Number(data.giftStreakDay) || 1))),
    unlockedThemes: Array.isArray(data.unlockedThemes) ? data.unlockedThemes : ['tropical'],
    currentTheme: data.currentTheme || 'tropical',
    unlockedHighlighters: Array.isArray(data.unlockedHighlighters) ? data.unlockedHighlighters : ['default'],
    currentHighlighter: data.currentHighlighter || 'default',
    unlockedLetterStyles: Array.isArray(data.unlockedLetterStyles) ? data.unlockedLetterStyles : ['rounded'],
    currentLetterStyle: data.currentLetterStyle || 'rounded',
    unlockedAvatars: Array.isArray(data.unlockedAvatars) ? data.unlockedAvatars : ['capivara'],
    currentAvatar: data.currentAvatar || 'capivara',
    ownedShopItems: data.ownedShopItems || {},
    achievements: data.achievements || {},
    stats: data.stats,
    clientUpdatedAt: data.clientUpdatedAt || toIsoDate(data.updatedAt),
    lastSyncedAt: toIsoDate(data.lastSyncedAt) || toIsoDate(data.updatedAt),
  });

  const settings: GameSettings = {
    ...DEFAULT_SETTINGS,
    ...(data.settings || {}),
    musicEnabled: false,
  };

  return {
    profile,
    settings,
    globalMissions: expandGlobalMissions(data.globalMissions),
    chapterMissionsMap: expandChapterMissions(data.chapterMissionsProgress),
    claimedChapters: Array.from(new Set([1, ...(data.claimedChapters || [])])),
  };
}

export function serializeToCloudDoc(
  user: Pick<User, 'uid' | 'email' | 'photoURL' | 'providerData'>,
  state: FullPlayerState,
  options: { isCreate: boolean; includePremiumItemsFromExisting?: { themes: string[]; avatars: string[] } }
): CloudUserDocument {
  const completedLevels = state.profile.completedLevels || {};
  const computedStars = Object.values(completedLevels).reduce(
    (sum, item) => sum + (Number(item?.stars) || 0),
    0
  );

  // Security discipline: client writes never self-grant premium themes/avatars not already owned in cloud.
  const existingThemes = new Set(options.includePremiumItemsFromExisting?.themes || []);
  const existingAvatars = new Set(options.includePremiumItemsFromExisting?.avatars || []);

  const safeThemes = Array.from(new Set(['tropical', ...(state.profile.unlockedThemes || [])])).filter(
    (id) => !PREMIUM_THEME_IDS.includes(id) || existingThemes.has(id)
  );
  const safeAvatars = Array.from(new Set(['capivara', ...(state.profile.unlockedAvatars || [])])).filter(
    (id) => !PREMIUM_AVATAR_IDS.includes(id) || existingAvatars.has(id)
  );

  const safeCurrentTheme = safeThemes.includes(state.profile.currentTheme)
    ? state.profile.currentTheme
    : 'tropical';
  const safeCurrentAvatar = safeAvatars.includes(state.profile.currentAvatar)
    ? state.profile.currentAvatar
    : 'capivara';

  const providerLabel =
    user.providerData?.map((p) => p.providerId).join(',') ||
    state.profile.authProvider ||
    'password';

  const docPayload: CloudUserDocument = {
    uid: user.uid,
    playerName: (state.profile.playerName || 'Explorador').trim().slice(0, 50) || 'Explorador',
    email: (user.email || state.profile.email || '').trim().slice(0, 160),
    photoUrl: sanitizeHttpPhotoUrl(state.profile.photoUrl || user.photoURL),
    profilePhotoMode: state.profile.profilePhotoMode === 'custom' ? 'custom' : 'avatar',
    authProvider: providerLabel.slice(0, 40),
    coins: Math.max(0, Math.min(5000000, Math.floor(state.profile.coins || 0))),
    stars: Math.max(computedStars, Math.floor(state.profile.stars || 0)),
    currentLevel: Math.min(456, Math.max(1, Math.floor(state.profile.currentLevel || 1))),
    completedLevels: toStringRecord(completedLevels),
    chapterBackgrounds: toStringRecord(state.profile.chapterBackgrounds),
    bgMode: state.profile.bgMode || 'nature',
    activeNatureBg: (state.profile.activeNatureBg || 'floresta').slice(0, 60),
    lastDailyDate: (state.profile.lastDailyDate || '').slice(0, 20),
    dailyStreak: Math.max(0, Math.min(3650, Math.floor(state.profile.dailyStreak || 0))),
    completedDailyDates: Array.from(new Set(state.profile.completedDailyDates || [])).slice(-400),
    lastClaimedGiftDate: (state.profile.lastClaimedGiftDate || '').slice(0, 20),
    giftStreakDay: Math.min(7, Math.max(1, Math.floor(state.profile.giftStreakDay || 1))),
    unlockedThemes: safeThemes.slice(0, 40),
    currentTheme: safeCurrentTheme.slice(0, 60),
    unlockedHighlighters: Array.from(new Set(['default', ...(state.profile.unlockedHighlighters || [])])).slice(0, 30),
    currentHighlighter: (state.profile.currentHighlighter || 'default').slice(0, 60),
    unlockedLetterStyles: Array.from(new Set(['rounded', ...(state.profile.unlockedLetterStyles || [])])).slice(0, 30),
    currentLetterStyle: (state.profile.currentLetterStyle || 'rounded').slice(0, 60),
    unlockedAvatars: safeAvatars.slice(0, 40),
    currentAvatar: safeCurrentAvatar.slice(0, 60),
    ownedShopItems: Object.fromEntries(
      Object.entries(state.profile.ownedShopItems || {})
        .slice(0, 60)
        .map(([k, v]) => [k, Math.max(0, Math.floor(Number(v) || 0))])
    ),
    achievements: state.profile.achievements || {},
    stats: {
      puzzlesSolved: Math.max(0, Math.floor(state.profile.stats?.puzzlesSolved || 0)),
      wordsFound: Math.max(0, Math.floor(state.profile.stats?.wordsFound || 0)),
      hintsUsed: Math.max(0, Math.floor(state.profile.stats?.hintsUsed || 0)),
      bestStreak: Math.max(0, Math.floor(state.profile.stats?.bestStreak || 0)),
      currentStreak: Math.max(0, Math.floor(state.profile.stats?.currentStreak || 0)),
      timePlayedSeconds: Math.max(0, Math.floor(state.profile.stats?.timePlayedSeconds || 0)),
    },
    settings: {
      ...DEFAULT_SETTINGS,
      ...state.settings,
      musicEnabled: false,
    },
    globalMissions: compactGlobalMissions(state.globalMissions),
    chapterMissionsProgress: compactChapterMissions(state.chapterMissionsMap),
    claimedChapters: Array.from(new Set([1, ...(state.claimedChapters || [])])).slice(0, 40),
    clientUpdatedAt: state.profile.clientUpdatedAt || new Date().toISOString(),
    updatedAt: serverTimestamp(),
    lastSyncedAt: serverTimestamp(),
  };

  if (options.isCreate) {
    docPayload.createdAt = serverTimestamp();
  }

  return docPayload;
}

function mergeMissionsLists(local: Mission[], cloud: Mission[]): Mission[] {
  const byId = new Map<string, Mission>();
  for (const m of cloud) byId.set(m.id, m);

  return local.map((loc) => {
    const cld = byId.get(loc.id);
    if (!cld) return loc;
    const higherTier = cld.tier >= loc.tier ? cld : loc;
    const currentProgress = Math.max(loc.currentProgress, cld.currentProgress);
    const sameTierClaimed = loc.tier === cld.tier ? (loc.isClaimed || cld.isClaimed) : higherTier.isClaimed;
    return {
      ...higherTier,
      currentProgress,
      isCompleted: currentProgress >= higherTier.targetProgress || higherTier.isCompleted,
      isClaimed: sameTierClaimed,
    };
  });
}

function mergeChapterMissionsMaps(
  local: Record<number, Mission[]>,
  cloud: Record<number, Mission[]>
): Record<number, Mission[]> {
  const chapterIds = new Set<number>([
    ...Object.keys(local).map(Number),
    ...Object.keys(cloud).map(Number),
  ]);
  const merged: Record<number, Mission[]> = {};
  for (const chapterId of chapterIds) {
    if (!Number.isFinite(chapterId)) continue;
    const loc = local[chapterId];
    const cld = cloud[chapterId];
    if (loc && cld) {
      merged[chapterId] = mergeMissionsLists(loc, cld);
    } else if (cld) {
      merged[chapterId] = cld;
    } else if (loc) {
      merged[chapterId] = loc;
    }
  }
  return merged;
}

function parseMillis(iso?: string): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

/**
 * Conflict-safe state merge:
 * - Never regresses monotonic progress (levels, completedLevels, stars, stats, unlocks, claims).
 * - Never duplicates coins/inventory when the same UID logs out and logs back in.
 * - Preserves unmigrated guest progress on first login/account link.
 * - Resolves mutable preferences (name, active theme/avatar, settings) by latest clientUpdatedAt.
 */
export function mergeLocalAndCloudState(
  local: FullPlayerState,
  cloud: FullPlayerState | null,
  options: {
    uid: string;
    email?: string | null;
    authProvider?: string;
    photoUrl?: string | null;
    isUnmigratedGuest: boolean;
  }
): { merged: FullPlayerState; needsCloudWrite: boolean } {
  if (!cloud) {
    const mergedProfile = normalizeStoredProfile({
      ...local.profile,
      uid: options.uid,
      email: options.email || local.profile.email || null,
      authProvider: options.authProvider || local.profile.authProvider,
      photoUrl: sanitizeHttpPhotoUrl(options.photoUrl || local.profile.photoUrl),
      clientUpdatedAt: local.profile.clientUpdatedAt || new Date().toISOString(),
    });
    return {
      merged: {
        ...local,
        profile: mergedProfile,
      },
      needsCloudWrite: true,
    };
  }

  const localTs = parseMillis(local.profile.clientUpdatedAt);
  const cloudTs = parseMillis(cloud.profile.clientUpdatedAt || cloud.profile.lastSyncedAt);
  const localIsNewer = localTs > cloudTs;

  // Completed levels: union keeping max stars and fastest positive time
  const completedLevels: Record<number, { stars: number; time: number }> = {
    ...(cloud.profile.completedLevels || {}),
  };
  for (const [lvlStr, locVal] of Object.entries(local.profile.completedLevels || {})) {
    const lvl = Number(lvlStr);
    const existing = completedLevels[lvl];
    if (!existing) {
      completedLevels[lvl] = locVal;
    } else {
      completedLevels[lvl] = {
        stars: Math.max(existing.stars || 0, locVal?.stars || 0),
        time:
          existing.time > 0 && locVal?.time > 0
            ? Math.min(existing.time, locVal.time)
            : Math.max(existing.time || 0, locVal?.time || 0),
      };
    }
  }

  const totalStars = Object.values(completedLevels).reduce((s, l) => s + (l?.stars || 0), 0);
  const currentLevel = Math.max(local.profile.currentLevel || 1, cloud.profile.currentLevel || 1);

  const unlockedThemes = Array.from(
    new Set([...(cloud.profile.unlockedThemes || []), ...(local.profile.unlockedThemes || [])])
  );
  const unlockedAvatars = Array.from(
    new Set([...(cloud.profile.unlockedAvatars || []), ...(local.profile.unlockedAvatars || [])])
  );
  const unlockedHighlighters = Array.from(
    new Set([...(cloud.profile.unlockedHighlighters || []), ...(local.profile.unlockedHighlighters || [])])
  );
  const unlockedLetterStyles = Array.from(
    new Set([...(cloud.profile.unlockedLetterStyles || []), ...(local.profile.unlockedLetterStyles || [])])
  );
  const completedDailyDates = Array.from(
    new Set([...(cloud.profile.completedDailyDates || []), ...(local.profile.completedDailyDates || [])])
  ).slice(-400);

  const achievements: Record<string, boolean> = { ...(cloud.profile.achievements || {}) };
  for (const [key, val] of Object.entries(local.profile.achievements || {})) {
    if (val) achievements[key] = true;
  }

  // Prevent coin/item duplication:
  // Only preserve higher local guest coins when the local state genuinely came from an unmigrated guest session.
  // If both belonged to the same account, trust the newer clientUpdatedAt (or cloud if tie) so spending coins isn't rolled back,
  // while keeping offline earnings when local is strictly newer.
  const sameAccount = local.profile.uid === options.uid;
  let mergedCoins: number;
  let mergedOwnedItems: Record<string, number>;

  if (sameAccount) {
    mergedCoins = localIsNewer ? local.profile.coins : cloud.profile.coins;
    mergedOwnedItems = localIsNewer
      ? { ...(local.profile.ownedShopItems || {}) }
      : { ...(cloud.profile.ownedShopItems || {}) };
  } else if (options.isUnmigratedGuest) {
    mergedCoins = Math.max(cloud.profile.coins, local.profile.coins);
    const itemKeys = new Set([
      ...Object.keys(cloud.profile.ownedShopItems || {}),
      ...Object.keys(local.profile.ownedShopItems || {}),
    ]);
    mergedOwnedItems = {};
    for (const k of itemKeys) {
      mergedOwnedItems[k] = Math.max(
        cloud.profile.ownedShopItems?.[k] || 0,
        local.profile.ownedShopItems?.[k] || 0
      );
    }
  } else {
    // Switching from another signed-in account: never bleed previous account's wallet into new account.
    mergedCoins = cloud.profile.coins;
    mergedOwnedItems = { ...(cloud.profile.ownedShopItems || {}) };
  }

  const preferred = localIsNewer && (sameAccount || options.isUnmigratedGuest) ? local : cloud;
  const chosenName =
    preferred.profile.playerName && preferred.profile.playerName !== 'Explorador'
      ? preferred.profile.playerName
      : cloud.profile.playerName && cloud.profile.playerName !== 'Explorador'
      ? cloud.profile.playerName
      : local.profile.playerName || 'Explorador';

  const mergedProfile = normalizeStoredProfile({
    ...cloud.profile,
    ...(sameAccount || options.isUnmigratedGuest ? local.profile : {}),
    ...preferred.profile,
    uid: options.uid,
    email: options.email || cloud.profile.email || local.profile.email || null,
    authProvider: options.authProvider || cloud.profile.authProvider,
    photoUrl: sanitizeHttpPhotoUrl(options.photoUrl || cloud.profile.photoUrl || local.profile.photoUrl),
    customProfilePhoto: local.profile.customProfilePhoto,
    playerName: chosenName,
    coins: mergedCoins,
    stars: Math.max(totalStars, cloud.profile.stars || 0, local.profile.stars || 0),
    currentLevel,
    completedLevels,
    chapterBackgrounds: {
      ...(cloud.profile.chapterBackgrounds || {}),
      ...(local.profile.chapterBackgrounds || {}),
    },
    dailyStreak: Math.max(cloud.profile.dailyStreak || 0, local.profile.dailyStreak || 0),
    completedDailyDates,
    giftStreakDay:
      local.profile.lastClaimedGiftDate > cloud.profile.lastClaimedGiftDate
        ? local.profile.giftStreakDay
        : cloud.profile.giftStreakDay,
    lastClaimedGiftDate:
      local.profile.lastClaimedGiftDate > cloud.profile.lastClaimedGiftDate
        ? local.profile.lastClaimedGiftDate
        : cloud.profile.lastClaimedGiftDate,
    unlockedThemes,
    unlockedAvatars,
    unlockedHighlighters,
    unlockedLetterStyles,
    ownedShopItems: mergedOwnedItems,
    achievements,
    stats: {
      puzzlesSolved: Math.max(cloud.profile.stats?.puzzlesSolved || 0, local.profile.stats?.puzzlesSolved || 0),
      wordsFound: Math.max(cloud.profile.stats?.wordsFound || 0, local.profile.stats?.wordsFound || 0),
      hintsUsed: Math.max(cloud.profile.stats?.hintsUsed || 0, local.profile.stats?.hintsUsed || 0),
      bestStreak: Math.max(cloud.profile.stats?.bestStreak || 0, local.profile.stats?.bestStreak || 0),
      currentStreak: localIsNewer
        ? local.profile.stats?.currentStreak || 0
        : cloud.profile.stats?.currentStreak || 0,
      timePlayedSeconds: Math.max(
        cloud.profile.stats?.timePlayedSeconds || 0,
        local.profile.stats?.timePlayedSeconds || 0
      ),
    },
    clientUpdatedAt: new Date().toISOString(),
  });

  const merged: FullPlayerState = {
    profile: mergedProfile,
    settings: preferred.settings || cloud.settings,
    globalMissions: mergeMissionsLists(local.globalMissions, cloud.globalMissions),
    chapterMissionsMap: mergeChapterMissionsMaps(local.chapterMissionsMap, cloud.chapterMissionsMap),
    claimedChapters: Array.from(new Set([1, ...cloud.claimedChapters, ...local.claimedChapters])),
  };

  const needsCloudWrite =
    localIsNewer ||
    options.isUnmigratedGuest ||
    Object.keys(completedLevels).length > Object.keys(cloud.profile.completedLevels || {}).length ||
    mergedProfile.currentLevel > cloud.profile.currentLevel;

  return { merged, needsCloudWrite };
}

export async function loadCloudPlayerState(
  uid: string,
  existingLocal?: Partial<UserProfile>
): Promise<SyncLoadResult> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      return {
        existsInCloud: false,
        cloudState: null,
        fromCache: snap.metadata.fromCache,
      };
    }

    return {
      existsInCloud: true,
      cloudState: deserializeCloudDocument(snap.data() as Partial<CloudUserDocument>, existingLocal),
      fromCache: snap.metadata.fromCache,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCloudPlayerState(
  user: Pick<User, 'uid' | 'email' | 'photoURL' | 'providerData'>,
  state: FullPlayerState,
  options: { isCreate: boolean; existingCloudThemes?: string[]; existingCloudAvatars?: string[] }
): Promise<void> {
  const path = `users/${user.uid}`;
  const payload = serializeToCloudDoc(user, state, {
    isCreate: options.isCreate,
    includePremiumItemsFromExisting: {
      themes: options.existingCloudThemes || [],
      avatars: options.existingCloudAvatars || [],
    },
  });

  try {
    await setDoc(doc(db, 'users', user.uid), payload, { merge: !options.isCreate });
  } catch (err) {
    handleFirestoreError(err, options.isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}
