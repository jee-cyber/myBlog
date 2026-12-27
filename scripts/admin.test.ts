import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { createServer } from 'vite'
import type { Article, Blog } from '../src/content/types'
import admin from './admin'

const sample: Article = {
  slug: 'hello', cover: 'day', title: '第一篇', category: '笔记', keywords: '',
  summary: '简介', chapters: [{ heading: '开始', paragraphs: ['正文'] }], date: '2026-01-01',
}
const blog: Blog = {
  articles: [sample],
  projects: [{ id: 'demo', cover: 'day', name: '示例', stack: 'Vue', intro: '简介', detail: '详情', article: 'hello' }],
  categories: ['笔记'],
  profile: {
    name: 'Jee', title: '工程师', blog: '博客', description: '随笔',
    github: 'https://github.com/user', source: 'https://github.com/user/demo', site: 'https://example.org/',
    experience: '5 年', region: '中国',
  },
}

test('本地管理 API', async t => {
  // Use a disposable project, never the author's real content.
  const root = mkdtempSync(join(process.cwd(), '.admin-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const blogPath = join(root, 'src/content/blog.json')
  const cover = readFileSync('public/art/day.webp')
  mkdirSync(join(root, 'src/content'), { recursive: true })
  mkdirSync(join(root, 'public/art'), { recursive: true })
  writeFileSync(join(root, 'public/art/day.webp'), cover)
  writeFileSync(blogPath, JSON.stringify(blog))

  const start = async () => {
    const server = await createServer({
      mode: 'admin',
      root, configFile: false, plugins: [admin()], base: '/myBlog/', logLevel: 'silent',
      server: { host: '127.0.0.1', port: 0, hmr: false }, optimizeDeps: { noDiscovery: true },
    })
    await server.listen()
    const address = server.httpServer?.address()
    assert(address && typeof address === 'object')
    const origin = 'http://127.0.0.1:' + address.port
    return { server, origin, url: origin + '/myBlog/admin/api', headers: { 'X-Blog-Admin': '1', origin } }
  }
  let { server, origin, url, headers } = await start()
  t.after(() => server.close())
  const get = () => fetch(url, { headers: { 'X-Blog-Admin': '1' } }).then(r => r.json() as Promise<Blog & { drafts: Article[]; revision: string; covers: string[] }>)
  const put = (data: unknown) => fetch(url, {
    method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  })
  const post = (body: Uint8Array | string) => fetch(url + '/cover', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'image/webp' }, body,
  })

  await t.test('管理请求需要专用请求头，写入还需同源', async () => {
    assert.equal((await fetch(url)).status, 403)
    assert.equal((await fetch(url, { method: 'PUT', headers: { 'X-Blog-Admin': '1' } })).status, 403)
    assert.equal((await fetch(url, { method: 'PUT', headers: { ...headers, origin: 'http://localhost:1' } })).status, 403)
  })

  const initial = await get()
  assert.deepEqual(initial.articles, [sample])
  await t.test('拒绝无效数据，保留原文件', async () => {
    for (const mutation of [
      { drafts: [sample] },
      { articles: [] },
      { articles: [{ ...sample, slug: '../unsafe' }], projects: [] },
      { articles: [{ ...sample, chapters: [] }] },
      { articles: [{ ...sample, cover: 'missing' }] },
      { articles: [{ ...sample, date: '2026-02-30' }] },
      { categories: [] },
      { projects: [{ ...blog.projects[0], id: 'main' }] },
      { profile: { ...blog.profile, github: 'javascript:void(0)' } },
    ]) assert.equal((await put({ ...initial, ...mutation })).status, 400)
    assert.equal((await get()).revision, initial.revision)
  })

  await t.test('草稿单独保存，禁止从 Vite 静态路径读取，旧版本写入返回冲突', async () => {
    const draft = { ...sample, slug: 'draft', summary: '', chapters: [], title: '私有草稿' }
    const response = await put({ ...initial, drafts: [draft] })
    assert.equal(response.status, 200)
    assert.deepEqual((await get()).drafts, [draft])
    assert.equal(readFileSync(blogPath, 'utf8'), JSON.stringify(blog))
    for (const suffix of ['', '?raw', '?import']) {
      const direct = await fetch(origin + '/myBlog/.blog-private/blog.sqlite' + suffix)
      assert.equal(direct.status, 403)
    }
    assert.equal((await put(initial)).status, 409)
  })

  await t.test('重启后从 SQLite 恢复，外部公开内容可合并，冲突不丢失草稿', async () => {
    const before = await get()
    await server.close()
    assert.equal(readFileSync(join(root, '.blog-private/blog.sqlite')).subarray(0, 15).toString(), 'SQLite format 3')
    ;({ server, origin, url, headers } = await start())
    assert.deepEqual(await get(), before)
    const edited = { ...blog, profile: { ...blog.profile, name: '新作者' } }
    writeFileSync(blogPath, JSON.stringify(edited))
    const merged = await get()
    assert.equal(merged.profile.name, '新作者')
    assert.deepEqual(merged.drafts, before.drafts)
    assert.equal((await put(before)).status, 409)
    writeFileSync(blogPath, JSON.stringify({ ...blog, articles: [sample, { ...sample, slug: 'draft' }] }))
    assert.equal((await fetch(url, { headers })).status, 409)
    writeFileSync(blogPath, JSON.stringify(edited))
    assert.deepEqual(await get(), merged)
  })

  await t.test('封面上传不修改内容版本，发布草稿并保存项目与资料', async () => {
    const current = await get()
    assert.equal((await post('invalid')).status, 400)
    const upload = await post(new Uint8Array(cover))
    assert.equal(upload.status, 200)
    const name = (await upload.json() as { cover: string }).cover
    assert((await get()).covers.includes(name))
    const published = { ...sample, slug: 'draft', cover: name }
    const response = await put({
      ...current, drafts: [], articles: [published, sample],
      projects: [{ ...blog.projects[0], article: published.slug }], profile: { ...blog.profile, name: '作者' },
    })
    assert.equal(response.status, 200)
    const saved = await get()
    assert.deepEqual(saved.drafts, [])
    assert.deepEqual(saved.articles, [published, sample])
    assert.equal(saved.projects[0].article, published.slug)
    assert.equal(saved.profile.name, '作者')
    assert(!('drafts' in JSON.parse(readFileSync(blogPath, 'utf8'))))
  })

  await t.test('只能删除没有被文章、草稿、项目使用的上传图片', async () => {
    const remove = (name: string) => fetch(url + '/cover/' + name, { method: 'DELETE', headers })
    const current = await get()
    const [article] = current.articles
    const name = article.cover
    assert.equal((await remove('day')).status, 404)
    assert.equal((await remove(name)).status, 409)
    const project = { ...blog.projects[0], cover: name }
    const unpublish = await put({ ...current, projects: blog.projects, articles: [sample], drafts: [article] })
    assert.equal(unpublish.status, 200)
    assert.equal((await remove(name)).status, 409)
    assert.equal((await put({ ...await get(), projects: [project], drafts: [] })).status, 200)
    assert.equal((await remove(name)).status, 409)
    assert.equal((await put({ ...await get(), projects: blog.projects })).status, 200)
    const response = await remove(name)
    assert.deepEqual(await response.json(), { covers: ['day'] })
    assert.equal((await remove(name)).status, 404)
    assert.deepEqual((await get()).covers, ['day'])
  })
})
