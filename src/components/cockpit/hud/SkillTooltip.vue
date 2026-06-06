<script setup lang="ts">
import { skills, categoryColors } from '@/config/skills'
import type { SkillNode } from '@/types/portal'

defineProps<{
  nodeId: string | null
}>()

function getSkill(id: string | null): SkillNode | undefined {
  if (!id) return undefined
  return skills.find((s) => s.id === id)
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="nodeId && getSkill(nodeId)"
      class="skill-tooltip hud-panel p-4 max-w-sm mx-auto"
      role="tooltip"
    >
      <div class="flex items-center gap-2 mb-2">
        <span
          class="category-badge"
          :class="`category-badge--${getSkill(nodeId)!.category}`"
        >
          {{ getSkill(nodeId)!.category }}
        </span>
        <span class="font-hud font-bold text-lg">{{ getSkill(nodeId)!.label }}</span>
      </div>
      <p class="text-sm mb-3" style="color: var(--color-text-secondary)">
        {{ getSkill(nodeId)!.description }}
      </p>
      <div class="flex flex-wrap gap-1">
        <span
          v-for="tag in getSkill(nodeId)!.tags"
          :key="tag"
          class="text-xs font-mono px-2 py-0.5 rounded"
          :style="{
            background: `${categoryColors[getSkill(nodeId)!.category]}22`,
            color: categoryColors[getSkill(nodeId)!.category],
          }"
        >
          {{ tag }}
        </span>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.skill-tooltip {
  border-color: rgba(0, 240, 255, 0.3);
  box-shadow: 0 0 30px rgba(0, 240, 255, 0.1);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
