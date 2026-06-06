<script setup lang="ts">
import type { ModuleCard } from '@/types/portal'

const props = defineProps<{
  module: ModuleCard
}>()

const emit = defineEmits<{
  click: [module: ModuleCard]
  hover: [id: string | null]
}>()

function onMouseMove(e: MouseEvent): void {
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const x = (e.clientX - rect.left) / rect.width - 0.5
  const y = (e.clientY - rect.top) / rect.height - 0.5
  el.style.setProperty('--rx', `${-y * 10}deg`)
  el.style.setProperty('--ry', `${x * 10}deg`)
}

function onClick(): void {
  if (props.module.status === 'coming-soon') return
  emit('click', props.module)
}

function onMouseEnter(): void {
  emit('hover', props.module.id)
}

function onMouseLeave(e: MouseEvent): void {
  emit('hover', null)
  const el = e.currentTarget as HTMLElement
  el.style.setProperty('--rx', '0deg')
  el.style.setProperty('--ry', '0deg')
}
</script>

<template>
  <div
    class="hud-panel p-5 cursor-default transition-all duration-200"
    :class="{
      'hud-panel--active cursor-pointer': module.status === 'active' || module.status === 'mock',
      'hud-panel--locked opacity-70': module.status === 'coming-soon',
    }"
    :style="{ '--module-accent': module.accentColor } as Record<string, string>"
    @mousemove="onMouseMove"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
    @click="onClick"
  >
    <div class="hud-scanline" />
    <div class="flex items-start gap-3 relative z-1">
      <span class="text-2xl">{{ module.icon }}</span>
      <div class="flex-1">
        <div class="flex items-center justify-between">
          <h3 class="font-hud font-bold tracking-wider">{{ module.title }}</h3>
          <span
            v-if="module.status === 'coming-soon'"
            class="text-xs font-mono text-orange-400"
          >
            LOCKED
          </span>
          <span
            v-else-if="module.status === 'active'"
            class="text-xs font-mono"
            :style="{ color: module.accentColor }"
          >
            CONNECT
          </span>
        </div>
        <p class="text-sm mt-1" style="color: var(--color-text-secondary)">
          {{ module.description }}
        </p>
        <p class="text-xs font-mono mt-2" style="color: var(--color-text-muted)">
          PHASE {{ module.phase }}
        </p>
      </div>
    </div>
  </div>
</template>
