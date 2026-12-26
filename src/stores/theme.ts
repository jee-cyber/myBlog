import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useThemeStore = defineStore('theme', () => {
  const theme = ref<'dark' | 'light'>('dark')

  function initTheme(): void {
    try {
      const saved = localStorage.getItem('neural-forge-theme') as 'dark' | 'light' | null
      if (saved === 'light' || saved === 'dark') theme.value = saved
    } catch {
      // localStorage 不可用
    }
    applyTheme()
  }

  function applyTheme(): void {
    document.documentElement.setAttribute('data-theme', theme.value)
  }

  function toggleTheme(): void {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem('neural-forge-theme', theme.value)
    } catch {
      // ignore
    }
    applyTheme()
  }

  return { theme, initTheme, toggleTheme, applyTheme }
})
