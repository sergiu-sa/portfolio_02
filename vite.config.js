/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// the same proxy as public/_redirects, for `npm run dev`; `npm run preview`
// uses server.proxy when it has no proxy of its own
const labLive = {
  '/lab-live': {
    target: 'https://oltenks-lab.vercel.app',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/lab-live/, ''),
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: labLive },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
    css: false,
  },
});
