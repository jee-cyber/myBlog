import { useMemo, useRef, useState } from 'react'
import { App, Button, Modal, Segmented } from 'antd'
import {
  Bold, Braces, CodeXml, GitFork, Heading2, Images, Italic, Link, List, ListOrdered,
  Maximize, Minimize, Pencil, Quote, Strikethrough, Table2,
} from 'lucide-react'
import { parseDocument, renderMarkdown } from '../src/content/markdown'
import { imageUrl } from './store'
import FlowBoard from './FlowBoard'
import './markdown.css'

type Props = { value: string; onChange: (text: string) => void; covers:string[] }
const tick = String.fromCharCode(96)
const fence = tick.repeat(3)
const tools = [
  { title:'二级标题', icon:Heading2, prefix:'## ', sample:'章节标题', block:true },
  { title:'粗体', icon:Bold, prefix:'**', sample:'重点', suffix:'**' },
  { title:'斜体', icon:Italic, prefix:'*', sample:'文字', suffix:'*' },
  { title:'删除线', icon:Strikethrough, prefix:'~~', sample:'文字', suffix:'~~' },
  { title:'引用', icon:Quote, prefix:'> ', sample:'引用文字', block:true },
  { title:'无序列表', icon:List, prefix:'- ', sample:'列表项', block:true },
  { title:'有序列表', icon:ListOrdered, prefix:'1. ', sample:'列表项', block:true },
  { title:'链接', icon:Link, prefix:'[', sample:'链接文字', suffix:'](https://example.com)' },
  { title:'行内代码', icon:Braces, prefix:tick, sample:'code', suffix:tick },
  { title:'代码块', icon:CodeXml, prefix:fence+'typescript\n', sample:'const value = 1', suffix:'\n'+fence, block:true },
  { title:'表格', icon:Table2, prefix:'| ', sample:'项目', suffix:' | 说明 |\n| --- | --- |\n| 示例 | 内容 |', block:true },
]

export default function MarkdownStudio({value,onChange,covers}:Props) {
  const {message} = App.useApp()
  const input = useRef<HTMLTextAreaElement>(null)
  const [view,setView] = useState('分屏')
  const [wide,expand] = useState(false)
  const [media,setMedia] = useState(false)
  const [diagram,setDiagram] = useState<{json?:string;start:number;end:number}>()
  const parsed = useMemo(() => parseDocument(value), [value])
  const html = useMemo(() => view === '编辑' ? '' : renderMarkdown(value), [value,view])
  function caret() {
    const el = input.current
    if (!el || view === '预览') return {start:value.length,end:value.length}
    // The textarea exposes LF offsets even for an imported file with mixed line endings.
    const pos = (n:number) => {
      if (!value.includes('\r')) return n
      let at = 0
      for (let i=0; i<n; i++,at++) {
        if (value[at] === '\r' && value[at+1] === '\n') at++
      }
      return at
    }
    return {start:pos(el.selectionStart),end:pos(el.selectionEnd)}
  }
  function replace(range:{start:number; end:number}, text:string, offset=text.length, length=0) {
    const next = value.slice(0,range.start) + text + value.slice(range.end)
    onChange(next)
    if (view === '预览') setView('分屏')
    requestAnimationFrame(() => {
      const field = input.current
      if (!field) return
      const at = next.slice(0,range.start+offset).replace(/\r\n?/g,'\n').length
      field.focus({preventScroll:true})
      field.setSelectionRange(at,at+length)
    })
  }
  function format({prefix,suffix='',sample,block}:typeof tools[number]) {
    const range = caret()
    const selection = value.slice(range.start,range.end) || sample
    const left = block && range.start && !value.slice(0,range.start).endsWith('\n') ? '\n\n'+prefix : prefix
    replace(range, left+selection+suffix+(block?'\n\n':''), left.length, selection.length)
  }
  function insertDiagram(json:string) {
    if (!diagram) return
    const block = fence+'flow\n'+json+'\n'+fence+'\n'
    replace(diagram,(diagram.json?'':'\n\n')+block+(diagram.json?'':'\n'))
    setDiagram(undefined)
  }
  function editFlow(index:number) {
    const flow = parsed.flows[index]
    if (!flow) return
    setDiagram(flow)
  }
  function newDiagram() {
    if (parsed.unclosedFlow) return message.warning('请先补齐流程图的结束围栏')
    const {end} = caret()
    const active = parsed.flows.find(f=>end>f.start && end<f.end)
    if (active) return setDiagram(active)
    setDiagram({start:end,end})
  }
  return <div className={'md-studio editor-card'+(wide?' fullscreen':'')}>
    <div className="md-panel">
      <Segmented options={['编辑','分屏','预览']} value={view} onChange={setView}/>
      <Button type="text" icon={wide?<Minimize size={17}/>:<Maximize size={17}/>}
        onClick={()=>expand(!wide)}>{wide?'退出全屏':'全屏写作'}</Button>
    </div>
    <div className="md-format" role="toolbar" aria-label="Markdown 工具">
      {tools.map(tool=><Button key={tool.title} type="text" title={tool.title} aria-label={tool.title}
        onClick={()=>format(tool)} icon={<tool.icon size={17}/>}/>)}
      <Button type="text" title="插入媒体库图片" aria-label="插入媒体库图片" onClick={()=>setMedia(true)} icon={<Images size={17}/>}/>
      <Button type="link" icon={<GitFork size={16}/>} onClick={newDiagram}>流程图画板</Button>
    </div>
    {parsed.flows.length>0 && <div className="flow-list">
      {parsed.flows.map((f,i)=><Button key={f.start} size="small" onClick={()=>editFlow(i)} icon={<Pencil size={13}/>}>编辑图 {i+1}</Button>)}
    </div>}
    <div className={'md-columns'+(view==='分屏'?' split':'')}>
      {view!=='预览' && <textarea id="markdown-source" ref={input} aria-label="Markdown 正文" spellCheck={false}
        placeholder={'## 章节标题\n\n在这里写 Markdown，或导入 .md 文件…'} value={value}
        onChange={e=>onChange(e.target.value)}
        onKeyDown={e=>{
          if (e.nativeEvent.isComposing || !(e.ctrlKey || e.metaKey)) return
          const key=e.key.toLowerCase()
          if (key==='b'||key==='i') {e.preventDefault();format(tools[key==='b'?1:2])}
        }}/>}
      {view!=='编辑' && <div className="md-body" aria-label="Markdown 预览"
        onClick={e=>{if ((e.target as Element).closest('a')){e.preventDefault();message.info('预览中不跳转外部链接')}}}
        dangerouslySetInnerHTML={{__html:html}}/>}
    </div>
    <div className="md-foot"><span>用 ## 分章。发布时会公开完整源文，请检查链接、注释和隐私信息。</span>
      <span>{parsed.chapters.length} 章 · {value.length} 字符</span></div>
    {parsed.invalidFlow && <div role="alert">{parsed.unclosedFlow?'请先补齐流程图的结束围栏，再编辑画板。':'流程图数据不完整，请修复后再发布。'}</div>}
    {diagram && <FlowBoard initial={diagram.json} onSave={insertDiagram} onCancel={()=>setDiagram(undefined)}/>}
    <Modal title="插入媒体库图片" open={media} onCancel={()=>setMedia(false)} width={720} footer={null}>
      <div className="cover-options">{covers.map(name=><button type="button" key={name} onClick={()=>{
        replace(caret(),'\n\n![插图]('+imageUrl(name)+')\n\n')
        setMedia(false)
      }}><img src={imageUrl(name)} alt={name} loading="lazy"/></button>)}</div>
    </Modal>
  </div>
}
