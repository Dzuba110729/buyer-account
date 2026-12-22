import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Относительные пути, чтобы сайт работал на GitHub Pages в подпапке
  base: './',
  plugins: [vue()],
})
