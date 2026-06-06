<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { profile } from '@/config/profile'

const props = defineProps<{
  text?: string
  subtitle?: string
}>()

const displayText = ref('')
const showCursor = ref(true)
const fullText = props.text ?? profile.slogan

onMounted(() => {
  setTimeout(() => {
    let i = 0
    const interval = setInterval(() => {
      if (i < fullText.length) {
        displayText.value += fullText[i]
        i++
      } else {
        clearInterval(interval)
      }
    }, 50)
  }, 2200)

  setInterval(() => {
    showCursor.value = !showCursor.value
  }, 530)
})
</script>

<template>
  <div class="text-center py-8">
    <p class="hud-subtitle">{{ subtitle ?? profile.subtitle }}</p>
    <h1 class="hud-slogan mt-2">
      {{ displayText }}<span v-if="showCursor" class="cursor">|</span>
    </h1>
    <p class="mt-3 text-sm" style="color: var(--color-text-muted)">
      {{ profile.title }} · {{ profile.name }}
    </p>
  </div>
</template>

<style scoped>
.cursor {
  color: var(--color-accent-cyan);
  animation: blink-cursor 1s step-end infinite;
}
</style>
