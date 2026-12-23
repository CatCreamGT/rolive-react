import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
const at = (p) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: at('../sdk'), emptyOutDir: false, copyPublicDir: false,
    lib: { entry: at('./src/main.tsx'), name: 'RoLiveHudBundle', formats: ['iife'], fileName: () => 'hud.js', cssFileName: 'hud' },
  },
});
