/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative URLs, so the build works under /intermediate/weather-app/dist/
  base: './',
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // 4273-4278 are taken by other projects' previews
  preview: { port: 4279, strictPort: true },
  // Unit tests cover only the pure .ts files in src/lib, so Node is enough (no jsdom)
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
})
