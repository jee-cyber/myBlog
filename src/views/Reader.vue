<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useClipboard, useEventListener, useWindowScroll, useWindowSize, useResizeObserver } from '@vueuse/core'
import { ArrowLeft, ArrowRight, Bookmark, Check, Copy, FlaskConical, Link2, List, Maximize, Minimize, Minus, Plus } from 'lucide-vue-next'
import { useBookmarks } from '@/stores/bookmarks'
import { parseDocument } from '@/content/markdown'
import '@/content/markdown.css'
import { useReading } from '@/stores/reading'
import highlighter from 'highlight.js/lib/core'
import typescript from 'highlight.js/lib/languages/typescript'
import { articles, articlePath, minutes, artwork } from '@/content'

highlighter.registerLanguage('typescript', typescript)
const props = defineProps<{ slug: string }>()
const index = articles.findIndex(p => p.slug === props.slug)
const post = articles[index]
const snippets = post.chapters.map(({ code }) => code && highlighter.getLanguage(code.lang)
  ? highlighter.highlight(code.text, { language: code.lang }).value
  : '')
const documentBody = post.markdown !== undefined ? parseDocument(post.markdown, true) : undefined
const diagram = ref<HTMLDialogElement>()
async function markdownAction(e: MouseEvent) {
  const target = e.target as Element
  const button = target.closest('button[data-copy-code]')
  if (button) {
    const code = button.closest('.md-code')?.querySelector('code')?.textContent
    if (code) {
      await copyCode(code)
      button.textContent = failed.value ? '请手动复制' : '已复制'
      setTimeout(() => { button.textContent = '复制代码' }, 1800)
    }
  }
  const svg = target.closest('.flow-diagram')?.querySelector('svg')
  if (svg && diagram.value) {
    diagram.value.querySelector('.diagram-inner')?.replaceChildren(svg.cloneNode(true))
    diagram.value.showModal()
  }
}
const bookmarks = useBookmarks()
const reading = useReading()
const saved = computed(() => bookmarks.slugs.includes(post.slug))
const next = articles[(index + 1) % articles.length]
const keywords = (value: string) => new Set(value.toLowerCase().split(/[\s,，、]+/).filter(Boolean))
const terms = keywords(post.keywords)
const related = articles
  .filter(p => p !== post && p !== next)
  .map(p => ({ post: p, score: (p.category === post.category ? 2 : 0)
    + [...keywords(p.keywords)].filter(word => terms.has(word)).length }))
  .filter(item => item.score > 0)
  .sort((a, b) => b.score - a.score)
  .slice(0, 3)
  .map(item => item.post)

const immersive = ref(false)
const fontKey = 'jee-reader-size'
const fontSize = ref(17)
onMounted(async () => {
  try {
    const savedSize = Number(localStorage.getItem(fontKey))
    if (Number.isInteger(savedSize) && savedSize >= 15 && savedSize <= 21) fontSize.value = savedSize
  } catch { /* The default size is usable without storage. */ }
  await nextTick()
  // On a cold client-side load the router can resolve the hash before the headings exist.
  if (!window.scrollY && /^#part-\d+$/.test(location.hash)) {
    document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }
})
function resizeText(size: number) {
  fontSize.value = size
  try { localStorage.setItem(fontKey, String(size)) } catch { /* Keep the current size in memory. */ }
}
useEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented && !document.querySelector('dialog[open]')) {
    immersive.value = false
  }
})

const route = useRoute()
const { y, arrivedState, measure } = useWindowScroll()
const { height } = useWindowSize()
const reader = ref<HTMLElement>()
const bottom = ref(0)
const headings = ref<number[]>([])
const anchorTop = ref(0)
function measureChapters() {
  if (!reader.value) return
  const sections = [...reader.value.querySelectorAll('.chapter')]
  anchorTop.value = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  bottom.value = (sections[sections.length - 1] ?? reader.value).getBoundingClientRect().bottom + window.scrollY
  headings.value = sections.map(section => section.getBoundingClientRect().top + window.scrollY)
  measure()
}
useResizeObserver(reader, measureChapters)
const progress = computed(() => Math.max(0, Math.min(1, y.value / Math.max(1, bottom.value - height.value))))
const chapter = computed(() => {
  if (y.value <= 0) return -1
  // A short final chapter may never reach the reading line, especially on large screens.
  if (arrivedState.bottom) {
    const target = Number(/^#part-(\d+)$/.exec(route.hash)?.[1])
    return headings.value[target] >= y.value + anchorTop.value - 1 ? target : headings.value.length - 1
  }
  const line = y.value + Math.max(anchorTop.value + 1, height.value * .35)
  return headings.value.filter(n => n <= line).length - 1
})
watch(chapter, i => {
  if (i >= 0) reading.remember(post.slug, i)
})
// Removing the cover or changing the text size above the viewport should not lose the current section.
watch([immersive, fontSize], async () => {
  const heading = document.getElementById('part-' + chapter.value)
  if (!heading) return
  const top = heading.getBoundingClientRect().top
  await nextTick()
  if (!heading.isConnected) return
  window.scrollBy(0, heading.getBoundingClientRect().top - top)
  measureChapters()
})
const { copy, copied, text } = useClipboard({ legacy: true })
const failed = ref(false)
const { copy: share, copied: shared } = useClipboard({ legacy: true })
const shareFailed = ref(false)
const { copy: copyPart, copied: partCopied, text: partLink } = useClipboard({ legacy: true })
const partFailed = ref(-1)
async function sharePart(i: number) {
  partFailed.value = -1
  const url = new URL(location.href)
  url.hash = 'part-' + i
  try { await copyPart(url.href) } catch { partFailed.value = i }
}
async function sharePage() {
  shareFailed.value = false
  try { await share(location.href) } catch { shareFailed.value = true }
}
async function copyCode(code: string) {
  failed.value = false
  try { await copy(code) } catch { failed.value = true }
}
</script>

<template>
  <div class="wrap page reading" :class="{ immersive }" :style="{ '--article-size': fontSize + 'px' }">
    <div class="progress" aria-hidden="true" :style="{ transform: 'scaleX(' + progress + ')' }" />
    <article ref="reader">
      <div class="reading-bar">
        <div v-show="!immersive" class="reading-actions">
          <RouterLink class="more" to="/articles/"><ArrowLeft />全部文章</RouterLink>
          <button class="more" :class="{ selected: saved }" :aria-pressed="saved" @click="bookmarks.toggle(slug)">
            <Bookmark :fill="saved ? 'currentColor' : 'none'" />{{ saved ? '已收藏' : '收藏' }}
          </button>
          <button class="more" @click="sharePage">
            <template v-if="shared"><Check />已复制</template>
            <template v-else><Link2 />复制链接</template>
          </button>
        </div>
        <div class="preferences">
          <div class="size-controls" role="group" aria-label="正文字号">
            <button class="icon-btn" aria-label="减小字号" title="减小字号" :disabled="fontSize <= 15" @click="resizeText(fontSize - 1)"><Minus /></button>
            <button class="reset" :aria-label="'当前字号 ' + fontSize + '，恢复默认字号'" title="恢复默认字号" @click="resizeText(17)">{{ fontSize }} px</button>
            <button class="icon-btn" aria-label="增大字号" title="增大字号" :disabled="fontSize >= 21" @click="resizeText(fontSize + 1)"><Plus /></button>
          </div>
          <button class="more" :aria-pressed="immersive" :title="immersive ? '退出沉浸阅读 (Esc)' : '沉浸阅读'" @click="immersive = !immersive">
            <template v-if="immersive"><Minimize />退出沉浸</template>
            <template v-else><Maximize />沉浸阅读</template>
          </button>
        </div>
      </div>
      <small v-if="bookmarks.temporary">浏览器存储不可用，收藏仅在本次访问中保留。</small>
      <small v-if="shareFailed">复制失败，请复制浏览器地址栏中的链接。</small>
      <h1>{{ post.title }}</h1>
      <div class="info">
        <RouterLink :to="{ path: '/articles/', query: { topic: post.category } }">{{ post.category }}</RouterLink>
        <time :datetime="post.date">{{ post.date }}</time>
        <span>{{ minutes(post) }} 分钟阅读</span>
      </div>
      <img v-show="!immersive" class="art" :src="artwork(post.cover)" alt="" width="834" height="469" />
      <details class="mobile-toc">
        <summary><List :size="19" />文章目录</summary>
        <RouterLink v-for="(part, i) in post.chapters" :key="i" :to="{ hash: '#part-' + i }">{{ part.heading }}</RouterLink>
      </details>
      <section v-for="(part, i) in post.chapters" :key="i" class="chapter">
        <div class="chapter-heading">
          <h2 :id="'part-' + i">{{ part.heading }}</h2>
          <button class="icon-btn anchor" :aria-label="'复制章节链接 · ' + part.heading" title="复制章节链接" @click="sharePart(i)">
            <Check v-if="partCopied && partLink.endsWith('#part-' + i)" class="selected" />
            <Link2 v-else />
          </button>
        </div>
        <small v-if="partFailed === i" role="status">复制失败，可在目录中点击章节后复制地址栏链接。</small>
        <div v-if="documentBody" class="md-body" @click="markdownAction" v-html="documentBody.blocks[i]?.html" />
        <template v-else>
        <p v-for="(line, j) in part.paragraphs" :key="j">{{ line }}</p>
        <div v-if="part.code" class="snippet">
          <div class="tools">
            <span>{{ part.code.lang }}</span>
            <button class="more" @click="copyCode(part.code.text)">
              <template v-if="copied && text === part.code.text"><Check />已复制</template>
              <template v-else><Copy />{{ failed ? '请手动复制' : '复制代码' }}</template>
            </button>
          </div>
          <pre tabindex="0"><code v-if="snippets[i]" v-html="snippets[i]"></code><code v-else>{{ part.code.text }}</code></pre>
        </div>
        </template>
      </section>
      <dialog v-if="documentBody" ref="diagram" class="diagram-popup" aria-label="放大流程图" @click.self="diagram?.close()">
        <button class="btn secondary" @click="diagram?.close()">关闭</button>
        <div class="diagram-inner"/>
      </dialog>
      <RouterLink v-if="['agent','camera','pixel-sequencer'].includes(slug)" class="btn primary"
        :to="{ path: '/lab/', query: { demo: slug } }"><FlaskConical />去实验室试一试</RouterLink>
      <RouterLink v-if="articles.length > 1" class="next" :to="articlePath(next.slug)">
        <span>下一篇 <ArrowRight :size="18" /></span>
        <strong>{{ next.title }}</strong>
      </RouterLink>
      <div v-if="!immersive && related.length" class="related">
        <h2>相关阅读</h2>
        <div class="suggestions">
          <RouterLink v-for="item in related" :key="item.slug" :to="articlePath(item.slug)">
            <img :src="artwork(item.cover)" alt="" width="834" height="469" loading="lazy" />
            <strong>{{ item.title }}</strong>
          </RouterLink>
        </div>
      </div>
    </article>
    <aside>
      <nav aria-label="文章目录">
        <strong>文章目录</strong>
        <RouterLink v-for="(part, i) in post.chapters" :key="i" :to="{ hash: '#part-' + i }"
          :class="{ selected: Math.max(0, chapter) === i }">{{ part.heading }}</RouterLink>
      </nav>
    </aside>
  </div>
</template>

<style scoped>
.diagram-popup { margin:auto; border:0; border-radius:12px; width:min(96vw,1200px); padding:14px; color:var(--ink); background:var(--surface); }
.diagram-popup::backdrop { background:#04091ec9; }
.diagram-popup button { display:flex; margin:0 0 12px auto; }
.diagram-inner { overflow:auto; background:white; border-radius:8px; }
.diagram-inner :deep(svg) { width:100%; min-width:900px; height:auto; }
.md-body :deep(.flow-diagram) { cursor:zoom-in; }
.reading { display: grid; grid-template-columns: minmax(0, 740px) 220px; justify-content: center; gap: 7%; padding-top: 38px; }
.reading-bar, .reading-actions, .preferences, .size-controls { display: flex; align-items: center; gap: 16px; }
.reading-bar { flex-wrap: wrap; row-gap: 8px; }
.reading-actions { flex: 1; }
.reading-bar a { margin-right: auto; }
.size-controls { gap: 0; border-radius: 7px; background: var(--surface); color: var(--muted); }
.size-controls .icon-btn svg { width: 16px; }
.size-controls .icon-btn:enabled:hover { background: var(--raised); }
.reset { font-size: 14px; min-height: 40px; width: 48px; font-variant-numeric: tabular-nums; }
.preferences .more:hover svg { transform: none; }
:global(#app:has(.reading.immersive) > .topbar),
:global(#app:has(.reading.immersive) > footer) { display: none; }
.reading.immersive { grid-template-columns: minmax(0, 740px); padding-top: 62px; }
.immersive .reading-bar { background: var(--bg); position: fixed; inset: 0 0 auto; z-index: 9; padding-block: 10px; }
.immersive .reading-bar .preferences { width: min(740px, 100% - 2 * var(--gutter)); margin-inline: auto; justify-content: space-between; }
.immersive .progress { top: 0; }
.immersive aside { display: none; }
.immersive .mobile-toc { display: block; margin-top: 24px; }
.mobile-toc { display: none; background: var(--surface); padding: 12px 18px; border-radius: 8px; }
summary { cursor: pointer; }
summary svg { display: inline-block; vertical-align: middle; margin-right: 8px; }
.mobile-toc a { display: block; margin-top: 12px; color: var(--muted); }
.progress { position: fixed; top: var(--bar); inset-inline: 0; height: 3px; background: var(--accent); transform-origin: left; z-index: 10; }
nav { display: grid; gap: 16px; position: sticky; top: calc(var(--bar) + 56px); padding-top: 12px; }
nav a, .info { font-size: 15px; color: var(--muted); }
nav a:hover, .selected, .info a { color: var(--accent); }
h1 { font-size: clamp(29px, 3vw, 42px); letter-spacing: -.025em; margin: 20px 0; }
.info { display: flex; flex-wrap: wrap; column-gap: 18px; }
.art { width: 100%; border-radius: 12px; margin-block: 32px; }
h2 { font-size: clamp(21px, 2vw, 26px); }
.chapter { margin-top: 44px; }
.chapter-heading { display: flex; align-items: center; gap: 6px; margin-bottom: 16px; }
.anchor { color: var(--muted); }
.anchor svg { width: 17px; }
p { font-size: var(--article-size); line-height: 2; margin-bottom: 18px; overflow-wrap: anywhere; }
.snippet { background: #10192b; border-radius: 10px; color: #edf5ff; }
.tools, .next span { display: flex; align-items: center; gap: 9px; }
.tools { justify-content: space-between; font-size: 14px; padding: 6px 18px; color: #aab8d1; }
.tools button { color: inherit; }
.tools button:hover { color: #55f3c4; }
pre { overflow-x: auto; padding: 2px 20px 24px; line-height: 1.75; font-size: max(14px, calc(var(--article-size) - 3px)); }
code :deep(.hljs-string) { color: #79f1c8; }
code :deep(.hljs-keyword), code :deep(.hljs-literal) { color: #ffa4cb; }
code :deep(.hljs-number), code :deep(.hljs-title) { color: #ffda90; }
code :deep(.hljs-built_in) { color: #7fd7ff; }
.next { display: block; margin-top: 54px; padding: 22px 26px; background: var(--surface); border-radius: 10px; }
.next span { color: var(--muted); font-size: 14px; margin-bottom: 5px; }
.next strong { font-size: 20px; }
.related { margin-top: 48px; }
.suggestions { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; margin-top: 20px; }
.suggestions a { display: flex; flex-direction: column; gap: 12px; line-height: 1.5; }
.suggestions img { width: 100%; aspect-ratio: 16 / 9; border-radius: 12px; object-fit: cover; }
@media (max-width: 980px) {
  .reading { grid-template-columns: minmax(0, 740px); }
  aside { display: none; }
  .mobile-toc { display: block; }
}
@media (max-width: 690px) {
  .reading-bar { display: grid; }
  .preferences { justify-content: space-between; }
  .suggestions { grid-template-columns: 1fr; gap: 16px; }
  .suggestions a { flex-direction: row; align-items: center; }
  .suggestions img { flex: 0 0 auto; width: min(33%, 144px); border-radius: 8px; }
}
@media (max-width: 370px) { .reading-actions { gap: 9px; } .reading-bar .more { gap: 4px; font-size: 13px; } }
</style>
