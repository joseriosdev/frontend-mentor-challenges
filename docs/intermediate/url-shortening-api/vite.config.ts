/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  // Relative asset URLs: the build is served from /intermediate/url-shortening-api/dist/
  base: './',
  plugins: [tailwindcss(), svelte()],
  preview: { port: 4278, strictPort: true },
  // Unit tests only cover pure .ts files in src/lib, so Node is enough (no DOM)
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
