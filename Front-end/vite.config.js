import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('xlsx')) {
            return 'vendor-export';
          }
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
})
