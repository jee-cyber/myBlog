<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { CornerDownLeft, Search, SquareTerminal, X } from 'lucide-vue-next'
import { articles, articlePath, projects, artwork } from '@/content'
import TerminalEasterEgg from './terminal/TerminalEasterEgg.vue'

const router = useRouter()
const dialog = ref<HTMLDialogElement>()
const mode = ref<'search' | 'terminal'>('search')
const opened = ref(false)
const query = ref('')
const index = ref(0)
const entries = [
  ...articles.map(p => ({ title: p.title, path: articlePath(p.slug), image: p.cover, kind: '文章',
    text: [p.category, p.keywords, p.summary, ...p.chapters.flatMap(c => [c.heading, ...c.paragraphs, c.code?.text])].join(' ') })),
  ...projects.map(p => ({ title: p.name, path: '/projects/#' + p.id, image: p.cover, kind: '项目',
    text: [p.stack, p.intro, p.detail].join(' ') })),
]
const results = computed(() => {
  const words = query.value.trim().toLowerCase().split(/\s+/)
  return entries.filter(e => words.every(w => (e.title + ' ' + e.text).toLowerCase().includes(w)))
})
watch(query, () => { index.value = 0 })
async function show(view: typeof mode.value) {
  opened.value = true
  mode.value = view
  query.value = ''
  index.value = 0
  await nextTick()
  dialog.value?.showModal()
  dialog.value?.querySelector<HTMLInputElement>('input')?.focus()
  dialog.value?.querySelector('.results')?.scrollTo(0, 0)
}
function close() { dialog.value?.close() }
defineExpose({ show, close })
function step(n: number) {
  const count = results.value.length
  if (!count) return
  index.value = (index.value + n + count) % count
  document.getElementById('hit-' + index.value)?.scrollIntoView({ block: 'nearest' })
}
function select(e: KeyboardEvent) {
  if (e.isComposing) return
  const hit = results.value[index.value]
  if (hit) { close(); router.push(hit.path) }
}
</script>

<template>
  <dialog ref="dialog" aria-labelledby="command-title" @close="opened = false" @click.self="close">
    <div v-if="opened" class="window">
      <div class="head">
        <strong id="command-title">{{ mode === 'terminal' ? '终端' : '站内搜索' }}</strong>
        <button class="icon-btn" :aria-label="mode === 'terminal' ? '站内搜索' : '打开终端'"
          @click="show(mode === 'terminal' ? 'search' : 'terminal')">
          <Search v-if="mode === 'terminal'" /><SquareTerminal v-else />
        </button>
        <button class="icon-btn" aria-label="关闭" @click="close"><X /></button>
      </div>
      <TerminalEasterEgg v-if="mode === 'terminal'" @close="close" />
      <template v-else>
        <label class="field">
          <Search :size="19" />
          <input v-model="query" placeholder="搜索文章、正文或项目…" aria-label="搜索内容" role="combobox"
            aria-autocomplete="list" aria-expanded="true" aria-controls="hits" :aria-activedescendant="results.length ? 'hit-' + index : undefined"
            @keydown.down.prevent="step(1)" @keydown.up.prevent="step(-1)" @keydown.enter="select" />
        </label>
        <div id="hits" class="results" role="listbox" aria-label="搜索结果">
          <RouterLink v-for="(entry, i) in results" :id="'hit-' + i" :key="entry.path" role="option"
            :aria-selected="i === index" :to="entry.path" @mousemove="index = i" @click="close">
            <img :src="artwork(entry.image)" alt="" width="52" height="32" loading="lazy" />
            <span>{{ entry.title }}</span><small>{{ entry.kind }}</small><CornerDownLeft v-if="i === index" :size="15" />
          </RouterLink>
          <p v-if="!results.length" role="status">没有匹配项，试试「Agent」或「租约」。</p>
        </div>
      </template>
    </div>
  </dialog>
</template>

<style scoped>
dialog { width: min(620px, 92vw); max-height: 85svh; margin: auto; padding: 0; border: 0; border-radius: 15px; background: var(--surface); color: var(--ink); }
dialog::backdrop { background: rgb(2 6 18 / 72%); }
.head, .field, .results a { display: flex; align-items: center; }
.head { padding: 13px 14px 13px 22px; }
strong { margin-right: auto; font-size: 19px; }
.field { gap: 12px; margin: 0 15px 10px; padding: 12px 16px; border-radius: 8px; background: var(--bg); color: var(--muted); }
input { flex: 1; min-width: 0; color: var(--ink); outline: none; }
.field:focus-within { color: var(--accent); }
.results { max-height: 48svh; overflow: auto; overscroll-behavior: contain; padding: 0 14px 14px; }
.results a { gap: 12px; padding: 12px; border-radius: 6px; }
.results a[aria-selected=true] { color: var(--accent); background: var(--raised); }
.results img { border-radius: 4px; }
small { color: var(--muted); margin-left: auto; flex-shrink: 0; }
p { text-align: center; padding: 30px 8px; }
</style>
