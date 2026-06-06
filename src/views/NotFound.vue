<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center px-4 text-center">
    <p class="font-hud text-6xl font-black" style="color: var(--color-accent-cyan)">404</p>
    <p class="mt-4 font-mono text-sm" style="color: var(--color-text-secondary)">
      SIGNAL LOST — 页面未找到
    </p>
    <button
      class="mt-8 hud-panel px-6 py-2 font-mono text-sm cursor-pointer"
      @click="router.push('/')"
    >
      ← 返回驾驶舱
    </button>
  </div>
</template>
