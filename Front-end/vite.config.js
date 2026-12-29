import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  if (command === 'build') {
    for (const key of ['VITE_API_URL', 'VITE_LANDING_URL']) {
      if (!env[key] || /localhost|127\.0\.0\.1/.test(env[key])) {
        console.warn(`\n⚠️  ${key} belum menunjuk ke domain publik. Hasil build ini tidak siap untuk production.`)
      }
    }
  }

  return {
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          // jspdf/xlsx sengaja tidak digabung manual: Vite memisahkannya otomatis lewat import()
          // di utils/lazyExport.js sehingga tidak ikut terunduh di halaman login.
          if (id.includes('lucide-react') || id.includes('react-icons')) {
            return 'vendor-icons';
          }
          if (id.includes('react-dom') || id.includes('react-router') || id.includes('scheduler')) {
            return 'vendor-react';
          }
          if (id.includes('qrcode') || id.includes('react-calendar') || id.includes('axios')) {
            return 'vendor-utils';
          }
        },
      },
    },
  },
  }
})
