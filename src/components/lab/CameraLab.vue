<script setup lang="ts">
import { computed, ref } from 'vue'
import { useElementSize } from '@vueuse/core'
import { Camera, Check, RotateCcw } from 'lucide-vue-next'

const source = import.meta.env.BASE_URL + 'art/tracking.webp'
const targets = [
  { name: '吊箱', x: 531 / 834, y: 224 / 469, min: 1.6 },
  { name: '船舱', x: 153 / 834, y: 278 / 469, min: 2.8 },
  { name: '落日', x: 163 / 834, y: 103 / 469, min: 2.6 },
]
const selected = ref(0)
const target = computed(() => targets[selected.value])
const frame = ref<HTMLElement>()
const { width, height } = useElementSize(frame, { width: 834, height: 469 })
const zoom = ref(1.2)
const center = ref({ x: .5, y: .5 })
const photos = ref<number[]>([])
const flash = ref(0)
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
const viewport = computed(() => {
  const ratio = (width.value || 834) / (height.value || 469) / (834 / 469)
  const w = Math.min(1, ratio) / zoom.value
  const h = Math.min(1, 1 / ratio) / zoom.value
  const x = clamp(center.value.x, w / 2, 1 - w / 2)
  const y = clamp(center.value.y, h / 2, 1 - h / 2)
  return { x, y, w, h }
})
const picture = computed(() => {
  const { x, y, w, h } = viewport.value
  return { left: 100 * (.5 - x / w) + '%', top: 100 * (.5 - y / h) + '%',
    width: 100 / w + '%', height: 100 / h + '%' }
})
const aim = computed(() => {
  const { x, y, w, h } = viewport.value
  const dx = width.value * (target.value.x - x) / w
  const dy = height.value * (target.value.y - y) / h
  const radius = clamp(.102 * Math.min(width.value, height.value), 34, 117)
  const distance = Math.hypot(dx, dy)
  return {
    radius, distance,
    locked: distance <= radius && zoom.value >= target.value.min,
    left: clamp(width.value / 2 + dx, 18, width.value - 18),
    top: clamp(height.value / 2 + dy, 18, height.value - 18),
  }
})
let drag: { id: number; x: number; y: number; moved: boolean } | undefined

function move(dx: number, dy: number) {
  const { x, y, w, h } = viewport.value
  center.value = { x: clamp(x + dx * w, w / 2, 1 - w / 2), y: clamp(y + dy * h, h / 2, 1 - h / 2) }
}
function start(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  frame.value?.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
}
function pan(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  const dx = e.clientX - drag.x
  const dy = e.clientY - drag.y
  if (!drag.moved && Math.hypot(dx, dy) < 3) return
  move(-dx / width.value, -dy / height.value)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: true }
}
function end(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  if (!drag.moved && frame.value) {
    const rect = frame.value.getBoundingClientRect()
    move((e.clientX - rect.left) / rect.width - .5, (e.clientY - rect.top) / rect.height - .5)
  }
  drag = undefined
}
function cancel(e: PointerEvent) {
  if (drag?.id === e.pointerId) drag = undefined
}
function select(index: number) {
  selected.value = index
  zoom.value = 1.2
  center.value = { x: .5, y: .5 }
}
function shoot() {
  if (!aim.value.locked) return
  photos.value[selected.value] = Math.round(100 - 40 * aim.value.distance / aim.value.radius)
  flash.value++
}
</script>

<template>
  <div ref="frame" class="viewfinder" :class="{ locked: aim.locked }" tabindex="0"
    role="group" aria-label="拖动或按方向键取景，回车拍摄"
    @pointerdown="start" @pointermove="pan" @pointerup="end" @lostpointercapture="cancel"
    @keydown.left.prevent="move(-.03, 0)" @keydown.right.prevent="move(.03, 0)"
    @keydown.up.prevent="move(0, -.03)" @keydown.down.prevent="move(0, .03)" @keydown.enter.prevent="shoot">
    <img :src="source" alt="夕阳下的集装箱码头，吊车正在装卸货船" :style="picture" draggable="false">
    <div class="gridlines"></div>
    <div class="marker" :style="{ left: aim.left + 'px', top: aim.top + 'px' }"></div>
    <div class="focus" :style="{ width: aim.radius * 2 + 'px' }"></div>
    <span class="osd">{{ zoom.toFixed(1) }}× &nbsp; {{ aim.locked ? '已对焦' : '取景中' }}</span>
    <span class="osd count">{{ photos.filter(Boolean).length }} / 3</span>
    <div v-if="flash" :key="flash" class="flash"></div>
  </div>
  <section class="controls">
    <h2>捕捉落日港口</h2>
    <p>放大画面，拖动或点按取景，让白色标记进入中心圆。准星变绿就能拍摄。</p>
    <div class="choices" role="group" aria-label="选择拍摄目标">
      <button v-for="(item, i) in targets" :key="item.name" :aria-pressed="selected === i"
        type="button" @click="select(i)">
        <Check v-if="photos[i]" :size="14" />{{ item.name }}
      </button>
    </div>
    <label class="zoom">
      <span>变焦</span><strong>{{ zoom.toFixed(1) }}×</strong>
      <input v-model.number="zoom" aria-label="变焦倍数" type="range" min="1" max="3.6" step=".1">
    </label>
    <p class="feedback" aria-live="polite">
      <template v-if="photos[selected]">{{ target.name }}已拍摄 · {{ photos[selected] }} 分</template>
      <template v-else-if="zoom < target.min">目标需放大至 {{ target.min }}× 或以上</template>
      <template v-else>{{ aim.locked ? '已对焦' : '距中心' }} · {{ Math.round(aim.distance) }} px</template>
    </p>
    <div class="actions">
      <button type="button" class="btn primary" :disabled="!aim.locked" @click="shoot">
        <Camera :size="17" />{{ photos[selected] ? '重拍' : '拍摄' }}
      </button>
      <button type="button" class="btn secondary" @click="select(0); photos = []; flash = 0">
        <RotateCcw :size="16" />复位
      </button>
    </div>
  </section>
</template>

<style scoped>
.viewfinder {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  background: #141823;
  min-height: 390px;
  user-select: none;
  touch-action: none;
  cursor: grab;
}
.viewfinder:focus-visible { outline: 3px solid var(--accent); outline-offset: -4px; }
.viewfinder:active { cursor: grabbing; }
.viewfinder > * { position: absolute; pointer-events: none; }
.viewfinder img { max-width: none; image-rendering: pixelated; }
.gridlines {
  inset: 0;
  display: grid;
  place-items: center;
}
.gridlines::before, .gridlines::after { content: ""; position: absolute; border: 0 solid #fff4; }
.gridlines::before { width: 33.333%; height: 100%; border-inline-width: 1px; }
.gridlines::after { height: 33.333%; width: 100%; border-block-width: 1px; }
.focus, .marker {
  transform: translate(-50%, -50%);
  border: 2px solid currentColor;
  color: #fff;
  outline: 2px solid #17102380;
}
.focus { left: 50%; top: 50%; aspect-ratio: 1; border-radius: 50%; }
.focus::before, .focus::after { content: ''; position: absolute; inset: 50% auto auto 50%; width: 16px; height: 2px; background: currentColor; transform: translate(-50%, -50%); }
.focus::after { transform: translate(-50%, -50%) rotate(90deg); }
.marker { width: 21px; height: 21px; }
.locked .focus { color: #54ffd1; background: #0e452d47; }
.osd { left: 15px; top: 15px; font-size: 13px; font-variant-numeric: tabular-nums; background: #0c0a17cf; color: white; padding: 5px 9px; border-radius: 4px; }
.count { right: 15px; left: auto; }
.zoom { display: grid; grid-template-columns: 1fr auto; font-size: 14px; gap: 9px; }
.zoom strong { color: var(--accent); font-variant-numeric: tabular-nums; }
.zoom input { grid-column: 1 / -1; width: 100%; margin: 0; height: 24px; cursor: pointer; accent-color: var(--accent); }
@media (prefers-reduced-motion: no-preference) {
  .flash { inset: 0; animation: flash .32s ease-out; }
  @keyframes flash { from { background: #fffe; } to { background: transparent; } }
  .marker { animation: pulse 1.6s ease-in-out infinite; }
  @keyframes pulse { 50% { outline-width: 5px; } }
}
@media (max-width: 920px) {
  .viewfinder { aspect-ratio: 1.65; min-height: 195px; width: 100%; }
}
</style>
