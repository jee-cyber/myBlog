<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDocumentVisibility, useElementVisibility } from '@vueuse/core'
import { ArrowRight, ChevronLeft, ChevronRight, Shuffle } from 'lucide-vue-next'
import { articlePath, artwork, categories, minutes, type articles } from '@/content'

const props = defineProps<{ posts: typeof articles }>()
const sky = ref<HTMLElement>()
const onScreen = useElementVisibility(sky)
const visibility = useDocumentVisibility()
const current = ref(0)
const post = computed(() => props.posts[current.value])
const shades = ['#64ffd6', '#ffae68', '#82caff', '#ff98be', '#d2acff', '#f3e678']
const tint = (category: string) => shades[categories.indexOf(category) % shades.length]
const pageSize = 42
const stars = Array.from({ length: 145 }, (_, i) => ({
  x: (i * 367 + i * i * 13) % 997, y: (i * 491 + i * i * 7) % 661,
}))
// Each orbit has a fixed capacity. A new sheet keeps the hit areas usable on phones.
const orbits = [{r: 19, n: 8}, {r: 32, n: 14}, {r: 45, n: 20}]
const sheet = computed(() => Math.floor(current.value / pageSize))
const planets = computed(() => {
  const start = sheet.value * pageSize
  const batch = props.posts.slice(start, start + pageSize)
  let offset = 0
  return orbits.flatMap(({r, n}, ring) => {
    const count = Math.min(n, Math.max(0, batch.length - offset))
    return Array.from({length: count}, (_, i) => {
      const angle = i * 2 * Math.PI / count - Math.PI / 2 + ring * .78
      const x = 50 + r * Math.cos(angle)
      const y = 50 + r * Math.sin(angle)
      const p = batch[offset]
      return { p, x, y, index: start + offset++ }
    })
  })
})
function step(n: number) {
  current.value = (current.value + props.posts.length + n) % props.posts.length
}
function shuffle() {
  step(1 + Math.floor(Math.random() * (props.posts.length - 1)))
}
watch(() => props.posts, () => { current.value = 0 })
</script>
<template>
  <div v-if="post" ref="sky" class="observatory arrive" :class="{ still: !onScreen || visibility !== 'visible' }">
    <div class="skybox">
      <svg class="sky" viewBox="0 0 1000 666" preserveAspectRatio="none" aria-hidden="true">
        <rect v-for="({x,y}, i) in stars" :key="i" :x="x" :y="y" :width="i%3+1" :height="i%3+1"
          fill="#bbdbff" :opacity="(i%6+2)/9"/>
        <ellipse v-for="{r} in orbits" :key="r" cx="500" cy="333" :rx="10*r" :ry="6.66*r"
          fill="none" stroke="#8aaff8" stroke-opacity=".28" stroke-width="1.4" stroke-dasharray="4 6"/>
      </svg>
      <div class="planet" aria-hidden="true">
        <svg viewBox="0 0 64 48" shape-rendering="crispEdges">
          <path fill="#5251ad" d="M9 29H4v3H1v5h3v2h13v-3h8v-4h8v-4h9v-4h9v-5h7v-4h4V9h-3V7H46v3h-7v3h15v3z"/>
          <path fill="#656ae4" d="M25 5h14v3h5v4h4v6h3v13h-3v6h-5v4h-6v2H25v-3h-6v-4h-4v-7h-2V17h3v-5h4V8h5z"/>
          <path fill="#44cadd" d="M25 5h14v3h5v4h-3v3h-6v3h-7v4h-8v5h-7V17h3v-5h4V8h5zm-6 29h9v-4h5v5h-4v3H19z"/>
          <path fill="#94ffe4" d="M25 5h14v3h-7v3h-9v4h-7v-3h4V8h5zM13 19h10v3H13z"/>
          <path fill="#272268" d="M48 26h3v5h-3v6h-5v4h-6v2H25v-3h9v-4h6v-4h5v-3h3z"/>
          <path fill="#ffc197" d="M2 34h10v-2h8v-3h8v-3h6v-3h7v-3h6v-3h6v-4h4v-3h4v5h-4v4h-5v3h-6v3h-6v3h-7v3h-7v3h-8v3H4v-1H2z"/>
          <path fill="#fff4c7" d="M12 32h8v-3h8v-3h6v-3h7v-3h6v-3h6v2h-5v3h-6v3h-7v3h-6v3h-8v3h-9z"/>
        </svg>
      </div>
      <button v-for="{p,x,y,index} in planets" :key="p.slug" class="star"
        :style="{left:x+'%', top:y+'%', '--star':tint(p.category), '--delay':-index*.49+'s'}"
        :aria-label="p.title" :aria-pressed="index === current" :title="p.title"
        @click="current = index"><i/></button>
    </div>
    <div class="legend">
      <span v-for="name in categories.filter(c => posts.some(p => p.category === c))" :key="name">
        <i :style="{background:tint(name)}"/>{{ name }}
      </span>
    </div>
    <div class="info">
      <div class="stepper">
        <button class="icon-btn" aria-label="上一颗星" :disabled="posts.length===1" @click="step(-1)"><ChevronLeft/></button>
        <span>{{ String(current + 1).padStart(2,'0') }} / {{ posts.length }}</span>
        <button class="icon-btn" aria-label="下一颗星" :disabled="posts.length===1" @click="step(1)"><ChevronRight/></button>
        <button class="more" :disabled="posts.length===1" @click="shuffle"><Shuffle/>随机选星</button>
      </div>
      <RouterLink :key="post.slug" :to="articlePath(post.slug)" class="chosen" aria-live="polite">
        <img :src="artwork(post.cover)" alt="" />
        <small>{{ post.category }} · {{ minutes(post) }} 分钟阅读</small>
        <h2>{{ post.title }}</h2>
        <p>{{ post.summary }}</p>
        <strong>阅读这篇 <ArrowRight :size="18"/></strong>
      </RouterLink>
    </div>
    <div v-if="posts.length > pageSize" class="sheets" aria-label="星图分页">
      <button v-for="n in Math.ceil(posts.length/pageSize)" :key="n" :aria-pressed="n-1===sheet"
        @click="current = (n-1)*pageSize">星区 {{ n }}</button>
    </div>
  </div>
</template>
<style scoped>
.observatory { display:grid; grid-template-columns:minmax(0,1fr) 32%; background:#080e25; border-radius:16px; color:#f2f6ff; overflow:hidden; align-items:center; }
.skybox { position:relative; width:96%; margin:auto; aspect-ratio:1.55; background:radial-gradient(ellipse at 50% 50%, #242858 0, #111937 44%, transparent 70%); align-self:end; }
.sky { position:absolute; inset:0; width:100%; height:100%; }
.planet { position:absolute; width:18%; left:41%; top:50%; transform:translateY(-50%); }
.planet svg { animation:bob 5s ease-in-out infinite; width:100%; }
@keyframes bob { 50% { transform:translateY(-5%); } }
.star { position:absolute; translate:-50% -50%; display:grid; place-items:center; height:clamp(28px,4vw,48px); aspect-ratio:1; border-radius:50%; color:var(--star); }
.star i { width:35%; height:35%; background:currentColor; clip-path:polygon(40% 0,60% 0,60% 25%,75% 25%,75% 40%,100% 40%,100% 60%,75% 60%,75% 75%,60% 75%,60% 100%,40% 100%,40% 75%,25% 75%,25% 60%,0 60%,0 40%,25% 40%,25% 25%,40% 25%); }
.star::after, .star::before { content:''; position:absolute; inset:10%; border-radius:50%; }
.star::after { background:radial-gradient(closest-side, currentColor,transparent); animation:pulse 4s var(--delay) infinite; opacity:.45; }
.star[aria-pressed=true]::before { border:1.5px solid currentColor; }
.star:hover i, .star:focus-visible i, .star[aria-pressed=true] i { transform:scale(1.5); }
.star[aria-pressed=true]::after { animation:none; opacity:.75; }
@keyframes pulse { 50% { transform:scale(1.6); opacity:.1; } }
.still .star::after, .still svg { animation-play-state:paused; }
.legend,.legend span,.stepper,.chosen strong,.sheets { display:flex; align-items:center; }
.legend,.sheets { justify-content:center; flex-wrap:wrap; gap:10px 22px; color:#cedcf6; font-size:14px; padding:14px; align-self:start; }
.legend i { width:7px; height:7px; margin-right:7px; }
.info { grid-row:1/3; grid-column:2; background:#111d36; padding:16px clamp(20px,2vw,32px) 30px; align-self:stretch; }
.stepper { gap:4px; margin:0 -8px 14px; font-variant-numeric:tabular-nums; }
.stepper .more { margin-left:auto; color:#acecda; padding-right:8px; }
.stepper button:hover,.sheets button[aria-pressed=true] { color:#55f3c4; background:#1e3350; }
.chosen { display:block; animation:fade-in .32s both; }
.chosen img { width:100%; aspect-ratio:1.85; object-fit:cover; border-radius:9px; }
.chosen small { display:block; color:#acc0dd; margin:20px 0 6px; font-size:14px; }
.chosen h2 { font-size:clamp(20px,1.7vw,25px); color:white; }
.chosen p { color:#c6d5ee; font-size:15px; margin:12px 0 18px; }
.chosen strong { color:#55f3c4; gap:8px; }
.chosen:hover h2 { color:#55f3c4; }
.sheets { grid-area:3/1; }
.sheets button { padding:6px 12px; border-radius:6px; }
@media(max-width:1050px) {
  .observatory { grid-template-columns:1fr 35%; }
  .skybox { aspect-ratio:1.15; }
}
@media(max-width:820px) {
  .observatory { grid-template-columns:100%; }
  .info { grid-area:auto; }
  .skybox { aspect-ratio:1.65; margin-top:8px; }
  .chosen img { width:32%; float:left; margin:0 20px 12px 0; }
  .chosen small { margin:0 0 4px; }
  .sheets {grid-area:3/1;}
  .info {grid-area:4/1;}
}
@media(max-width:620px) {
  .skybox { aspect-ratio:1.14; }
  .planet { width:22%; left:39%; }
  .legend { gap:6px 12px; padding:8px 4px 14px; font-size:12px; }
  .chosen img { width:28%; margin-right:12px; }
  .chosen h2 { font-size:18px; }
  .chosen p { clear:both; font-size:14px; }
  .info { padding:8px 18px 20px; }
  .stepper { margin-bottom:8px; }
  .star { height:min(8vw,34px); }
}
</style>
