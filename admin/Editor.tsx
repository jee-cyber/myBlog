import { useEffect, useState } from 'react'
import { App, Button, Drawer, Input, Popconfirm, Select } from 'antd'
import { ArrowDown, ArrowLeft, ArrowUp, CodeXml, Eye, Plus, Save, Send, Trash2 } from 'lucide-react'
import type { Article, Chapter } from '../src/content/types'
import CoverPicker from './CoverPicker'
import { imageUrl } from './store'
import './editor.css'

interface EditorProps {
  article: Article
  status: 'published' | 'draft' | 'new'
  categories: string[]
  covers: string[]
  upload: (file: File) => Promise<string>
  onSave: (article: Article, draft: boolean) => Promise<void>
  onClose: () => void
  onDirtyChange?: (dirty: boolean) => void
  saving: boolean
}

const blankChapter = (): Chapter => ({ heading: '', paragraphs: [] })

function focusField(id: string) {
  requestAnimationFrame(() => {
    const field = document.getElementById(id)
    field?.scrollIntoView({ block: 'center' })
    field?.focus({ preventScroll: true })
  })
}

function Preview({ post }: { post: Article }) {
  return (
    <article className="post-preview">
      <h1>{post.title || '未命名文章'}</h1>
      <div>{post.category} · {post.date}</div>
      {post.cover && <img src={imageUrl(post.cover)} alt="" />}
      {post.chapters.map(({ heading, paragraphs, code }, index) => (
        <section key={index}>
          <h2>{heading}</h2>
          {paragraphs.map((text, i) => <p key={i}>{text}</p>)}
          {code && <pre><code>{code.text}</code></pre>}
        </section>
      ))}
    </article>
  )
}

export default function Editor({
  article, status, categories, covers, upload, onSave, onClose, onDirtyChange, saving,
}: EditorProps) {
  const { message, modal } = App.useApp()
  const [initial] = useState(() => article.chapters.length ? article : { ...article, chapters: [blankChapter()] })
  const [post, setPost] = useState(initial)
  const [preview, setPreview] = useState(false)
  const [invalid, setInvalid] = useState('')
  const [uploading, setUploading] = useState(false)
  const dirty = JSON.stringify(post) !== JSON.stringify(initial)
  const published = status === 'published'
  const busy = saving || uploading

  useEffect(() => { onDirtyChange?.(dirty) }, [onDirtyChange, dirty])
  useEffect(() => {
    if (!dirty) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function close() {
    if (!dirty) return onClose()
    modal.confirm({
      title: '放弃未保存的修改？',
      okText: '放弃修改', okButtonProps: { danger: true }, cancelText: '继续编辑', onOk: onClose,
    })
  }

  function update(fields: Partial<Article>) {
    setPost(current => ({ ...current, ...fields }))
    setInvalid('')
  }

  function editChapter(index: number, fields: Partial<Chapter>) {
    update({ chapters: post.chapters.map((c, i) => i === index ? { ...c, ...fields } : c) })
  }

  function moveChapter(index: number, target: number) {
    const chapters = [...post.chapters]
    chapters.splice(target, 0, ...chapters.splice(index, 1))
    update({ chapters })
    focusField('heading-' + target)
  }

  function field(id: string) {
    return { id, status: invalid === id ? 'error' as const : undefined }
  }

  function reject(id: string, reason: string) {
    setInvalid(id)
    focusField(id)
    message.warning(reason)
  }

  function save(draft: boolean) {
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
    if (!next.title) return reject('article-title', '请填写文章标题')
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(next.slug)) {
      return reject('slug', '请填写文章路径，可用小写字母、数字和连字符，例如 hello-world')
    }
    if (!next.category) return reject('category', '请选择分类')
    if (!next.date) return reject('date', '请选择发布日期')
    if (!next.cover) return reject('cover', '请选择文章封面')
    if (!draft) {
      if (!next.summary) return reject('summary', '发布前请填写文章摘要')
      for (const [i, chapter] of next.chapters.entries()) {
        if (!chapter.heading) return reject('heading-' + i, '请填写第 ' + (i + 1) + ' 章的标题')
        if (!chapter.paragraphs.length) return reject('body-' + i, '请填写第 ' + (i + 1) + ' 章的正文')
      }
    }
    // The parent displays API errors. Retain the working copy if a save fails.
    void onSave(next, draft).catch(() => {})
  }

  async function uploadCover(file: File) {
    setUploading(true)
    try { return await upload(file) }
    finally { setUploading(false) }
  }

  return (
    <div className="post-editor">
      <div className="editor-toolbar">
        <div>
          <Button type="text" aria-label="返回文章列表" icon={<ArrowLeft size={19} />} onClick={close} disabled={busy} />
          <h1>{status === 'new' ? '新建文章' : '编辑文章'}</h1>
          {dirty && <small>未保存</small>}
        </div>
        <div>
          <Button icon={<Eye size={16} />} onClick={() => setPreview(true)}>预览</Button>
          <Button onClick={() => save(true)} disabled={busy}>{published ? '转为草稿' : '保存草稿'}</Button>
          <Button type="primary" icon={published ? <Save size={16} /> : <Send size={16} />}
            onClick={() => save(false)} loading={saving} disabled={uploading}>
            {published ? '保存修改' : '发布文章'}
          </Button>
        </div>
      </div>
      <div className="editor-grid" inert={saving}>
        <section className="editor-card editor-lead">
          <Input {...field('article-title')} aria-label="文章标题" placeholder="输入文章标题" variant="borderless"
            value={post.title} onChange={e => update({ title: e.target.value })} />
          <Input.TextArea {...field('summary')} aria-label="文章摘要" placeholder="写一段摘要，用于文章列表和站内搜索"
            variant="borderless" value={post.summary} onChange={e => update({ summary: e.target.value })}
            autoSize={{ minRows: 2 }} />
        </section>
        <aside className="editor-card editor-settings">
          <h2>文章设置</h2>
          <div id="cover">
            <span>文章封面</span>
            <CoverPicker value={post.cover} onChange={cover => update({ cover })} covers={covers} upload={uploadCover} />
          </div>
          <div>
            <label htmlFor="slug">文章路径</label>
            <Input {...field('slug')} prefix="/articles/" value={post.slug} maxLength={100} placeholder="hello-world"
              disabled={status !== 'new'} onChange={e => update({ slug: e.target.value })} />
            {status === 'new' && <small>保存后无法修改路径</small>}
          </div>
          <div>
            <label htmlFor="category">分类</label>
            <Select {...field('category')} value={post.category || undefined} placeholder="选择分类"
              options={categories.map(value => ({ value, label: value }))} onChange={category => update({ category })} />
          </div>
          <div>
            <label htmlFor="date">发布日期</label>
            <Input {...field('date')} type="date" value={post.date} onChange={e => update({ date: e.target.value })} />
          </div>
          <div>
            <label htmlFor="keywords">关键词</label>
            <Input.TextArea id="keywords" value={post.keywords} placeholder="用空格分隔，例如 Vue Vite" autoSize={{ minRows: 2 }}
              onChange={e => update({ keywords: e.target.value })} />
          </div>
        </aside>
        <section className="editor-body">
          <div className="editor-body-title">
            <h2>文章正文</h2>
            <small>回车分段，章节标题将生成目录</small>
          </div>
          {post.chapters.map((chapter, index) => (
            <div key={index} className="editor-card editor-chapter">
              <div className="editor-chapter-tools">
                <span>第 {index + 1} 章</span>
                <Button size="small" type="text" icon={<ArrowUp size={15} />} aria-label="上移章节"
                  disabled={index === 0} onClick={() => moveChapter(index, index - 1)} />
                <Button size="small" type="text" icon={<ArrowDown size={15} />} aria-label="下移章节"
                  disabled={index === post.chapters.length - 1} onClick={() => moveChapter(index, index + 1)} />
                <Popconfirm title="删除此章节及其正文？" okText="删除" okButtonProps={{ danger: true }}
                  onConfirm={() => update({ chapters: post.chapters.filter((_, i) => i !== index) })}>
                  <Button size="small" type="text" icon={<Trash2 size={15} />} aria-label="删除章节"
                    disabled={post.chapters.length === 1} />
                </Popconfirm>
              </div>
              <Input {...field('heading-' + index)} aria-label="章节标题" value={chapter.heading} placeholder="章节标题"
                variant="borderless" onChange={e => editChapter(index, { heading: e.target.value })} />
              <Input.TextArea {...field('body-' + index)} aria-label="章节正文" value={chapter.paragraphs.join('\n')}
                variant="borderless" placeholder="开始写作…" autoSize={{ minRows: 4 }}
                onChange={e => editChapter(index, { paragraphs: e.target.value.split('\n') })} />
              {chapter.code ? (
                <div className="editor-code">
                  <div>
                    TypeScript
                    <Popconfirm title="移除代码块？" onConfirm={() => editChapter(index, { code: undefined })}>
                      <Button size="small" type="text" icon={<Trash2 size={15} />} aria-label="移除代码块" />
                    </Popconfirm>
                  </div>
                  <Input.TextArea aria-label="TypeScript 代码" value={chapter.code.text} variant="borderless"
                    autoSize={{ minRows: 4 }} spellCheck={false}
                    onChange={e => editChapter(index, { code: { lang: 'typescript', text: e.target.value } })} />
                </div>
              ) : (
                <Button type="text" icon={<CodeXml size={16} />}
                  onClick={() => editChapter(index, { code: { lang: 'typescript', text: '' } })}>添加代码块</Button>
              )}
            </div>
          ))}
          <Button block type="dashed" icon={<Plus size={16} />} onClick={() => {
            update({ chapters: [...post.chapters, blankChapter()] })
            focusField('heading-' + post.chapters.length)
          }}>添加章节</Button>
        </section>
      </div>
      <Drawer title="文章预览" size={810} open={preview} onClose={() => setPreview(false)}>
        <Preview post={post} />
      </Drawer>
    </div>
  )
}
