/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { feedProxy } from './server/vite-feed-proxy.ts';

export default defineConfig({
  // Relative asset URLs, so the build works under /advanced/frontpage-feed-reader/dist/
  base: './',
  // feedProxy(): /api/frontpage/feed in dev and preview, same code as the Netlify Function
  plugins: [react(), feedProxy()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // 4275-4279 are taken by the other projects' previews
  preview: { port: 4280, strictPort: true },
  test: {
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
    // Pure logic runs in Node; the parser tests opt into jsdom with a file comment
    environment: 'node',
  },
});
