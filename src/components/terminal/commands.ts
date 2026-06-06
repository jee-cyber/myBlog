import { skills } from '@/config/skills'
import { modules } from '@/config/modules'
import { profile } from '@/config/profile'

interface TerminalCommand {
  name: string
  description: string
  handler: (args: string[], write: (text: string) => void) => void
}

function writeLine(write: (text: string) => void, text: string): void {
  write(text + '\r\n')
}

const commands: TerminalCommand[] = [
  {
    name: 'help',
    description: '显示可用命令',
    handler: (_, write) => {
      writeLine(write, '可用命令:')
      commands.forEach((c) => writeLine(write, `  ${c.name.padEnd(10)} ${c.description}`))
    },
  },
  {
    name: 'skills',
    description: '列出技术栈',
    handler: (_, write) => {
      skills.forEach((s) => writeLine(write, `[${s.category}] ${s.label} — ${s.description}`))
    },
  },
  {
    name: 'blog',
    description: '博客模块信息',
    handler: (_, write) => {
      const m = modules.find((mod) => mod.id === 'blog')
      writeLine(write, `Blog 模块 — ${m?.status === 'coming-soon' ? 'LOCKED (Phase 2)' : 'ACTIVE'}`)
    },
  },
  {
    name: 'lab',
    description: '实验室信息',
    handler: (_, write) => {
      writeLine(write, 'Lab — AI Workflow 实验项目')
      writeLine(write, '链接 ai-workflow 仓库')
    },
  },
  {
    name: 'deploy',
    description: '部署架构',
    handler: (_, write) => {
      writeLine(write, '部署: GitHub Actions → GitHub Pages')
      writeLine(write, '架构: Vue 3 + Vite + Three.js (Jamstack)')
    },
  },
  {
    name: 'contact',
    description: '联系方式',
    handler: (_, write) => {
      writeLine(write, `GitHub: ${profile.github}`)
      if (profile.email) writeLine(write, `Email: ${profile.email}`)
    },
  },
  {
    name: 'clear',
    description: '清屏',
    handler: (_, write) => write('\x1b[2J\x1b[H'),
  },
]

const easterEggs: Record<string, string> = {
  'kubectl get pods': 'NAME                    READY   STATUS\r\nneural-forge-portal-0   1/1     Running',
  'docker ps': 'CONTAINER ID   IMAGE                  STATUS\r\nabc123         neural-forge:latest    Up 42 hours',
  'helm list': 'NAME            NAMESPACE  REVISION  STATUS\r\nneural-forge    default    1         deployed',
}

export function executeCommand(input: string, write: (text: string) => void): void {
  const trimmed = input.trim()
  if (!trimmed) return

  if (easterEggs[trimmed]) {
    writeLine(write, easterEggs[trimmed])
    return
  }

  const [cmd, ...args] = trimmed.split(/\s+/)
  const command = commands.find((c) => c.name === cmd)

  if (command) {
    command.handler(args, write)
  } else {
    writeLine(write, `command not found: ${cmd}`)
    writeLine(write, '输入 help 查看可用命令')
  }
}

export function getWelcomeText(): string {
  return [
    'Neural Forge Terminal v0.1.0',
    '输入 help 查看可用命令',
    '彩蛋: 试试 kubectl get pods',
    '',
  ].join('\r\n')
}
