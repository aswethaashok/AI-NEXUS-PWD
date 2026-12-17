
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: 'autoUpdate',

      includeAssets: ['favicon.ico'],

      manifest: {
        name: 'AI NEXUS PWD',
        short_name: 'AI NEXUS',
        description: 'AI Powered Offline Progressive Web Application',
        theme_color: '#080b16',
        background_color: '#080b16',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/vite.svg',
            sizes: 'any',
            type: 'image/svg+xml'
          }
        ]
      },

      workbox: {
        globPatterns: [
          '**/*.{js,css,html,ico,png,svg,wasm,traineddata}'
        ],

        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,

        cleanupOutdatedCaches: true
      }
    })
  ],

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@huggingface/transformers')) {
            return 'transformers'
          }

          if (id.includes('onnxruntime')) {
            return 'onnxruntime'
          }

          if (id.includes('tesseract.js')) {
            return 'tesseract'
          }
        }
      }
    }
  }
})
