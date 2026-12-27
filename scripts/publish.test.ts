import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import type { Blog } from '../src/content/types'
import { createPublisher } from './publish'
import type { PublishStatus } from './publish-status'

test('一键发布只提交公开文件，并在差异确认后最多重发一次', { skip: process.platform === 'win32' }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'blog-publish-test-'))
  const root = join(dir, 'blog'), remote = join(dir, 'origin.git')
  const original = { ...process.env }
  t.after(() => {
    process.env = original
    rmSync(dir, { recursive: true, force: true })
  })
  const binary = execFileSync('which', ['git'], { encoding: 'utf8' }).trim()
  // Use a real local bare repository. Even if a test fails, Git cannot use a network transport.
  process.env.GIT_ALLOW_PROTOCOL = 'file'
  process.env.GIT_CONFIG_NOSYSTEM = '1'
  process.env.GIT_CONFIG_GLOBAL = '/dev/null'
  mkdirSync(root)
  const git = (...args: string[]) => execFileSync(binary, args, { cwd: root, encoding: 'utf8' }).trim()
  git('init', '-q', '-b', 'main')
  git('init', '-q', '--bare', '-b', 'main', remote)
  git('remote', 'add', 'origin', remote)
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'user.name', '本地验收')
  const write = (name: string, value: string | Buffer) => writeFileSync(join(root, name), value)
  for (const sub of ['.blog-private', 'public/art', 'src/content', 'node_modules']) mkdirSync(join(root,sub), {recursive:true})
  const cover = readFileSync('public/art/day.webp')
  const name = 'cover-' + createHash('sha256').update(cover).digest('hex').slice(0, 24)
  const old = 'public/art/cover-00112233445566778899aabb.webp'
  const path = 'src/content/blog.json'
  write(old, cover)
  write('public/art/day.webp', cover)
  write(path, '{}')
  write('package.json', JSON.stringify({ private: true, scripts:{ build:'node build.cjs' } }))
  write('build.cjs', `
    const fs = require('node:fs')
    fs.mkdirSync('dist/articles',{recursive:true})
    for (const f of ['index.html','articles/index.html','feed.xml','sitemap.xml']) fs.writeFileSync('dist/'+f,'published')
  `)
  git('add', '.')
  git('commit', '-qm', '测试初始内容')
  git('push', '-q', 'origin', 'main')
  const start = git('rev-parse', 'HEAD')
  const blog = { profile: {site: 'https://jee-cyber.github.io/myBlog/'}, articles: [
    { slug:'post', cover:'day', markdown:'![图片](/myBlog/art/' + name + '.webp)' },
  ], projects:[], categories:[] } as unknown as Blog
  write(path, JSON.stringify(blog))
  write('public/art/' + name + '.webp', cover)
  write('public/art/cover-999999999999999999999999.webp', 'draft')
  write('.blog-private/blog.sqlite', 'private')
  write('unrelated', 'staged')
  git('add', 'unrelated')
  write('unrelated', 'working')
  rmSync(join(root, old))

  // Only stub the origin identity check, retaining real Git commands for every read and write.
  writeFileSync(join(dir, 'git'), `#!/bin/sh
if [ "$1 $2" = "remote get-url" ]; then echo https://github.com/jee-cyber/myBlog.git; exit 0; fi
exec "${binary}" "$@"
`, { mode:0o755 })
  process.env.PATH = dir + ':' + original.PATH
  const local = globalThis.fetch
  let behavior = 'mismatch'
  t.mock.method(globalThis, 'fetch', async (url: string | URL, init?: RequestInit) => {
    const u = new URL(url)
    if (u.hostname === '127.0.0.1') return local(url,init)
    if (u.hostname === 'api.github.com') return new Response('',{status:403})
    assert.equal(u.hostname, 'jee-cyber.github.io')
    if (u.pathname.endsWith('/revision.txt')) return new Response(git('--git-dir='+remote, 'rev-parse','main'))
    if (behavior === 'offline') return new Response('',{status:503})
    if (u.pathname.endsWith('/articles/') && behavior === 'mismatch') {
      behavior = 'success'
      return new Response('previous')
    }
    return new Response(behavior === 'persistent' ? 'stale' : 'published')
  })
  const read = async () => ({...blog, revision:'test', drafts:[{title:'不可公开'}]})
  const server = createServer(createPublisher(root, read))
  t.after(() => server.close())
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const addr = server.address()
  assert(addr && typeof addr !== 'string')
  const url = 'http://127.0.0.1:' + addr.port
  const post = (revision = 'test') => fetch(url, { method:'POST', headers:{ 'Content-Type':'application/json' },
    body:JSON.stringify({revision}) })
  async function wait() {
    for (let i = 0; i < 200; i++) {
      const status = await (await fetch(url)).json() as PublishStatus
      if (status.state !== 'running') return status
      await delay(100)
    }
    throw new Error('测试超时')
  }
  assert.equal((await post('stale')).status,409)
  assert.equal((await post()).status,202)
  assert.equal((await post()).status,409)
  const result = await wait()
  assert.equal(result.state,'success',result.message)
  assert.equal(result.attempt,2)
  assert.equal(result.sha,git('--git-dir='+remote,'rev-parse','main'))
  assert.equal(result.sha,git('rev-parse','HEAD'))
  assert.equal(git('rev-list','--count',start+'..HEAD'),'2')
  assert.equal(git('diff','HEAD~','HEAD'),'')
  assert.equal(git('show','HEAD:'+path),JSON.stringify(blog))
  assert.deepEqual(git('diff','--no-renames','--name-only',start,'HEAD').split('\n').sort(),
    [old,'public/art/'+name+'.webp',path].sort())
  assert.equal(git('diff','--cached','--name-only'),'unrelated')
  assert.equal(git('show',':unrelated'),'staged')
  assert.equal(readFileSync(join(root,'unrelated'),'utf8'),'working')
  assert(existsSync(join(root,'.blog-private/publish.json')))
  behavior = 'offline'
  await post()
  const offline = await wait()
  assert.equal(offline.state,'failed')
  assert.match(offline.message,/无法核对/)
  assert.equal(result.sha,git('rev-parse','HEAD'))
  behavior = 'persistent'
  await post()
  const failed = await wait()
  assert.equal(failed.state,'failed')
  assert.equal(failed.attempt,2)
  assert.equal(git('rev-list','--count',result.sha+'..HEAD'),'1')
  assert.match(failed.message,/停止自动重发/)
  git('switch','-qc','other')
  await post()
  assert.match((await wait()).message,/分支/)
})
