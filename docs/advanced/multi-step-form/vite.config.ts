/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative asset URLs, so the build works under /advanced/multi-step-form/dist/
  base: './',
  plugins: [vue()],
  // '@/…' points at src/ in imports, Sass @use and CSS url()
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Own port, so Playwright never reuses a server another project left running
  preview: { port: 4277, strictPort: true },
  // Unit tests only cover pure functions: Node is enough, and the e2e files stay out
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
})
