import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],

  build: {
    // Raise the warning limit slightly
    chunkSizeWarningLimit: 600,

    rollupOptions: {
      output: {
        manualChunks: {
          // React core
          'vendor-react': [
            'react',
            'react-dom',
            'react-router-dom',
          ],
          // Firebase
          'vendor-firebase': [
            'firebase/app',
            'firebase/auth',
            'firebase/firestore',
          ],
          // UI utilities
          'vendor-ui': [
            'lucide-react',
            'date-fns',
          ],
        },
      },
    },
  },
})