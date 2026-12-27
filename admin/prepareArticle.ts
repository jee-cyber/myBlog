import type { Article } from '../src/content/types'
import { parseDocument } from '../src/content/markdown'

// The editor and the draft menu must use the same public-content checks.
export function prepareArticle(post: Article, draft: boolean) {
  const reject = (field: string, reason: string) => ({ field, reason })
  const next: Article = {
    ...post,
    title: post.title.trim(),
    summary: post.summary.trim(),
    slug: post.slug.trim(),
    keywords: post.keywords.trim(),
    chapters: post.chapters.map(c => ({
      heading: c.heading.trim(),
      paragraphs: c.paragraphs.map(p => p.trim()).filter(Boolean),
      ...(c.code?.text.trim() ? { code: c.code } : {}),
    })),
  }
  if (post.markdown !== undefined) {
    const parsed = parseDocument(post.markdown)
    if (!draft && parsed.invalidFlow) return reject('markdown-source','流程图数据不完整，请检查画板')
    if (!draft && !parsed.chapters.length) return reject('markdown-source','请填写 Markdown 正文')
    next.chapters = parsed.chapters
  }
  if (!next.title) return reject('article-title', '请填写文章标题')
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(next.slug)) {
    return reject('slug', '请填写文章路径，可用小写字母、数字和连字符，例如 hello-world')
  }
  if (!next.category) return reject('category', '请选择分类')
  if (!next.date) return reject('date', '请选择发布日期')
  if (!next.cover) return reject('cover', '请选择文章封面')
  if (!draft) {
    if (!next.chapters.length) return reject('body-0', '请填写文章正文')
    if (!next.summary) return reject('summary', '发布前请填写文章摘要')
    for (const [i, chapter] of next.chapters.entries()) {
      if (!chapter.heading) return reject('heading-' + i, '请填写第 ' + (i + 1) + ' 章的标题')
      if (!chapter.paragraphs.length) return reject(post.markdown !== undefined ? 'markdown-source' : 'body-' + i, '请填写第 ' + (i + 1) + ' 章的正文')
    }
  }
  return next
}
