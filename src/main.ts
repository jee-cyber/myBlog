import { createApp, createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { profile } from './config/profile'
import { makeRouter, pageMeta } from './router'
import 'virtual:uno.css'
import '@fontsource/jersey-10/latin-400.css'
import '@/assets/styles/global.css'

document.querySelector('link[rel=alternate]')?.setAttribute('title', profile.blog)
const router = makeRouter()
router.afterEach(route => {
  const { title, description, url, image } = pageMeta(route)
  document.title = title
  document.querySelector('meta[name=description]')?.setAttribute('content', description)
  document.querySelector('link[rel=canonical]')?.setAttribute('href', url)
  for (const [name, value] of Object.entries({ title, description, url, image })) {
    document.querySelector(`meta[property="og:${name}"]`)?.setAttribute('content', value)
  }
})
const root = document.getElementById('app')!
const app = root.hasChildNodes() && !location.search ? createSSRApp(App) : createApp(App)
app.use(createPinia()).use(router)
router.isReady().then(() => app.mount(root))
