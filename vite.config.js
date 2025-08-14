import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'
import https from 'node:https'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@/stores': path.resolve(__dirname, 'src/stores')
    }
  }
  ,
  server: {
    proxy: {
      '/springApi': {//获取路径中包含了/api的请求
        target: 'https://frp-dog.com:49299',//后台服务所在的源
        changeOrigin: true,//修改源
        rewrite: (path) => {
          const newPath = path.replace(/^\/springApi/, '')
          console.log(`[PROXY] 路径转换: ${path} → ${newPath}`) // 新增日志
          return newPath
        },
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            console.log(`[PROXY] 请求代理到: ${options.target}${req.url}`) // 新增日志
          })

          // SSL证书信任配置
          options.agent = new https.Agent({
            rejectUnauthorized: false
          })

          options.headers = {
            ...options.headers,
            "Connection": "keep-alive"
          }
        },

      },

      // python 服务
      '/deeplearning': {
        target: 'https://frp-dog.com:26390',
        changeOrigin: true,
        rewrite: (path) => {
          const newPath = path.replace(/^\/deeplearning/, '/api')
          console.log(`[PROXY] 本地路径转换: ${path} → ${newPath}`)
          return newPath
        },
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            console.log(`[PROXY] 请求代理到python服务: ${options.target}${req.url}`)
          })
          options.agent = new https.Agent({
            rejectUnauthorized: false
          })
          options.headers = { ...options.headers, "Connection": "keep-alive" }
        }
      }
    },

  }
})
