import { ref, onMounted, onUnmounted } from 'vue'

export function useCameraParallax(intensity = 1) {
  const offsetX = ref(0)
  const offsetY = ref(0)

  function onMouseMove(e: MouseEvent): void {
    const nx = (e.clientX / window.innerWidth) * 2 - 1
    const ny = (e.clientY / window.innerHeight) * 2 - 1
    offsetX.value = nx * intensity
    offsetY.value = ny * intensity
  }

  onMounted(() => {
    window.addEventListener('mousemove', onMouseMove, { passive: true })
  })

  onUnmounted(() => {
    window.removeEventListener('mousemove', onMouseMove)
  })

  return { offsetX, offsetY }
}
