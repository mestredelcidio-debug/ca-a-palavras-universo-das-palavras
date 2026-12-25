import { Capacitor } from '@capacitor/core';

export type PlatformTarget = 'android' | 'playgama' | 'web';

let initializedPlatformLanguage = '';

/** Stores the language read once from Playgama Bridge after initialization. */
export function setPlatformLanguage(language: string): void {
  initializedPlatformLanguage = language.trim().toLowerCase();
}

export function getPlatformLanguage(): string {
  return initializedPlatformLanguage;
}

function getEnvValue(key: 'VITE_PLATFORM_TARGET' | 'BASE_URL'): string | undefined {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return env?.[key];
  } catch {
    return undefined;
  }
}

function hasPlaygamaBridgeRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const bridge = (window as unknown as { bridge?: unknown }).bridge;
  return Boolean(bridge && typeof bridge === 'object');
}

export function isNativeAndroidPlatform(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

/**
 * Resolves the runtime target:
 * 1. Native Android always takes priority.
 * 2. An explicit Playgama build target selects the Bridge integration.
 * 3. A loaded Playgama Bridge runtime selects the Bridge integration.
 * 4. Otherwise the app runs as standard web.
 */
export function getPlatformTarget(): PlatformTarget {
  if (isNativeAndroidPlatform()) return 'android';

  const configuredTarget = (getEnvValue('VITE_PLATFORM_TARGET') || '').toLowerCase();
  if (configuredTarget === 'playgama') return 'playgama';
  if (configuredTarget === 'android') return 'web';
  if (hasPlaygamaBridgeRuntime()) return 'playgama';

  return 'web';
}

export function isPlaygamaWeb(): boolean {
  return getPlatformTarget() === 'playgama';
}

/** Detects the separate Poki web build without changing the Playgama/Android target. */
export function isPokiWeb(): boolean {
  return (getEnvValue('VITE_PLATFORM_TARGET') || '').toLowerCase() === 'poki';
}

export function isStandardWeb(): boolean {
  return getPlatformTarget() === 'web';
}

/** Accounts and cloud login remain disabled; Playgama storage is used for platform progress. */
export function shouldUseCloudAuth(): boolean {
  return false;
}

/** Real-money Play Billing remains disabled; shop items use in-game coins. */
export function shouldUsePlayBilling(): boolean {
  return false;
}

/** AdMob is reserved for native Android builds. */
export function shouldUseAdMob(): boolean {
  return isNativeAndroidPlatform();
}

/** Third-party web ads are limited to the separate standard-web build. */
export function shouldUseThirdPartyWebAds(): boolean {
  return isStandardWeb();
}

/** Converts root-relative public asset paths into base-aware URLs for hosted web builds. */
export function resolveAssetUrl(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^(https?:|data:|blob:|\.?\/)/i.test(assetPath) && !assetPath.startsWith('/')) {
    return assetPath;
  }
  if (!assetPath.startsWith('/')) return assetPath;
  const base = getEnvValue('BASE_URL') || '/';
  if (base === '/') return assetPath;
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${assetPath.slice(1)}`;
}
