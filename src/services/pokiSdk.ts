type PokiSdkApi = {
  init?: () => Promise<void>;
  gameLoadingFinished?: () => void;
  gameplayStart?: () => void;
  gameplayStop?: () => void;
  commercialBreak?: () => Promise<void>;
  rewardedBreak?: (beforeAd?: () => void) => Promise<boolean>;
};

declare global {
  interface Window {
    PokiSDK?: PokiSdkApi;
  }
}

let initPromise: Promise<boolean> | null = null;
let gameplayActive = false;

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

export function pokiGameLoadingFinished(): void {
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
  try { await window.PokiSDK?.commercialBreak?.(); } catch { /* non-fatal */ }
}

export async function pokiRewardedBreak(): Promise<boolean> {
  pokiGameplayStop();
  try {
    return Boolean(await window.PokiSDK?.rewardedBreak?.());
  } catch {
    return false;
  }
}
