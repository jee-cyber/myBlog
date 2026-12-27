import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { articles, articlePath } from '@/content'

const key = 'jee-reading-v1'
const bySlug = new Map(articles.map(post => [post.slug, post]))

export const useReading = defineStore('reading', () => {
  const history = ref<{ slug: string; chapter: number }[]>([])
  const recent = computed(() => history.value.map(({ slug, chapter }) => {
    const post = bySlug.get(slug)!
    return { post, chapter, to: articlePath(slug) + '#part-' + chapter }
  }))
  function restore() {
    try {
      const rows: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      if (!Array.isArray(rows)) return
      history.value = rows.filter(row => row && bySlug.get(row.slug)?.chapters?.[row.chapter]
        && Number.isInteger(row.chapter)).slice(0, 30)
    } catch { /* Private browsing can disable storage. */ }
  }
  function persist() {
    try { localStorage.setItem(key, JSON.stringify(history.value)) } catch { /* Keep in memory. */ }
  }
  function remember(slug: string, chapter: number) {
    if (!bySlug.get(slug)?.chapters[chapter] || !Number.isInteger(chapter)) return
    history.value = [{ slug, chapter }, ...history.value.filter(r => r.slug !== slug)].slice(0, 30)
    persist()
  }
  function clear() {
    history.value = []
    persist()
  }
  return { recent, remember, restore, clear }
})
