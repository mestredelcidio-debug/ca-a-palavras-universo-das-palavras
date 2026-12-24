export {};

declare global {
  type PlaygamaAdState = 'loading' | 'opened' | 'closed' | 'failed' | 'rewarded';
  interface PlaygamaBridgeApi {
    initialize(): Promise<void>;
    platform: {
      readonly isPaused: boolean;
      readonly isAudioEnabled: boolean;
      readonly language: string;
      sendMessage(message: string, options?: Record<string, unknown>): Promise<unknown>;
    };
    advertisement: {
      readonly isBannerSupported: boolean;
      readonly isInterstitialSupported: boolean;
      readonly isRewardedSupported: boolean;
      readonly interstitialState: PlaygamaAdState | null;
      readonly rewardedState: PlaygamaAdState | null;
      showBanner(position?: 'top' | 'bottom', placement?: string | null): void;
      hideBanner(): void;
      preloadInterstitial(placement?: string | null): void;
      showInterstitial(placement?: string | null): void;
      preloadRewarded(placement?: string | null): void;
      showRewarded(placement?: string | null): void;
    };
    storage: {
      get(key: string | string[], tryParseJson?: boolean): Promise<unknown>;
      set(key: string | string[], value: unknown | unknown[]): Promise<void>;
    };
    on(event: string, listener: (value: unknown) => void): void;
    off(event: string, listener?: (value: unknown) => void): void;
    setGameLoadingProgress(percent: number): void;
  }
  interface Window { bridge?: PlaygamaBridgeApi; }
}
