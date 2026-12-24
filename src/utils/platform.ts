import { Capacitor } from '@capacitor/core';

export type PlatformTarget = 'android' | 'poki' | 'web';

const POKI_HOST_PATTERNS = [
  /(^|\.)poki\.com$/i,
  /(^|\.)poki-gdn\.com$/i,
  /(^|\.)poki-user-content\.com$/i,
];

function getEnvValue(key: 'VITE_PLATFORM_TARGET' | 'BASE_URL'): string | undefined {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return env?.[key];
  } catch {
    return undefined;
  }
}

function isPokiHostname(hostname: string): boolean {
  if (!hostname) return false;
  return POKI_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
}

function hasPokiRuntimeSignal(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as { PokiSDK?: unknown };
  const hostname = window.location?.hostname || '';
  if (isPokiHostname(hostname)) return true;
  if (win.PokiSDK && typeof win.PokiSDK === 'object') return true;
  return false;
}

export function isNativeAndroidPlatform(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

/**
 * Resolves the active runtime target without hardcoding Poki globally.
 * Priority:
 * 1. Native Android (Capacitor) ALWAYS resolves to 'android'.
 * 2. Explicit build target VITE_PLATFORM_TARGET='poki' resolves to 'poki'.
 * 3. Runtime Poki host / SDK presence resolves to 'poki'.
 * 4. Otherwise standard 'web'.
 */
export function getPlatformTarget(): PlatformTarget {
  if (isNativeAndroidPlatform()) {
    return 'android';
  }

  const configuredTarget = (getEnvValue('VITE_PLATFORM_TARGET') || '').toLowerCase();
  if (configuredTarget === 'poki') {
    return 'poki';
  }

  if (configuredTarget === 'android') {
    // Non-native preview of android mode still behaves as standard web safely
    return 'web';
  }

  if (hasPokiRuntimeSignal()) {
    return 'poki';
  }

  return 'web';
}

export function isPokiWeb(): boolean {
  return getPlatformTarget() === 'poki';
}

export function isStandardWeb(): boolean {
  return getPlatformTarget() === 'web';
}

/** Accounts and cloud login were removed; all platforms persist progress locally. */
export function shouldUseCloudAuth(): boolean {
  return false;
}

/** Real-money Play Billing was removed; all items are unlocked using in-game coins. */
export function shouldUsePlayBilling(): boolean {
  return false;
}

/** AdMob is strictly reserved for native Android builds. */
export function shouldUseAdMob(): boolean {
  return isNativeAndroidPlatform();
}

/** Meta App Events are strictly reserved for native Android builds. */
export function shouldUseMetaAppEvents(): boolean {
  return isNativeAndroidPlatform();
}

/**
 * Third-party web ad scripts (e.g. Adcash aclib.js) are strictly forbidden on Poki Web
 * and unnecessary inside the native Android app.
 */
export function shouldUseThirdPartyWebAds(): boolean {
  return isStandardWeb();
}

/**
 * Converts a root-relative public asset path (e.g. "/avatars/cinematic-atlas.webp")
 * into a base-aware URL so subpath hosting (such as Poki CDN with base: "./") resolves cleanly.
 */
export function resolveAssetUrl(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^(https?:|data:|blob:|\.?\/)/i.test(assetPath) && !assetPath.startsWith('/')) {
    return assetPath;
  }
  if (!assetPath.startsWith('/')) {
    return assetPath;
  }
  const base = getEnvValue('BASE_URL') || '/';
  if (base === '/') return assetPath;
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${assetPath.slice(1)}`;
}
