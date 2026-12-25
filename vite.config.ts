import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

const PLAYGAMA_BRIDGE_SCRIPT =
  '<script src="https://bridge.playgama.com/v2/stable/playgama-bridge.js"></script>';

function playgamaHtmlTransformPlugin(enabled: boolean): Plugin {
  return {
    name: 'playgama-bridge-html',
    transformIndexHtml(html) {
      if (!enabled || html.includes('bridge.playgama.com/v2/stable/playgama-bridge.js')) return html;
      return html.replace('</head>', `    ${PLAYGAMA_BRIDGE_SCRIPT}\n  </head>`);
    },
  };
}

export default defineConfig(({ mode }) => {
  const isPlaygamaBuild = mode === 'playgama';
  const isAndroidBuild = mode === 'android';
  const platformTarget = isPlaygamaBuild ? 'playgama' : isAndroidBuild ? 'android' : 'web';

  return {
    base: isPlaygamaBuild ? './' : '/',
    plugins: [react(), tailwindcss(), playgamaHtmlTransformPlugin(isPlaygamaBuild)],
    define: {
      'import.meta.env.VITE_PLATFORM_TARGET': JSON.stringify(platformTarget),
    },
    build: {
      outDir: isPlaygamaBuild ? 'dist-playgama' : 'dist',
      emptyOutDir: true,
    },
    resolve: {
      alias: isPlaygamaBuild
        ? [
            { find: '@', replacement: path.resolve(import.meta.dirname, '.') },
            {
              find: '@capacitor/core',
              replacement: path.resolve(import.meta.dirname, 'src/lib/capacitor-core.playgama.ts'),
            },
            {
              find: '@supabase/supabase-js',
              replacement: path.resolve(import.meta.dirname, 'src/lib/supabase-client.playgama.ts'),
            },
            {
              find: /^\.\/GameplayRewardAd$/,
              replacement: path.resolve(import.meta.dirname, 'src/components/GameplayRewardAd.playgama.tsx'),
            },
            {
              find: /^\.\/MatchFooterAd$/,
              replacement: path.resolve(import.meta.dirname, 'src/components/MatchFooterAd.playgama.tsx'),
            },
            {
              find: /^(\.\.\/)+components\/SettingsModal$/,
              replacement: path.resolve(import.meta.dirname, 'src/components/SettingsModal.playgama.tsx'),
            },
            {
              find: /^(\.\.\/)+components\/RewardBoxesModal$/,
              replacement: path.resolve(import.meta.dirname, 'src/components/RewardBoxesModal.playgama.tsx'),
            },
            {
              find: /^(\.\.\/)+utils\/storage$/,
              replacement: path.resolve(import.meta.dirname, 'src/utils/storage.playgama.ts'),
            },
            {
              find: /^(\.\.\/)+utils\/videoBundleProgress$/,
              replacement: path.resolve(import.meta.dirname, 'src/utils/videoBundleProgress.playgama.ts'),
            },
            {
              find: /^(\.\.\/)+services\/AdManager$/,
              replacement: path.resolve(import.meta.dirname, 'src/services/AdManager.playgama.ts'),
            },
            {
              find: /^(\.\.\/)+services\/metaAppEvents$/,
              replacement: path.resolve(import.meta.dirname, 'src/services/metaAppEvents.playgama.ts'),
            },
          ]
        : {
            '@': path.resolve(import.meta.dirname, '.'),
          },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
