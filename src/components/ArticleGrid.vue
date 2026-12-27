<script setup lang="ts">
import { useReading } from '@/stores/reading'
import { Clock3 } from 'lucide-vue-next'
import { articlePath, artwork, minutes, type articles } from '@/content'

defineProps<{ posts: typeof articles; resume?: boolean }>()
const reading = useReading()
</script>

<template>
  <div class="grid-list">
    <RouterLink v-for="p in posts" :key="p.slug" class="preview" :to="(resume && reading.recent.find(r=>r.post.slug===p.slug)?.to) || articlePath(p.slug)">
      <div class="cover"><img :src="artwork(p.cover)" alt="" width="834" height="469" loading="lazy" /></div>
      <div class="meta">
        <span>{{ p.category }}</span><Clock3 :size="14" />{{ minutes(p) }} 分钟
      </div>
      <h3>{{ p.title }}</h3>
      <p>{{ p.summary }}</p>
    </RouterLink>
  </div>
</template>

<style scoped>
.grid-list { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 52px clamp(20px, 2vw, 30px); }
.cover { border-radius: 12px; overflow: hidden; aspect-ratio: 1.9; background: var(--surface); }
.cover img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s var(--ease); }
.preview:hover img, .preview:focus-visible img { transform: scale(1.065); }
h3 { font-size: clamp(18px, 1.43vw, 23px); letter-spacing: -.015em; }
p { margin-top: 9px; color: var(--muted); line-height: 1.72; }
.meta { margin: 19px 0 9px; display: flex; align-items: center; gap: 5px; color: var(--muted); font-size: 14px; }
.meta span { color: var(--accent); font-weight: 600; margin-right: 12px; }
@media (max-width: 900px) {
  .grid-list { gap: 36px 16px; }
  h3 { font-size: 18px; }
}
@media (max-width: 740px) {
  .grid-list { grid-template-columns: 1fr; }
  .meta { margin: 14px 0 6px; }
  h3 { font-size: 20px; }
}
</style>
