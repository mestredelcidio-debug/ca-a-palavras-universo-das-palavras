/**
 * Original audio assets for Universo das Palavras.
 * Audio files are downloaded into public/audio during each production build.
 * HTMLAudioElement playback is used instead of synthesized tones so the game
 * uses real sound effects and music on Android and HTML5 platforms.
 */
const AUDIO_BASE = `${import.meta.env.BASE_URL}audio/`;
const files = {
  music: `${AUDIO_BASE}cosmic-letters.mp3`,
  letter: `${AUDIO_BASE}letter-select.mp3`,
  word: `${AUDIO_BASE}word-found.mp3`,
  victory: `${AUDIO_BASE}level-complete.mp3`,
  button: `${AUDIO_BASE}button-click.mp3`,
  wrong: `${AUDIO_BASE}wrong-selection.mp3`,
  hint: `${AUDIO_BASE}hint-reveal.mp3`,
} as const;

let suspendedForAd = false;
let desiredMusicEnabled = true;
let desiredMusicVolume = 0.18;
let audioUnlocked = false;
let music: HTMLAudioElement | null = null;
const effectPool = new Map<string, HTMLAudioElement>();

function getMusic(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!music) {
    music = new Audio(files.music);
    music.loop = true;
    music.preload = 'auto';
    music.volume = desiredMusicVolume;
  }
  return music;
}

function getEffect(key: keyof typeof files): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  let audio = effectPool.get(key);
  if (!audio) {
    audio = new Audio(files[key]);
    audio.preload = 'auto';
    effectPool.set(key, audio);
  }
  return audio;
}

function syncMusic(): void {
  const player = getMusic();
  if (!player) return;
  player.volume = Math.max(0, Math.min(1, desiredMusicVolume));
  if (!desiredMusicEnabled || suspendedForAd) {
    player.pause();
    return;
  }
  if (audioUnlocked && player.paused) {
    void player.play().catch(() => {
      // The next user gesture will retry playback if autoplay is restricted.
    });
  }
}

function unlockAudio(): void {
  if (audioUnlocked) return;
  audioUnlocked = true;
  syncMusic();
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio);
  window.addEventListener('touchstart', unlockAudio, { passive: true });
}

export function isAudioSuspendedForAd(): boolean {
  return suspendedForAd;
}

export function setAudioSuspendedForAd(suspended: boolean): void {
  suspendedForAd = suspended;
  syncMusic();
}

function playEffect(key: keyof typeof files, enabled = true, volume = 0.5): void {
  if (!enabled || suspendedForAd || typeof window === 'undefined') return;
  const audio = getEffect(key);
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
    audio.volume = Math.max(0, Math.min(1, volume));
    void audio.play().catch(() => undefined);
  } catch {
    // Ignore playback failures on unsupported or muted devices.
  }
}

export function playLetterTick(soundEnabled = true, volume = 0.5): void {
  playEffect('letter', soundEnabled, volume);
}

export function playWordFoundChime(soundEnabled = true, volume = 0.5): void {
  playEffect('word', soundEnabled, volume);
}

export function playVictoryFanfare(soundEnabled = true, volume = 0.5): void {
  playEffect('victory', soundEnabled, volume);
}

export function playHintSparkle(soundEnabled = true, volume = 0.5): void {
  playEffect('hint', soundEnabled, volume);
}

export function playWrongThud(soundEnabled = true, volume = 0.5): void {
  playEffect('wrong', soundEnabled, volume);
}

export function playButtonClick(soundEnabled = true, volume = 0.35): void {
  playEffect('button', soundEnabled, volume);
}

export function toggleAmbientMusic(musicEnabled = true, volume = 0.18): void {
  desiredMusicEnabled = musicEnabled;
  desiredMusicVolume = volume;
  syncMusic();
}

export function triggerHaptic(enabled = true, type: 'light' | 'medium' | 'heavy' = 'light'): void {
  if (!enabled || suspendedForAd) return;
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      if (type === 'light') navigator.vibrate(12);
      else if (type === 'medium') navigator.vibrate([20, 30, 20]);
      else navigator.vibrate([40, 40, 60]);
    } catch {
      // Ignore vibration error on non-supporting devices.
    }
  }
}
