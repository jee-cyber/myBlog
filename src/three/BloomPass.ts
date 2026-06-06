import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

export class BloomPass {
  readonly composer: EffectComposer
  private enabled = true

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    width: number,
    height: number,
  ) {
    this.composer = new EffectComposer(renderer)
    this.composer.addPass(new RenderPass(scene, camera))

    const bloom = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.8,
      0.4,
      0.2,
    )
    this.composer.addPass(bloom)
  }

  setEnabled(value: boolean): void {
    this.enabled = value
  }

  render(): void {
    if (this.enabled) {
      this.composer.render()
    }
  }

  setSize(width: number, height: number): void {
    this.composer.setSize(width, height)
  }

  dispose(): void {
    this.composer.dispose()
  }
}
