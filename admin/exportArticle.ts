import type { Article } from '../src/content/types'
import { renderMarkdown, toMarkdown } from '../src/content/markdown'

export type ExportFormat = 'md' | 'html' | 'docx' | 'pdf' | 'txt'

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = name
  link.href = url
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

// A template keeps parsed media inert until all local references have been embedded.
function articleTemplate(article: Article, title: string, source: string) {
  const result = document.createElement('template')
  result.innerHTML = renderMarkdown(source)
  for (const pre of result.content.querySelectorAll('pre')) {
    const lang = pre.querySelector('code')?.className.match(/language-([\w.+#-]+)/)?.[1]
    if (lang) pre.dataset.language = lang
  }
  const heading = document.createElement('h1')
  heading.className = 'title'
  heading.textContent = title
  const metadata = document.createElement('p')
  metadata.className = 'metadata'
  metadata.textContent = [article.category, article.date].filter(Boolean).join('　')
  const summary = document.createElement('p')
  summary.className = 'summary'
  summary.textContent = article.summary
  const cover = document.createElement('p')
  if (article.cover) {
    cover.className = 'cover'
    const image = result.content.ownerDocument.createElement('img')
    image.alt = '文章封面'
    image.setAttribute('src', import.meta.env.BASE_URL + 'art/' + article.cover + '.webp')
    // Append only after moving into the inert document.
    result.content.prepend(cover)
    cover.append(image)
  }
  if (article.summary) result.content.prepend(summary)
  if (metadata.textContent) result.content.prepend(metadata)
  result.content.prepend(heading)
  return result
}

async function embedImage(url: URL) {
  const response = await fetch(url, { mode: 'same-origin', credentials: 'omit', redirect: 'error' })
  const blob = await response.blob()
  if (!response.ok || !/^image\/(webp|png|jpeg)$/.test(blob.type)) throw new Error('图片读取失败，请检查媒体库后重试')
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('无法嵌入图片'))
    reader.readAsDataURL(blob)
  })
}

async function embedImages(root: DocumentFragment) {
  const directory = new URL(import.meta.env.BASE_URL + 'art/', location.origin)
  const images = new Map<string, string>()
  for (const image of root.querySelectorAll('img')) {
    const url = new URL(image.getAttribute('src') ?? '', location.origin)
    const name = url.pathname.slice(directory.pathname.length)
    if (url.origin !== location.origin || !url.pathname.startsWith(directory.pathname)
      || !/^[\w-]+\.(webp|jpe?g|png)$/i.test(name) || url.search || url.hash || url.username || url.password) {
      image.replaceWith(image.alt || '外部图片未导出')
      continue
    }
    image.removeAttribute('srcset')
    image.removeAttribute('loading')
    const data = images.get(name) ?? await embedImage(url)
    images.set(name, data)
    image.src = data
  }
}

function plainText(root: DocumentFragment) {
  for (const image of root.querySelectorAll('img')) image.replaceWith('[' + (image.alt || '图片') + ']')
  for (const flow of root.querySelectorAll('.flow-diagram svg')) {
    const labels = Array.from(flow.querySelectorAll('text'), node => node.textContent).join('，')
    flow.replaceWith('【流程图】' + labels)
  }
  for (const br of root.querySelectorAll('br')) br.replaceWith('\n')
  for (const link of root.querySelectorAll('a')) {
    const href = link.getAttribute('href')
    if (href && href !== link.textContent) link.append(' (' + href + ')')
  }
  for (const table of root.querySelectorAll('table')) {
    table.textContent = Array.from(table.rows, row =>
      Array.from(row.cells, cell => cell.textContent).join('\t')).join('\n')
  }
  for (const pre of root.querySelectorAll('pre')) {
    if (pre.dataset.language) pre.prepend('[' + pre.dataset.language + ']\n')
  }
  for (const list of Array.from(root.querySelectorAll('ul, ol')).reverse()) {
    const start = Number(list.getAttribute('start') ?? 1)
    const lines = Array.from(list.children, (item, i) => {
      const prefix = list.tagName === 'OL' ? (start + i) + '. ' : '• '
      return prefix + item.textContent?.trim().replace(/\n/g, '\n  ')
    })
    list.textContent = lines.join('\n')
  }
  return Array.from(root.children, element => {
    if (element.tagName === 'HR') return '—'.repeat(12)
    return element.textContent?.replace(/^\n+|\n+$/g, '')
  }).join('\n\n') + '\n'
}

const styles = `
  *{box-sizing:border-box}
  body{color:#12203a;background:#fff;margin:auto;max-width:800px;padding:48px 24px;
    font:17px/1.9 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;overflow-wrap:anywhere}
  h1,h2,h3,h4,h5,h6{line-height:1.4;margin:1.5em 0 .6em;break-after:avoid}
  h1{font-size:1.9em;margin-top:0}h2{font-size:1.45em}h3{font-size:1.2em}
  p{margin:.85em 0;orphans:2;widows:2}li p{margin:.3em 0}ul,ol{padding-left:1.6em}
  .metadata{font-size:.85em;color:#007459}.summary{color:#4b6078}
  blockquote{margin:1.3em 0;padding:.1em 1em;border-left:3px solid #007459;color:#455972}
  a{color:#007459}hr{margin:1.8em 0;border:0;border-top:1px solid #c8d4e0}
  img,.flow-diagram svg{display:block;margin:1.5em auto;max-width:100%;height:auto;break-inside:avoid}
  .cover img{width:100%;max-height:420px;object-fit:contain;border-radius:12px}
  .flow-diagram{overflow:auto;break-inside:avoid}
  code{font: .9em/1.6 Menlo,Consolas,monospace}
  :not(pre)>code{background:#eef3f9;border-radius:4px;padding:.15em .3em}
  pre{padding:1em 1.2em;border-radius:8px;background:#10192b;color:#edf5ff;white-space:pre-wrap;overflow-wrap:anywhere;tab-size:4}
  pre[data-language]::before{content:attr(data-language);display:block;color:#79f1c8;font:600 .8em/1.5 Menlo,Consolas,monospace;margin-bottom:.5em;break-after:avoid}
  pre .hljs-keyword,pre .hljs-literal{color:#ffa4cb}pre .hljs-string{color:#79f1c8}
  pre .hljs-title,pre .hljs-number{color:#ffda90}pre .hljs-comment{color:#aab8d1}
  table{margin:1.5em 0;width:100%;border-collapse:collapse;font-size:.92em;text-align:left}
  th,td{padding:.45em .75em;border:1px solid #c9d4df}th{background:#e9f1f8}tr{break-inside:avoid}
  @page{size:A4;margin:17mm 19mm}
  @media print{
    body{max-width:none;padding:0;font-size:11.25pt;line-height:1.6}
    p{margin-block:.72em}h2,h3,h4{margin-top:1.15em}blockquote{break-inside:avoid}
    .flow-diagram{overflow:visible}img,.flow-diagram svg{max-height:210mm;object-fit:contain}
    .cover img{max-height:70mm;object-fit:contain}
    pre{background:#f4f7fa;border:1px solid #d9e1e9}
    pre,pre code span{color:#12203a!important}pre[data-language]::before{color:#007459}
    a{color:inherit}thead{display:table-header-group}
  }
`

function htmlPage(template: HTMLTemplateElement) {
  const title = template.content.querySelector('h1')!.innerHTML
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer"><title>${title}</title><style>${styles}</style>
</head><body><article>${template.innerHTML}</article></body></html>`
}

async function printDocument(html: string) {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  frame.style.cssText = 'position:fixed;inset:0;width:210mm;height:297mm;opacity:0;pointer-events:none;border:0'
  try {
    await new Promise<void>((resolve, reject) => {
      frame.onload = () => resolve()
      frame.onerror = () => reject(new Error('打印页面加载失败'))
      frame.srcdoc = html
      document.body.append(frame)
    })
    const page = frame.contentWindow!
    const doc = page.document
    await Promise.all(Array.from(doc.images, image => image.decode()))
    await doc.fonts.ready
    // Keep the iframe alive for browsers that return from print() before the dialog closes.
    page.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true })
    page.print()
    setTimeout(() => frame.remove(), 300_000)
  } catch (error) {
    frame.remove()
    throw error
  }
}

export async function exportArticle(article: Article, format: ExportFormat): Promise<void> {
  const title = article.title.trim() || article.slug || '未命名文章'
  const name = title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').slice(0, 72) + '.' + format
  const source = toMarkdown(article)
  if (format === 'md') return download(name, new Blob([source], { type: 'text/markdown;charset=utf-8' }))
  const template = articleTemplate(article, title, source)
  if (format === 'txt') return download(name, new Blob([plainText(template.content)], { type: 'text/plain;charset=utf-8' }))
  await embedImages(template.content)
  if (format === 'docx') {
    const { wordDocument } = await import('./exportDocx')
    return download(name, await wordDocument(template.content, title))
  }
  const html = htmlPage(template)
  if (format === 'pdf') return printDocument(html)
  download(name, new Blob([html], { type: 'text/html;charset=utf-8' }))
}
