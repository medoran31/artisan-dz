import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { CITY } from './src/lib/constants.js'

// base: './' => le build fonctionne aussi bien a la racine d'un domaine
// que dans un sous-dossier (GitHub Pages, Netlify, Vercel...).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: "Artisans DZ — annuaire d'artisans vérifiés",
        short_name: 'Artisans DZ',
        description: `Trouvez un plombier, électricien, peintre ou maçon vérifié près de chez vous à ${CITY}.`,
        lang: 'fr',
        dir: 'ltr',
        theme_color: '#0f8a5f',
        background_color: '#f4f6f8',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        categories: ['business', 'utilities'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
})
