import { setAudioSuspendedForAd } from '../utils/audio';

const PROGRESS_STORAGE_KEY = 'universo_das_palavras_progress_v1';
const INITIALIZATION_TIMEOUT_MS = 8_000;
const AD_TIMEOUT_MS = 60_000;

export interface PlaygamaAdCallbacks {
  onPause?: () => void;
  onResume?: () => void;
  resumeGameplay?: boolean;
}

export interface PlaygamaRewardedResult {
  rewarded: boolean;
  available: boolean;
  reason?: 'unsupported' | 'busy' | 'unavailable' | 'canceled' | 'error';
}

type PauseListener = (paused: boolean) => void;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Playgama Bridge initialization timed out'));
    }, timeoutMs);

    promise.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export class PlaygamaService {
  private bridge: PlaygamaBridgeApi | null = null;
  private initialization: Promise<boolean> | null = null;
  private initialized = false;
  private listenersAttached = false;
  private gameplayActive = false;
  private lifecycleState: 'started' | 'stopped' | null = null;
  private adInProgress = false;
  private platformPaused = false;
  private audioEnabled = true;
  private platformLanguage = '';
  private gameReadySent = false;
  private readonly pauseListeners = new Set<PauseListener>();

  private readonly pauseHandler = (paused: unknown): void => {
    this.platformPaused = paused === true;
    this.emitPauseState();
  };

  private readonly audioHandler = (enabled: unknown): void => {
    this.audioEnabled = enabled !== false;
    this.syncAudio();
  };

  private getRuntime(): PlaygamaBridgeApi | null {
    if (typeof window === 'undefined') return null;
    return window.bridge || null;
  }

  public async init(): Promise<boolean> {
    if (this.initialized && this.bridge) return true;
    if (this.initialization) return this.initialization;

    const runtime = this.getRuntime();
    if (!runtime) return false;
    this.bridge = runtime;

    this.initialization = (async () => {
      try {
        await withTimeout(runtime.initialize(), INITIALIZATION_TIMEOUT_MS);
        // Playgama requires the host language to be read after Bridge initialization.
        this.platformLanguage = String(runtime.platform.language || '').trim().toLowerCase();
        this.initialized = true;
        this.platformPaused = runtime.platform.isPaused;
        this.audioEnabled = runtime.platform.isAudioEnabled;
        this.attachPlatformEvents();
        runtime.advertisement.preloadInterstitial();
        runtime.advertisement.preloadRewarded();
        this.syncAudio();
        return true;
      } catch (error) {
        console.warn('[Playgama Bridge] Initialization failed:', error);
        this.initialized = false;
        return false;
      }
    })();

    const ready = await this.initialization;
    if (!ready) this.initialization = null;
    return ready;
  }

  private attachPlatformEvents(): void {
    if (!this.bridge || this.listenersAttached) return;
    this.bridge.on('pause_state_changed', this.pauseHandler);
    this.bridge.on('audio_state_changed', this.audioHandler);
    this.listenersAttached = true;
  }

  private emitPauseState(): void {
    const paused = this.platformPaused || this.adInProgress;
    this.syncAudio();
    this.pauseListeners.forEach((listener) => {
      try {
        listener(paused);
      } catch {
        // Keep one listener from interrupting the remaining pause handlers.
      }
    });
  }

  private syncAudio(): void {
    setAudioSuspendedForAd(this.platformPaused || this.adInProgress || !this.audioEnabled);
  }

  public subscribeAdPause(listener: PauseListener): () => void {
    this.pauseListeners.add(listener);
    listener(this.platformPaused || this.adInProgress);
    return () => this.pauseListeners.delete(listener);
  }

  public isActivePlatform(): boolean {
    return this.getRuntime() !== null;
  }

  public isExternalLinksAllowed(): boolean {
    const platform = this.bridge?.platform as { isExternalLinksAllowed?: boolean } | undefined;
    return platform?.isExternalLinksAllowed === true;
  }

  public getLanguage(): string {
    return this.platformLanguage;
  }

  public gameLoadingFinished(): void {
    if (!this.initialized || !this.bridge || this.gameReadySent) return;
    this.gameReadySent = true;
    this.bridge.setGameLoadingProgress(100);
    void this.bridge.platform.sendMessage('game_ready').catch(() => undefined);
  }

  public showBanner(): void {
    if (!this.initialized || !this.bridge?.advertisement.isBannerSupported) return;
    try {
      this.bridge.advertisement.showBanner('bottom');
    } catch (error) {
      console.warn('[Playgama Bridge] Banner could not be shown:', error);
    }
  }

  public hideBanner(): void {
    if (!this.initialized || !this.bridge) return;
    try {
      this.bridge.advertisement.hideBanner();
    } catch {
      // Banner cleanup must never interrupt gameplay.
    }
  }

  public isRewardedSupported(): boolean {
    return this.initialized && this.bridge?.advertisement.isRewardedSupported === true;
  }

  public gameplayStart(): void {
    if (!this.initialized || !this.bridge || this.adInProgress || this.lifecycleState === 'started') return;
    this.gameplayActive = true;
    this.lifecycleState = 'started';
    void this.bridge.platform.sendMessage('gameplay_started').catch(() => undefined);
  }

  public gameplayStop(): void {
    if (!this.initialized || !this.bridge || this.lifecycleState === 'stopped') return;
    this.gameplayActive = false;
    this.lifecycleState = 'stopped';
    void this.bridge.platform.sendMessage('gameplay_stopped').catch(() => undefined);
  }

  private waitForAd(kind: 'interstitial' | 'rewarded'): Promise<boolean> {
    const bridge = this.bridge;
    if (!bridge) return Promise.resolve(false);
    const eventName = kind === 'interstitial'
      ? 'interstitial_state_changed'
      : 'rewarded_state_changed';

    return new Promise<boolean>((resolve) => {
      let settled = false;
      let rewarded = false;
      let timer: ReturnType<typeof setTimeout> | undefined;

      const finish = (result: boolean): void => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        bridge.off(eventName, stateListener);
        resolve(result);
      };

      const stateListener = (state: unknown): void => {
        if (kind === 'rewarded' && state === 'rewarded') rewarded = true;
        if (state === 'closed' || state === 'failed') {
          finish(kind === 'rewarded' ? rewarded : state === 'closed');
        }
      };

      bridge.on(eventName, stateListener);
      timer = setTimeout(() => finish(kind === 'rewarded' && rewarded), AD_TIMEOUT_MS);

      try {
        if (kind === 'interstitial') {
          bridge.advertisement.showInterstitial();
        } else {
          bridge.advertisement.showRewarded();
        }
      } catch {
        finish(false);
      }
    });
  }

  public async commercialBreak(callbacks: PlaygamaAdCallbacks = {}): Promise<boolean> {
    if (!await this.init()) return false;
    if (!this.bridge?.advertisement.isInterstitialSupported || this.adInProgress) return false;

    const shouldResume = callbacks.resumeGameplay ?? this.gameplayActive;
    this.adInProgress = true;
    this.gameplayStop();
    callbacks.onPause?.();
    this.emitPauseState();

    try {
      return await this.waitForAd('interstitial');
    } catch {
      return false;
    } finally {
      this.adInProgress = false;
      this.emitPauseState();
      callbacks.onResume?.();
      if (shouldResume) this.gameplayStart();
    }
  }

  public async rewardedBreak(callbacks: PlaygamaAdCallbacks = {}): Promise<PlaygamaRewardedResult> {
    if (!await this.init()) {
      return { rewarded: false, available: false, reason: 'unavailable' };
    }
    if (this.adInProgress) {
      return { rewarded: false, available: true, reason: 'busy' };
    }
    if (!this.bridge?.advertisement.isRewardedSupported) {
      return { rewarded: false, available: false, reason: 'unsupported' };
    }

    const shouldResume = this.gameplayActive;
    this.adInProgress = true;
    this.gameplayStop();
    callbacks.onPause?.();
    this.emitPauseState();

    try {
      const rewarded = await this.waitForAd('rewarded');
      return {
        rewarded,
        available: true,
        reason: rewarded ? undefined : 'canceled',
      };
    } catch {
      return { rewarded: false, available: true, reason: 'error' };
    } finally {
      this.adInProgress = false;
      this.emitPauseState();
      callbacks.onResume?.();
      if (shouldResume) this.gameplayStart();
    }
  }

  public async loadProgress<T>(): Promise<T | null> {
    if (!await this.init() || !this.bridge) return null;
    try {
      const value = await this.bridge.storage.get(PROGRESS_STORAGE_KEY, true);
      if (typeof value === 'string') {
        try {
          return JSON.parse(value) as T;
        } catch {
          return null;
        }
      }
      return value && typeof value === 'object' ? value as T : null;
    } catch (error) {
      console.warn('[Playgama Bridge] Could not load platform progress:', error);
      return null;
    }
  }

  public async loadDailyRewardBoxClaims(date: string): Promise<number[]> {
    if (!await this.init() || !this.bridge) return [];
    try {
      const saved = await this.bridge.storage.get('universo_daily_reward_box_claims_v1', true);
      const value = typeof saved === 'string' ? JSON.parse(saved) : saved;
      return value && value.date === date && Array.isArray(value.claims)
        ? value.claims.filter((id: unknown) => typeof id === 'number')
        : [];
    } catch {
      return [];
    }
  }

  public async saveDailyRewardBoxClaims(date: string, claims: number[]): Promise<void> {
    if (!await this.init() || !this.bridge) return;
    try {
      await this.bridge.storage.set('universo_daily_reward_box_claims_v1', { date, claims });
    } catch (error) {
      console.warn('[Playgama Bridge] Could not save daily reward-box claims:', error);
    }
  }

  public async loadDailyRewardClaims(date: string): Promise<number> {
    if (!await this.init() || !this.bridge) return 0;
    try {
      const saved = await this.bridge.storage.get('universo_daily_rewarded_claims_v1', true);
      const value = typeof saved === 'string' ? JSON.parse(saved) : saved;
      return value && value.date === date && Number.isFinite(value.claims)
        ? Math.max(0, Math.min(3, Number(value.claims)))
        : 0;
    } catch {
      return 0;
    }
  }

  public async saveDailyRewardClaims(date: string, claims: number): Promise<void> {
    if (!await this.init() || !this.bridge) return;
    try {
      await this.bridge.storage.set('universo_daily_rewarded_claims_v1', { date, claims: Math.max(0, Math.min(3, claims)) });
    } catch (error) {
      console.warn('[Playgama Bridge] Could not save rewarded-ad daily limit:', error);
    }
  }

  public async saveProgress(value: unknown): Promise<void> {
    if (!await this.init() || !this.bridge) return;
    try {
      await this.bridge.storage.set(PROGRESS_STORAGE_KEY, value);
    } catch (error) {
      console.warn('[Playgama Bridge] Could not save platform progress:', error);
    }
  }
}

export const playgamaService = new PlaygamaService();
