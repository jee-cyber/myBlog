import { useEffect, useState } from 'react'
import { App, Button, Empty, Form, Image, Input, Modal, Select, Space } from 'antd'
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Save, Trash2 } from 'lucide-react'
import type { Article, Profile, Project } from '../src/content/types'
import { base, categoryClass, imageUrl, useStore } from './store'
import CoverPicker, { UploadButton } from './CoverPicker'

const required = { required: true, whitespace: true, message: '请填写此项' }

export function Categories() {
  const { data, saving, update } = useStore()
  const { modal, message } = App.useApp()
  const [original, edit] = useState<string>()
  const [name, setName] = useState('')
  const { categories, articles, drafts } = data
  function open(category = '') {
    edit(category)
    setName(category)
  }
  async function save() {
    const value = name.trim()
    if (!value || value === '全部' || value === '已收藏') return message.warning('请填写有效的分类名称，不能使用「全部」或「已收藏」。')
    if (value !== original && categories.includes(value)) return message.warning('分类已存在')
    const rename = (a: Article) => a.category === original ? { ...a, category: value } : a
    await update({
      categories: original ? categories.map(c => c === original ? value : c) : [...categories, value],
      articles: articles.map(rename), drafts: drafts.map(rename),
    })
    edit(undefined)
  }
  return <>
    <div className="page-heading">
      <h1>分类管理</h1>
      <Button type="primary" icon={<Plus size={17}/>} onClick={() => open()}>新建分类</Button>
    </div>
    <section className="panel">
      <div className="panel-intro">重命名会同步更新对应的文章和草稿。仅可删除未使用的分类。</div>
      {!categories.length && <Empty description="暂无分类"/>}
      {categories.map(name => {
        const count = articles.filter(a => a.category === name).length
        const pending = drafts.filter(a => a.category === name).length
        return <div className="manage-row" key={name}>
          <div className="item-info"><span className={categoryClass(categories, name)}>{name}</span></div>
          <span>{count} 篇已发布 · {pending} 篇草稿</span>
          <div className="row-actions">
            <Button type="text" icon={<Pencil size={16}/>} aria-label={'重命名 ' + name} onClick={() => open(name)}/>
            <Button type="text" danger icon={<Trash2 size={16}/>} aria-label={'删除 ' + name} disabled={!!(count + pending)}
              onClick={() => modal.confirm({
                title: '删除分类「' + name + '」？', okText: '删除', okButtonProps: { danger: true },
                onOk: () => update({ categories: categories.filter(c => c !== name) }),
              })}/>
          </div>
        </div>
      })}
    </section>
    <Modal open={original !== undefined} title={original ? '重命名分类' : '新建分类'}
      onCancel={() => edit(undefined)} onOk={() => void save().catch(() => {})} confirmLoading={saving} okText="保存">
      <Input value={name} placeholder="分类名称" onChange={e => setName(e.target.value)} onPressEnter={() => void save().catch(() => {})}/>
    </Modal>
  </>
}

const newProject: Project = { id: '', name: '', article: '', stack: '', intro: '', detail: '', cover: '' }

export function Projects() {
  const { data, saving, update, upload } = useStore()
  const { modal, message } = App.useApp()
  const { projects, articles, covers } = data
  const [active, edit] = useState<Project>()
  async function save(next: Project) {
    if (!active?.id && projects.some(p => p.id === next.id)) return message.warning('项目标识已存在')
    await update({ projects: active?.id ? projects.map(p => p === active ? next : p) : [next, ...projects] })
    edit(undefined)
  }
  return <>
    <div className="page-heading">
      <h1>项目管理</h1>
      <Button type="primary" icon={<Plus size={17}/>} onClick={() => edit({ ...newProject, cover: covers[0] })}>新建项目</Button>
    </div>
    <section className="panel">
      {!projects.length && <Empty description="暂无项目"/>}
      {projects.map(p => <div className="manage-row" key={p.id}>
        <img src={imageUrl(p.cover)} alt=""/>
        <div className="item-info">
          <b>{p.name}</b>
          <small>{p.stack}</small>
        </div>
        <div className="row-actions">
          <Button type="text" href={base + 'projects/#' + p.id} target="_blank" rel="noreferrer" aria-label={'查看 ' + p.name} icon={<ExternalLink size={16}/>}/>
          <Button type="text" icon={<Pencil size={16}/>} aria-label={'编辑 ' + p.name} onClick={() => edit(p)}/>
          <Button type="text" danger icon={<Trash2 size={16}/>} aria-label={'删除 ' + p.name} onClick={() => modal.confirm({
            title: '删除项目「' + p.name + '」？', content: '关联文章将保留。', okText: '删除', okButtonProps: { danger: true },
            onOk: () => update({ projects: projects.filter(item => item !== p) }),
          })}/>
        </div>
      </div>)}
    </section>
    <Modal open={!!active} destroyOnHidden title={active?.id ? '编辑项目' : '新建项目'} width={650}
      onCancel={() => edit(undefined)} okText="保存" confirmLoading={saving} okButtonProps={{ htmlType: "submit", form: "project-form" }}>
      <Form<Project> key={active?.id} id="project-form" layout="vertical" initialValues={active} onFinish={p => void save(p).catch(() => {})}>
        <div className="fields">
          <Form.Item name="name" label="项目名称" rules={[required]}><Input/></Form.Item>
          <Form.Item name="id" label="项目标识" rules={[required, { pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: '请使用小写字母、数字和中间的连字符' }]}>
            <Input maxLength={100} disabled={!!active?.id} placeholder="my-project"/>
          </Form.Item>
          <div className="project-cover">
            <Form.Item noStyle shouldUpdate>
              {form => <CoverPicker value={form.getFieldValue('cover')} onChange={value => form.setFieldValue('cover', value)} covers={covers} upload={upload}/>}
            </Form.Item>
            <Form.Item hidden name="cover"><Input/></Form.Item>
          </div>
          <div className="project-details">
            <Form.Item name="stack" label="技术栈" rules={[required]}><Input placeholder="React · TypeScript"/></Form.Item>
            <Form.Item name="article" label="关联文章">
              <Select options={[{ value: '', label: '不关联' }, ...articles.map(a => ({ label: a.title, value: a.slug }))]}/>
            </Form.Item>
          </div>
        </div>
        <Form.Item name="intro" label="简介" rules={[required]}><Input.TextArea rows={2}/></Form.Item>
        <Form.Item name="detail" label="详细说明" rules={[required]}><Input.TextArea rows={3}/></Form.Item>
      </Form>
    </Modal>
  </>
}

export function Featured() {
  const { data, update, saving } = useStore()
  function list<T extends Article | Project>(items: T[], limit: number, save: (next: T[]) => Promise<unknown>) {
    function move(index: number, delta: number) {
      const next = [...items]
      next.splice(index + delta, 0, ...next.splice(index, 1))
      void save(next).catch(() => {})
    }
    return <section className="panel">
      {!items.length && <Empty description="暂无内容"/>}
      {items.map((item, i) => {
        const title = 'slug' in item ? item.title : item.name
        return <div className="manage-row" key={'slug' in item ? item.slug : item.id}>
          <strong className={i < limit ? 'rank' : ''}>{i + 1}</strong>
          <img src={imageUrl(item.cover)} alt=""/>
          <div className="item-info"><b>{title}</b></div>
          <div className="row-actions">
            <Button type="text" aria-label={'上移 ' + title} disabled={saving || !i} icon={<ArrowUp size={16}/>} onClick={() => move(i, -1)}/>
            <Button type="text" aria-label={'下移 ' + title} disabled={saving || i === items.length - 1} icon={<ArrowDown size={16}/>} onClick={() => move(i, 1)}/>
          </div>
        </div>
      })}
    </section>
  }
  return <>
    <div className="page-heading"><h1>首页精选</h1><Button href={base} target="_blank" icon={<ExternalLink size={16}/>}>预览首页</Button></div>
    <p>调整后立即保存，同步更新文章列表、RSS 和项目页的顺序。蓝色序号代表首页精选。</p>
    <div className="featured">
      <div><h2>文章 · 前 3 篇</h2>{list(data.articles, 3, articles => update({ articles }))}</div>
      <div><h2>项目 · 前 4 个</h2>{list(data.projects, 4, projects => update({ projects }))}</div>
    </div>
  </>
}

export function Media() {
  const { data, upload, deleteCover } = useStore()
  const { modal } = App.useApp()
  return <>
    <div className="page-heading"><h1>媒体库</h1><UploadButton upload={upload} primary/></div>
    <p>图片上传后会写入公开资源目录。支持 12 MB 以内的 JPG、PNG 和 WebP，封面推荐 16:9。</p>
    <div className="tile-grid media">
      {data.covers.map(name => {
        const used = [...data.articles, ...data.projects, ...data.drafts].filter(a =>
          a.cover === name || ('markdown' in a && a.markdown?.includes(name.startsWith('cover-') ? name : name + '.webp'))).length
        const builtIn = !/^cover-[a-f0-9]{24}$/.test(name)
        return <section className="tile" key={name}>
          <Image src={imageUrl(name)} alt={name} width="100%"/>
          <div>
            <span title={name + '.webp'}>{builtIn ? name : name.slice(0, 12)} · {used ? used + ' 处引用' : builtIn ? '内置图片' : '未使用'}</span>
            {!used && !builtIn && <Button type="text" danger icon={<Trash2 size={16}/>} aria-label={'删除 ' + name}
              onClick={() => modal.confirm({ title: '从媒体库删除图片？', content: '图片文件将被永久删除。', okText: '删除',
                okButtonProps: { danger: true }, onOk: () => deleteCover(name) })}/>}
          </div>
        </section>
      })}
    </div>
  </>
}

export function SettingsPage() {
  const { data, update, saving, setDirty } = useStore()
  const [changed, change] = useState(false)
  useEffect(() => {
    if (!changed) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changed])
  const fields = { blog: '博客名称', name: '作者名称', title: '个人头衔', region: '所在地区', experience: '开发经验', site: '部署地址（仅供查看）', github: 'GitHub 主页', source: '源码仓库' } as const
  return <>
    <div className="page-heading"><h1>站点设置</h1></div>
    <Form<Profile> className="panel settings" initialValues={data.profile} layout="vertical"
      onValuesChange={() => { setDirty(true); change(true) }}
      onFinish={profile => {
        void update({ profile }).then(() => { setDirty(false); change(false) }).catch(() => {})
      }}>
      <div className="fields">
        {Object.entries(fields).map(([key, label]) => <Form.Item key={key} name={key} label={label}
          rules={[required, ...['github', 'source'].includes(key) ? [{ pattern: /^https:\/\//, message: '请填写 HTTPS 链接' }] : []]}>
          <Input disabled={key === 'site'}/>
        </Form.Item>)}
      </div>
      <Form.Item name="description" label="站点描述" rules={[required]}><Input.TextArea rows={3}/></Form.Item>
      <Space><Button type="primary" icon={<Save size={16}/>} loading={saving} htmlType="submit" disabled={!changed}>保存设置</Button></Space>
    </Form>
  </>
}
