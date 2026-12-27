import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createPinia } from 'pinia'
import App from './App.vue'
import { profile } from './config/profile'
import { makeRouter, pageMeta } from './router'
import { feed, sitemap, xml } from './feeds'

// Each public route is a directory so that Pages can serve it without a rewrite.
export async function render() {
  const template = await readFile('dist/index.html', 'utf8')
  const paths = makeRouter().getRoutes().map(r => r.path).filter(path => !path.includes(':'))
  const urls: string[] = []
  for (const path of [...paths, '/404.html']) {
    const router = makeRouter()
    const app = createSSRApp(App).use(createPinia()).use(router)
    await router.push(path)
    await router.isReady()
    const body = await renderToString(app)
    const meta = pageMeta(router.currentRoute.value)
    const tags = Object.entries(meta).map(([k,v]) => `<meta property="og:${k}" content="${xml(v)}">`).join('\n    ')
    const html = template.replace(/<title>.*?<\/title>/, () =>
      `<title>${xml(meta.title)}</title>\n    <link rel="canonical" href="${xml(meta.url)}">\n    ${tags}`)
      .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${xml(meta.description)}">`)
      .replace(/(<link rel="alternate"[^>]* title=")[^"]*"/, (_, prefix) => prefix + xml(profile.blog) + '"')
      .replace('<div id="app"></div>', () => `<div id="app">${body}</div>`)
    if (path === '/404.html') await writeFile('dist/404.html', html)
    else {
      urls.push(meta.url)
      await mkdir('dist' + path, { recursive: true })
      await writeFile('dist' + path + 'index.html', html)
    }
  }
  await writeFile('dist/sitemap.xml', sitemap(urls))
  await writeFile('dist/feed.xml', feed())
  console.log(`已生成 ${paths.length} 个页面、404、RSS 和站点地图。`)
}
