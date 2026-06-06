<script setup lang="ts">
import { profile } from '@/config/profile'
</script>

<template>
  <footer class="py-8 text-center text-xs font-mono" style="color: var(--color-text-muted)">
    <p>© {{ new Date().getFullYear() }} {{ profile.name }} · Build · Observe · Deploy</p>
    <p class="mt-1">Neural Forge Cockpit v0.1.0</p>
  </footer>
</template>
