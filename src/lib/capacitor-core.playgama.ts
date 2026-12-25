/**
 * Playgama-only Capacitor core shim.
 * The HTML5 portal build is a browser game, not a Capacitor container.
 * Native APIs are deliberately unavailable and no cookie/storage bridge is
 * bundled. Android continues to use the real @capacitor/core package.
 */
export const Capacitor = {
  isNativePlatform: () => false,
  getPlatform: () => 'web',
  isPluginAvailable: () => false,
  convertFileSrc: (path: string) => path,
  getPlatformId: () => 'web',
};

export function registerPlugin(_name: string, _implementations?: unknown): any {
  return new Proxy({}, {
    get(_target, property) {
      if (property === 'then') return undefined;
      return async () => {
        throw new Error(`Native plugin unavailable in Playgama: ${String(property)}`);
      };
    },
  });
}
