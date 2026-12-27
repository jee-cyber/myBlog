import { profile } from './config/profile'
import { articles, articlePath } from './content'

const header = '<?xml version="1.0" encoding="utf-8"?>'
export const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function sitemap(urls: string[]) {
  return `${header}
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `<url><loc>${xml(url)}</loc></url>`).join('\n')}
</urlset>`
}

export function feed() {
  const items = articles.map(p => {
    const url = xml(new URL(articlePath(p.slug).slice(1), profile.site).href)
    return `<item><title>${xml(p.title)}</title><link>${url}</link><guid>${url}</guid>
  <pubDate>${new Date(p.date).toUTCString()}</pubDate>
  <description>${xml(p.summary)}</description></item>`
  })
  return `${header}
<rss version="2.0"><channel><title>${xml(profile.blog)}</title>
<link>${xml(profile.site)}</link><description>${xml(profile.description)}</description><language>zh-CN</language>
${items.join('\n')}
</channel></rss>`
}
