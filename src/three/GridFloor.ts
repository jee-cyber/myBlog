import * as THREE from 'three'

export class GridFloor {
  readonly group = new THREE.Group()

  constructor() {
    const grid = new THREE.GridHelper(100, 50, 0x00f0ff, 0x1a2332)
    grid.material.opacity = 0.25
    grid.material.transparent = true
    grid.position.y = -0.01
    this.group.add(grid)

    const planeGeo = new THREE.PlaneGeometry(100, 100)
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x0a0e17,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    })
    const plane = new THREE.Mesh(planeGeo, planeMat)
    plane.rotation.x = -Math.PI / 2
    plane.position.y = -0.02
    this.group.add(plane)
  }
}
