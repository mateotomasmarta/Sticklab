import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Escucha en todas las interfaces para poder entrar desde Docker.
    host: true,
    port: 5173,
    strictPort: true,
    // En desarrollo el front llama a /api y Vite lo reenvía al backend (sin CORS).
    // En Docker Compose el destino es http://backend:8080 (VITE_PROXY_TARGET); fuera de Docker, localhost.
    proxy: {
      '/api': process.env.VITE_PROXY_TARGET ?? 'http://localhost:8080',
    },
  },
})
