<script setup lang="ts">
import { modules } from '@/config/modules'
import type { ModuleCard } from '@/types/portal'
import ModulePanel from './ModulePanel.vue'

const emit = defineEmits<{
  'module-click': [module: ModuleCard]
  'module-hover': [id: string | null]
}>()
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
    <ModulePanel
      v-for="mod in modules"
      :key="mod.id"
      :module="mod"
      @click="emit('module-click', $event)"
      @hover="emit('module-hover', $event)"
    />
  </div>
</template>
