<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useReducedMotion } from '@/composables/useReducedMotion'

const x = ref(0)
const y = ref(0)
const visible = ref(false)
const { isMobile, prefersReducedMotion } = useReducedMotion()

function onMove(e: MouseEvent): void {
  x.value = e.clientX
  y.value = e.clientY
  visible.value = true
}

onMounted(() => {
  if (!isMobile.value && !prefersReducedMotion.value) {
    window.addEventListener('mousemove', onMove, { passive: true })
  }
})

onUnmounted(() => {
  window.removeEventListener('mousemove', onMove)
})
</script>

<template>
  <div
    v-if="!isMobile && !prefersReducedMotion"
    class="crosshair"
    :style="{ left: `${x}px`, top: `${y}px` }"
    aria-hidden="true"
  >
    <div class="crosshair-h" />
    <div class="crosshair-v" />
    <div class="crosshair-dot" />
  </div>
</template>

<style scoped>
.crosshair {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  transform: translate(-50%, -50%);
}

.crosshair-h,
.crosshair-v {
  position: absolute;
  background: rgba(0, 240, 255, 0.4);
}

.crosshair-h {
  width: 20px;
  height: 1px;
  left: -10px;
  top: 0;
}

.crosshair-v {
  width: 1px;
  height: 20px;
  left: 0;
  top: -10px;
}

.crosshair-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--color-accent-cyan);
  position: absolute;
  left: -2px;
  top: -2px;
  box-shadow: 0 0 6px var(--color-accent-cyan);
}
</style>
