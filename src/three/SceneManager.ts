import * as THREE from 'three'
import type { SkillNode, ModuleCard, SceneConfig } from '@/types/portal'
import { GridFloor } from './GridFloor'
import { Starfield } from './Starfield'
import { CoreSphere } from './CoreSphere'
import { SkillGalaxy } from './SkillGalaxy'
import { ModuleMarkers } from './ModuleMarkers'
import { BloomPass } from './BloomPass'
import { interpolateCamera } from './CameraPath'
import { disposeObject } from './utils/dispose'

export class SceneManager {
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  readonly renderer: THREE.WebGLRenderer
  private readonly raycaster = new THREE.Raycaster()
  private readonly mouse = new THREE.Vector2()

  private gridFloor!: GridFloor
  private starfield!: Starfield
  private coreSphere!: CoreSphere
  private skillGalaxy!: SkillGalaxy
  private moduleMarkers!: ModuleMarkers
  private bloomPass!: BloomPass

  private clock = new THREE.Clock()
  private animationId = 0
  private cameraProgress = 0
  private parallaxX = 0
  private parallaxY = 0
  private accentColor = '#00f0ff'
  private enableBloom = true
  private enableAnimation = true
  private disposed = false

  onNodeHover: ((nodeId: string | null) => void) | null = null

  constructor(canvas: HTMLCanvasElement, config: SceneConfig) {
    this.accentColor = config.accentColor
    this.enableBloom = config.enableBloom
    this.enableAnimation = config.enableAnimation

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight)
    this.renderer.setClearColor(0x0a0e17, 1)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping

    this.camera = new THREE.PerspectiveCamera(
      60,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      200,
    )
    this.camera.position.set(0, 5, 12)
    this.camera.lookAt(0, 1, 0)

    this.scene.fog = new THREE.FogExp2(0x0a0e17, 0.015)
  }

  init(skills: SkillNode[], modules: ModuleCard[]): void {
    const ambient = new THREE.AmbientLight(0x404060, 0.5)
    this.scene.add(ambient)

    const pointLight = new THREE.PointLight(0x00f0ff, 2, 50)
    pointLight.position.set(0, 5, 0)
    this.scene.add(pointLight)

    this.gridFloor = new GridFloor()
    this.scene.add(this.gridFloor.group)

    this.starfield = new Starfield()
    this.scene.add(this.starfield.points)

    this.coreSphere = new CoreSphere(this.accentColor)
    this.scene.add(this.coreSphere.mesh)

    this.skillGalaxy = new SkillGalaxy(skills)
    this.scene.add(this.skillGalaxy.group)

    this.moduleMarkers = new ModuleMarkers(modules)
    this.scene.add(this.moduleMarkers.group)

    this.bloomPass = new BloomPass(
      this.renderer,
      this.scene,
      this.camera,
      this.renderer.domElement.clientWidth,
      this.renderer.domElement.clientHeight,
    )
    this.bloomPass.setEnabled(this.enableBloom)
  }

  start(): void {
    this.clock.start()
    this.animate()
  }

  private animate = (): void => {
    if (this.disposed) return
    this.animationId = requestAnimationFrame(this.animate)

    const delta = this.clock.getDelta()
    const elapsed = this.clock.getElapsedTime()

    if (this.enableAnimation) {
      this.starfield.update()
      this.coreSphere.update(delta)
      this.skillGalaxy.update(elapsed)
      this.moduleMarkers.update(elapsed)
    }

    this.updateCamera()
    this.render()
  }

  private updateCamera(): void {
    const { pos, lookAt } = interpolateCamera(this.cameraProgress, [
      { pos: [0, 5, 12], lookAt: [0, 1, 0] },
      { pos: [0, 3.5, 9], lookAt: [0, 1, 0] },
      { pos: [-2, 4, 7], lookAt: [2, 1, 0] },
      { pos: [0, 2.5, 6], lookAt: [0, 2, 0] },
    ])

    this.camera.position.set(
      pos[0] + this.parallaxX * 0.5,
      pos[1] + this.parallaxY * 0.3,
      pos[2],
    )
    this.camera.lookAt(lookAt[0], lookAt[1], lookAt[2])
  }

  private render(): void {
    if (this.enableBloom) {
      this.bloomPass.render()
    } else {
      this.renderer.render(this.scene, this.camera)
    }
  }

  resize(): void {
    const canvas = this.renderer.domElement
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
    this.bloomPass?.setSize(width, height)
  }

  setAccentColor(color: string): void {
    this.accentColor = color
    this.coreSphere?.setAccentColor(color)
    this.skillGalaxy?.setAccentColor(color)
  }

  setHoveredNode(nodeId: string | null): void {
    this.skillGalaxy?.setHovered(nodeId)
  }

  highlightMarker(moduleId: string | null): void {
    this.moduleMarkers?.highlight(moduleId)
  }

  setCameraProgress(progress: number): void {
    this.cameraProgress = progress
  }

  setParallax(x: number, y: number): void {
    this.parallaxX = x
    this.parallaxY = y
  }

  handlePointerMove(clientX: number, clientY: number, canvas: HTMLCanvasElement): void {
    const rect = canvas.getBoundingClientRect()
    this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1
    this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1

    this.raycaster.setFromCamera(this.mouse, this.camera)
    const meshes = this.skillGalaxy.getNodeMeshes()
    const intersects = this.raycaster.intersectObjects(meshes)

    if (intersects.length > 0) {
      const skill = this.skillGalaxy.getSkillByMesh(intersects[0].object)
      if (skill) {
        this.skillGalaxy.setHovered(skill.id)
        this.onNodeHover?.(skill.id)
        canvas.style.cursor = 'pointer'
        return
      }
    }

    this.skillGalaxy.setHovered(null)
    this.onNodeHover?.(null)
    canvas.style.cursor = 'default'
  }

  dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.animationId)
    this.bloomPass?.dispose()
    disposeObject(this.scene)
    this.renderer.dispose()
  }
}

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('webgl2')))
  } catch {
    return false
  }
}
