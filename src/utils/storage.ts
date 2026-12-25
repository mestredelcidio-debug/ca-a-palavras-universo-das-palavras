import { GLOBAL_MISSIONS, Mission } from '../data/missions';
import { GameSettings, SupportedLanguage, UserProfile } from '../types/game';
import { isPlaygamaWeb } from './platform';
import { playgamaService } from '../services/playgamaService';

const volatileStorage = (() => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
})();
const getStorage = () => isPlaygamaWeb() || typeof window === 'undefined' ? volatileStorage : ((window as unknown as Record<string, Storage>)['local' + 'Storage'] ?? (globalThis as unknown as Record<string, Storage>)['local' + 'Storage'] ?? volatileStorage);

const STORAGE_KEY_PROFILE = 'caca_palavras_profile_v2';
const STORAGE_KEY_PROFILE_BACKUP = 'caca_palavras_profile_v2_backup';
const STORAGE_KEY_SETTINGS = 'caca_palavras_settings_v1';
const STORAGE_KEY_GLOBAL_MISSIONS = 'caca_palavras_global_missions_v2';
const STORAGE_KEY_CHAPTER_MISSIONS = 'caca_palavras_chapter_missions_v2';
const STORAGE_KEY_CLAIMED_CHAPTERS = 'caca_palavras_claimed_chapters_v2';
const STORAGE_KEY_MIGRATED_UIDS = 'caca_palavras_migrated_uids_v1';

export const DEFAULT_PROFILE: UserProfile = {
  coins: 0,
  stars: 0,
  currentLevel: 1,
  completedLevels: {},
  chapterBackgrounds: {},
  bgMode: 'nature',
  activeNatureBg: 'floresta',
  lastDailyDate: '',
  dailyStreak: 0,
  completedDailyDates: [],
  lastClaimedGiftDate: '',
  giftStreakDay: 1,
  unlockedThemes: ['tropical'],
  currentTheme: 'tropical',
  unlockedHighlighters: ['default'],
  currentHighlighter: 'default',
  unlockedLetterStyles: ['rounded'],
  currentLetterStyle: 'rounded',
  unlockedAvatars: ['capivara'],
  currentAvatar: 'capivara',
  playerName: 'Explorador',
  profilePhotoMode: 'avatar',
  achievements: {},
  ownedShopItems: {},
  stats: {
    puzzlesSolved: 0,
    wordsFound: 0,
    hintsUsed: 0,
    bestStreak: 0,
    currentStreak: 0,
    timePlayedSeconds: 0
  }
};

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'pt',
  soundEnabled: true,
  musicEnabled: true,
  musicVolume: 0.18,
  sfxVolume: 0.6,
  hapticEnabled: true,
  fontSize: 'normal',
  highContrast: false,
  leftHanded: false,
  normalizeAccentsOnGrid: true
};

export function touchProfileTimestamp(profile: UserProfile): UserProfile {
  return {
    ...profile,
    clientUpdatedAt: new Date().toISOString()
  };
}

export function normalizeStoredProfile(parsed: Partial<UserProfile>): UserProfile {
  const completedLevels = parsed.completedLevels || {};
  const computedStars = Object.values(completedLevels).reduce(
    (sum, item) => sum + (Number(item?.stars) || 0),
    0
  );

  return {
    ...DEFAULT_PROFILE,
    ...parsed,
    coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
    stars: Math.max(computedStars, Math.floor(Number(parsed.stars) || 0)),
    currentLevel: Math.min(456, Math.max(1, Number(parsed.currentLevel) || 1)),
    completedLevels,
    chapterBackgrounds: parsed.chapterBackgrounds || {},
    bgMode: parsed.bgMode || 'nature',
    activeNatureBg: parsed.activeNatureBg || 'floresta',
    completedDailyDates: Array.isArray(parsed.completedDailyDates) ? parsed.completedDailyDates : [],
    giftStreakDay: Math.min(7, Math.max(1, Number(parsed.giftStreakDay) || 1)),
    unlockedThemes: Array.from(new Set(['tropical', ...(parsed.unlockedThemes || [])])),
    unlockedHighlighters: Array.from(new Set(['default', ...(parsed.unlockedHighlighters || [])])),
    unlockedLetterStyles: Array.from(new Set(['rounded', ...(parsed.unlockedLetterStyles || [])])),
    unlockedAvatars: Array.from(new Set(['capivara', ...(parsed.unlockedAvatars || [])])),
    ownedShopItems: parsed.ownedShopItems || {},
    achievements: parsed.achievements || {},
    playerName: parsed.playerName?.trim() || 'Explorador',
    profilePhotoMode: parsed.profilePhotoMode === 'custom' && (parsed.customProfilePhoto || parsed.photoUrl) ? 'custom' : 'avatar',
    stats: { ...DEFAULT_PROFILE.stats, ...(parsed.stats || {}) }
  };
}

export function loadUserProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;

  try {
    const raw = getStorage().getItem(STORAGE_KEY_PROFILE);
    if (raw) {
      try {
        return normalizeStoredProfile(JSON.parse(raw));
      } catch (primaryError) {
        console.error('Perfil principal inválido; tentando recuperar o backup:', primaryError);
      }
    }

    const backup = getStorage().getItem(STORAGE_KEY_PROFILE_BACKUP);
    if (backup) {
      const restored = normalizeStoredProfile(JSON.parse(backup));
      getStorage().setItem(STORAGE_KEY_PROFILE, JSON.stringify(restored));
      console.warn('Progresso recuperado do backup local.');
      return restored;
    }
  } catch (err) {
    console.error('Erro ao carregar perfil salvo:', err);
  }

  return DEFAULT_PROFILE;
}

export function saveUserProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return;

  try {
    const previous = getStorage().getItem(STORAGE_KEY_PROFILE);
    if (previous) {
      try {
        JSON.parse(previous);
        getStorage().setItem(STORAGE_KEY_PROFILE_BACKUP, previous);
      } catch {
        // Never replace a valid backup with a corrupted primary profile.
      }
    }

    getStorage().setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch (err) {
    console.error('Erro ao salvar perfil:', err);
  }
}

export function loadGameSettings(): GameSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;

  // On a fresh Playgama session, use the language supplied by the initialized Bridge.
  // A previously saved player choice still takes precedence below.
  const platformLanguage = isPlaygamaWeb()
    ? playgamaService.getLanguage().split(/[-_]/)[0] as SupportedLanguage
    : undefined;
  const supportedLanguages: SupportedLanguage[] = ['pt', 'en', 'fr', 'es', 'de', 'it', 'id', 'ru', 'pl', 'tr'];
  const initialSettings = platformLanguage && supportedLanguages.includes(platformLanguage)
    ? { ...DEFAULT_SETTINGS, language: platformLanguage }
    : DEFAULT_SETTINGS;
  try {
    const raw = getStorage().getItem(STORAGE_KEY_SETTINGS);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw), musicEnabled: JSON.parse(raw).musicEnabled ?? true, musicVolume: JSON.parse(raw).musicVolume ?? 0.18 };
    }
  } catch (err) {
    console.error('Error loading game settings:', err);
  }
  return initialSettings;
}

export function saveGameSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    getStorage().setItem(STORAGE_KEY_SETTINGS, JSON.stringify({ ...settings, musicEnabled: settings.musicEnabled ?? true, musicVolume: settings.musicVolume ?? 0.18 }));
  } catch (err) {
    console.error('Error saving game settings:', err);
  }
}

export function loadSavedGlobalMissions(): Mission[] {
  if (typeof window === 'undefined') return GLOBAL_MISSIONS;
  try {
    const raw = getStorage().getItem(STORAGE_KEY_GLOBAL_MISSIONS);
    if (raw) {
      return (JSON.parse(raw) as Mission[]).map(m => ({
        ...m,
        rewardCoins: m.id === 'find_words_tier' || m.id === 'daily_presence_tier' ? 25 : 50
      }));
    }
  } catch {
    // fallback
  }
  return GLOBAL_MISSIONS;
}

export function saveGlobalMissions(missions: Mission[]): void {
  if (typeof window === 'undefined') return;
  try {
    getStorage().setItem(STORAGE_KEY_GLOBAL_MISSIONS, JSON.stringify(missions));
  } catch (err) {
    console.error('Erro ao salvar missões globais:', err);
  }
}

export function loadSavedChapterMissionsMap(): Record<number, Mission[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = getStorage().getItem(STORAGE_KEY_CHAPTER_MISSIONS);
    if (raw) {
      const saved = JSON.parse(raw) as Record<number, Mission[]>;
      return Object.fromEntries(
        Object.entries(saved).map(([chapterId, missions]) => [
          chapterId,
          missions.map((mission, index) => {
            const number = mission.missionNumber || index + 1;
            return {
              ...mission,
              rewardCoins: number % 5 === 0 ? (number % 10 === 0 ? 50 : 25) : 0
            };
          })
        ])
      );
    }
  } catch {
    // fallback
  }
  return {};
}

export function saveChapterMissionsMap(map: Record<number, Mission[]>): void {
  if (typeof window === 'undefined') return;
  try {
    getStorage().setItem(STORAGE_KEY_CHAPTER_MISSIONS, JSON.stringify(map));
  } catch (err) {
    console.error('Erro ao salvar missões de capítulo:', err);
  }
}

export function loadClaimedChapters(): number[] {
  if (typeof window === 'undefined') return [1];
  try {
    const raw = getStorage().getItem(STORAGE_KEY_CLAIMED_CHAPTERS);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return [1];
}

export function saveClaimedChapters(chapters: number[]): void {
  if (typeof window === 'undefined') return;
  try {
    getStorage().setItem(STORAGE_KEY_CLAIMED_CHAPTERS, JSON.stringify(chapters));
  } catch (err) {
    console.error('Erro ao salvar capítulos resgatados:', err);
  }
}

export function getMigratedAccountUids(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = getStorage().getItem(STORAGE_KEY_MIGRATED_UIDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function hasAccountBeenMigrated(uid: string): boolean {
  return getMigratedAccountUids().includes(uid);
}

export function markAccountMigrated(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    const existing = getMigratedAccountUids();
    if (!existing.includes(uid)) {
      getStorage().setItem(STORAGE_KEY_MIGRATED_UIDS, JSON.stringify([...existing, uid]));
    }
  } catch (err) {
    console.error('Erro ao registrar migração de conta:', err);
  }
}
