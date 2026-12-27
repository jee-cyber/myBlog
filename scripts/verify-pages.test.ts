import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test, { type TestContext } from 'node:test'
import { verifyPages } from './verify-pages'

const sha = 'a'.repeat(40)
const site = 'https://example.invalid/blog/'
const html = '<head><script type="module" src="/blog/assets/index-A1234567.js"></script>' +
  '<link rel="stylesheet" href="/blog/assets/style-A1234567.css"></head>' +
  '<body><h1>标题</h1>正文<img src="art/a.webp"><code>abc</code><a href="/assets/index-A1234567.js">链接</a></body>'
const files: Record<string, string> = {
  'index.html': html, 'articles/index.html': '甲、乙', 'articles/a/index.html': html,
  'articles/b/index.html': html, 'articles/c/index.html': html,
  'about/index.html': html, '404.html': html, 'feed.xml': '<rss/>', 'sitemap.xml': '<urlset/>',
  'art/a.webp': 'image', 'art/sub/b.png': '二',
}

async function fixture(t: TestContext) {
  const dist = await mkdtemp(join(tmpdir(), 'verify-pages-'))
  t.after(() => rm(dist, { recursive: true, force: true }))
  for (const [name, value] of Object.entries(files)) {
    const path = join(dist, name)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, value)
  }
  return dist
}

test('每个公开文件只请求一次，允许构建入口哈希不同，页面仍须匹配', async t => {
  const dist = await fixture(t)
  const calls: string[] = []
  t.mock.method(globalThis, 'fetch', async (url: URL, options: RequestInit) => {
    assert.equal(options.redirect, 'manual')
    assert.equal(options.credentials, 'omit')
    assert.match(new Headers(options.headers).get('cache-control')!, /no-cache/)
    assert.ok(url.href.startsWith(site) && url.searchParams.get('verify')?.startsWith(sha))
    const file = url.pathname.slice('/blog/'.length) + (url.pathname.endsWith('/') ? 'index.html' : '')
    calls.push(file)
    return new Response(files[file].replace('index-A1234567.js', 'index-B7654321.js')
      .replace('style-A1234567.css', 'style-C7654321.css'))
  })
  const progress: number[] = []
  const total = Object.keys(files).length
  const result = await verifyPages(dist, site, sha, (done, count) => {
    assert.equal(count, total)
    progress.push(done)
  })
  assert.deepEqual(result, { checked: total, total, differences: [], unavailable: [] })
  assert.deepEqual(calls.sort(), Object.keys(files).sort())
  assert.deepEqual(progress, Array.from({ length: total + 1 }, (_, i) => i))
})

test('顺序、正文、链接和缺图归入差异，重定向与网络错误归入不可用', async t => {
  const dist = await fixture(t)
  t.mock.method(globalThis, 'fetch', async (url: URL) => {
    switch (url.pathname) {
      case '/blog/': return new Response(html.replace('标题', '旧标题'))
      case '/blog/articles/': return new Response('乙、甲')
      case '/blog/articles/a/': return new Response(html.replace('abc', 'def'))
      case '/blog/articles/b/': return new Response(html.replace('正文', '旧正文'))
      case '/blog/articles/c/': return new Response(html.replace('art/a.webp', 'art/c.webp'))
      case '/blog/about/': return new Response(html.replace('/assets/index-A1234567.js">链接', '/assets/index-B7654321.js">链接'))
      case '/blog/art/a.webp': return new Response(null, { status: 404 })
      case '/blog/art/sub/b.png': return new Response('三')
      case '/blog/404.html': return Response.redirect('https://other.invalid/', 302)
      case '/blog/feed.xml': throw new Error('断网')
      default: return new Response(null, { status: 503 })
    }
  })
  const result = await verifyPages(dist, site, sha, () => {})
  assert.equal(result.checked, 8)
  assert.equal(result.differences.length, 8)
  assert.deepEqual(result.unavailable.map(item => item.split('（')[0]), ['/404.html', '/feed.xml', '/sitemap.xml'])
})

test('限流后停止新请求，待查项不能作为内容不一致', async t => {
  const dist = await fixture(t)
  let calls = 0
  t.mock.method(globalThis, 'fetch', async () => {
    calls++
    return new Response(null, { status: 429 })
  })
  const result = await verifyPages(dist, site, sha, () => {})
  assert.ok(calls > 0 && calls < result.total)
  assert.equal(result.checked, 0)
  assert.deepEqual(result.differences, [])
  assert.equal(result.unavailable.length, result.total)
})
