/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// A relative base lets the site work under any GitHub Pages repository name.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'] },
});
