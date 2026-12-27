import {
  AlignmentType, BorderStyle, Document, ExternalHyperlink, HeadingLevel, ImageRun, LevelFormat,
  Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType,
  type IParagraphOptions, type IRunOptions, type NumberingDefinition, type ParagraphChild,
} from 'docx'

const bodyFont = { ascii: 'Times New Roman', hAnsi: 'Times New Roman', eastAsia: '宋体' }
const headingFont = { ...bodyFont, eastAsia: '黑体' }
const codeFont = { ascii: 'Consolas', hAnsi: 'Consolas', eastAsia: '等线' }
const headingLevels = [
  HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6,
]

function heading(size: number) {
  return {
    run: { font: headingFont, size, bold: true, color: '12203A' },
    paragraph: { keepNext: true, keepLines: true, spacing: { before: 280, after: 140 } },
  }
}

// Word viewers vary in their support for WebP and SVG. Only the illustrations are rasterized.
async function picture(element: Element) {
  const svg = element.tagName.toLowerCase() === 'svg'
  const image = new Image()
  image.src = svg
    ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(element))
    : element.getAttribute('src')!
  await image.decode()
  const w = image.naturalWidth, h = image.naturalHeight
  const maxWidth = element.closest('td,th')
    ? 560 / (element.closest('tr')?.children.length || 1) : 610
  const scale = Math.min(1, maxWidth / w, (element.closest('.cover') ? 260 : 710) / h)
  const width = Math.max(1, Math.round(w * scale))
  const height = Math.max(1, Math.round(h * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width * 2
  canvas.height = height * 2
  const context = canvas.getContext('2d')
  if (!context) throw new Error('此浏览器无法转换 Word 图片')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const name = element.getAttribute('alt') || element.getAttribute('aria-label') || '插图'
  return new ImageRun({
    data: canvas.toDataURL('image/png'), type: 'png', transformation: { width, height },
    altText: { name, description: name },
  })
}

export async function wordDocument(root: DocumentFragment, title: string) {
  const images = new Map<Node, ImageRun>()
  for (const image of root.querySelectorAll('img, .flow-diagram svg')) {
    images.set(image, await picture(image))
  }

  function inline(node: Node, style: IRunOptions = {}): ParagraphChild[] {
    const image = images.get(node)
    if (image) return [image]
    if (node.nodeType === Node.TEXT_NODE) return [new TextRun({ ...style, text: node.textContent ?? '' })]
    const tag = node.nodeName
    if (tag === 'BR') return [new TextRun({ break: 1 })]
    const options = { ...style }
    if (tag === 'CODE') Object.assign(options, { font: codeFont, size: 21, color: '234D76', noProof: true })
    if (tag === 'STRONG' || tag === 'B') options.bold = true
    if (tag === 'EM' || tag === 'I') options.italics = true
    if (tag === 'DEL' || tag === 'S') options.strike = true
    if (tag === 'A') options.color = '007459'
    const children = Array.from(node.childNodes).flatMap(child => inline(child, options))
    if (tag === 'A') {
      const link = (node as Element).getAttribute('href') ?? ''
      if (/^(https?:\/\/|mailto:)/i.test(link)) return [new ExternalHyperlink({ link, children })]
    }
    return children
  }

  const numbering: NumberingDefinition[] = []
  const blocks: (Paragraph | Table)[] = []
  const firstHeading = root.querySelector('h1:not(.title)') ? 1 : 2
  function list(element: Element, depth: number) {
    const ordered = element.tagName === 'OL'
    const start = Number(element.getAttribute('start') ?? 1)
    const reference = 'list-' + numbering.length
    const left = Math.min(depth + 1, 9) * 420
    numbering.push({ reference, levels: [{
      level: 0, format: ordered ? LevelFormat.DECIMAL : LevelFormat.BULLET,
      text: ordered ? '%1.' : '•', start: ordered ? start : 1, alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left, hanging: 360 } }, run: { font: bodyFont } },
    }] })
    for (const item of element.children) {
      let first = true
      const options = (): IParagraphOptions => first
        ? { numbering: { reference, level: 0 } } : { indent: { left } }
      // Tight Markdown lists put text and sublists in one <li>. Loose lists wrap text in <p>.
      let pending: ParagraphChild[] = []
      function flush() {
        if (!pending.length) return
        blocks.push(new Paragraph({ ...options(), children: pending }))
        pending = []
        first = false
      }
      for (const node of item.childNodes) {
        if (node instanceof Element && node.matches('ul, ol, p, pre, blockquote, table, .flow-diagram')) {
          flush()
          if (node.matches('ul,ol')) list(node, depth + 1)
          else { block(node, options()); first = false }
        } else if (node.nodeType === Node.TEXT_NODE) {
          const text = (node.textContent ?? '').replace(/\n$/, '')
          if (text) pending.push(new TextRun({ text }))
        } else {
          pending.push(...inline(node))
        }
      }
      flush()
    }
  }

  function table(element: Element) {
    const line = { style: BorderStyle.SINGLE, size: 5, color: 'CED9E5' }
    const rows = Array.from(element.querySelectorAll('tr'), row => {
      const header = !!row.closest('thead')
      return new TableRow({
        tableHeader: header, keepNext: header,
        children: Array.from(row.children, cell => new TableCell({
          shading: header ? { fill: 'E9F1F8' } : undefined,
          children: [new Paragraph({
            children: inline(cell, { bold: header, size: 22 }),
            alignment: cell.getAttribute('style')?.includes('right') ? AlignmentType.RIGHT
              : cell.getAttribute('style')?.includes('center') ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: { before: 0, after: 0, line: 300 },
          })],
        })),
      })
    })
    blocks.push(new Table({
      rows, width: { size: 100, type: WidthType.PERCENTAGE },
      margins: { top: 90, bottom: 90, left: 120, right: 120 },
      borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
    }))
  }

  function block(element: Element, options: IParagraphOptions = {}) {
    const tag = element.tagName
    if (tag === 'TABLE') return table(element)
    if (tag === 'UL' || tag === 'OL') return list(element, 0)
    if (tag === 'BLOCKQUOTE') {
      for (const child of element.children) block(child, {
        ...options, indent: { left: 360 },
        border: { left: { style: BorderStyle.SINGLE, size: 16, color: '007459', space: 10 } },
      })
      return
    }
    if (tag === 'PRE') {
      const code = element.querySelector('code') ?? element
      const language = element.getAttribute('data-language')
      if (language) blocks.push(new Paragraph({
        keepNext: true, spacing: { before: 120, after: 60 },
        children: [new TextRun({ text: language, font: codeFont, color: '007459', size: 19, bold: true })],
      }))
      blocks.push(new Paragraph({
        ...options, shading: { fill: 'F0F4F8' }, spacing: { line: 280, after: 160 },
        children: [new TextRun({ text: code.textContent?.replace(/\n$/, ''), font: codeFont, noProof: true, size: 20 })],
      }))
      return
    }
    if (tag === 'HR') {
      blocks.push(new Paragraph({ thematicBreak: true }))
      return
    }
    const isTitle = element.classList.contains('title')
    const level = /^H[1-6]$/.test(tag) ? headingLevels[Math.max(0, Number(tag[1]) - firstHeading)] : undefined
    const centered = element.matches('.flow-diagram,.cover') || (!element.textContent?.trim() && element.querySelector('img'))
    const style = element.classList.contains('metadata') ? { color: '007459', size: 20 }
      : element.classList.contains('summary') ? { color: '4B6078' } : {}
    blocks.push(new Paragraph({
      ...options, heading: isTitle ? HeadingLevel.TITLE : level, children: inline(element, style),
      alignment: centered ? AlignmentType.CENTER : undefined,
    }))
  }
  for (const child of root.children) block(child)
  const doc = new Document({
    title, numbering: { config: numbering },
    styles: { default: {
      document: {
        run: { font: bodyFont, size: 24, color: '12203A' },
        paragraph: { spacing: { line: 325, after: 140 }, widowControl: true },
      },
      title: heading(38), heading1: heading(31), heading2: heading(28),
      heading3: heading(26), heading4: heading(24), heading5: heading(24), heading6: heading(24),
    } },
    sections: [{
      properties: { page: {
        size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1300, right: 1300 },
      } },
      children: blocks,
    }],
  })
  return Packer.toBlob(doc)
}
