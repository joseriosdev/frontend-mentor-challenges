/// <reference types="vitest/config" />
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  // Relative asset URLs: the build is served from /guru/personal-finance-app/dist/
  base: './',
  plugins: [tailwindcss(), svelte()],
  preview: { port: 4285, strictPort: true },
  // Unit tests only cover pure .ts files in src/lib, so Node is enough (no DOM)
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
