import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config'; // Vite's defineConfig plus the `test` key

export default defineConfig({
  // Relative URLs: the build is served from /junior/expenses-chart-component/dist/
  base: './',
  plugins: [svelte()],
  preview: { port: 4284, strictPort: true }, // 4273-4283 are other projects' previews
  // Unit tests only cover pure functions, so Node is enough (no DOM)
  test: { include: ['src/**/*.test.js'], environment: 'node' },
});
