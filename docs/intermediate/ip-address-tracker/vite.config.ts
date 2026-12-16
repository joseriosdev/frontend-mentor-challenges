/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative URLs, so the build works under /intermediate/ip-address-tracker/dist/
  base: './',
  plugins: [tailwindcss(), react()],
  // 4273-4275 and 4277-4282 are taken by other projects' previews
  preview: { port: 4276, strictPort: true },
  // Unit tests cover only the pure .ts files in src/lib, so Node is enough (no jsdom)
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
})
