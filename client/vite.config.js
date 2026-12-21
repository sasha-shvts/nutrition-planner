import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Під час розробки запити /api йдуть на сервер Express
    proxy: { '/api': 'http://localhost:3000' },
  },
});
