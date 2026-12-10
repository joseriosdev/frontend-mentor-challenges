/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative asset URLs: the build is served from /junior/typing-speed-test/dist/
  // on Netlify, not from the site root. outDir stays the default 'dist'.
  base: './',
  // Vitest reads this same file. The code under test is pure functions (no DOM),
  // so the default 'node' environment is enough: no jsdom needed.
  test: {
    include: ['src/**/*.test.ts'],
  },
})
