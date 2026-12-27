<script setup lang="ts">
import { useRoute } from 'vue-router'
import { Github, Menu, Moon, Search, Sun, X } from 'lucide-vue-next'
import { navItems, profile } from '@/config/profile'
import { useThemeStore } from '@/stores/theme'

const menu = defineModel<boolean>('menu')
defineEmits<{ open: [mode: 'search'] }>()
const route = useRoute()
const theme = useThemeStore()
const active = (path: string) => path === '/' ? route.path === '/' : route.path.startsWith(path)
const logo = import.meta.env.BASE_URL + 'favicon.svg'
</script>

<template>
  <header class="topbar">
    <div class="wrap bar-inner">
      <RouterLink to="/" class="brand" @click="menu = false">
        <img :src="logo" width="35" height="35" alt="" /><span>{{ profile.blog }}</span>
      </RouterLink>
      <nav id="navigation" :class="{ opened: menu }" aria-label="主导航">
        <RouterLink v-for="item in navItems" :key="item.href" :to="item.href"
          :class="{ current: active(item.href) }" @click="menu = false">{{ item.label }}</RouterLink>
      </nav>
      <div class="actions">
        <button class="search" aria-label="搜索文章和项目" title="搜索 (⌘ / Ctrl + K)" @click="$emit('open', 'search')">
          <Search :size="18" /><kbd>⌘ K</kbd>
        </button>
        <a :href="profile.github" class="icon-btn github" target="_blank" rel="noopener noreferrer" aria-label="GitHub 主页"><Github /></a>
        <button class="icon-btn theme" :aria-label="theme.theme === 'light' ? '切换到夜晚' : '切换到白天'" @click="theme.toggleTheme">
          <Sun class="sun" /><Moon class="moon" />
        </button>
        <button class="icon-btn hamburger" aria-controls="navigation" :aria-expanded="menu" aria-label="导航菜单" @click="menu = !menu">
          <X v-if="menu" /><Menu v-else />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.topbar { position: sticky; top: 0; z-index: 20; background: var(--bg); }
.bar-inner { height: var(--bar); display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); column-gap: 12px; align-items: center; }
.brand { display: inline-flex; min-width: 0; max-width: 100%; justify-self: start; align-items: center; gap: 12px; font: 34px/1 var(--pixel); white-space: nowrap; }
.brand span { overflow: hidden; text-overflow: ellipsis; }
.brand img { flex-shrink: 0; transition: transform .32s var(--ease); }
.brand:hover img { transform: translateY(-4px) rotate(-10deg); }
[data-theme="light"] .brand img { filter: brightness(.6); }
nav, .actions, .search { display: flex; align-items: center; }
nav { gap: clamp(26px, 3vw, 48px); }
nav a { font-weight: 550; padding-block: 9px; position: relative; color: var(--muted); }
nav a.current, nav a:hover { color: var(--accent); }
nav a::after { content: ""; height: 3px; position: absolute; left: 18%; right: 18%; bottom: 1px; background: var(--accent); transform: scaleX(0); transition: transform .25s var(--ease); }
nav a.current::after, nav a:hover::after { transform: scaleX(1); }
.actions { justify-self: end; gap: 6px; }
.search { gap: 14px; padding: 0 10px; min-height: 35px; margin-right: 8px; color: var(--muted); background: var(--surface); border-radius: 7px; }
.search:hover { color: var(--accent); }
kbd { font-family: inherit; font-size: 14px; }
.theme { position: relative; }
.theme svg { position: absolute; transition: transform .5s var(--ease), opacity .3s; }
.moon, [data-theme="light"] .sun { opacity: 0; transform: rotate(100deg) scale(.3); }
[data-theme="light"] .moon { opacity: 1; transform: none; }
.hamburger { display: none; }
@media (max-width: 940px) {
  kbd { display: none; }
  .search { background: none; margin-right: 0; color: var(--ink); }
  nav { gap: 22px; }
  .actions { gap: 0; }
  .brand { font-size: 30px; gap: 8px; }
  .brand img { width: 30px; }
}
@media (max-width: 740px) {
  .bar-inner { display: flex; justify-content: space-between; }
  .hamburger { display: inline-flex; }
  .actions { margin-right: -9px; }
  nav { display: none; position: absolute; top: 100%; left: 0; width: 100%; background: var(--bg); padding: 4px var(--gutter) 20px; }
  nav.opened { display: grid; gap: 3px; animation: appear .24s var(--ease); }
  nav a::after { display: none; }
  nav a.current { background: var(--surface); }
  nav a { padding: 10px 14px; border-radius: 6px; }
}
@media (max-width: 490px) { .github { display: none; } }
</style>
