import { resumeGameAudio, suspendGameAudio } from '../utils/audio';

type PokiSdkApi = {
  init?: () => Promise<void>;
  gameLoadingFinished?: () => void;
  gameplayStart?: () => void;
  gameplayStop?: () => void;
  commercialBreak?: (beforeAd?: () => void) => Promise<void>;
  rewardedBreak?: (beforeAd?: () => void) => Promise<boolean>;
  openExternalLink?: (url: string) => void;
};

declare global {
  interface Window {
    PokiSDK?: PokiSdkApi;
  }
}

let initPromise: Promise<boolean> | null = null;
let gameplayActive = false;
let loadingFinished = false;
let adPlaying = false;

export function initPokiSdk(): Promise<boolean> {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        if (!window.PokiSDK?.init) return false;
        await window.PokiSDK.init();
        return true;
      } catch {
        // The game must remain playable if the SDK is unavailable during local testing.
        return false;
      }
    })();
  }
  return initPromise;
}

export function isPokiAdPlaying(): boolean {
  return adPlaying;
}

export function pokiGameLoadingFinished(): void {
  if (loadingFinished) return;
  loadingFinished = true;
  try { window.PokiSDK?.gameLoadingFinished?.(); } catch { /* non-fatal */ }
}

export function pokiGameplayStart(): void {
  if (gameplayActive) return;
  gameplayActive = true;
  try { window.PokiSDK?.gameplayStart?.(); } catch { /* non-fatal */ }
}

export function pokiGameplayStop(): void {
  if (!gameplayActive) return;
  gameplayActive = false;
  try { window.PokiSDK?.gameplayStop?.(); } catch { /* non-fatal */ }
}

export async function pokiCommercialBreak(): Promise<void> {
  pokiGameplayStop();
  adPlaying = true;
  suspendGameAudio();
  try { await window.PokiSDK?.commercialBreak?.(suspendGameAudio); } catch { /* non-fatal */ }
  finally { resumeGameAudio(); adPlaying = false; }
}

export async function pokiRewardedBreak(): Promise<boolean> {
  pokiGameplayStop();
  adPlaying = true;
  suspendGameAudio();
  try {
    return Boolean(await window.PokiSDK?.rewardedBreak?.(suspendGameAudio));
  } catch {
    return false;
  } finally {
    resumeGameAudio();
    adPlaying = false;
  }
}

export async function pokiResumeGameplay(): Promise<void> {
  await pokiCommercialBreak();
  pokiGameplayStart();
}

export function openPokiExternalLink(url: string): void {
  try { window.PokiSDK?.openExternalLink?.(url); } catch { /* non-fatal */ }
}
