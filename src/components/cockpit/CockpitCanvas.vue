<script setup lang="ts">
import { ref, shallowRef, onMounted, onUnmounted, watch } from 'vue'
import { skills } from '@/config/skills'
import { modules } from '@/config/modules'
import { categoryColors } from '@/config/skills'
import { SceneManager, isWebGLAvailable } from '@/three/SceneManager'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useCameraParallax } from '@/composables/useCameraParallax'

const props = defineProps<{
  cameraProgress?: number
}>()

const emit = defineEmits<{
  'scene-ready': []
  'node-hover': [nodeId: string | null]
  'webgl-failed': []
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const sceneManager = shallowRef<SceneManager | null>(null)

const { shouldDisable3D } = useReducedMotion()
const { offsetX, offsetY } = useCameraParallax(0.8)

let cleanup: (() => void) | null = null

onMounted(async () => {
  if (shouldDisable3D() || !isWebGLAvailable()) {
    emit('webgl-failed')
    return
  }

  const canvas = canvasRef.value
  if (!canvas) return

  try {
    const manager = new SceneManager(canvas, {
      accentColor: '#00f0ff',
      enableBloom: true,
      enableAnimation: true,
    })
    manager.onNodeHover = (id) => emit('node-hover', id)
    manager.init(skills, modules)
    manager.start()
    sceneManager.value = manager
    emit('scene-ready')

    const onResize = () => manager.resize()
    const onMove = (e: MouseEvent) => manager.handlePointerMove(e.clientX, e.clientY, canvas)

    window.addEventListener('resize', onResize)
    canvas.addEventListener('mousemove', onMove)

    cleanup = () => {
      window.removeEventListener('resize', onResize)
      canvas.removeEventListener('mousemove', onMove)
      manager.dispose()
    }
  } catch {
    emit('webgl-failed')
  }
})

onUnmounted(() => {
  cleanup?.()
})

watch(
  () => props.cameraProgress,
  (v) => {
    if (v !== undefined) sceneManager.value?.setCameraProgress(v)
  },
)

watch([offsetX, offsetY], ([x, y]) => {
  sceneManager.value?.setParallax(x, y)
})

function highlightMarker(id: string | null): void {
  sceneManager.value?.highlightMarker(id)
}

function setAccentFromCategory(category: string): void {
  const color = categoryColors[category] ?? '#00f0ff'
  sceneManager.value?.setAccentColor(color)
}

defineExpose({ highlightMarker, setAccentFromCategory })
</script>

<template>
  <canvas
    v-if="!shouldDisable3D()"
    ref="canvasRef"
    class="cockpit-canvas"
    aria-hidden="true"
  />
</template>

<style scoped>
.cockpit-canvas {
  position: fixed;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  display: block;
}
</style>
