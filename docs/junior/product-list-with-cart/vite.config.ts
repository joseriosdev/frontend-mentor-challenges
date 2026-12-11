/// <reference types="vitest/config" />
import solid from '@solidjs/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset URLs, so the build works under /junior/product-list-with-cart/dist/
  base: './',
  plugins: [solid(), tailwindcss()],
  // 4275: other projects in this repo use 4274; a server they left running must not be reused
  preview: { port: 4275, strictPort: true },
  test: {
    // Only the pure-logic unit tests; Playwright owns tests/e2e
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
