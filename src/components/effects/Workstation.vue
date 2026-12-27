<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useDocumentVisibility, useElementVisibility, usePreferredReducedMotion } from '@vueuse/core'
import { CloudRain, Pause, Play, Snowflake, Sparkles, Sun } from 'lucide-vue-next'
import { artwork } from '@/content'
import { useThemeStore } from '@/stores/theme'
import WindowWeather from './WindowWeather.vue'

const theme = useThemeStore()
const scene = ref<HTMLElement>()
const paused = ref(false)
const reduce = usePreferredReducedMotion()
const visible = useElementVisibility(scene)
const tab = useDocumentVisibility()
const running = computed(() => !paused.value && visible.value && tab.value === 'visible' && reduce.value !== 'reduce')
const choices = [
  { key: 'clear', label: '晴天', icon: Sun },
  { key: 'rain', label: '细雨', icon: CloudRain },
  { key: 'snow', label: '飘雪', icon: Snowflake },
  { key: 'glow', label: '流萤', icon: Sparkles },
] as const
type Weather = typeof choices[number]['key']
const weather = ref<Weather>('glow')
const weatherKey = 'neural-forge-weather'
onMounted(() => {
  try {
    const saved = localStorage.getItem(weatherKey)
    weather.value = choices.find(item => item.key === saved)?.key ?? weather.value
  } catch { /* Keep the scene usable when storage is unavailable. */ }
})
function selectWeather(value: Weather) {
  weather.value = value
  try { localStorage.setItem(weatherKey, value) } catch { /* Session only. */ }
}
const stars = [
  [3, 24], [9, 11], [19, 7], [27, 15], [33, 8], [36, 28], [34, 49],
  [23, 81], [5, 71], [11, 80], [27, 70], [30, 90], [37, 65], [1, 52],
  [57, 17], [61, 21], [69, 9], [72, 15], [77, 7], [85, 15], [92, 10],
]
const hearts = ref(0)
let timer: ReturnType<typeof setTimeout>
function petCat() {
  hearts.value++
  clearTimeout(timer)
  timer = setTimeout(() => { hearts.value = 0 }, 1400)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div ref="scene" class="workstation" :class="{ stopped: !running }">
    <div class="scene">
      <Transition name="daylight">
        <img :key="theme.theme" class="room" :src="artwork(theme.theme === 'light' ? 'day' : 'night')"
          width="2043" height="770" alt="窗边的程序员戴着耳机写代码，橘猫在一旁眺望城市" fetchpriority="high" />
      </Transition>
      <div class="sky" aria-hidden="true">
        <i v-for="([x,y], i) in stars" :key="i" class="star" :style="{
          left: x + '%', top: y + '%', animationDelay: -i * .74 + 's', animationDuration: 2 + i % 4 + 's'
        }" />
        <svg class="meteor" viewBox="0 0 80 32"><path fill="currentColor" d="M0 28h5v4H0zM5 26h5v3H5zM10 24h5v3h-5zM15 22h5v3h-5zM20 20h5v2h-5zM25 18h5v2h-5zM30 16h5v2h-5zM35 14h5v1h-5zM40 12h5v1h-5zM45 10h5v1h-5zM50 8h5v1h-5zM55 6h4v1h-4zM60 4h4v1h-4zM65 2h3v1h-3z"/></svg>
      </div>
      <WindowWeather v-if="weather !== 'clear'" :weather="weather" :running="running" :day="theme.theme === 'light'" />
      <button class="celestial" :aria-label="theme.theme === 'dark' ? '点击月亮迎接日出' : '点击太阳进入夜晚'" @click="theme.toggleTheme" />
      <div v-if="theme.theme === 'light' && (weather === 'clear' || weather === 'glow')" class="petals" aria-hidden="true">
        <i v-for="n in 9" :key="n" :style="{ left: 59 + n * 4 + '%', animationDelay: n * -1.6 + 's' }" />
      </div>
      <i class="beacon" aria-hidden="true" />
      <i class="caret" aria-hidden="true" />
      <button class="cat" aria-label="摸摸橘猫" title="摸摸橘猫" @click="petCat">
        <span v-if="hearts" :key="hearts" role="status" aria-label="喵！">
          <svg v-for="i in 3" :key="i" viewBox="0 0 11 10"><path fill="#ff7791" d="M1 0h3v1h1v1h1V1h1V0h3v1h1v4h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V1h1z"/><path fill="white" d="M2 1h2v1H2zm-1 1h1v2H1z"/></svg>
        </span>
      </button>
      <button class="monitor" aria-label="从显示器打开终端" title="打开终端" @click="$emit('terminal')" />
    </div>
    <div class="scene-controls">
      <div role="group" aria-label="窗外天气" class="weather">
        <button v-for="item in choices" :key="item.key" :aria-pressed="weather === item.key"
          :title="item.label" :aria-label="item.label" @click="selectWeather(item.key)">
          <component :is="item.icon" aria-hidden="true" />
          <span>{{ item.label }}</span>
        </button>
      </div>
      <button class="motion" :aria-label="paused ? '播放场景动画' : '暂停场景动画'" :title="paused ? '播放场景动画' : '暂停场景动画'" @click="paused = !paused">
        <Play v-if="paused" /><Pause v-else />
      </button>
    </div>
  </div>
</template>

<style scoped>
.workstation { position: absolute; inset: 0; overflow: hidden; background: var(--sky); }
.scene { position: absolute; inset: 0 0 0 auto; width: 100%; }
.room { position: absolute; inset: 0; width: 100%; height: 100%; }
.daylight-enter-active, .daylight-leave-active { transition: opacity .72s var(--ease); }
.daylight-enter-from, .daylight-leave-to { opacity: 0; }
.sky { color: #95ebff; }
[data-theme="light"] .sky { color: #3c91b6; }
.star { position: absolute; width: 3px; height: 3px; background: currentColor; animation: twinkle 3s ease-in-out infinite; }
.star:nth-child(3n+1) { width: 10px; height: 10px; clip-path: polygon(40% 0,60% 0,60% 40%,100% 40%,100% 60%,60% 60%,60% 100%,40% 100%,40% 60%,0 60%,0 40%,40% 40%); }
.meteor { position: absolute; width: 5%; top: 5%; left: 75%; color: white; opacity: 0; animation: shoot 9s 1s infinite; }
.beacon, .caret { position: absolute; }
.beacon { top: 7.2%; left: 86.65%; width: .65%; height: 1.2%; border-radius: 50%; background: #fff1a9; animation: twinkle 1.5s infinite; }
.caret { top: 65.6%; left: 59.8%; width: .33%; height: 1.05%; background: #8bffde; animation: flash 1s steps(1) infinite; }
.cat, .monitor { position: absolute; }
.cat { left: 90.7%; top: 57%; width: 5.4%; height: 22%; }
.monitor { left: 53.2%; top: 48.8%; width: 14.5%; height: 20%; }
.cat span { position: absolute; inset: 0; }
.cat svg { position: absolute; left: 20%; top: -10%; width: 39%; animation: love 1.3s var(--ease) both; }
.cat svg:nth-child(2) { left: 60%; width: 27%; animation-delay: .15s; }
.cat svg:nth-child(3) { left: 0; width: 22%; animation-delay: .3s; }
.scene-controls { position: absolute; bottom: 20px; right: max(var(--gutter), (100% - var(--width)) / 2); display: flex; align-items: center; gap: 9px; }
.weather, .motion { display: flex; align-items: center; background: #05132ee0; color: #e4f1ff; border: 1px solid #d9edff45; border-radius: 99px; }
.weather { padding: 3px; gap: 2px; }
.weather button { display: inline-flex; gap: 5px; align-items: center; justify-content: center; border-radius: 99px; min-width: 36px; height: 34px; padding-inline: 10px; font-size: 13px; font-weight: 550; }
.weather button:hover { background: #cce3ff26; color: white; }
.weather button[aria-pressed=true] { color: #032521; background: #55f3c4; }
.weather svg { width: 16px; height: 16px; }
.motion { width: 42px; height: 42px; justify-content: center; }
.motion svg { width: 15px; height: 15px; fill: currentColor; }
.motion:hover { color: #55f3c4; transform: scale(1.09); }
.celestial { position: absolute; left: 62.5%; top: 8%; width: 5%; height: 13%; border-radius: 50%; }
.petals i { position: absolute; top: -3%; width: .55%; height: 1%; background: #ffb6d4; animation: drift 8s ease-in-out infinite; }
.petals i:nth-child(2n) { animation-duration: 6.3s; }
@keyframes drift {
  0% { transform: translate(0) rotate(0); }
  40% { transform: translate(-450%,2100%) rotate(100deg); }
  70% { opacity: .96; transform: translate(100%,3100%) rotate(230deg); }
  100% { opacity: 0; transform: translate(-650%,5200%) rotate(380deg); }
}
.stopped :is(.caret,.beacon,.star,.meteor,.petals i) { animation-play-state: paused; }
@keyframes twinkle { 0%,100% { opacity: .15; transform: scale(.5); } 50% { opacity: .9; transform: scale(1.2); } }
@keyframes shoot { 0% { transform: translate(0); opacity: 0; } 3% { opacity: 1; } 11%,100% { transform: translate(-310%,310%); opacity: 0; } }
@keyframes flash { 50% { opacity: 0; } }
@keyframes love { 0% { transform: scale(.2); opacity: 0; } 22% { opacity: 1; } 100% { transform: translateY(-160%) scale(1.18); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .motion { display: none; } }
@media (max-width: 1200px) { .scene { width: 96%; } }
@media (max-width: 1100px) { .scene { right: -2%; width: 94%; } }
@media (max-width: 1000px) {
  .weather button { padding-inline: 7px; }
  .weather span { display: none; }
}
@media (max-width: 740px) {
  .workstation { position: relative; height: 60vw; }
  .scene { width: 163%; right: 0; }
  .scene-controls { bottom: 8px; right: 10px; gap: 6px; }
}
@media (max-width: 400px) {
  .scene-controls { bottom: 4px; }
  .weather { padding: 1px; }
  .weather button { height: 32px; }
  .motion { width: 36px; height: 36px; }
}
</style>
