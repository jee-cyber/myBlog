<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { statusMetrics } from '@/config/profile'
import { useCountUp } from '@/composables/useCountUp'

const sectionRef = ref<HTMLElement | null>(null)
const stackTarget = ref(statusMetrics.find((m) => m.type === 'count')?.value as number ?? 12)
const { display: stackDisplay, start } = useCountUp(stackTarget)

onMounted(() => {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        start()
        observer.disconnect()
      }
    },
    { threshold: 0.5 },
  )
  if (sectionRef.value) observer.observe(sectionRef.value)
})
</script>

<template>
  <div ref="sectionRef" class="status-bar hud-panel grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
    <div v-for="metric in statusMetrics" :key="metric.id" class="flex flex-col gap-1">
      <span class="hud-label">{{ metric.label }}</span>
      <span class="hud-value flex items-center gap-2">
        <span v-if="metric.type === 'pulse'" class="status-dot" aria-hidden="true" />
        <template v-if="metric.type === 'count'">{{ stackDisplay }}</template>
        <template v-else>{{ metric.value }}</template>
      </span>
    </div>
  </div>
</template>
