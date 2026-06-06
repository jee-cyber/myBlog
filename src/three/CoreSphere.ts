import * as THREE from 'three'

export class CoreSphere {
  readonly mesh: THREE.Mesh
  private readonly baseScale = 1
  private time = 0

  constructor(accentColor = '#00f0ff') {
    const geometry = new THREE.IcosahedronGeometry(0.8, 2)
    const material = new THREE.MeshStandardMaterial({
      color: 0x111827,
      emissive: new THREE.Color(accentColor),
      emissiveIntensity: 0.8,
      metalness: 0.9,
      roughness: 0.2,
      wireframe: false,
    })
    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.position.y = 1.5

    const wireGeo = new THREE.IcosahedronGeometry(0.85, 1)
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentColor),
      wireframe: true,
      transparent: true,
      opacity: 0.3,
    })
    const wireMesh = new THREE.Mesh(wireGeo, wireMat)
    this.mesh.add(wireMesh)
  }

  setAccentColor(color: string): void {
    const mat = this.mesh.material as THREE.MeshStandardMaterial
    mat.emissive.set(color)
    const wire = this.mesh.children[0] as THREE.Mesh
    ;(wire.material as THREE.MeshBasicMaterial).color.set(color)
  }

  update(delta: number): void {
    this.time += delta
    const pulse = 1 + Math.sin(this.time * 2) * 0.05
    this.mesh.scale.setScalar(this.baseScale * pulse)
    this.mesh.rotation.y += delta * 0.3
  }
}
