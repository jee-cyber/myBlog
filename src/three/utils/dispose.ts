import type { Object3D, Material, BufferGeometry, Texture } from 'three'

export function disposeObject(obj: Object3D): void {
  obj.traverse((child) => {
    if ('geometry' in child && child.geometry) {
      ;(child.geometry as BufferGeometry).dispose()
    }
    if ('material' in child && child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      materials.forEach((mat) => disposeMaterial(mat as Material))
    }
  })
}

function disposeMaterial(material: Material): void {
  Object.values(material).forEach((value) => {
    if (value && typeof value === 'object' && 'isTexture' in value) {
      ;(value as Texture).dispose()
    }
  })
  material.dispose()
}
