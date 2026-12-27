import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Blog } from '../src/content/types'
import type { PublishStatus } from './publish-status'
import { buildTree, checkMain, prepareTree, publicSource, pushTree, site } from './publish-git'
import { verifyPages } from './verify-pages'
import { waitPages } from './wait-pages'

type Snapshot = Blog & { revision: string }
type Report = (patch: Partial<PublishStatus>) => void
type ReadSnapshot = () => Promise<Snapshot>
const stale = '公开内容已经更新，请刷新后台后重新发布。'

async function publish(root: string, blog: Blog, report: Report, redeploy?: string) {
  const dir = await mkdtemp(join(tmpdir(), 'myblog-pages-'))
  try {
    const head = await checkMain(root)
    const { tree, changed, source } = await prepareTree(root, dir, head, blog)
    report({ stage: 'build', message: '正在隔离构建 ' + blog.articles.length + ' 篇公开文章' })
    await buildTree(root, dir)
    let sha = head
    for (const attempt of [1, 2]) {
      if (!source.equals(await publicSource(root, blog))) throw new Error(stale)
      const retry = attempt === 2
      if (retry || changed.length || redeploy === head) {
        report({ stage: 'push', attempt, message: retry ? '核对发现差异，正重新推送同一份内容' : '正在推送到 GitHub main',
          checked: undefined, total: undefined, runUrl: undefined })
        sha = await pushTree(root, sha, tree, retry ? [] : changed, retry || !changed.length)
      }
      report({ stage: 'deploy', sha, message: '等待 GitHub Pages 上线对应版本' })
      await waitPages(sha, runUrl => report({ runUrl }))
      report({ stage: 'verify', message: '正在逐项比对线上页面、图片与订阅文件', checked: 0, differences: [] })
      const result = await verifyPages(join(dir, 'dist'), site, sha, (checked, total) => report({ checked, total }))
      const { differences, unavailable, checked, total } = result
      report({ checked, total, differences: [...differences, ...unavailable].slice(0, 10) })
      await checkMain(root, sha)
      if (!source.equals(await publicSource(root, blog))) throw new Error(stale)
      if (unavailable.length) throw new Error(unavailable.length + ' 项暂时无法核对，请检查网络后重试。')
      if (!differences.length) {
        const prefix = retry ? '重新发布成功' : '线上与本地一致'
        report({ state: 'success', stage: 'done', message: prefix + '，已核对 ' + total + ' 项。' })
        return
      }
      if (retry) throw new Error('重新发布后仍有 ' + differences.length + ' 项不同，已停止自动重发。')
      report({ stage: 'retry', message: '发现 ' + differences.length + ' 项差异，准备重新发布一次。' })
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function readRevision(req: IncomingMessage) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return
  let text = ''
  for await (const chunk of req) {
    text += chunk
    if (text.length > 1024) return
  }
  let input
  try { input = JSON.parse(text) } catch { return }
  if (input && typeof input.revision === 'string' && input.revision && Object.keys(input).length === 1) {
    return input.revision as string
  }
}

// All routes run behind the same loopback, origin and admin header checks as SQLite.
// Only a saved revision is accepted from the client, never Git arguments or files.
export function createPublisher(root: string, read: ReadSnapshot) {
  const file = join(root, '.blog-private', 'publish.json')
  let status: PublishStatus = { state: 'idle', stage: 'idle', message: '', attempt: 0 }
  if (existsSync(file)) {
    try {
      status = JSON.parse(readFileSync(file, 'utf8'))
      if (status.state === 'running') {
        status = { ...status, state: 'failed', message: '上次发布被中断，请重新核对。' }
      }
    } catch { /* An incomplete status record does not affect saved articles. */ }
  }
  function report(patch: Partial<PublishStatus>) {
    status = { ...status, ...patch }
    if (status.state !== 'running') status.finishedAt = new Date().toISOString()
    if (patch.stage || patch.state || patch.runUrl) {
      try {
        writeFileSync(file + '.tmp', JSON.stringify(status), { mode: 0o600 })
        renameSync(file + '.tmp', file)
      } catch { /* Keep the live result even if status persistence is unavailable. */ }
    }
  }
  return async (req: IncomingMessage, res: ServerResponse) => {
    function send(code: number, body: object) {
      res.statusCode = code
      res.end(JSON.stringify(body))
    }
    if (req.method === 'GET') return send(200, status)
    if (req.method !== 'POST') return send(405, { error: '请求方法无效' })
    try {
      const revision = await readRevision(req)
      if (!revision) return send(400, { error: '请提供已保存的内容版本。' })
      const saved = await read()
      if (revision !== saved.revision) return send(409, { error: stale })
      if (status.state === 'running') return send(409, { error: '发布正在进行，请等待本次结果。' })
      const { articles, projects, categories, profile } = saved
      const redeploy = status.state === 'failed' && status.stage === 'deploy' &&
        status.message.startsWith('GitHub Pages 部署未成功') ? status.sha : undefined
      status = { state: 'running', stage: 'prepare', attempt: 1, message: '核对本地内容与远端 main',
        startedAt: new Date().toISOString(), revision }
      report({ stage: 'prepare' })
      send(202, status)
      void publish(root, { articles, projects, categories, profile }, report, redeploy).catch((error: unknown) => {
        // Never forward command output, local paths or a response body to the browser.
        const message = error instanceof Error && !('code' in error) && !(error instanceof SyntaxError)
          ? error.message : '发布中断，请检查本地文件和服务后重试。'
        report({ state: 'failed', message })
      })
    } catch { send(503, { error: '无法确认已保存的内容，请刷新后台后重试。' }) }
  }
}
