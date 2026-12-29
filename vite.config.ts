import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [react(), tailwindcss(), VitePWA({
    registerType: 'prompt',
    injectRegister: null,
    includeAssets: ['icons/*.png'],
    manifest: {
      id: '/', name: 'AndCode — ITPEC FE Preparation', short_name: 'AndCode',
      description: 'Learn. Practice. Master.', start_url: '/', scope: '/', display: 'standalone',
      theme_color: '#F5F7FB', background_color: '#F5F7FB', lang: 'en',
      icons: [
        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose:'any' },
        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose:'any' },
        { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose:'maskable' }
      ]
    },
    workbox: {
      globPatterns:['**/*.{js,css,html,png,woff2,webmanifest}'],
      navigateFallback:'/index.html',
      navigateFallbackDenylist:[/^\/__/],
      cleanupOutdatedCaches:true,
      clientsClaim:true,
      skipWaiting:false
    },
    devOptions:{ enabled:false }
  })],
  build:{
    rollupOptions:{output:{manualChunks(id){
      const path=id.replace(/\\/g,'/')
      const pack=path.match(/\/src\/content\/generated\/(pack-\d+|supplement-\d+|metadata)\.json$/)
      if(pack)return 'curriculum-'+pack[1]
      if(path.endsWith('/src/content/revisions.json'))return 'curriculum-qa-revisions'
      if(path.includes('/node_modules/zod/'))return 'validation'
      if(path.includes('/node_modules/dexie/'))return 'database'
      if(/\/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(path))return 'framework'
    }}}
  },
  server:{port:5173}, preview:{port:4173}
})
