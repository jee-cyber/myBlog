<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bookmark, History, LayoutGrid, List, Orbit, Search, Shuffle, X } from 'lucide-vue-next'
import { articlePath, articles, categories, minutes } from '@/content'
import { useBookmarks } from '@/stores/bookmarks'
import { useReading } from '@/stores/reading'
import ArticleGrid from '@/components/ArticleGrid.vue'
import ArticleSky from '@/components/ArticleSky.vue'

const route = useRoute()
const router = useRouter()
const bookmarks = useBookmarks()
const reading = useReading()
const topics = new Set(articles.map(post => post.category))
const filters = ['全部', ...categories.filter(topic => topics.has(topic)), '已收藏']
const category = computed(() => filters.find(c => c === route.query.topic) ?? '全部')
const views = [
  { key:'grid', label:'封面', icon:LayoutGrid },
  { key:'list', label:'列表', icon:List },
  { key:'stars', label:'星图', icon:Orbit },
]
const view = computed(() => views.find(v => v.key === route.query.view)?.key ?? 'grid')
const history = ref(false)
const query = ref('')
watch(() => route.query.topic, () => { history.value = false })
const posts = computed(() => {
  const entries = history.value ? reading.recent.map(r => r.post) : articles
  const terms = query.value.trim().toLowerCase().split(/\s+/)
  return entries.filter(p => {
    if (!history.value && category.value !== '全部' &&
      (category.value === '已收藏' ? !bookmarks.slugs.includes(p.slug) : p.category !== category.value)) return false
    const text = [p.title,p.category,p.summary,p.keywords].join(' ').toLowerCase()
    return terms.every(t => text.includes(t))
  })
})
function shuffle() {
  const pick = posts.value[Math.floor(Math.random() * posts.value.length)]
  if (pick) router.push(articlePath(pick.slug))
}
function forget() {
  if (window.confirm('清除这台设备上的阅读记录？收藏会保留。')) {
    reading.clear()
    history.value = false
  }
}
</script>

<template>
  <div class="wrap page">
    <div class="heading">
      <h1 class="page-title">文章 <small>{{ posts.length }} 篇</small></h1>
      <div class="views" role="group" aria-label="文章视图">
        <RouterLink v-for="v in views" :key="v.key" :to="{ query:{ ...route.query,view:v.key==='grid'?undefined:v.key } }"
          :aria-current="view===v.key?'true':undefined" :class="{ selected:view===v.key }">
          <component :is="v.icon" :size="17"/>{{ v.label }}
        </RouterLink>
      </div>
    </div>
    <div class="tools">
      <nav aria-label="按主题筛选">
        <RouterLink v-for="filter in filters" :key="filter" @click="history = false"
          :to="{ query: { ...route.query, topic:filter==='全部'?undefined:filter } }"
          :class="{ selected: !history && category === filter }" :aria-current="!history && category === filter ? 'true' : undefined">
          <Bookmark v-if="filter === '已收藏'" :size="16" />{{ filter }}
        </RouterLink>
        <button v-if="reading.recent.length" :class="{ selected: history }" :aria-pressed="history"
          @click="history = !history"><History :size="16"/>足迹</button>
      </nav>
      <div class="lookup">
        <label>
          <Search :size="17"/>
          <input v-model="query" aria-label="筛选文章" placeholder="标题、摘要或关键词" @keydown.esc="query = ''"/>
          <button v-if="query" aria-label="清空筛选词" @click="query = ''"><X :size="17"/></button>
        </label>
        <button class="more" :disabled="!posts.length" @click="shuffle"><Shuffle/>随便读</button>
      </div>
    </div>
    <div v-if="history && reading.recent.length" class="note">
      <span>阅读进度只保存在本机</span>
      <button @click="forget">清除足迹</button>
    </div>
    <p v-if="!articles.length">暂时没有已发布的文章。</p>
    <p v-else-if="!posts.length && query">找不到匹配的文章。<button class="reset" @click="query = ''">清空筛选词</button></p>
    <p v-else-if="!posts.length">还没有收藏的文章。打开文章，点击标题上方的「收藏」即可保存在这台设备上。</p>
    <template v-else-if="view==='stars'">
      <p class="note">每颗星对应一篇文章。点亮星星，看看它讲了什么。</p>
      <ArticleSky :posts="posts"/>
    </template>
    <div v-else-if="view==='list'" class="index arrive">
      <RouterLink v-for="p in posts" :key="p.slug" :to="history ? reading.recent.find(r=>r.post.slug===p.slug)!.to : articlePath(p.slug)">
        <time>{{ p.date }}</time>
        <strong>{{ p.title }}</strong>
        <span>{{ p.category }}</span>
        <small>{{ history ? '继续阅读' : minutes(p)+' 分钟' }}</small>
      </RouterLink>
    </div>
    <ArticleGrid v-else :key="category" class="arrive" :posts="posts" :resume="history" />
  </div>
</template>
<style scoped>
.heading,.tools,.lookup,.views,.note,.lookup label { display:flex; align-items:center; }
.heading,.tools,.note { justify-content:space-between; gap:14px; flex-wrap:wrap; margin-bottom:30px; }
.page-title { margin:0; }
.page-title small { font-size:15px; font-weight:500; color:var(--muted); vertical-align:middle; letter-spacing:0; }
.views { gap:3px; background:var(--surface); padding:4px; border-radius:10px; }
.views a,nav a,nav button { display:inline-flex; align-items:center; gap:6px; border-radius:7px; font-size:15px; color:var(--muted); padding:8px 13px; }
.views .selected { color:var(--accent); background:var(--raised); }
nav { display:flex; gap:7px; flex-wrap:wrap; }
nav a,nav button,.lookup label { background:var(--surface); }
nav a:hover,nav button:hover,.views a:hover,.note button,.reset { color:var(--accent); }
nav .selected,nav .selected:hover { color:var(--on-accent); background:var(--accent); }
.lookup { gap:16px; }
.lookup label { gap:8px; padding:8px 12px; color:var(--muted); font-size:15px; border-radius:7px; }
.lookup label:focus-within { outline:2px solid var(--accent); }
.lookup input { width:158px; color:var(--ink); outline:none; }
.lookup input::placeholder { color:var(--muted); }
.note { font-size:14px; color:var(--muted); margin-bottom:16px; }
.index a { display:grid; grid-template-columns:106px 1fr 105px 74px; gap:16px; padding:20px 0; align-items:baseline; border-bottom:1px solid var(--raised); }
.index strong { font-size:19px; }
.index :is(small,time,span) { font-size:14px; color:var(--muted); }
.index small { text-align:right; }
@media(max-width:1100px) {
  .lookup { width:100%; }
  .lookup label,.lookup input { flex:1; min-width:0; }
}
@media(max-width:740px) {
  .heading { margin-bottom:22px; }
  .tools { margin-bottom:20px; }
  .views a,nav a,nav button { padding:8px 10px; font-size:14px; }
  .lookup input { font-size:16px; }
  .index a { grid-template-columns:auto 1fr auto; gap:6px 16px; padding:16px 0; }
  .index strong { grid-area:1/1/2/4; font-size:17px; }
}
@media(max-width:480px) {
  .views a { padding:7px 6px; font-size:13px; gap:3px; }
  .page-title small { font-size:13px; }
}
</style>
