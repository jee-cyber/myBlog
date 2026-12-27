<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEventListener } from '@vueuse/core'
import { useBookmarks } from '@/stores/bookmarks'
import { useReading } from '@/stores/reading'
import { useThemeStore } from '@/stores/theme'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import CommandDialog from '@/components/CommandDialog.vue'

const theme = useThemeStore()
const bookmarks = useBookmarks()
const reading = useReading()
const route = useRoute()
const router = useRouter()
const command = ref<InstanceType<typeof CommandDialog>>()
const menu = ref(false)

function open(mode: 'search' | 'terminal') {
  menu.value = false
  command.value?.show(mode)
}

watch(() => route.fullPath, () => {
  menu.value = false
  command.value?.close()
})
onMounted(async () => {
  theme.initTheme()
  bookmarks.restore()
  reading.restore()
  // Keep the original single-page portal's bookmarks usable.
  const old: Record<string, string> = { '#modules': '/projects/', '#status': '/about/', '#capabilities': '/about/#skills' }
  if (route.path !== '/') return
  if (old[route.hash]) await router.replace(old[route.hash])
  if (route.hash === '#terminal') open('terminal')
})

useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.isComposing || e.defaultPrevented) return
  if (e.key === 'Escape') menu.value = false
  const shortcut = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'
  if (!shortcut && (e.ctrlKey || e.metaKey || e.altKey ||
    (e.target as Element)?.closest('input, textarea, [contenteditable]'))) return
  if (shortcut || e.key === '/' || e.key === '`') {
    e.preventDefault()
    open(e.key === '`' ? 'terminal' : 'search')
  }
})

function focusContent() {
  document.getElementById('main')?.focus()
}
</script>

<template>
  <a class="skip" href="#main" @click.prevent="focusContent">跳到正文</a>
  <AppHeader v-model:menu="menu" @open="open" />
  <main id="main" tabindex="-1" @click="menu = false">
    <RouterView v-slot="{ Component }">
      <component :is="Component" :key="route.path" @terminal="open('terminal')" />
    </RouterView>
  </main>
  <AppFooter @terminal="open('terminal')" />
  <CommandDialog ref="command" />
</template>
