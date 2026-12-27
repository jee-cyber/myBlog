const site = 'https://jee-cyber.github.io/myBlog/revision.txt'
const workflow = 'https://api.github.com/repos/jee-cyber/myBlog/actions/workflows/deploy.yml/runs'
const commit = /^[0-9a-f]{40}$/

// Do not forward credentials or expose upstream response bodies to the editor.
async function read(url: string, deadline: number) {
  try {
    const response = await fetch(url, {
      credentials: 'omit', redirect: 'error', headers: { 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(Math.max(1, Math.min(10_000, deadline - Date.now()))),
    })
    if (response.status === 200) return { status: 200, body: await response.text() }
    await response.body?.cancel()
    return { status: response.status, body: '' }
  } catch {
    return { status: 0, body: '' }
  }
}

export async function waitPages(sha: string, onRun: (url: string) => void): Promise<void> {
  if (!commit.test(sha)) throw new Error('无效的 Git 提交号')
  const deadline = Date.now() + 8 * 60_000
  const runs = workflow + '?head_sha=' + sha + '&branch=main&event=push&per_page=1'
  let nextCheck = 0
  let runUrl = ''
  let deployedAt = 0
  let failures = 0
  while (Date.now() < deadline) {
    const now = Date.now()
    const [marker, actions] = await Promise.all([
      read(site + '?v=' + sha + '-' + now, deadline),
      now >= nextCheck ? read(runs, deadline) : undefined,
    ])
    const revision = marker.body.trim()
    if (actions) {
      // Space out anonymous API requests. A rate limit does not prevent public site checks.
      nextCheck = now + 45_000
      if (actions.status === 403 || actions.status === 429) nextCheck = Infinity
      let run
      try { run = JSON.parse(actions.body)?.workflow_runs?.[0] } catch { /* Use the site marker. */ }
      if (run?.head_sha === sha && run.head_branch === 'main' && run.event === 'push') {
        if (!runUrl && Number.isSafeInteger(run.id)) {
          runUrl = 'https://github.com/jee-cyber/myBlog/actions/runs/' + run.id
          onRun(runUrl)
        }
        if (run.status === 'completed') {
          if (run.conclusion !== 'success' && revision !== sha) {
            throw new Error('GitHub Pages 部署未成功，请查看本次 Actions 运行记录')
          }
          deployedAt = Date.now()
          nextCheck = Infinity
        }
      } else if (actions.status === 200 && !run && now < deadline - 7 * 60_000) nextCheck = now + 15_000
    }
    if (revision === sha) return
    // After Actions confirms deployment, let the content check distinguish
    // stale CDN content from a change that actually needs a second publish.
    if ((marker.status === 404 || commit.test(revision)) && deployedAt && Date.now() - deployedAt >= 60_000) return
    failures = marker.status === 404 || commit.test(revision) ? 0 : failures + 1
    if (failures >= 4) throw new Error('暂时无法读取 GitHub Pages 版本，请检查网络后再核验')
    await new Promise(resolve => setTimeout(resolve, Math.min(8_000, deadline - Date.now())))
  }
  if (failures) throw new Error('无法读取 GitHub Pages 版本，请检查网络后再核验')
  throw new Error('等待 GitHub Pages 部署超时，请稍后再核验发布结果')
}
