import {
  AmbientLight, BoxGeometry, BufferGeometry, DirectionalLight, Float32BufferAttribute,
  Group, MathUtils, Mesh, MeshLambertMaterial, OrthographicCamera, Points,
  PointsMaterial, Scene, WebGLRenderer,
} from 'three'
import { disposeObject } from './utils/dispose'

// The six radar nodes sit on a circle. Look at the selected node without
// moving any buttons or changing their keyboard/touch targets.
export function createGalaxy(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new Scene()
  const camera = new OrthographicCamera(-27, 27, 22, -22, 1, 100)
  camera.position.z = 50

  const light = new DirectionalLight(0xfffbef, 2.4)
  light.position.set(-5, 8, 4)
  scene.add(light, new AmbientLight(0xaac6ff, 1.75))

  const robot = new Group()
  scene.add(robot)
  const shell = new MeshLambertMaterial({ color: 0xe6f4ff })
  const screen = new MeshLambertMaterial({ color: 0x0b1835 })
  const mint = new MeshLambertMaterial({ color: 0x47eabf, emissive: 0x129e82 })
  function block(material: MeshLambertMaterial, w: number, h: number, d: number, x: number, y: number, z: number) {
    const mesh = new Mesh(new BoxGeometry(w, h, d), material)
    mesh.position.set(x, y, z)
    robot.add(mesh)
    return mesh
  }

  block(shell, 12, 9, 8, 0, 0, 0)
  block(shell, 10, 11, 7, 0, 0, 0)
  block(screen, 10, 7, 1, 0, 0, 4)
  block(screen, 0.6, 2, 0.6, 0, 6.5, 0)
  block(mint, 1.7, 1.7, 1.7, 0, 8, 0)
  const eyes = [-1, 1].map(side => {
    block(screen, 1.5, 5, 4, side * 6.5, 0, 0)
    block(mint, 0.8, 3, 3, side * 7.4, 0, 0)
    return block(mint, 1.5, 3.2, 0.5, side * 2.4, 0, 4.6)
  })

  // Each cluster is one draw call, with square particles following a
  // slightly inclined orbit around the robot.
  const rings = [0x55f3c4, 0x5a9cd2].map((color, index) => {
    const positions: number[] = []
    for (let i = 0; i < 144; i++) {
      const angle = 2 * Math.PI * i / 144
      const radius = 14 + index * 1.4 + Math.sin(i * 13) * 0.55
      positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0)
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    const ring = new Points(geometry, new PointsMaterial({ color, size: 2, sizeAttenuation: false }))
    ring.rotation.order = 'ZXY'
    ring.rotation.x = Math.PI / 3
    scene.add(ring)
    return ring
  })

  let targetX = 0
  let targetY = 0
  let time = 0
  let last = 0
  let frame = 0
  function render(now: number) {
    const delta = Math.min((now - last) / 1000, 0.06)
    last = now
    time += delta
    robot.rotation.x = MathUtils.damp(robot.rotation.x, targetX, 5, delta)
    robot.rotation.y = MathUtils.damp(robot.rotation.y, targetY, 5, delta)
    robot.position.y = 0.45 * Math.sin(time * 2.1)
    for (const eye of eyes) eye.scale.y = time % 4.3 > 4.14 ? 0.09 : 1
    rings[0].rotation.z = time * 0.26
    rings[1].rotation.z = 1.7 - time * 0.18
    renderer.render(scene, camera)
    frame = requestAnimationFrame(render)
  }

  function pause() {
    cancelAnimationFrame(frame)
    frame = 0
  }

  return {
    lookAt(angle: number) {
      targetX = 0.41 * Math.sin(angle)
      targetY = 0.64 * Math.cos(angle)
    },
    resize() {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    },
    play() {
      if (!frame) frame = requestAnimationFrame(render)
    },
    pause,
    dispose() {
      pause()
      disposeObject(scene)
      renderer.dispose()
    },
  }
}
