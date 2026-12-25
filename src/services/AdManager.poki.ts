// Native AdMob is intentionally excluded from Poki web builds.
export class AdManager {
  private static instance: AdManager;
  private constructor() {}
  public static getInstance(): AdManager {
    if (!AdManager.instance) AdManager.instance = new AdManager();
    return AdManager.instance;
  }
  public isRewardedAvailable(): boolean { return false; }
  public async showRewarded(): Promise<{ rewarded: boolean }> { return { rewarded: false }; }
  public async showInterstitial(): Promise<boolean> { return false; }
  public async loadBanner(): Promise<void> {}
  public async hideBanner(): Promise<void> {}
}
