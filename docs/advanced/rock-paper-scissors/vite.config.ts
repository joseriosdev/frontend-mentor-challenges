/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  base: './', // relative URLs, so the build works under /advanced/rock-paper-scissors/dist/
  plugins: [react(), tailwindcss()],
  preview: { port: 4283, strictPort: true }, // 4275-4282 are other projects' previews
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
