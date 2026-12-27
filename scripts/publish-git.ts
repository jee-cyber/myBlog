import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { lstat, readFile, readdir, realpath, symlink, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isDeepStrictEqual, promisify } from 'node:util'
import MarkdownIt from 'markdown-it'
import type { Blog } from '../src/content/types'

const run = promisify(execFile)
const content = 'src/content/blog.json'
const branch = 'refs/heads/main'
export const site = 'https://jee-cyber.github.io/myBlog/'
const repo = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)jee-cyber\/myBlog(?:\.git)?$/i
const env = () => ({ ...process.env, GIT_TERMINAL_PROMPT: '0' })

async function git(root: string, args: string[], extra = {}) {
  const { stdout } = await run('git', args, {
    cwd: root, env: { ...env(), ...extra }, timeout: 90_000, maxBuffer: 4 * 1024 * 1024,
  }).catch(() => { throw new Error('Git 操作失败，请检查本地仓库、网络和 GitHub 授权。') })
  return stdout.trim()
}

async function checkOrigin(root: string) {
  for (const option of [[], ['--push']]) {
    const url = await git(root, ['remote', 'get-url', ...option, '--all', 'origin'])
    if (!repo.test(url)) throw new Error('仅支持发布到 jee-cyber/myBlog，请检查 origin 的拉取和推送地址。')
  }
}

async function checkWorkspace(root: string, expected?: string) {
  const head = await git(root, ['rev-parse', 'HEAD'])
  const gitDir = await git(root, ['rev-parse', '--absolute-git-dir'])
  const pending = ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer', 'index.lock']
  if (pending.some(name => existsSync(join(gitDir, name)))) {
    throw new Error('本地有未完成的 Git 操作，请完成后再发布。')
  }
  if (await realpath(root) !== await git(root, ['rev-parse', '--show-toplevel']) ||
      await git(root, ['branch', '--show-current']) !== 'main' || (expected && expected !== head)) {
    throw new Error('本机分支或版本已变动。请在 main 分支核对内容后重新发布。')
  }
  return head
}

// Check both ends before constructing a commit and again before each push.
export async function checkMain(root: string, expected?: string) {
  await checkOrigin(root)
  const head = await checkWorkspace(root, expected)
  if (await remoteHead(root) !== head) {
    throw new Error('本地与远端 main 提交不一致。请先同步分支，保留本地修改后重试。')
  }
  return head
}

async function remoteHead(root: string) {
  return (await git(root, ['ls-remote', '--exit-code', 'origin', branch])).split(/\s/)[0]
}

function referencedImages(blog: Blog) {
  const images = new Set([...blog.articles, ...blog.projects].map(x => x.cover))
  const md = new MarkdownIt({ html: false })
  for (const post of blog.articles) {
    if (!post.markdown) continue
    for (const token of md.parse(post.markdown, {})) {
      for (const child of token.children ?? []) {
        if (child.type !== 'image') continue
        const name = /^(?:\/myBlog\/)?art\/([a-z0-9_-]+)\.webp$/i.exec(String(child.attrGet('src') ?? ''))
        if (name) images.add(name[1])
      }
    }
  }
  return images
}

export async function publicSource(root: string, blog: Blog) {
  const bytes = await readFile(join(root, content))
  if (blog.profile.site !== site || !isDeepStrictEqual(JSON.parse(bytes.toString()), blog)) {
    throw new Error('公开文件与本地保存版本不一致，请刷新后台后重试。')
  }
  return bytes
}

// Only this temporary index and tree are used to stage the publication.
// The user's index, unpublished changes, SQLite, and draft uploads stay outside.
export async function prepareTree(root: string, dir: string, base: string, blog: Blog) {
  const source = await publicSource(root, blog)
  const index = { GIT_INDEX_FILE: join(dir, 'index'), GIT_WORK_TREE: dir }
  const stage = (...args: string[]) => git(root, args, index)
  await stage('read-tree', base)
  await stage('checkout-index', '-a')
  await writeFile(join(dir, content), source)
  const paths = [content]
  const images = referencedImages(blog)
  for (const name of images) {
    if (!/^[a-z0-9_-]+$/i.test(name)) throw new Error('图片名称无效，请检查媒体库。')
    const path = 'public/art/' + name + '.webp'
    const file = join(root, path)
    if (!(await lstat(file).catch(() => null))?.isFile()) throw new Error('文章或项目引用的图片缺失，请检查媒体库。')
    const bytes = await readFile(file)
    const current = await readFile(join(dir, path)).catch(() => null)
    if (current?.equals(bytes)) continue
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 24)
    if (name !== 'cover-' + hash || bytes.toString('ascii', 8, 12) !== 'WEBP' || current) {
      throw new Error('引用的图片与媒体库版本不符，请重新上传或先提交内置插画变更。')
    }
    await writeFile(join(dir, path), bytes)
    paths.push(path)
  }
  // Mirror explicit removals of previously uploaded, now unreferenced WebP files.
  // Unreferenced files that still exist locally and built-in illustrations stay intact.
  for (const file of await readdir(join(dir, 'public/art'))) {
    const name = /^(cover-[a-f0-9]{24})\.webp$/.exec(file)?.[1]
    if (!name || images.has(name)) continue
    const path = 'public/art/' + file
    try { await lstat(join(root, path)) } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      await unlink(join(dir, path))
      paths.push(path)
    }
  }
  await stage('add', '--', ...paths)
  const tree = await stage('write-tree')
  const changed = (await stage('diff', '--cached', '--no-renames', '--name-only', '-z', base)).split('\0').filter(Boolean)
  if (changed.some(path => !paths.includes(path))) throw new Error('发布文件超出允许范围。')
  await checkIndex(root, base, changed)
  return { tree, changed, source }
}

export async function buildTree(root: string, dir: string) {
  await symlink(join(root, 'node_modules'), join(dir, 'node_modules'), 'junction')
  // The admin's Vite server normally sets NODE_ENV=development. Match CI here.
  await run(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['build'], {
    cwd: dir, env: { ...process.env, NODE_ENV: 'production', INIT_CWD: dir },
    timeout: 180_000, maxBuffer: 4 * 1024 * 1024,
  }).catch(() => { throw new Error('隔离构建失败，请检查依赖并运行 pnpm build 查看错误。未推送本次变更。') })
}

async function checkIndex(root: string, base: string, paths: string[]) {
  if (paths.length && await git(root, ['diff', '--cached', '--no-renames', '--name-only', base, '--', ...paths])) {
    throw new Error('待发布文件已有手动暂存的更改，请处理这些文件后重试。')
  }
}

export async function pushTree(root: string, base: string, tree: string, paths: string[], retry: boolean) {
  await checkMain(root, base)
  await checkIndex(root, base, paths)
  const title = retry ? 'chore: 重新部署已核对的博客内容' : 'docs: 从博客后台发布公开内容'
  const sha = await git(root, ['commit-tree', tree, '-p', base, '-m', title])
  try {
    await git(root, ['push', '--no-follow-tags', 'origin', sha + ':' + branch])
  } catch {
    // A lost response does not tell us whether GitHub accepted the push.
    const remote = await remoteHead(root).catch(() => null)
    if (!remote) throw new Error('推送结果未知，请先核对远端 main，系统不会重复推送。')
    if (remote !== sha) throw new Error('推送未成功，请检查远端 main、分支保护和 GitHub 写入权限。')
  }
  try {
    // Move main only from the expected parent. The two-tree merge updates the
    // index without touching working files or unrelated staged changes.
    await checkWorkspace(root, base)
    await checkIndex(root, base, paths)
    await git(root, ['update-ref', '-m', title, branch, sha, base])
    if (paths.length) {
      await checkWorkspace(root, sha)
      await git(root, ['read-tree', '-i', '-m', base, sha])
    }
  } catch {
    throw new Error('GitHub 已收到提交，但本地分支或暂存区发生变动。请先核对本地 main 与暂存区。')
  }
  return sha
}
