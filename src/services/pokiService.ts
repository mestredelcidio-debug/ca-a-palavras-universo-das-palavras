import { isPokiWeb } from '../utils/platform';
import { setAudioSuspendedForAd } from '../utils/audio';

/**
 * Official Poki SDK v2 runtime interface.
 * Script loaded in Poki builds only: https://game-cdn.poki.com/scripts/v2/poki-sdk.js
 */
export interface PokiSDKApi {
  init: () => Promise<void>;
  gameLoadingFinished: () => void;
  gameplayStart: () => void;
  gameplayStop: () => void;
  commercialBreak: (fn?: () => void) => Promise<void>;
  rewardedBreak: (options?: { size?: 'small' | 'medium' | 'large'; onStart?: () => void }) => Promise<boolean>;
  displayAd?: (
    container: HTMLElement,
    size: string,
    onCanDestroy?: () => void,
    onDisplayRendered?: (isEmpty: boolean) => void
  ) => void;
  destroyAd?: (container?: HTMLElement) => void;
  customEvent?: (eventNoun: string, eventVerb: string, eventData?: Record<string, unknown>) => void;
}

export interface PokiAdCallbacks {
  onPause?: () => void;
  onResume?: () => void;
  resumeGameplay?: boolean;
}

export interface PokiRewardedResult {
  rewarded: boolean;
  available: boolean;
  reason?: 'unsupported' | 'busy' | 'unavailable' | 'canceled' | 'error';
}

export interface PokiServiceOptions {
  /** Override platform check (primarily for automated verification tests). */
  isPokiTarget?: () => boolean;
  /** Override SDK lookup (primarily for automated verification tests). */
  getSdk?: () => PokiSDKApi | null;
  /** Override audio suspension hook. */
  setAudioSuspended?: (suspended: boolean) => void;
  /** Timeout for init/ad calls so an adblocker never hangs the game. */
  callTimeoutMs?: number;
}

type PauseListener = (paused: boolean) => void;

const DEFAULT_CALL_TIMEOUT_MS = 4_000;

function getWindowPokiSdk(): PokiSDKApi | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { PokiSDK?: Partial<PokiSDKApi> }).PokiSDK;
  if (!candidate || typeof candidate.init !== 'function') return null;
  return candidate as PokiSDKApi;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, fallbackValue: T): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallbackValue);
      }
    }, timeoutMs);

    promise
      .then((value) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(value);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallbackValue);
        }
      });
  });
}

export class PokiService {
  private readonly isPokiTarget: () => boolean;
  private readonly getSdk: () => PokiSDKApi | null;
  private readonly setAudioSuspended: (suspended: boolean) => void;
  private readonly callTimeoutMs: number;

  private initialized = false;
  private initPromise: Promise<boolean> | null = null;
  private loadingFinishedSent = false;
  private gameplayActive = false;
  private adInProgress = false;
  private pauseListeners = new Set<PauseListener>();

  constructor(options: PokiServiceOptions = {}) {
    this.isPokiTarget = options.isPokiTarget ?? isPokiWeb;
    this.getSdk = options.getSdk ?? getWindowPokiSdk;
    this.setAudioSuspended = options.setAudioSuspended ?? setAudioSuspendedForAd;
    this.callTimeoutMs = options.callTimeoutMs ?? DEFAULT_CALL_TIMEOUT_MS;
  }

  public isActivePlatform(): boolean {
    return this.isPokiTarget();
  }

  public isAvailable(): boolean {
    return this.isActivePlatform() && this.initialized && this.getSdk() !== null;
  }

  public isAdInProgress(): boolean {
    return this.adInProgress;
  }

  public subscribeAdPause(listener: PauseListener): () => void {
    this.pauseListeners.add(listener);
    return () => {
      this.pauseListeners.delete(listener);
    };
  }

  private emitPauseState(paused: boolean): void {
    this.setAudioSuspended(paused);
    this.pauseListeners.forEach((listener) => {
      try {
        listener(paused);
      } catch {
        // Isolate subscriber errors so ad resume always finishes cleanly.
      }
    });
  }

  /**
   * Initializes Poki SDK v2 once. Always resolves safely even if blocked by an adblocker
   * so gameplay is never stuck on loading.
   */
  public async init(): Promise<boolean> {
    if (!this.isActivePlatform()) return false;
    if (this.initialized) return true;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const sdk = this.getSdk();
      if (!sdk) {
        return false;
      }
      try {
        const result = await withTimeout(
          sdk.init().then(() => true),
          this.callTimeoutMs,
          false
        );
        this.initialized = result;
        return result;
      } catch {
        this.initialized = false;
        return false;
      }
    })();

    const ready = await this.initPromise;
    if (!ready) {
      this.initPromise = null;
    }
    return ready;
  }

  /**
   * Mounts a Poki in-game display ad into a reserved game layout slot.
   * The SDK decides whether an impression is available; an empty response stays hidden.
   */
  public async displayAd(
    container: HTMLElement,
    size = '728x90',
    onRendered?: (hasAd: boolean) => void
  ): Promise<boolean> {
    if (!this.isActivePlatform() || !container) return false;
    const ready = this.initialized || (await this.init());
    if (!ready) return false;

    const sdk = this.getSdk();
    if (!sdk || typeof sdk.displayAd !== 'function') return false;

    try {
      sdk.displayAd(
        container,
        size,
        () => {
          try {
            sdk.destroyAd?.(container);
          } catch {
            // Ad cleanup must never interrupt gameplay.
          }
          onRendered?.(false);
        },
        (isEmpty) => onRendered?.(!isEmpty)
      );
      return true;
    } catch {
      return false;
    }
  }

  public destroyAd(container?: HTMLElement): void {
    if (!this.isActivePlatform()) return;
    try {
      this.getSdk()?.destroyAd?.(container);
    } catch {
      // Ad cleanup must never interrupt gameplay.
    }
  }

  public gameLoadingFinished(): void {
    if (!this.isActivePlatform() || this.loadingFinishedSent) return;
    const sdk = this.getSdk();
    if (!sdk || typeof sdk.gameLoadingFinished !== 'function') return;
    try {
      this.loadingFinishedSent = true;
      sdk.gameLoadingFinished();
    } catch {
      // Never throw during lifecycle telemetry.
    }
  }

  public gameplayStart(): void {
    if (!this.isActivePlatform() || this.gameplayActive || this.adInProgress) return;
    const sdk = this.getSdk();
    this.gameplayActive = true;
    if (!sdk || typeof sdk.gameplayStart !== 'function') return;
    try {
      sdk.gameplayStart();
    } catch {
      // Safe no-op on SDK error.
    }
  }

  public gameplayStop(): void {
    if (!this.isActivePlatform() || !this.gameplayActive) return;
    const sdk = this.getSdk();
    this.gameplayActive = false;
    if (!sdk || typeof sdk.gameplayStop !== 'function') return;
    try {
      sdk.gameplayStop();
    } catch {
      // Safe no-op on SDK error.
    }
  }

  /**
   * Triggers a Poki commercial break at a natural gameplay transition.
   * Poki controls ad frequency; the game does not add an artificial cooldown.
   */
  public async commercialBreak(callbacks: PokiAdCallbacks = {}): Promise<boolean> {
    if (!this.isActivePlatform() || this.adInProgress) return false;

    const sdk = this.getSdk();
    if (!sdk || typeof sdk.commercialBreak !== 'function') return false;
    if (!this.initialized) {
      const ready = await this.init();
      if (!ready) return false;
    }

    const shouldResumeGameplay = callbacks.resumeGameplay ?? this.gameplayActive;
    this.adInProgress = true;
    this.gameplayStop();

    try {
      callbacks.onPause?.();
      this.emitPauseState(true);
      await sdk.commercialBreak(() => {
        this.setAudioSuspended(true);
      });
      return true;
    } catch {
      return false;
    } finally {
      this.adInProgress = false;
      this.emitPauseState(false);
      callbacks.onResume?.();
      if (shouldResumeGameplay) this.gameplayStart();
    }
  }

  /**
   * Triggers a Poki rewarded break. Rewards are granted strictly when PokiSDK resolves to `true`.
   */
  public async rewardedBreak(callbacks: PokiAdCallbacks = {}): Promise<PokiRewardedResult> {
    if (!this.isActivePlatform()) {
      return { rewarded: false, available: false, reason: 'unsupported' };
    }
    if (this.adInProgress) {
      return { rewarded: false, available: true, reason: 'busy' };
    }

    const sdk = this.getSdk();
    if (!sdk || typeof sdk.rewardedBreak !== 'function') {
      return { rewarded: false, available: false, reason: 'unavailable' };
    }

    if (!this.initialized) {
      const ready = await this.init();
      if (!ready) {
        return { rewarded: false, available: false, reason: 'unavailable' };
      }
    }

    const wasGameplayActive = this.gameplayActive;
    this.adInProgress = true;
    if (wasGameplayActive) this.gameplayStop();

    try {
      callbacks.onPause?.();
      this.emitPauseState(true);
      const withReward = await sdk.rewardedBreak({
        onStart: () => {
          this.setAudioSuspended(true);
        },
      });
      const granted = withReward === true;
      return {
        rewarded: granted,
        available: true,
        reason: granted ? undefined : 'canceled',
      };
    } catch {
      return { rewarded: false, available: true, reason: 'error' };
    } finally {
      this.adInProgress = false;
      this.emitPauseState(false);
      callbacks.onResume?.();
      if (wasGameplayActive) this.gameplayStart();
    }
  }
}

export const pokiService = new PokiService();
