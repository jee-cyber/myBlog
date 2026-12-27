import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { App, Button, ConfigProvider, Drawer, Dropdown, Result, Spin } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import {
  ArrowUpRight, ChevronDown, ChevronRight, CircleHelp, ExternalLink, FileText,
  FolderClosed, GalleryHorizontalEnd, Images, Menu, PanelLeft, Settings, UserRound, Waypoints,
} from 'lucide-react'
import { base, imageUrl, request, StoreContext, uploadImage, type Snapshot, type Store } from './store'
import Articles, { EditArticle } from './Articles'
import { PublishProvider, PublishIndicator } from './Publishing'
import { Categories, Featured, Media, Projects, SettingsPage } from './Management'
import '@fontsource/jersey-10/latin-400.css'
import './styles.css'

const pages = [
  { key: 'articles', label: '文章管理', icon: FileText, section: '内容管理', component: Articles },
  { key: 'categories', label: '分类管理', icon: FolderClosed, section: '内容管理', component: Categories },
  { key: 'projects', label: '项目管理', icon: Waypoints, section: '内容管理', component: Projects },
  { key: 'media', label: '媒体库', icon: Images, section: '内容管理', component: Media },
  { key: 'featured', label: '首页精选', icon: GalleryHorizontalEnd, section: '站点管理', component: Featured },
  { key: 'settings', label: '站点设置', icon: Settings, section: '站点管理', component: SettingsPage },
]

function Admin() {
  const { message, modal } = App.useApp()
  const [data, setData] = useState<Snapshot>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [collapsed, collapse] = useState(false)
  const [open, show] = useState(false)
  const [route, setRoute] = useState(location.hash)
  const dirty = useRef(false)
  const setDirty = useCallback((value: boolean) => { dirty.current = value }, [])
  const [section, action, id] = route.slice(1).split('/')
  const active = pages.find(p => p.key === section) ?? pages[0]
  const editing = active.key === 'articles' && (action === 'new' || action === 'edit')
  const title = editing ? (id ? '编辑文章' : '新建文章') : active.label

  useEffect(() => {
    request<Snapshot>().then(setData).catch(e => setError(e.message))
  }, [])
  useEffect(() => {
    document.title = title + ' | ' + (data?.profile.blog ?? '博客管理')
    function navigate() {
      if (dirty.current && !window.confirm('当前修改尚未保存，确定离开吗？')) {
        history.replaceState(null, '', route || '#articles')
        return
      }
      dirty.current = false
      show(false)
      setRoute(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [route, title, data?.profile.blog])

  if (error) return <Result status="warning" title="无法打开管理后台" subTitle={error}
    extra={<Button onClick={() => location.reload()}>重新连接</Button>}/>
  if (!data) return <Spin fullscreen/>
  const { profile } = data

  const update: Store['update'] = async (patch, success = '已保存') => {
    setSaving(true)
    try {
      const next = await request<Snapshot>({
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, ...patch }),
      })
      setData(next)
      message.success(success)
      return next
    } catch (e) {
      message.error((e as Error).message, 6)
      throw e
    } finally { setSaving(false) }
  }
  async function upload(file: File) {
    try {
      const cover = await uploadImage(file)
      setData(prev => !prev || prev.covers.includes(cover) ? prev : { ...prev, covers: [cover, ...prev.covers] })
      message.success('已添加到媒体库')
      return cover
    } catch (e) {
      message.error((e as Error).message)
      throw e
    }
  }
  async function deleteCover(name: string) {
    try {
      const { covers } = await request<{covers:string[]}>({ method: 'DELETE' }, '/cover/' + name)
      setData(prev => prev && { ...prev, covers })
      message.success('已删除图片')
    } catch (e) { message.error((e as Error).message) }
  }
  function help() {
    modal.info({
      title: '本地管理与发布', okText: '知道了', width: 500,
      content: <>
        <p>保存修改会写入本地项目。点击「访问博客」可预览公开内容。</p>
        <p>整站发布包含所有已保存的公开文章、项目、设置和图片，不含草稿正文。请留意上传的图片和 Markdown 原文中的隐私信息。</p>
        <p>点击「发布到 GitHub」，会自动构建博客并推送到 jee-cyber/myBlog 的 main 分支。文章管理页可查看部署、线上核对和自动重试结果。</p>
      </>,
    })
  }
  const sidebar = <div className="side-inner">
    <a className="brand" href="#articles" title={profile.blog}>
      <img src={base + 'favicon.svg'} alt=""/><span>{profile.blog}</span>
    </a>
    <nav aria-label="后台导航">
      {pages.map(({ key, label, icon: Icon, section }, i) => <div key={key}>
        {pages[i - 1]?.section !== section && <h2>{section}</h2>}
        <a href={'#' + key} aria-label={label} title={label} onClick={() => show(false)}
          aria-current={key === active.key ? 'page' : undefined}><Icon size={18}/><span>{label}</span></a>
      </div>)}
    </nav>
    <div className="workstation" style={{ backgroundImage: 'url(' + imageUrl('night') + ')' }}/>
  </div>
  return <StoreContext.Provider value={{ data, update, saving, upload, deleteCover, setDirty }}>
    <PublishProvider>
    <div className={'admin' + (collapsed ? ' collapsed' : '')}>
      <aside className="sidebar">{sidebar}</aside>
      <Drawer open={open} onClose={() => show(false)} placement="left" closable={false} size={228}
        styles={{ body: { padding: 0 } }}>{sidebar}</Drawer>
      <div className="workspace">
        <header className="topbar">
          <Button type="text" icon={<PanelLeft size={18}/>} aria-label="切换侧栏" className="collapse" onClick={() => collapse(!collapsed)}/>
          <Button type="text" icon={<Menu size={20}/>} aria-label="打开导航" className="menu" onClick={() => show(true)}/>
          <div className="crumbs">{active.section}<ChevronRight size={14}/><span>{title}</span></div>
          <div className="top-actions">
            {(editing || active.key !== 'articles') && <PublishIndicator/>}
            <a href={base} target="_blank" rel="noreferrer">访问博客<ArrowUpRight size={16}/></a>
            <Button type="text" aria-label="使用帮助" title="使用帮助" icon={<CircleHelp size={18}/>} onClick={help}/>
            <Dropdown trigger={['click']} menu={{ items: [
              { key: 'profile', label: <a href="#settings">个人资料</a>, icon: <UserRound size={16}/> },
              { key: 'repo', label: <a href={profile.source} target="_blank" rel="noreferrer">项目仓库</a>, icon: <ExternalLink size={15}/> },
              { key: 'help', label: '本地管理与发布', icon: <CircleHelp size={16}/>, onClick: help },
            ] }}>
              <button className="account"><img src={imageUrl('agent')} alt=""/><span>{profile.name}</span><ChevronDown size={14}/></button>
            </Dropdown>
          </div>
        </header>
        <main>
          {editing ? <EditArticle key={route} id={id}/> : <active.component/>}
        </main>
      </div>
    </div>
    </PublishProvider>
  </StoreContext.Provider>
}

createRoot(document.getElementById('root')!).render(
  <ConfigProvider locale={zhCN} button={{ autoInsertSpace: false }} theme={{
    token: {
      colorPrimary: '#316af4', colorText: '#17243d', colorTextSecondary: '#63718b', colorBorder: '#dce2ed',
      controlHeight: 36, borderRadius: 8, fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
    },
  }}>
    <App><Admin/></App>
  </ConfigProvider>,
)
