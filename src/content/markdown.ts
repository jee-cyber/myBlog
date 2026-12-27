/// <reference types="vite/client" />
import MarkdownIt, { type Token } from 'markdown-it'
import hljs from 'highlight.js/lib/core'
import ts from 'highlight.js/lib/languages/typescript'
import js from 'highlight.js/lib/languages/javascript'
import python from 'highlight.js/lib/languages/python'
import java from 'highlight.js/lib/languages/java'
import json from 'highlight.js/lib/languages/json'
import sql from 'highlight.js/lib/languages/sql'
import bash from 'highlight.js/lib/languages/bash'
import { parseFlow, renderFlow } from './flow'
import type { Article, Chapter } from './types'

for (const [name, language] of Object.entries({typescript: ts, javascript: js, python, java, json, sql, bash})) {
  hljs.registerLanguage(name, language)
}
// The same parser runs during static generation, inside both previews and in the reader.
const md = new MarkdownIt({ html: false, linkify: false })
const escape = md.utils.escapeHtml
const prefix = import.meta.env?.BASE_URL ?? '/myBlog/'
md.renderer.rules.image = (tokens, i) => {
  const token = tokens[i]
  const src = String(token.attrGet('src') ?? '')
  const alt = escape(token.content)
  const path = src.startsWith(prefix) ? src.slice(prefix.length) : src
  if (!/^art\/[a-z0-9_-]+\.webp$/i.test(path)) return '<em>未加载站外或无效图片' + (alt ? ' · '+alt : '') + '</em>'
  return '<img src="' + escape(prefix + path) + '" alt="' + alt + '" loading="lazy">'
}
md.renderer.rules.link_open = (tokens, i) => {
  const href = String(tokens[i].attrGet('href') ?? '')
  const safe = /^(https?:\/\/|mailto:|#|\/(?![\\/])|\.\.?\/)/i.test(href)
  return safe ? '<a href="' + escape(href) + '" rel="noopener noreferrer">' : '<a>'
}
md.renderer.rules.fence = md.renderer.rules.code_block = (tokens, i, _, env) => {
  const {info, content} = tokens[i]
  const lang = /^[\w+-]+/.exec(info.trim())?.[0].toLowerCase() ?? ''
  if (lang === 'flow') {
    const diagram = renderFlow(content)
    if (diagram) return '<div class="flow-diagram">' + diagram + '</div>\n'
  }
  const body = lang && hljs.getLanguage(lang) && content.length < 48000
    ? hljs.highlight(content, { language:lang, ignoreIllegals:true }).value : escape(content)
  const code = '<pre><code class="language-' + lang + '">' + body + '</code></pre>\n'
  return env?.reader ? '<div class="md-code"><div><span>' + (lang || 'text') +
    '</span><button type="button" data-copy-code>复制代码</button></div>' + code + '</div>' : code
}
export function renderMarkdown(source: string) {
  return md.render(source, {})
}

const tick = String.fromCharCode(96)
function literal(line: string) {
  return line.replace(/([\\*_~[\]<>&#!|])/g, '\\$1').split(tick).join( '\\' + tick)
    .replace(/^(\d+)([.)]) /, '$1\\$2 ').replace(/^([-+=])/, '\\$1')
}
export function toMarkdown(article: Article) {
  if (article.markdown !== undefined) return article.markdown
  return article.chapters.map(ch => {
    const parts = [ch.heading && '## ' + literal(ch.heading), ...ch.paragraphs.map(literal)]
    if (ch.code) {
      let fence = tick.repeat(3)
      while (ch.code.text.includes(fence)) fence += tick
      parts.push(fence + ch.code.lang + '\n' + ch.code.text + '\n' + fence)
    }
    return parts.filter(Boolean).join('\n\n')
  }).filter(Boolean).join('\n\n')
}
function textOf(t: Token): string {
  if (t.type === 'fence' && t.info.trim() === 'flow') {
    const data = parseFlow(t.content)
    return data ? ['流程图', ...data.nodes.map(n => n.text), ...data.edges.map(e => e.text)].join(' ') : ''
  }
  if (t.type === 'image') return t.content.trim() || '插图'
  if (t.type === 'softbreak' || t.type === 'hardbreak') return '\n'
  return t.children?.map(textOf).join('') ?? t.content
}

export function parseDocument(source: string, reader = false) {
  const env = {reader}
  const tokens = md.parse(source, env)
  const offsets = [0]
  for (const match of source.matchAll(/\r\n|\n|\r/g)) offsets.push(match.index! + match[0].length)
  const flows: { start:number; end:number; json:string }[] = []
  const sections: { heading:string; start:number; content: Token[] }[] = []
  let invalidFlow = false
  let unclosedFlow = false
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t.type === 'fence' && t.info.trim() === 'flow') {
      if (!parseFlow(t.content)) invalidFlow = true
      if (t.map && t.level === 0) {
        // An unterminated fence consumes the rest of the document in Markdown.
        // Never offer that whole range to the diagram editor for replacement.
        const [from, to] = t.map
        const end = offsets[to] ?? source.length
        const close = source.slice(offsets[to-1], end).trim()
        if (close.length < t.markup.length || !close.split('').every(ch => ch === t.markup[0])) {
          unclosedFlow = invalidFlow = true
        } else {
          flows.push({ start: offsets[from], end, json:t.content.trim() })
        }
      }
    }
    if (!t.level && t.type === 'heading_open' && t.tag === 'h2') {
      sections.push({heading:textOf(tokens[i + 1]).trim() || '无标题', start:offsets[t.map![0]], content:[]})
      i += 2
    } else {
      if (!sections.length) sections.push({heading:'正文', start:0, content:[]})
      sections[sections.length - 1].content.push(t)
    }
  }
  const chapters: Chapter[] = []
  const blocks = sections.map(({heading, content, start}, i) => {
    const paragraphs = content.map(textOf).map(p => p.trim()).filter(Boolean)
    chapters.push({heading, paragraphs})
    return { start:i === 0 ? 0 : start, end:sections[i+1]?.start ?? source.length,
      html:md.renderer.render(content, md.options, env) }
  })
  return { chapters, blocks, flows, invalidFlow, unclosedFlow }
}
