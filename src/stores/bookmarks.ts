import { defineStore } from 'pinia'
import { ref } from 'vue'

const key = 'jee-blog-bookmarks'

export const useBookmarks = defineStore('bookmarks', () => {
  const slugs = ref<string[]>([])
  const temporary = ref(false)
  function restore() {
    try {
      const items: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      slugs.value = Array.isArray(items) ? items.filter(item => typeof item === 'string') : []
    } catch {
      temporary.value = true
    }
  }
  function toggle(slug: string) {
    slugs.value = slugs.value.includes(slug)
      ? slugs.value.filter(item => item !== slug)
      : [slug, ...slugs.value]
    try {
      localStorage.setItem(key, JSON.stringify(slugs.value))
      temporary.value = false
    } catch {
      temporary.value = true
    }
  }
  return { slugs, temporary, toggle, restore }
})
