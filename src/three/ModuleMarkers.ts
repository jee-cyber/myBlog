import * as THREE from 'three'
import type { ModuleCard } from '@/types/portal'

export class ModuleMarkers {
  readonly group = new THREE.Group()
  private markers: THREE.Mesh[] = []
  private highlightedId: string | null = null

  constructor(modules: ModuleCard[]) {
    modules.forEach((mod) => {
      if (!mod.marker3D) return
      const angle = (mod.marker3D.orbitAngle * Math.PI) / 180
      const radius = 8
      const geometry = new THREE.OctahedronGeometry(0.15, 0)
      const material = new THREE.MeshStandardMaterial({
        color: 0x111827,
        emissive: new THREE.Color(mod.accentColor),
        emissiveIntensity: 0.5,
        metalness: 0.9,
        roughness: 0.2,
      })
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.set(
        Math.cos(angle) * radius,
        mod.marker3D.height,
        Math.sin(angle) * radius,
      )
      mesh.userData = { moduleId: mod.id }
      this.markers.push(mesh)
      this.group.add(mesh)
    })
  }

  highlight(id: string | null): void {
    this.highlightedId = id
    this.markers.forEach((mesh) => {
      const isActive = mesh.userData.moduleId === id
      const mat = mesh.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = isActive ? 1.5 : 0.5
      mesh.scale.setScalar(isActive ? 1.8 : 1)
    })
  }

  update(time: number): void {
    this.markers.forEach((mesh, i) => {
      const isHighlighted = mesh.userData.moduleId === this.highlightedId
      mesh.rotation.y = time * (isHighlighted ? 1.2 : 0.5) + i
      mesh.position.y += Math.sin(time * 2 + i) * (isHighlighted ? 0.004 : 0.002)
    })
  }
}
