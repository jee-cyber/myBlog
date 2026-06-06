import * as THREE from 'three'

export class Starfield {
  readonly points: THREE.Points
  private readonly velocities: Float32Array

  constructor(count = 3000) {
    const positions = new Float32Array(count * 3)
    this.velocities = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 200
      positions[i * 3 + 1] = Math.random() * 80 + 5
      positions[i * 3 + 2] = (Math.random() - 0.5) * 200
      this.velocities[i] = Math.random() * 0.02 + 0.005
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.15,
      transparent: true,
      opacity: 0.7,
      sizeAttenuation: true,
    })

    this.points = new THREE.Points(geometry, material)
  }

  update(): void {
    const positions = this.points.geometry.attributes.position.array as Float32Array
    for (let i = 0; i < this.velocities.length; i++) {
      positions[i * 3 + 1] -= this.velocities[i]
      if (positions[i * 3 + 1] < 0) {
        positions[i * 3 + 1] = 80
      }
    }
    this.points.geometry.attributes.position.needsUpdate = true
  }
}
