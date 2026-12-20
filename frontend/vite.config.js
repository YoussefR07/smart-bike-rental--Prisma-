
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    VitePWA({
      // New service worker activates on the next load
      registerType: 'autoUpdate',
      includeAssets: ['offline.html', 'icons/*.png'],

      // The manifest is the ID card of the app
      manifest: {
        id: '/',
        name: 'Smart Bike Rental',
        short_name: 'SmartBike',
        description: 'Rent, unlock and track smart bikes.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#B8812A',
        background_color: '#F7F5F0',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: [
          {
            src: '/screenshots/desktop.png',
            sizes: '1365x658',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Smart Bike Rental Desktop',
          },
          {
            src: '/screenshots/mobile.png',
            sizes: '326x619',
            type: 'image/png',
            label: 'Smart Bike Rental Mobile',
          },
        ],
      },

      workbox: {
        // Precache the app shell
        globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/offline\.html$/],
        cleanupOutdatedCaches: true,

        runtimeCaching: [
          // Rule 1: API read data, NetworkFirst, GET only
          {
            urlPattern: /\/api\/(stations|bikes|users\/me|rentals\/history)(\?.*)?$/,
            method: 'GET',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-data',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 50, maxAgeSeconds: 86400 },
              cacheableResponse: { statuses: [200] },
            },
          },
          // Rule 2: OpenStreetMap tiles, StaleWhileRevalidate
          {
            urlPattern: /^https:\/\/[a-c]\.tile\.openstreetmap\.org\/.*/,
            method: 'GET',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 200, maxAgeSeconds: 604800 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },

      devOptions: { enabled: false },
    }),
  ],
})
