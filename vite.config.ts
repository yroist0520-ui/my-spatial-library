import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // 相对路径资源：同时兼容 GitHub Pages 子路径（/my-spatial-library/）与根路径部署
  base: './',
  build: {
    chunkSizeWarningLimit: 1000,
  },
})
