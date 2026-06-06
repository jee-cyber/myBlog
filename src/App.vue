<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useTheme } from '@/composables/useTheme'
import { useReducedMotion } from '@/composables/useReducedMotion'
import ScanlineOverlay from '@/components/effects/ScanlineOverlay.vue'
import VignetteOverlay from '@/components/effects/VignetteOverlay.vue'
import CockpitCrosshair from '@/components/effects/CockpitCrosshair.vue'

const { initTheme } = useTheme()
const { prefersReducedMotion, isMobile } = useReducedMotion()

onMounted(() => {
  initTheme()
})
</script>

<template>
  <RouterView />
  <ScanlineOverlay v-if="!prefersReducedMotion && !isMobile" />
  <VignetteOverlay v-if="!isMobile" />
  <CockpitCrosshair />
</template>
