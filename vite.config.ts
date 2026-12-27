import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import admin from './scripts/admin'

export default defineConfig({
  base: '/myBlog/',
  plugins: [
    admin(),
    vue(),
    UnoCSS(),
    {
      name: 'blog-feed',
      configureServer(server) {
        server.middlewares.use(server.config.base + 'feed.xml', async (_, res, next) => {
          try {
            const { feed } = await server.ssrLoadModule('/src/feeds.ts')
            res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
            res.end(feed())
          } catch (error) { next(error) }
        })
      },
    },
  ],
  build: { cssCodeSplit: false },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
