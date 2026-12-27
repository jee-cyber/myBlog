import { randomUUID } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

type Result = { checked: number; total: number; differences: string[]; unavailable: string[] }

async function publicFiles(directory: string, prefix = ''): Promise<string[]> {
  const paths: string[] = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const path = prefix + entry.name
    if (entry.isDirectory()) {
      paths.push(...await publicFiles(join(directory, entry.name), path + '/'))
    } else if (entry.isFile() && (path.endsWith('.html') || path.startsWith('art/')
      || ['feed.xml', 'sitemap.xml', 'favicon.svg'].includes(path))) {
      paths.push(path)
    }
  }
  return paths
}

// CI and local builds can give the two Vite entry files different hashes. Preserve every
// other byte, including matching-looking URLs in article links, code blocks and images.
function stableHtml(bytes: Buffer) {
  return bytes.toString('utf8').replace(/<head>[\s\S]*?<\/head>/, head => head
    .replace(/(<script\b[^>]* src="[^"]*\/assets\/index-)[\w-]{8}(?=\.js")/g, '$1*')
    .replace(/(<link rel="stylesheet"[^>]* href="[^"]*\/assets\/style-)[\w-]{8}(?=\.css")/g, '$1*'))
}

export async function verifyPages(
  dist: string, site: string, sha: string, progress: (done: number, total: number) => void,
): Promise<Result> {
  const base = new URL(site)
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash || !base.pathname.endsWith('/')) {
    throw new Error('请提供以 / 结尾的 HTTPS 站点根地址')
  }
  const files = await publicFiles(dist)
  for (const path of ['index.html', 'articles/index.html', 'feed.xml', 'sitemap.xml']) {
    if (!files.includes(path)) throw new Error('本地构建缺少 ' + path)
  }
  const total = files.length
  const differences: string[] = []
  const unavailable: string[] = []
  const revision = sha + '-' + randomUUID()
  const deadline = Date.now() + 90_000
  let cursor = 0, done = 0, limited = false

  async function check(file: string) {
    const path = file.replace(/(^|\/)index\.html$/, '$1')
    const label = '/' + path
    const url = new URL(path.split('/').map(encodeURIComponent).join('/'), base)
    url.searchParams.set('verify', revision)
    const expected = await readFile(join(dist, file))
    const remaining = deadline - Date.now()
    if (limited || remaining <= 0) {
      unavailable.push(label + (limited ? '（限流，未请求）' : '（超时，未请求）'))
      return
    }
    const signal = AbortSignal.timeout(Math.min(12_000, remaining))
    try {
      const response = await fetch(url, {
        credentials: 'omit', redirect: 'manual', signal,
        headers: { 'Cache-Control': 'no-cache, no-store', Pragma: 'no-cache' },
      })
      if (response.status !== 200) {
        const status = response.status
        if (status === 429) limited = true
        const target = status === 404 || status === 410 ? differences : unavailable
        target.push(label + '（HTTP ' + status + '）')
        await response.body?.cancel().catch(() => {})
        return
      }
      const actual = Buffer.from(await response.arrayBuffer())
      if (expected.equals(actual)) return
      if (file.endsWith('.html') && stableHtml(expected) === stableHtml(actual)) return
      differences.push(label + '（内容不同）')
    } catch {
      unavailable.push(label + (signal.aborted ? '（请求超时）' : '（网络或响应读取失败）'))
    }
  }

  async function worker() {
    while (cursor < total) {
      await check(files[cursor++])
      progress(++done, total)
    }
  }
  progress(0, total)
  await Promise.all(Array.from({ length: Math.min(total, 5) }, worker))
  return { checked: total - unavailable.length, total, differences: differences.sort(), unavailable: unavailable.sort() }
}
