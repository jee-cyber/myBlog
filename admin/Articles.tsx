import { useState } from 'react'
import { App, Button, Checkbox, Dropdown, Empty, Input, Pagination, Segmented, Select } from 'antd'
import { ArrowDown, ArrowUp, ArrowUpDown, Ellipsis, ExternalLink, FilePenLine, Github, LayoutGrid, List, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react'
import type { Article } from '../src/content/types'
import { articleUrl, categoryClass, imageUrl, linkWarning, saveArticle, unlink, useStore } from './store'
import { PixelArt } from './PixelArt'
import Editor from './Editor'
import { prepareArticle } from './prepareArticle'
import { PublishPanel, usePublish } from './Publishing'

export function EditArticle({ id }: { id?: string }) {
  const { data, upload, saving, update, setDirty } = useStore()
  const { message, modal } = App.useApp()
  const publication = usePublish()
  const published = data.articles.find(a => a.slug === id)
  const found = published ?? data.drafts.find(a => a.slug === id)
  function close() {
    setDirty(false)
    location.replace('#articles')
  }
  async function save(article: Article, draft: boolean, github: boolean) {
    if (!id && [...data.articles, ...data.drafts].some(a => a.slug === article.slug)) {
      message.error('文章路径已被使用，请换一个路径。')
      return
    }
    if (published && draft && !await modal.confirm({
      title: '将已发布的文章转为草稿？',
      content: '文章将转为本地草稿。下次发布到 GitHub 后才会从线上移除。' + linkWarning(data, [article.slug]),
      okText: '转为草稿',
    })) return
    const saved = await update(saveArticle(data, article, draft), draft ? '已保存到本地草稿' : '已保存到本地博客')
    if (github && !draft) void publication.publish(saved.revision)
    close()
  }

  if (id && !found) return <Empty description="未找到文章"><Button onClick={close}>返回列表</Button></Empty>
  if (!data.categories.length) return <Empty description="请先创建一个分类"><Button href="#categories">管理分类</Button></Empty>
  const today = new Date()
  const blank: Article = {
    title: '', summary: '', slug: '', keywords: '', chapters: [], category: data.categories[0],
    cover: data.covers[0], date: new Date(+today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
  }
  return <Editor article={found ?? blank} categories={data.categories} status={published ? 'published' : found ? 'draft' : 'new'}
    covers={data.covers} saving={saving} onDirtyChange={setDirty} upload={upload} onSave={save} onClose={close}/>
}

type Status = 'all' | 'published' | 'draft'
export default function Articles() {
  const { data, update, saving } = useStore()
  const { modal, message } = App.useApp()
  const publication = usePublish()
  const { articles, drafts, categories } = data
  const [status, setStatus] = useState<Status>('all')
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState(0)
  const [selected, select] = useState<string[]>([])
  const [view, setView] = useState('list')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const all = [...drafts, ...articles]
  const results = all.filter(a =>
    (status === 'all' || drafts.includes(a) === (status === 'draft')) &&
    (!category || a.category === category) &&
    [a.title, a.keywords, a.slug].some(text => text.toLowerCase().includes(search.trim().toLowerCase())))
  if (order) results.sort((a,b) => order * a.date.localeCompare(b.date))
  const current = Math.min(page, Math.ceil(results.length / size) || 1)
  const rows = results.slice((current - 1) * size, current * size)
  function reset() { setPage(1); select([]) }
  function filter(value: Status) {
    reset()
    setStatus(value)
    setCategory('')
    setSearch('')
  }
  function remove(slugs: string[]) {
    modal.confirm({
      title: slugs.length === 1 ? '删除「' + all.find(a => a.slug === slugs[0])?.title + '」？' : '删除选中的 ' + slugs.length + ' 篇文章？',
      content: '此操作无法撤销。' + linkWarning(data, slugs),
      okText: '删除', okButtonProps: { danger: true },
      onOk: async () => {
        const keep = (a: Article) => !slugs.includes(a.slug)
        await update({ articles: articles.filter(keep), drafts: drafts.filter(keep), projects: unlink(data, slugs) }, '文章已删除')
        select([])
      },
    })
  }
  function unpublish(a: Article) {
    modal.confirm({
      title: '将「' + a.title + '」转为草稿？',
      content: '文章将转为本地草稿。下次发布到 GitHub 后才会从线上移除。' + linkWarning(data, [a.slug]),
      okText: '转为草稿',
      onOk: () => update(saveArticle(data, a, true), '已转为本地草稿'),
    })
  }
  async function publishDraft(a: Article, github: boolean) {
    if (saving || (github && publication.disabled)) return
    const post = prepareArticle(a, false)
    if ('reason' in post) {
      message.warning(post.reason + '，请编辑文章后再发布。')
      return
    }
    const saved = await update(saveArticle(data, post, false), '已保存到本地博客')
    select(current => current.filter(slug => slug !== a.slug))
    if (github) {
      void publication.publish(saved.revision)
      window.scrollTo(0, 0)
    }
  }
  function check(a: Article) {
    return <Checkbox aria-label={'选择 ' + a.title} checked={selected.includes(a.slug)}
      onChange={e => select(e.target.checked ? [...selected, a.slug] : selected.filter(s => s !== a.slug))}/>
  }
  function actions(a: Article) {
    const draft = drafts.includes(a)
    const edit = '#articles/edit/' + a.slug
    return <div className="row-actions">
      <Button aria-label={'编辑 ' + a.title} type="text" icon={<Pencil size={16}/>} href={edit} title="编辑文章"/>
      <Dropdown trigger={['click']} placement="bottomRight" menu={{
        items: [
          ...draft ? [
            { key: 'local', label: '发布到本地', icon: <Send size={15}/>, disabled: saving,
              onClick: () => void publishDraft(a, false).catch(() => {}) },
            { key: 'github', label: <span className="publish-menu">发布到 GitHub<small>公开此稿并同步整站</small></span>,
              icon: <Github size={15}/>, disabled: saving || publication.disabled,
              onClick: () => void publishDraft(a, true).catch(() => {}) },
          ] : [
            { key: 'view', label: <a href={articleUrl(a.slug)} target="_blank" rel="noreferrer">查看文章</a>, icon: <ExternalLink size={15}/> },
            { key: 'draft', label: '转为草稿', icon: <FilePenLine size={15}/>, onClick: () => unpublish(a) },
          ],
          { key: 'delete', label: '删除文章', danger: true, icon: <Trash2 size={15}/>, onClick: () => remove([a.slug]) },
        ],
      }}>
        <Button type="text" aria-label={'更多操作 ' + a.title} icon={<Ellipsis size={19}/>}/>
      </Dropdown>
    </div>
  }
  function state(a: Article) {
    return drafts.includes(a) ? <span className="status draft">草稿</span> : <span className="status" title="已在本地博客公开，线上版本请查看发布状态">已发布</span>
  }
  const sort = <button className="date-sort" onClick={() => setOrder(order === 0 ? -1 : order === -1 ? 1 : 0)}>
    发布日期{order === 0 ? <ArrowUpDown size={13}/> : order > 0 ? <ArrowUp size={13}/> : <ArrowDown size={13}/>}
  </button>
  const metrics = [
    { title: '文章总数', value: all.length, icon: 'book', action: () => filter('all') },
    { title: '已发布', value: articles.length, icon: 'plane', action: () => filter('published') },
    { title: '草稿箱', value: drafts.length, icon: 'draft', action: () => filter('draft') },
    { title: '文章分类', value: categories.length, icon: 'folder', action: () => { location.hash = 'categories' } },
  ] as const
  return <>
    <div className="page-heading">
      <h1>文章管理</h1>
      <Button type="primary" href="#articles/new" icon={<Plus size={18}/>}>新建文章</Button>
    </div>
    <PublishPanel/>
    <div className="metrics">
      {metrics.map(m => <button className="panel metric" key={m.title} onClick={m.action}>
        <span>{m.title}<strong>{m.value}</strong></span><PixelArt kind={m.icon}/>
      </button>)}
    </div>
    <section className="panel list-panel">
      <div className="filters">
        <Input prefix={<Search size={17}/>} allowClear placeholder="搜索标题、关键词或路径" value={search}
          onChange={e => { reset(); setSearch(e.target.value) }} />
        <Select aria-label="按分类筛选" value={category} onChange={value => { reset(); setCategory(value) }}
          options={[{ value: '', label: '全部分类' }, ...categories.map(value => ({ value, label: value }))]}/>
        <Select aria-label="按状态筛选" value={status} onChange={value => { reset(); setStatus(value) }}
          options={[{ value: 'all', label: '全部状态' }, { value: 'published', label: '已发布' }, { value: 'draft', label: '草稿' }]}/>
        <Segmented value={view} onChange={setView} options={[
          { value: 'list', icon: <List aria-label="列表视图" size={18}/> },
          { value: 'grid', icon: <LayoutGrid aria-label="网格视图" size={17}/> },
        ]}/>
      </div>
      {selected.length > 0 && <div className="selection">
        已选 {selected.length} 篇
        <Button type="link" size="small" onClick={() => select([])}>取消选择</Button>
        <Button danger size="small" disabled={saving} onClick={() => remove(selected)}>删除所选</Button>
      </div>}
      {!rows.length ? <Empty description={all.length ? '没有匹配的文章' : '暂无文章'}>
        {all.length > 0 && <Button onClick={() => filter('all')}>清空筛选</Button>}
      </Empty> : view === 'list' ? <table className="posts">
        <thead><tr>
          <th><Checkbox aria-label="选择当前页" checked={rows.every(a => selected.includes(a.slug))}
            indeterminate={rows.some(a => selected.includes(a.slug)) && !rows.every(a => selected.includes(a.slug))}
            onChange={e => select(e.target.checked ? [...new Set([...selected, ...rows.map(a => a.slug)])] : selected.filter(s => !rows.some(a => a.slug === s)))}/></th>
          <th>文章标题</th><th>分类</th><th>状态</th><th>{sort}</th><th>操作</th>
        </tr></thead>
        <tbody>
          {rows.map(a => <tr key={a.slug} className={selected.includes(a.slug) ? 'checked' : ''}>
            <td>{check(a)}</td>
            <td><a className="post-link" href={'#articles/edit/' + a.slug}>
              <img src={imageUrl(a.cover)} alt=""/>
              <span>{a.title}<small>/articles/{a.slug}/</small><span className="mobile-info">{a.category} · {a.date} {state(a)}</span></span>
            </a></td>
            <td><span className={categoryClass(categories,a.category)}>{a.category}</span></td>
            <td>{state(a)}</td><td>{a.date}</td><td>{actions(a)}</td>
          </tr>)}
        </tbody>
      </table> : <div className="tile-grid">
        {rows.map(a => <article className="tile" key={a.slug}>
          <a href={'#articles/edit/' + a.slug}><img src={imageUrl(a.cover)} alt=""/><b>{a.title}</b></a>
          <div>{a.category} · {a.date}</div><div>{check(a)}{state(a)}{actions(a)}</div>
        </article>)}
      </div>}
      <div className="pagination">
        <span>共 {results.length} 篇文章</span>
        <Pagination total={results.length} pageSize={size} current={current} showSizeChanger pageSizeOptions={[5, 10, 20, 50]}
          onChange={(p, n) => { setSize(n); setPage(p) }}/>
      </div>
    </section>
  </>
}
