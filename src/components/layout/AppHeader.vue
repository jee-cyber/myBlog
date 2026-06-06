<script setup lang="ts">
import { navItems, profile } from '@/config/profile'
import ThemeToggle from './ThemeToggle.vue'

defineProps<{
  scrolled?: boolean
}>()
</script>

<template>
  <header
    class="app-header fixed top-0 left-0 right-0 z-50 transition-all duration-300"
    :class="scrolled ? 'header--scrolled' : ''"
  >
    <div class="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
      <a href="#hero" class="font-hud font-bold tracking-widest text-sm" style="color: var(--color-accent-cyan)">
        NEURAL FORGE
      </a>

      <nav class="hidden md:flex items-center gap-6" aria-label="主导航">
        <a
          v-for="item in navItems"
          :key="item.id"
          :href="item.href"
          class="text-xs font-mono tracking-wider transition-colors hover:text-cyan-300"
          style="color: var(--color-text-secondary)"
        >
          {{ item.label }}
        </a>
      </nav>

      <div class="flex items-center gap-3">
        <ThemeToggle />
        <a
          :href="profile.github"
          target="_blank"
          rel="noopener noreferrer"
          class="text-xs font-mono px-3 py-1 hud-panel"
          aria-label="GitHub"
        >
          GitHub ↗
        </a>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  background: transparent;
}

.header--scrolled {
  background: rgba(10, 14, 23, 0.85);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(0, 240, 255, 0.1);
}
</style>
