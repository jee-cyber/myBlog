<script setup lang="ts">
import { ref } from 'vue'
import { useTheme } from '@/composables/useTheme'

const { toggleTheme } = useTheme()
const rebooting = ref(false)

function handleToggle(): void {
  rebooting.value = true
  setTimeout(() => {
    toggleTheme()
    rebooting.value = false
  }, 600)
}
</script>

<template>
  <button
    class="theme-toggle text-xs font-mono px-2 py-1 hud-panel"
    :aria-label="rebooting ? '系统重启中' : '切换主题'"
    @click="handleToggle"
  >
    {{ rebooting ? 'REBOOTING...' : '◐ THEME' }}
  </button>
</template>
