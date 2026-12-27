<script setup lang="ts">
import { ArrowRight } from 'lucide-vue-next'
import { articlePath, projects, artwork, articles } from '@/content'

const articleTitles = new Map(articles.map(a => [a.slug, a.title]))
</script>

<template>
  <div class="wrap page">
    <h1 class="page-title">项目</h1>
    <p v-if="!projects.length">暂时没有公开项目。</p>
    <article v-for="item in projects" :id="item.id" :key="item.id">
      <img :src="artwork(item.cover)" alt="" width="834" height="469" loading="lazy" />
      <div>
        <h2>{{ item.name }}</h2>
        <p class="stack">{{ item.stack }}</p>
        <p>{{ item.intro }}</p>
        <p>{{ item.detail }}</p>
        <RouterLink v-if="articleTitles.has(item.article)" :to="articlePath(item.article)" class="more">
          {{ articleTitles.get(item.article) }}<ArrowRight />
        </RouterLink>
      </div>
    </article>
  </div>
</template>

<style scoped>
article { display: grid; grid-template-columns: 42% 1fr; gap: 6%; align-items: center; margin: 36px 0 88px; }
article:last-child { margin-bottom: 0; }
img { border-radius: 12px; }
h2 { font-size: clamp(24px, 2.1vw, 33px); }
p { margin: 12px 0; }
.stack { color: var(--muted); font-size: 15px; margin: 6px 0 19px; }
.more { color: var(--accent); }
@media (max-width: 830px) { article { grid-template-columns: 1fr; gap: 22px; margin-bottom: 56px; } }
</style>
