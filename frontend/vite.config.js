import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Escucha en todas las interfaces: se puede entrar desde el celular en la misma red.
    host: true,
    port: 5173,
    strictPort: true,
    // En desarrollo el front llama a /api y Vite lo reenvía al backend (sin CORS).
    // El destino se puede cambiar con VITE_PROXY_TARGET.
    proxy: { '/api': process.env.VITE_PROXY_TARGET ?? 'http://localhost:8080' },
  },
})
