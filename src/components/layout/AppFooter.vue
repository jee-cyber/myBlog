<script setup lang="ts">
import { ArrowUp, Github, Rss, SquareTerminal } from 'lucide-vue-next'
import { profile } from '@/config/profile'
defineEmits<{ terminal: [] }>()
const feed = import.meta.env.BASE_URL + 'feed.xml'
function top() {
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
</script>

<template>
  <footer>
    <div class="wrap foot">
      <span>© 2026 {{ profile.name }} <span class="dot">·</span> <a :href="profile.source" target="_blank" rel="noopener noreferrer">Neural Forge</a></span>
      <div>
        <button class="icon-btn" aria-label="打开命令终端" title="终端" @click="$emit('terminal')"><SquareTerminal /></button>
        <a class="icon-btn" :href="profile.github" target="_blank" rel="noopener noreferrer" aria-label="GitHub 主页"><Github /></a>
        <a class="icon-btn" :href="feed" aria-label="RSS 订阅" title="RSS 订阅"><Rss /></a>
        <button class="icon-btn" aria-label="回到顶部" @click="top"><ArrowUp /></button>
      </div>
    </div>
  </footer>
</template>

<style scoped>
footer { margin-top: 62px; color: var(--muted); background: var(--surface); font-size: 14px; }
.foot, .foot div { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; }
.foot { gap: 12px; padding-block: 30px; }
.foot div { gap: 7px; }
.dot { margin: 0 5px; }
@media (max-width: 490px) { .foot { flex-direction: column-reverse; } }
</style>
