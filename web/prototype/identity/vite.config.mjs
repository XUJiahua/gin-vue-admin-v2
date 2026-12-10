import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  plugins: [vue()],
  server: { host: '127.0.0.1', port: 28186, strictPort: true, fs: { allow: [fileURLToPath(new URL('../..', import.meta.url)), realpathSync(fileURLToPath(new URL('../../node_modules', import.meta.url)))] } },
  cacheDir: '.vite',
  build: { outDir: 'dist', emptyOutDir: true }
})
