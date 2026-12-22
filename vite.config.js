import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Using relative base './' so the production build works cleanly on
// GitHub Pages subpaths (https://username.github.io/repo-name/) as well as custom domains.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
