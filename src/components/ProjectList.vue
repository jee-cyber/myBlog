<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from 'lucide-vue-next'
import { projects, artwork } from '@/content'
const selected = projects.slice(0, 4)
const active = ref(selected[0])
</script>

<template>
  <div class="showcase">
    <div class="project-links">
      <RouterLink v-for="project in selected" :key="project.id" :to="'/projects/#' + project.id"
        :class="{ active: active.id === project.id }" @focus="active = project" @mouseenter="active = project">
        <img :src="artwork(project.cover)" alt="" width="834" height="469" loading="lazy" />
        <span>{{ project.name }} <ArrowUpRight /></span>
        <small>{{ project.stack }}</small>
      </RouterLink>
    </div>
    <div class="project-image">
      <div class="images">
        <img v-for="project in selected" :key="project.id" :class="{ visible: active.id === project.id }"
          :src="artwork(project.cover)" width="834" height="469" loading="lazy" alt="" />
      </div>
      <p :key="active.id" class="arrive">{{ active.intro }}</p>
    </div>
  </div>
</template>

<style scoped>
.showcase { display: grid; grid-template-columns: 1fr 45%; gap: 7%; align-items: center; }
.project-links { display: grid; gap: 22px; }
.project-links a { color: var(--muted); }
.project-links .active, .project-links a:hover { color: var(--ink); }
.project-links .active svg { color: var(--accent); transform: translate(3px,-3px); }
.project-links svg { transition: transform .34s var(--ease); }
.project-links img { display: none; }
.project-links span { display: flex; justify-content: space-between; align-items: center; font-size: clamp(23px, 2.3vw, 36px); font-weight: 600; line-height: 1.4; letter-spacing: -.035em; }
.project-links small { color: var(--muted); font-size: 14px; }
.images { position: relative; aspect-ratio: 16/9; overflow: hidden; border-radius: 12px; }
.images img { position: absolute; inset: 0; opacity: 0; transition: opacity .45s, transform .65s var(--ease); transform: scale(1.04); }
.images .visible { opacity: 1; transform: none; }
.project-image p { margin-top: 15px; min-height: 5em; }
@media (max-width: 740px) {
  .showcase { display: block; }
  .project-image { display: none; }
  .project-links img { display: block; width: 100%; margin-bottom: 12px; border-radius: 12px; }
  .project-links { gap: 32px; }
  .project-links a { color: var(--ink); }
}
</style>
