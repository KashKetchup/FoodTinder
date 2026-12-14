import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    proxy: {
      // With options:
      // http://localhost:5173/api/users
      //   -> http://localhost:5815/users
      '/backend': {
        target: 'http://localhost:8080',
        changeOrigin: true, // It removes the /api from the request address, so it will truly be used only for differentiation
      },
    },
  },
})
