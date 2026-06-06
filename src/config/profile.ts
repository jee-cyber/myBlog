import type { Profile, StatusMetric, NavItem } from '@/types/portal'

export const profile: Profile = {
  name: 'Neural Forge',
  title: 'AI 全栈开发者',
  slogan: 'Build · Observe · Deploy',
  subtitle: '个人神经中枢 · 全栈工作站',
  github: 'https://github.com/jee-cyber/myBlog',
  email: 'contact@example.com',
  region: 'CN',
  experience: '5Y+',
  stackCount: 12,
}

export const statusMetrics: StatusMetric[] = [
  { id: 'status', label: 'SYSTEM', value: 'ONLINE', type: 'pulse' },
  { id: 'stack', label: 'STACK', value: profile.stackCount, type: 'count' },
  { id: 'exp', label: 'EXPERIENCE', value: profile.experience, type: 'text' },
  { id: 'region', label: 'REGION', value: profile.region, type: 'text' },
]

export const navItems: NavItem[] = [
  { id: 'hero', label: '驾驶舱', href: '#hero' },
  { id: 'status', label: '状态', href: '#status' },
  { id: 'modules', label: '模块', href: '#modules' },
  { id: 'capabilities', label: '能力', href: '#capabilities' },
  { id: 'terminal', label: '终端', href: '#terminal' },
]
