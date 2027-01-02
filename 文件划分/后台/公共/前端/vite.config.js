// [文件说明] 后台 Vite 配置：端口 5174 及 /api、/uploads 代理
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
// 开发与预览统一把 /api、/uploads 代理到本地 Express 后端（默认 3000），
// 前端代码里只写相对路径，局域网内用「你的IP:5174」访问也是同源请求，不会出现 CORS 问题。
const proxy = {
  '/api': {
    target: 'http://localhost:3000',
    changeOrigin: true
  },
  '/icons': { target: 'http://localhost:3000', changeOrigin: true },
  '/uploads': { target: 'http://localhost:3000', changeOrigin: true }
}

export default defineConfig({
  plugins: [vue()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    strictPort: true,
    proxy
  },
  preview: {
    host: '0.0.0.0',
    port: 4174,
    strictPort: true,
    proxy
  }
})
