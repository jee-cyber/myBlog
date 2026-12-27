<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Eraser, Play, RotateCcw, Square } from 'lucide-vue-next'

// Each column stores a chord. The low five bits are C, D, E, G and A.
const notes = [
  { name: 'A', bit: 16, hz: 440, color: '#ff98ba' },
  { name: 'G', bit: 8, hz: 392, color: '#ffca7a' },
  { name: 'E', bit: 4, hz: 329.63, color: '#55f3c4' },
  { name: 'D', bit: 2, hz: 293.66, color: '#73ceff' },
  { name: 'C', bit: 1, hz: 261.63, color: '#b5a0ff' },
]
const patterns = [
  { name: '夜航', bpm: 96, steps: [9, 4, 2, 4, 17, 8, 4, 2] },
  { name: '雨滴', bpm: 76, steps: [16, 0, 8, 2, 4, 0, 9, 0] },
  { name: '跳跳糖', bpm: 142, steps: [5, 8, 16, 8, 10, 2, 4, 8] },
]
const storageKey = 'neural-forge-beats-v1'
const tracks = ref(patterns.map(p => ({ bpm: p.bpm, steps: [...p.steps] })))
const selected = ref(0)
const track = computed(() => tracks.value[selected.value])
const empty = computed(() => !track.value.steps.some(Boolean))
const playing = ref(false)
const step = ref(-1)
const chord = ref(0)
const focusedPad = ref(0)
const available = ref(true)
const storageFailed = ref(false)
const error = ref('')
const feedback = computed(() => {
  if (!available.value) return '浏览器不支持 Web Audio，可继续编辑音符。'
  if (error.value) return error.value
  if (empty.value) return '点亮任意一格，就能开始播放。'
  if (playing.value) return '循环播放中。听不到声音时，请检查设备和标签页是否静音。'
  return '每列走半拍，同一列的音会一起响。'
})

function restore() {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return
    const saved = JSON.parse(raw)
    if (!Array.isArray(saved.tracks) || saved.tracks.length !== patterns.length) return
    for (const item of saved.tracks) {
      if (!Number.isInteger(item?.bpm) || item.bpm < 60 || item.bpm > 168 ||
        !Array.isArray(item.steps) || item.steps.length !== 8 ||
        !item.steps.every((n: number) => Number.isInteger(n) && n >= 0 && n < 32)) return
    }
    tracks.value = saved.tracks.map(({ bpm, steps }: typeof tracks.value[number]) => ({ bpm, steps }))
    if (Number.isInteger(saved.selected) && patterns[saved.selected]) selected.value = saved.selected
  } catch {
    storageFailed.value = true
  }
}
watch([selected, tracks], () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ selected: selected.value, tracks: tracks.value }))
    storageFailed.value = false
  } catch {
    storageFailed.value = true
  }
}, { deep: true })

let audio: AudioContext | undefined
let timer = 0
let frame = 0

function stop() {
  playing.value = false
  step.value = -1
  chord.value = 0
  clearInterval(timer)
  if (frame) cancelAnimationFrame(frame)
  const previous = audio
  audio = undefined
  if (previous) {
    previous.onstatechange = null
    void previous.close().catch(() => {})
  }
}

function sound(ctx: AudioContext, hz: number, at: number, duration: number) {
  const voice = ctx.createOscillator()
  const envelope = ctx.createGain()
  voice.type = 'triangle'
  voice.frequency.value = hz
  envelope.gain.setValueAtTime(0, at)
  envelope.gain.linearRampToValueAtTime(.05, at + .009)
  envelope.gain.exponentialRampToValueAtTime(.0001, at + duration * 1.6)
  voice.connect(envelope).connect(ctx.destination)
  voice.start(at)
  voice.stop(at + duration * 1.6 + .01)
}

async function play() {
  if (playing.value || !available.value || empty.value) return
  error.value = ''
  playing.value = true
  let ctx: AudioContext | undefined
  try {
    ctx = audio = new AudioContext()
    if (ctx.state !== 'running') await ctx.resume()
    if (ctx !== audio) return
    if (ctx.state !== 'running') throw new Error()
    startClock(ctx)
  } catch {
    if (ctx !== audio) return
    stop()
    error.value = '无法启动音频，请允许此页面播放声音后重试。'
  }
}

function startClock(ctx: AudioContext) {
  let at = ctx.currentTime + .035
  let index = 0
  const cues: { at: number; index: number; mask: number }[] = []
  function schedule() {
    if (audio !== ctx) return
    const now = ctx.currentTime
    const duration = 30 / track.value.bpm
    // Skip missed notes after a stall, so they never play together in a burst.
    if (at < now) {
      const missed = Math.ceil((now - at) / duration)
      index = (index + missed) % 8
      at += missed * duration
    }
    while (at < now + .09) {
      const mask = track.value.steps[index]
      for (const note of notes) {
        if (mask & note.bit) sound(ctx, note.hz, at, duration)
      }
      cues.push({ at, index, mask })
      at += duration
      index = (index + 1) % 8
    }
  }
  function draw() {
    if (audio !== ctx) return
    while (cues.length && cues[0].at <= ctx.currentTime) {
      const cue = cues.shift()!
      step.value = cue.index
      chord.value = cue.mask
    }
    frame = requestAnimationFrame(draw)
  }
  ctx.onstatechange = () => {
    if (audio === ctx && ctx.state !== 'running') {
      stop()
      error.value = '音频已中断，点击播放可重新开始。'
    }
  }
  schedule()
  timer = window.setInterval(schedule, 25)
  draw()
}
function edit(index: number, bit: number) {
  track.value.steps[index] ^= bit
  if (empty.value) stop()
}
function moveFocus(event: KeyboardEvent) {
  const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }
  if (!(event.key in delta)) return
  event.preventDefault()
  const pads = (event.currentTarget as HTMLElement).querySelectorAll('button')
  const next = (focusedPad.value + delta[event.key] + pads.length) % pads.length
  pads[next]?.focus()
}
function change(index: number, action?: 'clear' | 'reset') {
  stop()
  error.value = ''
  selected.value = index
  if (action === 'clear') track.value.steps.fill(0)
  if (action === 'reset') {
    const preset = patterns[index]
    tracks.value[index] = { bpm: preset.bpm, steps: [...preset.steps] }
  }
}
function onVisibility() {
  if (document.hidden) stop()
}
onMounted(() => {
  available.value = typeof AudioContext === 'function'
  restore()
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', stop)
})
onBeforeUnmount(() => {
  stop()
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('pagehide', stop)
})
</script>

<template>
  <div class="beat-stage" role="group" aria-label="旋律编排，五个音高，八步循环">
    <div class="display" aria-hidden="true">
      <svg class="cat" :class="{ nod: step >= 0 && step % 2 === 0 }" viewBox="0 0 32 28" shape-rendering="crispEdges">
        <path fill="#55f3c4" d="M9 1h14v2H9zM6 3h3v2H6zm17 0h3v2h-3zM4 5h2v9H4zm22 0h2v9h-2z"/>
        <path fill="#ffca7a" d="M7 6h3v2h2v2h8V8h2V6h3v7h2v9h-3v2h-3v2H11v-2H8v-2H5v-9h2z"/>
        <path fill="#fff1c9" d="M11 19h10v5H11zm-3-2h3v5H8zm13 0h3v5h-3z"/>
        <path fill="#10192b" d="M10 14h2v4h-2zm10 0h2v4h-2zm-5 4h2v2h-2zm-2 2h2v1h-2zm4 0h2v1h-2z"/>
        <path fill="#55f3c4" d="M2 12h5v10H2zm23 0h5v10h-5z"/>
        <path fill="#008b7a" d="M0 14h2v6H0zm30 0h2v6h-2z"/>
      </svg>
      <div class="meters">
        <div v-for="note in notes" :key="note.name" :style="{ color: note.color }">
          <i v-for="n in 5" :key="n" :style="{ height: (step < 0 ? (5 - Math.abs(n - 3)) :
            (chord & note.bit) ? (8 - Math.abs(n - 3)) : (1 + (n + note.bit + step) % 3)) * 5 + 'px' }" />
        </div>
      </div>
      <span class="count">STEP <b>{{ step < 0 ? '–' : step + 1 }}</b> / 8</span>
    </div>
    <div class="pads" @keydown="moveFocus">
      <span aria-hidden="true" />
      <span v-for="n in 8" :key="n" class="step" :class="{ now: step === n - 1 }" aria-hidden="true">{{ n }}</span>
      <template v-for="(note, row) in notes" :key="note.name">
        <strong :style="{ color: note.color }" aria-hidden="true">{{ note.name }}</strong>
        <button v-for="(mask, i) in track.steps" :key="i" type="button" :style="{ '--tone': note.color }"
          :class="{ now: step === i }" :aria-label="`第 ${i + 1} 步，${note.name}4`"
          :tabindex="focusedPad === row * 8 + i ? 0 : -1" @focus="focusedPad = row * 8 + i"
          :aria-pressed="!!(mask & note.bit)" @click="edit(i, note.bit)">
          <span aria-hidden="true" />
        </button>
      </template>
    </div>
  </div>
  <section class="controls beat-controls">
    <h2>像素音乐机</h2>
    <p>点亮格子编一段旋律。{{ storageFailed ? '当前浏览器无法保存编曲。' : '三首曲子的修改分别保存在本机。' }}</p>
    <div class="choices" role="group" aria-label="切换曲目">
      <button v-for="(preset, i) in patterns" :key="preset.name" type="button"
        :aria-pressed="selected === i" @click="change(i)">{{ preset.name }}</button>
    </div>
    <label class="tempo">
      <span>速度 <b>{{ track.bpm }} BPM</b></span>
      <input v-model.number="track.bpm" type="range" min="60" max="168" step="1" aria-label="速度 BPM">
    </label>
    <div class="actions">
      <button class="btn primary" type="button" :disabled="!available || empty" @click="playing ? stop() : play()">
        <Square v-if="playing" fill="currentColor" /><Play v-else fill="currentColor" />{{ playing ? '停止' : '播放' }}
      </button>
      <button type="button" class="btn secondary" :disabled="empty" @click="change(selected, 'clear')">
        <Eraser />清空
      </button>
    </div>
    <div class="beat-status">
      <p class="feedback" role="status">{{ feedback }}</p>
      <button type="button" class="restore" @click="change(selected, 'reset')"><RotateCcw :size="15" />恢复原曲</button>
    </div>
  </section>
</template>

<style scoped>
.beat-stage {
  min-width: 0;
  display: grid;
  align-content: center;
  padding: clamp(22px, 3.5vw, 48px);
  background: #080d1b;
  color: #aab8d1;
  font: 14px/1.25 ui-monospace, monospace;
  border: 1px solid #1b2840;
}
.display, .meters, .meters div, .tempo span, .restore { display: flex; align-items: center; }
.display { gap: clamp(16px, 2vw, 30px); margin-bottom: 25px; }
.cat { width: 56px; height: 49px; }
.cat.nod { transform: translateY(4px); }
.meters { flex: 1; gap: 3px; }
.meters div { flex: 1; gap: 3px; height: 40px; align-items: end; }
.meters i { flex: 1; background: repeating-linear-gradient(0deg, currentColor 0 3px, transparent 3px 5px); }
.count { white-space: nowrap; }
.count b { color: #55f3c4; font-size: 24px; vertical-align: middle; }
.pads {
  display: grid;
  grid-template-columns: 20px repeat(8, minmax(0, 1fr));
  gap: clamp(4px, .6vw, 9px);
  align-items: center;
}
.step { text-align: center; line-height: 26px; border-radius: 4px; }
.step.now { background: #f2f6ff; color: #080d1b; font-weight: 700; }
.pads button {
  height: clamp(44px, 3.8vw, 60px);
  background: #1b2840;
  border-radius: 5px;
  display: grid;
  place-items: center;
  box-shadow: inset 0 -4px #0003;
  transition: transform .12s;
}
.pads button:nth-child(9n + 2), .pads button:nth-child(9n + 6) { background: #273956; }
.pads button.now { background: #40567a; }
.pads button[aria-pressed="true"] { background: var(--tone); }
.pads button[aria-pressed="true"] span { width: 7px; height: 7px; background: #10192b99; }
.pads button:focus-visible, .pads button.now[aria-pressed="true"] { outline: 2px solid #fff; outline-offset: 1px; }
@media (hover: hover) { .pads button:hover { box-shadow: inset 0 0 0 2px var(--tone); } }
.tempo { display: grid; gap: 3px; font-size: 14px; }
.tempo span { justify-content: space-between; }
.tempo b { color: var(--accent); font-variant-numeric: tabular-nums; }
.tempo input { width: 100%; height: 28px; cursor: pointer; accent-color: var(--accent); }
.beat-status { display: grid; gap: 6px; }
.beat-status .feedback { min-height: 3.4em; }
.restore { justify-self: start; color: var(--muted); gap: 6px; font-size: 14px; min-height: 34px; }
.restore:hover { color: var(--accent); }
@media (prefers-reduced-motion: no-preference) {
  .cat, .meters i { transition: transform .12s steps(2), height .13s steps(3); }
  .pads button.now[aria-pressed="true"] { transform: translateY(-2px); }
}
@media (prefers-reduced-motion: reduce) {
  .cat.nod { transform: none; }
  .meters i { height: 15px !important; }
}
@media (max-width: 560px) {
  .beat-stage { padding: 18px 10px; font-size: 12px; }
  .pads { grid-template-columns: 12px repeat(8, minmax(0, 1fr)); gap: 4px; }
  .display { gap: 12px; margin-bottom: 12px; }
  .cat { width: 44px; height: 39px; }
  .meters, .meters div { gap: 2px; }
  .count b { font-size: 19px; }
}
</style>
