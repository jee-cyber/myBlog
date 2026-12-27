import { createRouter, createMemoryHistory, createWebHistory } from 'vue-router'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { articlePath, articles } from '@/content'
import { profile } from '@/config/profile'
import Portal from '@/views/Portal.vue'

export function makeRouter() {
  const history = import.meta.env.SSR ? createMemoryHistory : createWebHistory
  return createRouter({
    history: history(import.meta.env.BASE_URL),
    routes: [
      { path: '/', component: Portal, meta: { title: profile.title } },
      { path: '/articles/', component: () => import('@/views/Archive.vue'), meta: { title: '文章' } },
      ...articles.map(post => ({
        path: articlePath(post.slug),
        component: () => import('@/views/Reader.vue'),
        props: { slug: post.slug },
        meta: { title: post.title, description: post.summary, image: post.cover },
      })),
      { path: '/projects/', component: () => import('@/views/Projects.vue'), meta: { title: '项目' } },
      { path: '/about/', component: () => import('@/views/About.vue'), meta: { title: '关于我' } },
      { path: '/lab/', component: () => import('@/views/Lab.vue'), meta: { title: '实验室' } },
      { path: '/:pathMatch(.*)*', component: () => import('@/views/NotFound.vue'), meta: { title: '页面未找到' } },
    ],
    scrollBehavior(to, from, saved) {
      if (saved) return saved
      if (to.hash && document.getElementById(to.hash.slice(1))) {
        const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
        return { el: to.hash, top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }
      }
      if (to.path === from.path && to.fullPath !== from.fullPath) return false
      return { top: 0 }
    },
  })
}

export function pageMeta(route: RouteLocationNormalizedLoaded) {
  return {
    title: `${route.meta.title} | ${profile.blog}`,
    description: String(route.meta.description ?? profile.description),
    url: new URL(route.path.slice(1), profile.site).href,
    image: new URL(`art/${route.meta.image ?? 'night'}.webp`, profile.site).href,
  }
}
