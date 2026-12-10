import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

function gitShortSha(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return 'local';
  }
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(`v${pkg.version} · ${gitShortSha()}`),
  },
  plugins: [
    VitePWA({
      // "prompt": la página nunca se recarga sola en mitad de una partida.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Age of Serrano',
        short_name: 'Age of Serrano',
        description: 'Estrategia en tiempo real isométrica.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'fullscreen',
        orientation: 'landscape',
        background_color: '#15110d',
        theme_color: '#15110d',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      // Todo el juego (código, atlas, mapas, retratos, ilustraciones, voces y música) se guarda en el aparato
      // al abrirlo la primera vez: después funciona sin conexión. Cada versión
      // publicada trae la lista con la huella de cada archivo; al actualizar se
      // bajan solo los que cambian y se quita lo que ya no se usa.
      workbox: {
        cacheId: 'age-of-serrano',
        globPatterns: ['**/*.{js,css,html,png,jpg,svg,webp,json,webmanifest,m4a,woff2}'],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
