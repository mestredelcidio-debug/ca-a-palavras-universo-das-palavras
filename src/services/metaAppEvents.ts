import { Capacitor } from '@capacitor/core';
import { FacebookLogin } from '@capacitor-community/facebook-login';

type MetaEventParameters = Record<string, string | number>;

let appOpenTracked = false;

/**
 * Sends Meta App Events through the native Facebook SDK on Android.
 * Events are intentionally no-op on web until a separate web tracking setup is configured.
 * Missing Meta App ID / Client Token is a configuration issue, not a reason to break gameplay.
 */
export async function trackMetaAppEvent(
  eventName: string,
  parameters?: MetaEventParameters
): Promise<void> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;

  try {
    await FacebookLogin.logEvent({
      eventName,
      ...(parameters && Object.keys(parameters).length > 0 ? { parameters } : {}),
    });
  } catch (error) {
    // Analytics must never interrupt the player's session.
    console.warn('[Meta App Events] Event could not be sent:', eventName, error);
  }
}

export function trackMetaAppOpen(): void {
  if (appOpenTracked) return;
  appOpenTracked = true;
  void trackMetaAppEvent('GameOpen');
}
