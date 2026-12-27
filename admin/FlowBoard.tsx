import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { App, Button, Input, Modal } from 'antd'
import {
  Circle, Diamond, Download, Eraser, FileImage, LayoutTemplate, MousePointer2,
  MoveUpRight, Pencil, RectangleHorizontal, Redo2, Trash2, Undo2, ZoomIn, ZoomOut,
} from 'lucide-react'
import {
  board, exampleFlow, inks, limits, parseFlow, renderFlow, shapes,
  type FlowData, type Point, type ShapeKind,
} from '../src/content/flow'
import './flow.css'

type Props = { initial?: string; onSave: (json: string) => void; onCancel: () => void }
type Gesture = { pointer: number; before: FlowData; origin: Point; node?: number }
type Mode = 'select' | 'connect' | 'draw'
const blank: FlowData = { version: 1, nodes: [], edges: [], strokes: [] }
const bound = (n: number, max: number, margin = 0) => Math.max(margin, Math.min(max - margin, Math.round(n)))
const serialize = (data: FlowData) => JSON.stringify(data)
  .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/`/g, '\\u0060')

function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

async function exportImage(data: FlowData, png: boolean) {
  const svg = renderFlow(serialize(data))
  if (!svg) throw new Error()
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  if (!png) return download(blob, 'flow.svg')
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = board.width * 2
    canvas.height = board.height * 2
    const context = canvas.getContext('2d')
    if (!context) throw new Error()
    context.drawImage(img, 0, 0, canvas.width, canvas.height)
    const result = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!result) throw new Error()
    download(result, 'flow.png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default function FlowBoard({ initial, onSave, onCancel }: Props) {
  const { message } = App.useApp()
  const [original] = useState(() => parseFlow(initial ?? exampleFlow()))
  const [data, setData] = useState(original ?? blank)
  const [mode, setMode] = useState<Mode>('select')
  const [selection, select] = useState('')
  const [ink, setInk] = useState(1)
  const [zoom, setZoom] = useState(false)
  const undo = useRef<FlowData[]>([])
  const redo = useRef<FlowData[]>([])
  const typing = useRef(false)
  const gesture = useRef<Gesture | null>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const index = Number(selection.slice(1))
  const node = selection.startsWith('n') ? data.nodes.find(n => n.id === index) : undefined
  const edge = selection.startsWith('e') ? data.edges[index] : undefined
  const empty = !data.nodes.length && !data.strokes.length
  const tip = mode === 'connect'
    ? (node ? '已选起点，点击目标节点完成连线。' : '先点击起点，再点击终点。')
    : mode === 'draw' ? '在画布上按住拖动画线，切回选择可删除笔画。'
    : empty ? '添加一个图形，或选择画笔自由绘制。'
    : '拖动节点调整位置，点选图形或箭头修改文字。'

  function choose(next: Mode, id = '') {
    typing.current = false
    setMode(next)
    select(id)
  }
  function commit(next: FlowData, previous = data, mergeText = false) {
    if (next === previous) return
    if (!mergeText || !typing.current) {
      undo.current = [...undo.current.slice(-49), previous]
    }
    typing.current = mergeText
    redo.current = []
    setData(next)
  }
  function travel(backward: boolean) {
    const from = backward ? undo : redo
    const to = backward ? redo : undo
    const previous = from.current.pop()
    if (!previous) return
    to.current.push(data)
    choose('select')
    setData(previous)
  }
  function replace(next: FlowData) {
    choose('select')
    commit(next)
  }
  function add(kind: ShapeKind, text: string) {
    if (data.nodes.length >= limits.nodes) return void message.info('画布上的节点已达上限')
    const id = Array.from({ length: limits.nodes + 1 }, (_, i) => i + 1)
      .find(value => !data.nodes.some(n => n.id === value))!
    const positions = [72, 224, 376].flatMap(y => [108, 336, 564, 792].map(x => ({ x, y })))
    const pos = positions.find(p => !data.nodes.some(n => Math.abs(n.x - p.x) < 185 && Math.abs(n.y - p.y) < 108))
      ?? { x: 160 + (id * 34) % 560, y: 96 + (id * 44) % 260 }
    commit({ ...data, nodes: [...data.nodes, { ...pos, kind, text, id }] })
    choose('select', 'n' + id)
    const scroller = viewport.current
    if (scroller) scroller.scrollLeft = pos.x * scroller.scrollWidth / board.width - scroller.clientWidth / 2
  }
  function connect(target: number) {
    if (!node || target === node.id) return select(node ? '' : 'n' + target)
    const exists = data.edges.findIndex(e => e.from === node.id && e.to === target)
    if (exists >= 0) return choose('select', 'e' + exists)
    if (data.edges.length >= limits.edges) return void message.info('连线已达上限')
    commit({ ...data, edges: [...data.edges, { from: node.id, to: target, text: '' }] })
    choose('select', 'e' + data.edges.length)
  }
  function edit(text: string) {
    const next = node
      ? { ...data, nodes: data.nodes.map(n => n === node ? { ...n, text } : n) }
      : { ...data, edges: data.edges.map(e => e === edge ? { ...e, text } : e) }
    if (parseFlow(JSON.stringify(next))) commit(next, data, true)
  }
  function remove() {
    if (!selection) return
    if (node) {
      replace({ ...data, nodes: data.nodes.filter(n => n !== node),
        edges: data.edges.filter(e => e.from !== node.id && e.to !== node.id) })
    } else if (edge) replace({ ...data, edges: data.edges.filter(e => e !== edge) })
    else replace({ ...data, strokes: data.strokes.filter((_, i) => i !== index) })
  }
  function hotkey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing || gesture.current) return
    if ((e.metaKey || e.ctrlKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
      e.preventDefault()
      e.stopPropagation()
      travel(e.key.toLowerCase() === 'z' && !e.shiftKey)
    } else if (selection && ['Delete', 'Backspace'].includes(e.key) && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault()
      remove()
    }
  }
  function point(e: PointerEvent<HTMLDivElement>): Point {
    const rect = e.currentTarget.getBoundingClientRect()
    return [bound((e.clientX - rect.left) * board.width / rect.width, board.width),
      bound((e.clientY - rect.top) * board.height / rect.height, board.height)]
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || gesture.current) return
    e.currentTarget.focus({ preventScroll: true })
    const id = (e.target as Element).closest('[data-flow-id]')?.getAttribute('data-flow-id') ?? ''
    const target = id.startsWith('n') ? Number(id.slice(1)) : undefined
    if (mode === 'connect') {
      if (target) connect(target)
      else select('')
      return
    }
    const origin = point(e)
    if (mode === 'draw') {
      if (data.strokes.length >= limits.strokes) return void message.info('笔画已达上限')
      setData({ ...data, strokes: [...data.strokes, { ink, points: [origin] }] })
    } else {
      choose('select', id)
      if (!target) return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = { pointer: e.pointerId, before: data, origin, node: mode === 'draw' ? undefined : target }
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current
    if (!drag || drag.pointer !== e.pointerId) return
    const [x, y] = point(e)
    if (drag.node) {
      const nodes = drag.before.nodes.map(n => {
        if (n.id !== drag.node) return n
        const { w, h } = shapes[n.kind]
        return { ...n, x: bound(n.x + x - drag.origin[0], board.width, w / 2 + 3),
          y: bound(n.y + y - drag.origin[1], board.height, h / 2 + 3) }
      })
      setData({ ...drag.before, nodes })
    } else {
      const stroke = data.strokes[data.strokes.length - 1]
      if (!stroke || stroke.points.length >= limits.points) return
      const [px, py] = stroke.points[stroke.points.length - 1]
      if (Math.hypot(px - x, py - y) < 2) return
      setData({ ...data, strokes: [...drag.before.strokes, { ...stroke, points: [...stroke.points, [x, y]] }] })
    }
  }
  function finish(e: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current
    if (!drag || drag.pointer !== e.pointerId) return
    gesture.current = null
    if (e.type === 'pointercancel') setData(drag.before)
    else if (JSON.stringify(data) !== JSON.stringify(drag.before)) commit({ ...data }, drag.before)
  }
  function save() {
    const json = serialize(data)
    if (!renderFlow(json)) return void message.error('请检查图形和文字后再保存')
    onSave(json)
  }
  function exportTo(png: boolean) {
    void exportImage(data, png).catch(() => message.error('导出失败，请检查画布或更换浏览器后重试'))
  }
  return <Modal open title="流程图画板" width={980} centered onCancel={onCancel} footer={null}
    className="flow-modal" mask={{ closable: false }}>
    <div className="flow-board" onKeyDown={hotkey}>
      {!original && undo.current.length === 0 && <p role="alert">原图格式无法识别。取消可保留原文，重新绘制并保存会替换原图。</p>}
      <div className="flow-tools" role="group" aria-label="绘制工具">
        <Button type={mode === 'select' ? 'primary' : 'default'} icon={<MousePointer2 />} onClick={() => choose('select')}>选择</Button>
        <Button icon={<Circle />} onClick={() => add('terminal', '开始')}>开始</Button>
        <Button icon={<RectangleHorizontal />} onClick={() => add('process', '处理步骤')}>矩形</Button>
        <Button icon={<Diamond />} onClick={() => add('decision', '是否通过')}>判断</Button>
        <Button icon={<Circle />} onClick={() => add('terminal', '结束')}>结束</Button>
        <Button type={mode === 'connect' ? 'primary' : 'default'} icon={<MoveUpRight />}
          onClick={() => choose('connect')}>连线</Button>
        <Button type={mode === 'draw' ? 'primary' : 'default'} icon={<Pencil />} onClick={() => choose('draw')}>画笔</Button>
        <div className="flow-history">
          <Button title="撤销" aria-label="撤销" icon={<Undo2 />} disabled={!undo.current.length} onClick={() => travel(true)} />
          <Button title="重做" aria-label="重做" icon={<Redo2 />} disabled={!redo.current.length} onClick={() => travel(false)} />
          <Button title={zoom ? '适应宽度' : '放大画布'} aria-label={zoom ? '适应宽度' : '放大画布'}
            icon={zoom ? <ZoomOut /> : <ZoomIn />} onClick={() => setZoom(!zoom)} />
        </div>
      </div>
      <div className="flow-scroll" ref={viewport}>
        <div role="group" aria-label="画布" tabIndex={0}
          className={'flow-canvas mode-' + mode + (zoom ? ' expanded' : '')}
          onPointerDown={down} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
          dangerouslySetInnerHTML={{ __html: renderFlow(JSON.stringify(data), selection) }} />
      </div>
      <div className="flow-config">
        {mode === 'draw' ? <div className="flow-palette" role="group" aria-label="画笔颜色">
          {inks.map((color, i) => <button key={color} type="button" style={{ backgroundColor: color }}
            aria-pressed={ink === i} aria-label={['深蓝', '蓝色', '青绿', '橙色', '紫色'][i]} onClick={() => setInk(i)} />)}
        </div> : (node || edge) && mode === 'select' ? <label className="flow-caption">
          <span>{node ? '节点文字' : '连线标签'}</span>
          <Input key={selection} aria-label={node ? '节点文字' : '连线标签'} value={(node ?? edge)?.text} showCount
            placeholder={node ? '填写节点文字' : '可选，如“是”或“否”'} maxLength={node ? limits.nodeText : limits.edgeText}
            onChange={e => edit(e.target.value)} onBlur={() => { typing.current = false }} onPressEnter={e => e.currentTarget.blur()} />
        </label> : <span className="flow-tip">{tip}</span>}
        <Button danger icon={<Trash2 />} disabled={!selection} onClick={remove}>删除</Button>
        <Button icon={<Eraser />} disabled={empty} onClick={() => replace(blank)}>清空</Button>
        <Button icon={<LayoutTemplate />} onClick={() => replace(parseFlow(exampleFlow())!)}>示例</Button>
      </div>
      <div className="flow-footer">
        <Button icon={<Download />} disabled={empty} onClick={() => exportTo(false)}>SVG</Button>
        <Button icon={<FileImage />} disabled={empty} onClick={() => exportTo(true)}>PNG</Button>
        <div className="flow-confirm">
          <Button onClick={onCancel}>取消</Button>
          <Button type="primary" disabled={empty} onClick={save}>{initial ? '更新流程图' : '插入流程图'}</Button>
        </div>
      </div>
    </div>
  </Modal>
}
