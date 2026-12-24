import { Capacitor } from '@capacitor/core';
import { AdMob, AdmobConsentStatus, BannerAdPosition, BannerAdSize } from '@capacitor-community/admob';
import { isPlaygamaWeb } from '../utils/platform';

// IDs reais cadastrados na conta. A validação inicial usa apenas anúncios de teste do Google.
const PRODUCTION_BANNER_ID = 'ca-app-pub-4083619170274018/7701456610';
const PRODUCTION_REWARDED_ID = 'ca-app-pub-4083619170274018/4386871448';
const TEST_ADS = true;
const TEST_BANNER_ID = 'ca-app-pub-3940256099942544/6300978111';
const TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';

export class AdManager {
  private static instance: AdManager;
  private initialization: Promise<boolean> | null = null;
  private readonly isNative = Capacitor.isNativePlatform();
  private readonly hasAdMobPlugin = Capacitor.isPluginAvailable('AdMob');

  private constructor() {}
  public static getInstance(): AdManager {
    if (!AdManager.instance) AdManager.instance = new AdManager();
    return AdManager.instance;
  }
  public isRewardedAvailable(): boolean {
    return !isPlaygamaWeb() && this.isNative && this.hasAdMobPlugin;
  }
  private async initialize(): Promise<boolean> {
    if (!this.isRewardedAvailable()) return false;
    if (!this.initialization) {
      this.initialization = (async () => {
        try {
          let consent = await AdMob.requestConsentInfo();
          if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
            consent = await AdMob.showConsentForm();
          }
          if (!consent.canRequestAds) return false;
          await AdMob.initialize();
          return true;
        } catch (error) {
          console.error('Não foi possível inicializar o Google AdMob:', error);
          return false;
        }
      })();
    }
    const ready = await this.initialization;
    if (!ready) this.initialization = null;
    return ready;
  }
  public async showRewarded(_placement: 'rewarded_coins' | 'rewarded_powerup' | 'rewarded_revive' = 'rewarded_coins'): Promise<{ rewarded: boolean }> {
    try {
      if (!(await this.initialize())) return { rewarded: false };
      const adId = TEST_ADS ? TEST_REWARDED_ID : PRODUCTION_REWARDED_ID;
      await AdMob.prepareRewardVideoAd({ adId, isTesting: TEST_ADS });
      const reward = await AdMob.showRewardVideoAd({ adId });
      return { rewarded: !!reward && Number(reward.amount) > 0 };
    } catch (error) {
      console.error('Erro ao exibir anúncio recompensado AdMob:', error);
      return { rewarded: false };
    }
  }
  public async showInterstitial(_placement: 'level_transition' | 'defeat' = 'level_transition'): Promise<boolean> {
    // Não há bloco intersticial cadastrado na conta neste momento.
    return false;
  }
  public async loadBanner(): Promise<void> {
    try {
      if (!(await this.initialize())) return;
      const adId = TEST_ADS ? TEST_BANNER_ID : PRODUCTION_BANNER_ID;
      await AdMob.showBanner({ adId, adSize: BannerAdSize.ADAPTIVE_BANNER, position: BannerAdPosition.BOTTOM_CENTER, margin: 0, isTesting: TEST_ADS });
    } catch (error) {
      console.error('Erro ao carregar banner AdMob:', error);
    }
  }
  public async hideBanner(): Promise<void> {
    try { if (this.isNative && this.hasAdMobPlugin) await AdMob.hideBanner(); }
    catch (error) { console.error('Erro ao ocultar banner AdMob:', error); }
  }
}
