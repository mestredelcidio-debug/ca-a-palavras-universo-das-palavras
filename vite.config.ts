import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

const POKI_SDK_SCRIPT_TAG =
  '<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>';

function pokiHtmlTransformPlugin(isPokiBuild: boolean): Plugin {
  return {
    name: 'poki-html-transform',
    transformIndexHtml(html) {
      if (!isPokiBuild) return html;
      // Poki strictly forbids third-party ad networks (remove Adcash aclib.js).
      const withoutThirdPartyAds = html.replace(
        /\s*<script[^>]*id=["']aclib["'][^>]*><\/script>\s*/i,
        '\n    '
      );
      if (withoutThirdPartyAds.includes('game-cdn.poki.com/scripts/v2/poki-sdk.js')) {
        return withoutThirdPartyAds;
      }
      return withoutThirdPartyAds.replace(
        '</head>',
        `    ${POKI_SDK_SCRIPT_TAG}\n  </head>`
      );
    },
  };
}

export default defineConfig(({ mode }) => {
  const isPokiBuild = mode === 'poki';
  const isAndroidBuild = mode === 'android';
  const platformTarget = isPokiBuild ? 'poki' : isAndroidBuild ? 'android' : 'web';

  return {
    base: isPokiBuild ? './' : '/',
    plugins: [react(), tailwindcss(), pokiHtmlTransformPlugin(isPokiBuild)],
    define: {
      'import.meta.env.VITE_PLATFORM_TARGET': JSON.stringify(platformTarget),
    },
    build: {
      outDir: isPokiBuild ? 'dist-poki' : 'dist',
      emptyOutDir: true,
    },
    resolve: {
      alias: isPokiBuild
        ? [
            { find: '@', replacement: path.resolve(import.meta.dirname, '.') },
            { find: /^\.\/MatchFooterAd$/, replacement: path.resolve(import.meta.dirname, 'src/components/MatchFooterAd.poki.tsx') },
            { find: /^(\.\.\/)+services\/AdManager$/, replacement: path.resolve(import.meta.dirname, 'src/services/AdManager.poki.ts') },
            { find: /^(\.\.\/)+services\/metaAppEvents$/, replacement: path.resolve(import.meta.dirname, 'src/services/metaAppEvents.poki.ts') },
          ]
        : {
            '@': path.resolve(import.meta.dirname, '.'),
          },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
