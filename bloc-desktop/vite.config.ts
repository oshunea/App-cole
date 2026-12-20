import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Port fixe : Tauri charge http://localhost:1420 en développement.
export default defineConfig({
  plugins: [react()],
  base: './',
  clearScreen: false,
  server: { port: 1420, strictPort: true },
});
