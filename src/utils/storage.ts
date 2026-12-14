import { GameSettings, UserProfile } from '../types/game';

const STORAGE_KEY_PROFILE = 'caca_palavras_profile_v2';
const STORAGE_KEY_PROFILE_BACKUP = 'caca_palavras_profile_v2_backup';
const STORAGE_KEY_SETTINGS = 'caca_palavras_settings_v1';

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
  musicEnabled: false,
  sfxVolume: 0.6,
  hapticEnabled: true,
  fontSize: 'normal',
  highContrast: false,
  leftHanded: false,
  normalizeAccentsOnGrid: true
};

function normalizeStoredProfile(parsed: Partial<UserProfile>): UserProfile {
  return {
    ...DEFAULT_PROFILE,
    ...parsed,
    currentLevel: Math.min(456, Math.max(1, Number(parsed.currentLevel) || 1)),
    completedLevels: parsed.completedLevels || {},
    chapterBackgrounds: parsed.chapterBackgrounds || {},
    bgMode: parsed.bgMode || 'nature',
    activeNatureBg: parsed.activeNatureBg || 'floresta',
    playerName: parsed.playerName?.trim() || 'Explorador',
    profilePhotoMode: parsed.profilePhotoMode === 'custom' && parsed.customProfilePhoto ? 'custom' : 'avatar',
    stats: { ...DEFAULT_PROFILE.stats, ...(parsed.stats || {}) }
  };
}

export function loadUserProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;

  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILE);
    if (raw) {
      try {
        return normalizeStoredProfile(JSON.parse(raw));
      } catch (primaryError) {
        console.error('Perfil principal inválido; tentando recuperar o backup:', primaryError);
      }
    }

    const backup = localStorage.getItem(STORAGE_KEY_PROFILE_BACKUP);
    if (backup) {
      const restored = normalizeStoredProfile(JSON.parse(backup));
      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(restored));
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
    const previous = localStorage.getItem(STORAGE_KEY_PROFILE);
    if (previous) {
      try {
        JSON.parse(previous);
        localStorage.setItem(STORAGE_KEY_PROFILE_BACKUP, previous);
      } catch {
        // Never replace a valid backup with a corrupted primary profile.
      }
    }

    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch (err) {
    console.error('Erro ao salvar perfil:', err);
  }
}

export function loadGameSettings(): GameSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw), musicEnabled: false };
    }
  } catch (err) {
    console.error('Error loading game settings:', err);
  }
  return DEFAULT_SETTINGS;
}

export function saveGameSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Error saving game settings:', err);
  }
}
