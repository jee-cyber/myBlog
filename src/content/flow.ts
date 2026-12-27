// Only the versioned data format crosses the Markdown boundary. Never accept SVG as input.
export const board = { width: 900, height: 448 }
export const inks = ['#2c4772', '#316af4', '#058374', '#cf6030', '#914fc2']
export type ShapeKind = 'terminal' | 'process' | 'decision'
export type FlowNode = { id: number; kind: ShapeKind; x: number; y: number; text: string }
export type FlowEdge = { from: number; to: number; text: string }
export type Point = [number, number]
export type Stroke = { ink: number; points: Point[] }
export type FlowData = { version: 1; nodes: FlowNode[]; edges: FlowEdge[]; strokes: Stroke[] }
export const limits = { nodes: 32, edges: 64, strokes: 64, points: 500, nodeText: 20, edgeText: 12 }
export const shapes = {
  terminal: { w: 144, h: 56, fill: '#e0f8f1', border: '#13866f', ink: '#105b4d' },
  process: { w: 156, h: 64, fill: '#eef4ff', border: '#477ceb', ink: '#1d428c' },
  decision: { w: 184, h: 116, fill: '#fff5df', border: '#d58c27', ink: '#82450c' },
}

export function exampleFlow(): string {
  return JSON.stringify({
    version: 1,
    nodes: [
      { id: 1, kind: 'terminal', x: 104, y: 116, text: '开始' },
      { id: 2, kind: 'process', x: 320, y: 116, text: '撰写草稿' },
      { id: 3, kind: 'decision', x: 550, y: 116, text: '预览通过？' },
      { id: 4, kind: 'process', x: 792, y: 116, text: '发布文章' },
      { id: 5, kind: 'terminal', x: 792, y: 332, text: '结束' },
      { id: 6, kind: 'process', x: 550, y: 332, text: '调整内容' },
    ],
    edges: [
      { from: 1, to: 2, text: '' }, { from: 2, to: 3, text: '' },
      { from: 3, to: 4, text: '是' }, { from: 3, to: 6, text: '否' },
      { from: 4, to: 5, text: '' }, { from: 6, to: 2, text: '' },
    ],
    strokes: [],
  } satisfies FlowData)
}

function only(value: unknown, fields: string) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).sort().join(' ') === fields
}
function integer(value: number, min: number, max: number) {
  return Number.isInteger(value) && value >= min && value <= max
}
function label(value: string, limit: number) {
  return typeof value === 'string' && value.length <= limit
    && !/[\p{Cc}\p{Cs}\uFFFE\uFFFF\u2028\u2029]/u.test(value)
}
export function parseFlow(source: string): FlowData | null {
  if (typeof source !== 'string' || source.length > 400000) return null
  try {
    const data: FlowData = JSON.parse(source)
    if (!only(data, 'edges nodes strokes version') || data.version !== 1 ||
        !Array.isArray(data.nodes) || data.nodes.length > limits.nodes ||
        !Array.isArray(data.edges) || data.edges.length > limits.edges ||
        !Array.isArray(data.strokes) || data.strokes.length > limits.strokes ||
        (!data.nodes.length && !data.strokes.length)) return null
    const ids = new Set<number>()
    for (const n of data.nodes) {
      if (!only(n, 'id kind text x y') || !integer(n.id, 1, 99999) || ids.has(n.id)
        || !['terminal', 'decision', 'process'].includes(n.kind) || !label(n.text, limits.nodeText)) return null
      const { w, h } = shapes[n.kind]
      if (!integer(n.x, w / 2, board.width - w / 2) || !integer(n.y, h / 2, board.height - h / 2)) return null
      ids.add(n.id)
    }
    const pairs = new Set<string>()
    for (const e of data.edges) {
      if (!only(e, 'from text to') || !ids.has(e.from) || !ids.has(e.to) || e.from === e.to
        || !label(e.text, limits.edgeText) || pairs.has(e.from + '/' + e.to)) return null
      pairs.add(e.from + '/' + e.to)
    }
    for (const s of data.strokes) {
      if (!only(s, 'ink points') || !integer(s.ink, 0, inks.length - 1)
        || !Array.isArray(s.points) || !s.points.length || s.points.length > limits.points) return null
      for (const p of s.points) {
        if (!Array.isArray(p) || p.length !== 2 || !integer(p[0], 0, board.width) || !integer(p[1], 0, board.height)) return null
      }
    }
    return data
  } catch { return null }
}

function xml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}
function point(x: number, y: number) {
  return Math.round(x * 10) / 10 + ',' + Math.round(y * 10) / 10
}
// Intersect a ray with the straight edges, diamond, or circular caps of a terminal.
function port(node: FlowNode, x: number, y: number): Point {
  const { w, h } = shapes[node.kind]
  const a = w / 2, b = h / 2
  const dx = x - node.x, dy = y - node.y
  const length = Math.hypot(dx, dy) || 1
  const u = Math.abs(dx) / length, v = Math.abs(dy) / length
  let r = Math.min(a / (u || 1e-9), b / (v || 1e-9))
  if (node.kind === 'decision') r = 1 / (u / a + v / b || 1)
  if (node.kind === 'terminal' && u * r > a - b) {
    r = (a - b) * u + Math.sqrt(Math.max(0, b * b - (a - b) ** 2 * v * v))
  }
  return [node.x + dx * r / length, node.y + dy * r / length]
}
function nodeText(node: FlowNode) {
  const limit = node.kind === 'decision' ? 6 : 7
  const chars = Array.from(node.text)
  const rows = Math.ceil(chars.length / limit) || 1
  const width = Math.ceil(chars.length / rows)
  const size = node.kind === 'decision' && rows > 2 ? 12 : rows > 2 ? 14 : 16
  return Array.from({ length: rows }, (_, i) => {
    const y = (i - (rows - 1) / 2) * (size + 2)
    return `<text y="${y}" font-size="${size}">${xml(chars.slice(i * width, i * width + width).join(''))}</text>`
  }).join('')
}

// Passing a selection enables editor-only hit targets. No user input is interpolated as markup.
export function renderFlow(source: string, selection?: string): string {
  const data = parseFlow(source)
  const editing = selection !== undefined
  if (!data) return ''
  const { width, height } = board
  const elements = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="流程图" font-family="system-ui, sans-serif" text-anchor="middle" dominant-baseline="central">`]
  if (!editing) elements.push('<rect width="100%" height="100%" fill="white"/>')
  const hit = (id: string) => editing ? ` data-flow-id="${id}"` : ''
  const nodes = new Map(data.nodes.map(node => [node.id, node]))
  data.edges.forEach((e, i) => {
    const from = nodes.get(e.from)!, to = nodes.get(e.to)!
    const id = 'e' + i, active = selection === id
    const color = active ? '#316af4' : '#536989'
    const dx = to.x - from.x, dy = to.y - from.y
    const bend = data.edges.some(other => other.to === from.id && other.from === to.id)
      ? 85 / (Math.hypot(dx, dy) || 1) : 0
    const cx = (from.x + to.x) / 2 - dy * bend, cy = (from.y + to.y) / 2 + dx * bend
    const [x1, y1] = port(from, cx, cy), [x2, y2] = port(to, cx, cy)
    const angle = Math.atan2(y2 - (bend ? cy : y1), x2 - (bend ? cx : x1))
    const head = (side: number) => point(x2 - 11 * Math.cos(angle) - side * Math.sin(angle),
      y2 - 11 * Math.sin(angle) + side * Math.cos(angle))
    const path = `M${point(x1, y1)} ${bend ? 'Q' + point(cx, cy) + ' ' : 'L'}${point(x2, y2)}`
    elements.push(`<g${hit(id)} fill="${color}"><path d="${path}" stroke="${color}" stroke-width="${active ? 4 : 2.5}" fill="none"/>`)
    if (editing) elements.push(`<path d="${path}" stroke="transparent" stroke-width="20" fill="none"/>`)
    elements.push(`<polygon points="${head(5)} ${point(x2, y2)} ${head(-5)}"/>`)
    if (e.text) {
      const w = Array.from(e.text).length * 14 + 12
      const x = Math.max(w / 2, Math.min(width - w / 2, bend ? (x1 + 2 * cx + x2) / 4 : (x1 + x2) / 2))
      const base = bend ? (y1 + 2 * cy + y2) / 4 : (y1 + y2) / 2
      const clear = (y: number) => y >= 13 && y <= height - 13 && !data.nodes.some(n => {
        const shape = shapes[n.kind]
        return Math.abs(x - n.x) < (shape.w + w) / 2 + 4 && Math.abs(y - n.y) < shape.h / 2 + 14
      })
      // Keep long branch labels readable even on a short horizontal connector.
      const y = [0, -28, 28, -50, 50, -74, 74, -100, 100].map(d => base + d).find(clear)
        ?? Math.max(13, Math.min(height - 13, base))
      if (Math.abs(y - base) > 20) {
        elements.push(`<path d="M${point(x, base)} V${Math.round(y)}" stroke="${color}" stroke-dasharray="3 3" fill="none"/>`)
      }
      elements.push(`<g transform="translate(${point(x, y)})"><rect x="${-w / 2}" y="-12" width="${w}" height="24" rx="6" fill="white"/><text font-size="14">${xml(e.text)}</text></g>`)
    }
    elements.push('</g>')
  })
  for (const n of data.nodes) {
    const id = 'n' + n.id
    const { w, h, border, fill, ink } = shapes[n.kind]
    const shape = n.kind === 'decision'
      ? `polygon points="0,${-h / 2} ${w / 2},0 0,${h / 2} ${-w / 2},0"`
      : `rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${n.kind === 'terminal' ? h / 2 : 10}"`
    elements.push(`<g${hit(id)} transform="translate(${n.x},${n.y})" fill="${ink}" font-weight="600">`)
    if (selection === id) elements.push(`<${shape} stroke="#aec8ff" stroke-width="11" fill="none"/>`)
    elements.push(`<${shape} stroke="${border}" stroke-width="2" fill="${fill}"/>${nodeText(n)}</g>`)
  }
  data.strokes.forEach(({ points, ink }, i) => {
    const id = 's' + i
    const d = 'M' + points.map(([x, y]) => point(x, y)).join(' L') + ' l0,0'
    elements.push(`<g${hit(id)} stroke-linecap="round" stroke-linejoin="round" fill="none">`)
    if (editing) elements.push(`<path d="${d}" stroke="${selection === id ? '#aec8ff' : 'transparent'}" stroke-width="12"/>`)
    elements.push(`<path d="${d}" stroke="${inks[ink]}" stroke-width="3"/></g>`)
  })
  return elements.join('') + '</svg>'
}
