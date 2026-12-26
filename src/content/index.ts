import agent from './agent'
import vite from './vite'
import tracking from './tracking'
import camera from './camera'
import ledger from './ledger'
import pdf from './pdf'
import type { Chapter } from './types'

interface Article {
  slug: string
  title: string
  category: string
  keywords: string
  summary: string
  chapters: Chapter[]
  date: string
}

export const articles: Article[] = [
  {
    slug: 'agent', title: 'Agent 断线后，哪些任务能重试？', category: 'AI Agent',
    keywords: 'IM Agent Bridge Node.js Worker SQLite 消息 队列 幂等',
    summary: '从一条重复发送的回执说起，拆解消息队列里的租约、重试和人工核对。',
    chapters: agent, date: '2026-12-26',
  },
  {
    slug: 'vite', title: '小程序分包后，主包为什么还超限？', category: '前端工程',
    keywords: 'Vue Vite Rollup Python 前端 构建 微信',
    summary: '跟着一段共享代码走完构建流程，用 Vite 插件和产物检查找回主包空间。',
    chapters: vite, date: '2026-12-26',
  },
  {
    slug: 'tracking', title: '两个调度器盯上了同一票快递', category: '后端架构',
    keywords: 'Java Spring Boot 并发 物流 供应链 分布式 租约',
    summary: '轨迹查询的旧请求最后才返回。如何避免一票已签收的快递重新排队？',
    chapters: tracking, date: '2026-12-26',
  },
  {
    slug: 'camera', title: 'Three.js 相机如何在竖屏上对焦？', category: '创意编程',
    keywords: 'Three.js 摄影 游戏 WebGL Canvas 取景 厦门',
    summary: '用一套归一化坐标，让 WebGL 和 Canvas 在不同尺寸的屏幕上看见同一片海。',
    chapters: camera, date: '2026-12-26',
  },
  {
    slug: 'pdf', title: 'AI 读完 PDF，谁能改表单？', category: '前端工程',
    keywords: 'Vue PDFBox 多模态 识别 人机协作 表单',
    summary: '多页单据识别期间，用户填了又删的内容，到底能不能自动补回？',
    chapters: pdf, date: '2026-12-26',
  },
  {
    slug: 'ledger', title: '用 LangGraph 给 AI 记账加一道确认', category: 'AI Agent',
    keywords: 'FastAPI LangGraph SQLite Python 工作流 并发 事务',
    summary: '从一张账单到一笔落库记录，拆开模型提议、人工确认和事务提交。',
    chapters: ledger, date: '2026-12-26',
  },
]

export const articlePath = (slug: string) => `/articles/${slug}/`
export const artwork = (name: string) => `${import.meta.env.BASE_URL}art/${name}.webp`
export function minutes(article: Article) {
  const length = article.chapters.reduce((sum, c) => sum + c.paragraphs.join('').length + (c.code?.text.length ?? 0), 0)
  return Math.ceil(length / 320)
}

export const projects = [
  {
    id: 'bridge', name: 'IM Agent Bridge', stack: 'Node.js · SQLite · Worker',
    intro: '把聊天里的开发请求交给本地编程助手。同一工单排队处理，断线时补回消息，可能已执行的指令留给人核对。',
    detail: '接收消息、执行代码和发回结果各自领取任务。将执行权和消息的可见性分开，补查到的历史指令就能供人查看，也不会在重连时突然运行。',
    article: 'agent',
  },
  {
    id: 'ledger', name: 'AI 记账工作台', stack: 'LangGraph · FastAPI · Vue',
    intro: '从截图提取账单，允许人工修正金额。写入前暂停工作流，让用户确认即将记入的那一笔。',
    detail: '工作流检查点负责恢复对话，账本事务负责确认写入。拆开两者的生命周期，既能接着上次的草稿继续，也能给重复确认返回同一份回执。',
    article: 'ledger',
  },
  {
    id: 'camera', name: '漫游厦门 · 海风相机', stack: 'Three.js · Blender · GLSL',
    intro: '沿着六个机位看海。用拖动和变焦寻找拍摄目标，桌面与手机共用同一套取景规则。',
    detail: '先在原图上计算镜头窗口，再交给 WebGL 投影或 Canvas 裁剪。对焦距离按屏幕上的实际尺寸计算，换一块高分屏也不影响判定。',
    article: 'camera',
  },
  {
    id: 'tracking', name: '物流轨迹调度', stack: 'Java · Spring Boot · MySQL',
    intro: '让多家承运商共享一套采集流程。单票申请租约，按失败次数推迟重试，换号时跳过过期任务。',
    detail: '调用外部接口前释放数据库锁。写回时重新校验租户、单号和领取标识，防止迟到的异常覆盖新一轮调度结果。',
    article: 'tracking',
  },
  {
    id: 'pdf', name: '多模态单据识别', stack: 'PDFBox · Java · Vue',
    intro: '逐页提取单据，保留原文和来源页。前端把候选值和人工草稿分开，尊重用户主动清空的操作。',
    detail: '输出截断时将字段分组，每组保留完整的页面上下文，共用原截止时间。服务端校验候选结果，界面把来源和差异交给人判断。',
    article: 'pdf',
  },
  {
    id: 'tools', name: '小程序构建检查', stack: 'Vite · Rollup · Python',
    intro: '追踪分包页面引用的共享模块，检查构建后的引用方向、缺失文件和实际包体积。',
    detail: 'Vite 插件只处理归属明确的共享块，Python 独立扫描产物。分开验证模块本身来自哪里、哪些入口最终会加载它。',
    article: 'vite',
  },
]
