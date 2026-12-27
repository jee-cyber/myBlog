<script setup lang="ts">
import { computed, ref } from 'vue'
import { useClipboard, useWindowScroll, useWindowSize, useResizeObserver } from '@vueuse/core'
import { ArrowLeft, ArrowRight, Bookmark, Check, Copy, FlaskConical, Link2, List } from 'lucide-vue-next'
import { useBookmarks } from '@/stores/bookmarks'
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
const bookmarks = useBookmarks()
const saved = computed(() => bookmarks.slugs.includes(post.slug))
const next = articles[(index + 1) % articles.length]
const { y } = useWindowScroll()
const { height } = useWindowSize()
const reader = ref<HTMLElement>()
const bottom = ref(0)
const headings = ref<number[]>([])
useResizeObserver(reader, () => {
  if (!reader.value) return
  bottom.value = reader.value.getBoundingClientRect().bottom + window.scrollY
  headings.value = [...reader.value.querySelectorAll('h2')].map(h => h.getBoundingClientRect().top + window.scrollY)
})
const progress = computed(() => Math.min(1, y.value / Math.max(1, bottom.value - height.value)))
const chapter = computed(() => Math.max(0, headings.value.filter(n => n < y.value + height.value * .35).length - 1))
const { copy, copied, text } = useClipboard({ legacy: true })
const failed = ref(false)
const { copy: share, copied: shared } = useClipboard({ legacy: true })
const shareFailed = ref(false)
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
  <div class="wrap page reading">
    <div class="progress" aria-hidden="true" :style="{ transform: 'scaleX(' + progress + ')' }" />
    <article ref="reader">
      <div class="reading-bar">
        <RouterLink class="more" to="/articles/"><ArrowLeft />全部文章</RouterLink>
        <button class="more" :class="{ selected: saved }" :aria-pressed="saved" @click="bookmarks.toggle(slug)">
          <Bookmark :fill="saved ? 'currentColor' : 'none'" />{{ saved ? '已收藏' : '收藏' }}
        </button>
        <button class="more" @click="sharePage">
          <template v-if="shared"><Check />已复制</template>
          <template v-else><Link2 />复制链接</template>
        </button>
      </div>
      <small v-if="bookmarks.temporary">浏览器存储不可用，收藏仅在本次访问中保留。</small>
      <small v-if="shareFailed">复制失败，请复制浏览器地址栏中的链接。</small>
      <h1>{{ post.title }}</h1>
      <div class="info">
        <RouterLink :to="{ path: '/articles/', query: { topic: post.category } }">{{ post.category }}</RouterLink>
        <time :datetime="post.date">{{ post.date }}</time>
        <span>{{ minutes(post) }} 分钟阅读</span>
      </div>
      <img class="art" :src="artwork(post.cover)" alt="" width="834" height="469" />
      <details class="mobile-toc">
        <summary><List :size="19" />文章目录</summary>
        <RouterLink v-for="(part, i) in post.chapters" :key="i" :to="{ hash: '#part-' + i }">{{ part.heading }}</RouterLink>
      </details>
      <section v-for="(part, i) in post.chapters" :key="i">
        <h2 :id="'part-' + i">{{ part.heading }}</h2>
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
      </section>
      <RouterLink v-if="['agent','camera'].includes(slug)" class="btn primary"
        :to="{ path: '/lab/', query: { demo: slug } }"><FlaskConical />去实验室试一试</RouterLink>
      <RouterLink v-if="articles.length > 1" class="next" :to="articlePath(next.slug)">
        <span>下一篇 <ArrowRight :size="18" /></span>
        <strong>{{ next.title }}</strong>
      </RouterLink>
    </article>
    <aside>
      <nav aria-label="文章目录">
        <strong>文章目录</strong>
        <RouterLink v-for="(part, i) in post.chapters" :key="i" :to="{ hash: '#part-' + i }"
          :class="{ selected: chapter === i }">{{ part.heading }}</RouterLink>
      </nav>
    </aside>
  </div>
</template>

<style scoped>
.reading { display: grid; grid-template-columns: minmax(0, 740px) 220px; justify-content: center; gap: 7%; padding-top: 38px; }
.reading-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 16px; }
.reading-bar a { margin-right: auto; }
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
h2 { font-size: clamp(21px, 2vw, 26px); margin: 44px 0 18px; }
p { font-size: 17px; line-height: 2; margin-bottom: 18px; overflow-wrap: anywhere; }
.snippet { background: #10192b; border-radius: 10px; color: #edf5ff; }
.tools, .next span { display: flex; align-items: center; gap: 9px; }
.tools { justify-content: space-between; font-size: 14px; padding: 6px 18px; color: #aab8d1; }
.tools button { color: inherit; }
.tools button:hover { color: #55f3c4; }
pre { overflow-x: auto; padding: 2px 20px 24px; line-height: 1.75; font-size: 14px; }
code :deep(.hljs-string) { color: #79f1c8; }
code :deep(.hljs-keyword), code :deep(.hljs-literal) { color: #ffa4cb; }
code :deep(.hljs-number), code :deep(.hljs-title) { color: #ffda90; }
code :deep(.hljs-built_in) { color: #7fd7ff; }
.next { display: block; margin-top: 54px; padding: 22px 26px; background: var(--surface); border-radius: 10px; }
.next span { color: var(--muted); font-size: 14px; margin-bottom: 5px; }
.next strong { font-size: 20px; }
@media (max-width: 980px) {
  .reading { grid-template-columns: minmax(0, 740px); }
  aside { display: none; }
  .mobile-toc { display: block; }
}
@media (max-width: 370px) { .reading-bar { gap: 9px; } .reading-bar .more { gap: 4px; font-size: 13px; } }
</style>
