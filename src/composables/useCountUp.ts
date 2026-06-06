import { ref, onUnmounted, type Ref } from 'vue'

export function useCountUp(target: Ref<number>, duration = 1500) {
  const display = ref(0)
  let rafId = 0
  let started = false

  function start(): void {
    if (started) return
    started = true
    const from = 0
    const to = target.value
    const startTime = performance.now()

    function tick(now: number): void {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      display.value = Math.round(from + (to - from) * eased)
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
  }

  onUnmounted(() => cancelAnimationFrame(rafId))

  return { display, start }
}
