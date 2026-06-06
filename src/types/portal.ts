export type SkillCategory =
  | 'backend'
  | 'frontend'
  | 'infra'
  | 'observability'
  | 'database'
  | 'core'

export type SkillOrbit = 'inner' | 'outer' | 'core'

export interface SkillNode {
  id: string
  label: string
  category: SkillCategory
  description: string
  tags: string[]
  orbit: SkillOrbit
  orbitAngle: number
  connections: string[]
  emissiveColor: string
}

export interface ModuleCard {
  id: string
  title: string
  description: string
  icon: string
  accentColor: string
  route?: string
  externalUrl?: string
  status: 'active' | 'coming-soon' | 'mock'
  phase: number
  marker3D?: { orbitAngle: number; height: number }
}

export interface Profile {
  name: string
  title: string
  slogan: string
  subtitle: string
  github: string
  email?: string
  region: string
  experience: string
  stackCount: number
}

export interface RadarDimension {
  id: string
  label: string
  value: number
  skills: string[]
}

export interface NavItem {
  id: string
  label: string
  href: string
}

export interface StatusMetric {
  id: string
  label: string
  value: string | number
  type: 'pulse' | 'count' | 'text'
}

export interface SceneConfig {
  accentColor: string
  enableBloom: boolean
  enableAnimation: boolean
}

export interface CameraWaypoint {
  pos: [number, number, number]
  lookAt: [number, number, number]
}
