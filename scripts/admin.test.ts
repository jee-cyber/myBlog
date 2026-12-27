import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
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
  const post = (body: Uint8Array<ArrayBuffer> | string) => fetch(url + '/cover', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'image/webp' }, body,
  })
  const remove = (name: string) => fetch(url + '/cover/' + name, { method: 'DELETE', headers })

  await t.test('管理请求需要专用请求头，写入还需同源', async () => {
    assert.equal((await fetch(url)).status, 403)
    assert.equal((await fetch(url, { method: 'PUT', headers: { 'X-Blog-Admin': '1' } })).status, 403)
    assert.equal((await fetch(url, { method: 'PUT', headers: { ...headers, origin: 'http://localhost:1' } })).status, 403)
  })

  const initial = await get()
  assert.deepEqual(initial.articles, [sample])
  await t.test('发布只能由本机同源请求触发，并校验保存版本，不允许传入 Git 命令或目标', async () => {
    const publish = url + '/publish'
    const send = (params: object, originValue = origin) => fetch(publish, {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json', origin: originValue },
      body: JSON.stringify(params),
    })
    assert.equal((await fetch(publish)).status, 403)
    assert.equal((await send({ revision: initial.revision }, 'https://example.invalid')).status, 403)
    assert.equal((await send({ revision: initial.revision, branch: 'other' })).status, 400)
    assert.equal((await send({ revision: 'old' })).status, 409)
    const status = await fetch(publish, { headers }).then(r => r.json())
    assert.equal(status.state, 'idle')
  })
  await t.test('拒绝无效数据，保留原文件', async () => {
    for (const mutation of [
      { drafts: [sample] },
      { articles: [] },
      { articles: [{ ...sample, slug: '../unsafe' }], projects: [] },
      { articles: [{ ...sample, chapters: [] }] },
      { articles: [{ ...sample, markdown: '  \n\t' }] },
      { articles: [{ ...sample, markdown: null }] },
      { articles: [{ ...sample, markdown: '## 正文', chapters: [] }] },
      { drafts: [{ ...sample, slug: 'invalid', markdown: 42 }] },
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

  await t.test('升级旧 SQLite 后保留文章、草稿、关联及版本，不改写公开文件', async () => {
    const before = await get()
    await server.close()
    const db = join(root, '.blog-private/blog.sqlite')
    assert.equal(readFileSync(db).subarray(0, 15).toString(), 'SQLite format 3')
    // Recreate the old schema using the project's JDBC driver, including on Node 20.
    const fixture = join(root, 'LegacySchema.java')
    writeFileSync(fixture, `
      class LegacySchema {
        public static void main(String[] args) throws Exception {
          try (var db = java.sql.DriverManager.getConnection("jdbc:sqlite:" + args[0]);
               var sql = db.createStatement()) {
            sql.execute("ALTER TABLE articles DROP COLUMN markdown");
          }
        }
      }`)
    execFileSync('java', ['-cp', 'backend/target/myblog-admin.jar', fixture, db])
    ;({ server, origin, url, headers } = await start())
    assert.deepEqual(await get(), before)
    assert.equal(readFileSync(blogPath, 'utf8'), JSON.stringify(blog))
  })

  await t.test('外部公开内容可合并，冲突不丢失草稿', async () => {
    const before = await get()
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

  await t.test('Markdown 原文可重启回读及清除，正文和草稿均保护引用图片', async () => {
    const upload = await post(new Uint8Array(cover))
    const { cover: name } = await upload.json() as { cover: string }
    const markdown = [
      '', '## 开始', '- 列表  ', '  - 子项', '![插图](art/' + name + '.webp)',
      '## 流程', '```board', '{"nodes":[],"edges":[]}', '```', '', '```ts', '  const n = 1', '```', '',
    ].join('\r\n')
    const article = { ...sample, markdown }
    const draft = { ...sample, slug: 'empty', markdown: '', chapters: [], summary: '' }
    const save = await put({ ...await get(), articles: [article], drafts: [draft] })
    assert.equal(save.status, 200)
    const saved = await get()
    assert.deepEqual(saved.articles, [article])
    assert.deepEqual(saved.drafts, [draft])
    const exported = JSON.parse(readFileSync(blogPath, 'utf8'))
    assert.deepEqual(exported.articles, [article])
    assert(!('drafts' in exported))
    await server.close()
    ;({ server, origin, url, headers } = await start())
    assert.deepEqual(await get(), saved)
    assert.equal((await remove(name)).status, 409)

    const privateDraft = { ...draft, markdown }
    assert.equal((await put({ ...saved, articles: [sample], drafts: [privateDraft] })).status, 200)
    const cleared = await get()
    assert.deepEqual(cleared.articles, [sample])
    assert.deepEqual(cleared.drafts, [privateDraft])
    assert.deepEqual(JSON.parse(readFileSync(blogPath, 'utf8')).articles, [sample])
    assert(!readFileSync(blogPath, 'utf8').includes(name))
    assert.equal((await remove(name)).status, 409)
    assert.equal((await put({ ...cleared, drafts: [] })).status, 200)
    assert.equal((await remove(name)).status, 200)
  })
})

test('Markdown 保留混合换行、图片与流程图，并隔离未闭合的围栏', async () => {
  const { exampleFlow } = await import('../src/content/flow')
  const { parseDocument, renderMarkdown, toMarkdown } = await import('../src/content/markdown')
  const block = '~~~flow\r\n' + exampleFlow() + '\n~~~\r\n'
  const source = '## 图片\r\n\r\n![](art/day.webp)\n\n## 步骤\n\n' + block + '\n## 后文\n\n保留'
  const result = parseDocument(source)
  assert.equal(toMarkdown({ ...sample, markdown:source }), source)
  assert.deepEqual(result.chapters.map(c => c.heading), ['图片','步骤','后文'])
  assert.deepEqual(result.chapters[0].paragraphs, ['插图'])
  assert.equal(result.flows.length, 1)
  assert.equal(source.slice(result.flows[0].start, result.flows[0].end), block)
  assert.match(result.blocks[1].html, /<svg /)
  const broken = parseDocument(source.replace('\n~~~\r\n','\n'))
  assert(broken.invalidFlow && broken.unclosedFlow)
  assert.equal(broken.flows.length, 0)
  assert(!renderMarkdown('<b>标签</b>\n\n![外部](https://example.org/demo.png)').includes('<img'))
  assert.match(renderMarkdown('<b>标签</b>'), /&lt;b&gt;/)
  assert.deepEqual(parseDocument(toMarkdown(sample)).chapters, sample.chapters)
})
