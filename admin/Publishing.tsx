import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, Popover } from 'antd'
import { Check, CircleAlert, CircleCheck, ExternalLink, Github, LoaderCircle, RefreshCw } from 'lucide-react'
import type { PublishStatus } from '../scripts/publish-status'
import { request, useStore } from './store'
import './publishing.css'

const site = 'https://jee-cyber.github.io/myBlog/'
const repo = 'https://github.com/jee-cyber/myBlog'
const stages = { idle: '待发布', prepare: '准备', build: '构建', push: '推送', deploy: '部署', verify: '线上核对', retry: '自动重试', done: '完成' }
const sequence = ['prepare', 'build', 'push', 'deploy', 'verify'] as const

function usePublishTask() {
  const [status, setStatus] = useState<PublishStatus>()
  const [reading, setReading] = useState(false)
  const [sending, setSending] = useState(false)
  const [readError, setReadError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const generation = useRef(0)
  const locked = useRef(false)

  const refresh = useCallback(async () => {
    if (locked.current) return
    const id = ++generation.current
    setReading(true)
    try {
      const next = await request<PublishStatus>({ signal: AbortSignal.timeout(15000) }, '/publish')
      if (id !== generation.current) return
      setReadError('')
      setStatus(next)
      if (next.state === 'running') setSubmitError('')
    } catch (error) {
      if (id === generation.current) setReadError((error as Error).message)
    } finally {
      if (id === generation.current) setReading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    return () => { generation.current++ }
  }, [refresh])

  const running = status?.state === 'running'
  useEffect(() => {
    if (!running || sending || reading) return
    const timer = window.setTimeout(refresh, 2000)
    return () => window.clearTimeout(timer)
  }, [running, sending, reading, refresh])

  const disabled = sending || running || !status || !!readError
  async function publish(revision: string) {
    if (disabled || locked.current) return
    locked.current = true
    ++generation.current
    setReading(false)
    setSubmitError('')
    setSending(true)
    try {
      const next = await request<PublishStatus>({
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision }), signal: AbortSignal.timeout(30000),
      }, '/publish')
      setReadError('')
      setStatus(next)
    } catch (error) {
      // An interrupted POST may already have started a job. Only query the server.
      setSubmitError((error as Error).message)
      locked.current = false
      await refresh()
    } finally {
      locked.current = false
      setSending(false)
    }
  }

  const error = readError ? '无法读取发布进度。' + readError : submitError
  const failed = !!error || status?.state === 'failed'
  const title = sending ? '正在提交发布任务' : readError ? '发布状态待核对' : submitError ? '提交结果待核对'
    : !status ? '读取发布状态' : running ? '发布中 · ' + stages[status.stage]
    : failed ? '发布失败 · ' + stages[status.stage] : status.state === 'success' ? '上次发布成功' : '尚未发布'
  return { status, disabled, title, error, failed, running, sending, reading, readError, publish, refresh }
}

const Context = createContext<ReturnType<typeof usePublishTask> | null>(null)
export function PublishProvider({ children }: { children: ReactNode }) {
  const task = usePublishTask()
  return <Context.Provider value={task}>{children}</Context.Provider>
}
export function usePublish() {
  return useContext(Context)!
}

export function PublishButton({ onClick, disabled, retry }: { onClick: () => void; disabled?: boolean; retry?: boolean }) {
  const task = usePublish()
  const label = task.sending || task.running ? '发布中' : retry ? '重试发布到 GitHub' : '发布到 GitHub'
  return <Button type="primary" icon={<Github size={16}/>} loading={task.sending || task.running}
    aria-label={label} disabled={disabled || task.disabled} onClick={onClick}>{label}</Button>
}

function StatusLabel() {
  const { title, failed, sending, running, status } = usePublish()
  const Icon = failed ? CircleAlert : (running || sending) ? LoaderCircle : status?.state === 'success' ? CircleCheck : Github
  return <span className={'publish-label ' + (failed ? 'failed' : sending ? 'running' : status?.state ?? '')}>
    <Icon size={16} aria-hidden/>{title}
  </span>
}

function StatusDetails() {
  const { status, error, sending, readError, refresh, reading } = usePublish()
  if (sending) return <p>正在向本机后台提交，请稍候。</p>
  if (error) return <div role="alert" className="publish-error">
    <span>{error}</span>
    {readError && <Button size="small" loading={reading} onClick={refresh}>重新连接</Button>}
  </div>
  if (!status || status.state === 'idle') return null
  const current = sequence.findIndex(key => key === status.stage)
  const active = status.state === 'running'
  const sha = status.sha && /^[0-9a-f]{7,40}$/i.test(status.sha) ? status.sha : ''
  const run = status.runUrl && /^https:\/\/github\.com\/jee-cyber\/myBlog\/actions\/runs\/\d+\/?$/.test(status.runUrl)
    ? status.runUrl : ''
  const time = status.finishedAt || status.startedAt
  return <>
    {active && <ol className="publish-steps" aria-label="发布进度">
      {sequence.map((key, i) => <li key={key} className={i < current ? 'past' : i === current ? 'current' : ''}
        aria-current={i === current ? 'step' : undefined}>
        {i < current && <Check size={13}/>}{stages[key]}
      </li>)}
    </ol>}
    <div className="publish-line">
      <span className={status.state === 'failed' ? 'publish-error' : ''}>{status.message}</span>
      {status.attempt > 1 && <span>第 {status.attempt} 次尝试</span>}
      {status.total !== undefined && status.total > 0 && <span>已核对 {status.checked ?? 0} / {status.total}</span>}
      {time && <time dateTime={time}>{new Date(time).toLocaleString('zh-CN', {hour12:false})}</time>}
      {sha && <a href={repo + '/commit/' + sha} target="_blank" rel="noreferrer">提交 {sha.slice(0,7)}</a>}
      {run && <a href={run} target="_blank" rel="noreferrer">部署日志<ExternalLink size={13}/></a>}
    </div>
    {!!status.differences?.length && <details className="publish-differences">
      <summary>线上差异（{status.differences.length} 项）</summary>
      <ul>{status.differences.map((item, i) => <li key={i}>{item}</li>)}</ul>
    </details>}
  </>
}

// The global indicator is read-only so unsaved editor changes can never be bypassed.
export function PublishIndicator() {
  const { status, sending, error } = usePublish()
  if (!sending && !error && (!status || status.state === 'idle')) return null
  return <Popover trigger="click" placement="bottomRight" content={<div className="publish-popover">
    <StatusLabel/><StatusDetails/><a href={site} target="_blank" rel="noreferrer">查看线上博客</a>
  </div>}>
    <Button type="text" className="publish-indicator" aria-label="查看发布进度"><StatusLabel/></Button>
  </Popover>
}

export function PublishPanel() {
  const { data, saving } = useStore()
  const { status, reading, sending, running, failed, refresh, publish } = usePublish()
  const changed = !sending && status?.revision && status.revision !== data.revision
  return <section className="panel publish-panel" aria-label="GitHub 发布">
    <div className="publish-main">
      <div className="publish-summary">
        <div className="publish-line">
          <strong><Github size={18}/>GitHub Pages</strong>
          <span className="publish-target">jee-cyber/myBlog · main</span>
          <a href={site} target="_blank" rel="noreferrer">查看线上博客<ExternalLink size={14}/></a>
        </div>
        <p>发布全部已保存的公开内容和图片，不含草稿正文。{running ? '可离开此页，请保持本机服务运行。' : ''}</p>
      </div>
      <PublishButton disabled={saving} onClick={() => void publish(data.revision)} retry={failed && !changed}/>
    </div>
    <div className="publish-status">
      <div className="publish-line">
        <span role="status"><StatusLabel/></span>
        {changed && <span>本地已再次保存，当前状态对应之前的版本。</span>}
        <Button size="small" type="text" icon={<RefreshCw size={14}/>} title="刷新发布状态"
          aria-label="刷新发布状态" disabled={sending || reading} onClick={refresh}/>
      </div>
      <StatusDetails/>
    </div>
  </section>
}
