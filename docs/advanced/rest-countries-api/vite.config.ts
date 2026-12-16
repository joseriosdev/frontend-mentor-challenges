/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative URLs, so the build works under /advanced/rest-countries-api/dist/
  base: './',
  plugins: [react(), tailwindcss()],
  // 4273-4281 are other projects' previews
  preview: { port: 4282, strictPort: true },
  // Unit tests only cover pure .ts files, so Node is enough (no jsdom)
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
