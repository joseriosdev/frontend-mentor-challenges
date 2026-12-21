/// <reference types="vitest/config" />
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  // Relative asset URLs: the build is served from /guru/expense-splitter/dist/
  base: './',
  plugins: [tailwindcss(), svelte()],
  preview: { port: 4286, strictPort: true }, // 4273-4285 are other projects' previews
  // Unit tests only cover pure .ts files, so Node is enough (no DOM)
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
