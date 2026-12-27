<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useBookmarks } from '@/stores/bookmarks'
import { Bookmark } from 'lucide-vue-next'
import { articles, categories } from '@/content'
import ArticleGrid from '@/components/ArticleGrid.vue'

const route = useRoute()
const bookmarks = useBookmarks()
const topics = new Set(articles.map(post => post.category))
const filters = ['全部', ...categories.filter(topic => topics.has(topic)), '已收藏']
const category = computed(() => filters.find(c => c === route.query.topic) ?? '全部')
const posts = computed(() => {
  if (category.value === '已收藏') return articles.filter(p => bookmarks.slugs.includes(p.slug))
  return articles.filter(p => category.value === '全部' || category.value === p.category)
})
</script>

<template>
  <div class="wrap page">
    <h1 class="page-title">文章</h1>
    <nav aria-label="按主题筛选">
      <RouterLink v-for="filter in filters" :key="filter" :to="{ query: filter === '全部' ? {} : { topic: filter } }"
        :class="{ selected: category === filter }" :aria-current="category === filter ? 'true' : undefined">
        <Bookmark v-if="filter === '已收藏'" :size="16" />{{ filter }}
      </RouterLink>
    </nav>
    <p v-if="!articles.length">暂时没有已发布的文章。</p>
    <p v-else-if="!posts.length">还没有收藏的文章。打开文章，点击标题上方的「收藏」即可保存在这台设备上。</p>
    <ArticleGrid v-else :key="category" class="arrive" :posts="posts" />
  </div>
</template>

<style scoped>
nav { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 34px; }
nav a { display: inline-flex; align-items: center; gap: 6px; border-radius: 7px; font-size: 15px; color: var(--muted); background: var(--surface); padding: 9px 16px; }
nav a:hover { color: var(--accent); }
nav a.selected { color: var(--on-accent); background: var(--accent); }
</style>
