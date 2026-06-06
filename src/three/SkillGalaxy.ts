import * as THREE from 'three'
import type { SkillNode } from '@/types/portal'

interface NodeEntry {
  mesh: THREE.Mesh
  skill: SkillNode
  baseAngle: number
  orbitRadius: number
  orbitSpeed: number
}

export class SkillGalaxy {
  readonly group = new THREE.Group()
  private readonly nodes: NodeEntry[] = []
  private readonly lines: THREE.Line[] = []
  private hoveredId: string | null = null

  constructor(skills: SkillNode[]) {
    const orbitSkills = skills.filter((s) => s.orbit !== 'core')

    orbitSkills.forEach((skill) => {
      const radius = skill.orbit === 'inner' ? 4 : 6
      const geometry = new THREE.SphereGeometry(0.25, 16, 16)
      const material = new THREE.MeshStandardMaterial({
        color: 0x111827,
        emissive: new THREE.Color(skill.emissiveColor),
        emissiveIntensity: 0.6,
        metalness: 0.8,
        roughness: 0.3,
      })
      const mesh = new THREE.Mesh(geometry, material)
      mesh.userData = { skillId: skill.id }

      this.nodes.push({
        mesh,
        skill,
        baseAngle: (skill.orbitAngle * Math.PI) / 180,
        orbitRadius: radius,
        orbitSpeed: skill.orbit === 'inner' ? 0.15 : 0.1,
      })
      this.group.add(mesh)
    })

    this.buildConnections(skills)
  }

  private buildConnections(skills: SkillNode[]): void {
    const skillMap = new Map(skills.map((s) => [s.id, s]))
    const added = new Set<string>()

    skills.forEach((skill) => {
      skill.connections.forEach((targetId) => {
        const key = [skill.id, targetId].sort().join('-')
        if (added.has(key)) return
        added.add(key)

        const target = skillMap.get(targetId)
        if (!target || target.orbit === 'core') return

        const points = [
          new THREE.Vector3(0, 1.5, 0),
          new THREE.Vector3(0, 1.5, 0),
        ]
        const geometry = new THREE.BufferGeometry().setFromPoints(points)
        const material = new THREE.LineBasicMaterial({
          color: 0x00f0ff,
          transparent: true,
          opacity: 0.15,
        })
        const line = new THREE.Line(geometry, material)
        line.userData = { from: skill.id, to: targetId }
        this.lines.push(line)
        this.group.add(line)
      })
    })
  }

  update(time: number): void {
    this.nodes.forEach(({ mesh, baseAngle, orbitRadius, orbitSpeed, skill }) => {
      const angle = baseAngle + time * orbitSpeed
      mesh.position.x = Math.cos(angle) * orbitRadius
      mesh.position.z = Math.sin(angle) * orbitRadius
      mesh.position.y = 1.5 + Math.sin(time * 2 + baseAngle) * 0.15

      const isHovered = this.hoveredId === skill.id
      const mat = mesh.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = isHovered ? 1.5 : 0.6
      mesh.scale.setScalar(isHovered ? 1.4 : 1)
    })

    this.updateLines()
  }

  private updateLines(): void {
    const posMap = new Map<string, THREE.Vector3>()
    posMap.set('ai', new THREE.Vector3(0, 1.5, 0))
    this.nodes.forEach(({ mesh, skill }) => posMap.set(skill.id, mesh.position.clone()))

    this.lines.forEach((line) => {
      const { from, to } = line.userData
      const start = posMap.get(from) ?? new THREE.Vector3(0, 1.5, 0)
      const end = posMap.get(to)
      if (!end) return
      const positions = line.geometry.attributes.position.array as Float32Array
      positions[0] = start.x
      positions[1] = start.y
      positions[2] = start.z
      positions[3] = end.x
      positions[4] = end.y
      positions[5] = end.z
      line.geometry.attributes.position.needsUpdate = true
    })
  }

  setHovered(id: string | null): void {
    this.hoveredId = id
  }

  setAccentColor(color: string): void {
    this.lines.forEach((line) => {
      ;(line.material as THREE.LineBasicMaterial).color.set(color)
    })
  }

  getNodeMeshes(): THREE.Mesh[] {
    return this.nodes.map((n) => n.mesh)
  }

  getSkillByMesh(mesh: THREE.Object3D): SkillNode | null {
    const entry = this.nodes.find((n) => n.mesh === mesh)
    return entry?.skill ?? null
  }
}
