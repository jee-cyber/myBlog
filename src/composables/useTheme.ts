import { useThemeStore } from '@/stores/theme'

export function useTheme() {
  const store = useThemeStore()
  return {
    theme: store.theme,
    initTheme: store.initTheme,
    toggleTheme: store.toggleTheme,
  }
}
