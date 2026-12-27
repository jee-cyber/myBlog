<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps<{ weather: 'rain' | 'snow' | 'glow'; running: boolean; day: boolean }>()
const canvas = ref<HTMLCanvasElement>()
const width = 480
const height = 240
// Trace the glass on the original 2043 × 770 artwork, excluding the desk and windowsill.
const glass = `
  M1086 67 L1100 66 1101 88 1119 81 1145 126 1151 62 1187 58 1188 114
  1224 116 1224 52 1707 0 1923 0 1923 446 1871 446 1868 480 1849 480
  1848 385 1692 385 1702 342 1684 300 1646 270 1610 260 1591 243
  1559 251 1529 272 1502 284 1485 344 1499 378 1519 381 1519 409
  1478 418 1453 480 1400 480 1393 375 1086 365 Z
  M1950 0 H1971 V149 L1950 155 Z M1950 174 H1971 V390 H1950 Z
  M1994 174 H2043 V373 H1994 Z`

// Layer index controls size, speed and brightness. Keep the simulation clock local
// so resuming after a background tab never makes the particles jump.
const particles = Array.from({ length: 144 }, (_, i) => ({
  x: Math.random() * width,
  y: Math.random() * height,
  phase: Math.random() * Math.PI * 2,
  speed: .8 + Math.random() * .4,
  layer: i % 3,
}))
let ctx: CanvasRenderingContext2D
let frame = 0
let last = 0
let elapsed = 0

function paint() {
  const { weather, day } = props
  ctx.clearRect(0, 0, width, height)
  if (weather !== 'glow') {
    ctx.globalAlpha = 1
    ctx.fillStyle = day ? (weather === 'rain' ? '#163b7163' : '#23477945') : '#6c8cbc17'
    ctx.fillRect(0, 0, width, height)
  }
  const total = weather === 'rain' ? 144 : weather === 'snow' ? 102 : 34
  for (let i = 0; i < total; i++) {
    const { x, y, phase, speed, layer } = particles[i]
    const time = elapsed * speed
    if (weather === 'glow') {
      const a = Math.round(x + Math.sin(time * .58 + phase) * 15)
      const b = Math.round(y + Math.sin(time * .81 + phase) * 9)
      const pulse = .5 + .5 * Math.sin(time * 2 + phase)
      const radius = 6 + layer * 2 + pulse * 4
      const halo = ctx.createRadialGradient(a, b, 0, a, b, radius)
      halo.addColorStop(0, day ? '#ffad20' : layer === 1 ? '#43ffc2' : '#ffdc50')
      halo.addColorStop(1, day ? '#ff9c0000' : '#ffe14900')
      ctx.globalAlpha = .2 + .8 * pulse
      ctx.fillStyle = halo
      ctx.fillRect(a - radius, b - radius, radius * 2, radius * 2)
      ctx.fillStyle = day ? '#fff694' : '#ffffcc'
      ctx.fillRect(a - 1, b - 1, 2 + layer, 2 + layer)
      if (layer === 2 && pulse > .8) {
        ctx.fillRect(a - 3, b, 8, 1)
        ctx.fillRect(a, b - 3, 1, 8)
      }
    } else if (weather === 'snow') {
      const a = Math.round(x + Math.sin(time * 1.4 + phase) * (5 + layer * 3))
      const b = Math.floor((y + time * (13 + layer * 11)) % (height + 6)) - 3
      ctx.globalAlpha = .48 + layer * .25
      ctx.fillStyle = '#f4fbff'
      if (layer === 2 && i % 2) {
        ctx.fillRect(a - 2, b, 6, 2)
        ctx.fillRect(a, b - 2, 2, 6)
      } else ctx.fillRect(a, b, layer + 1, layer + 1)
    } else {
      const fall = time * (116 + layer * 108)
      const a = Math.floor(((x - fall * .25) % width + width) % width)
      const b = Math.floor((y + fall) % (height + 16))
      ctx.fillStyle = day ? '#ffffff' : '#a2e4ff'
      for (let j = 0; j <= layer + 1; j++) {
        ctx.globalAlpha = (.3 + layer * .23) / (1 + j * .5)
        ctx.fillRect(a + j, b - 4 * j, layer === 2 ? 2 : 1, 4)
      }
    }
  }
}

function tick(now: number) {
  if (now - last >= 1000 / 30 - 1) {
    elapsed += Math.min(now - last, 80) / 1000
    last = now
    paint()
  }
  frame = requestAnimationFrame(tick)
}

function refresh() {
  cancelAnimationFrame(frame)
  if (!ctx) return
  paint()
  if (props.running) {
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
}

onMounted(() => {
  const context = canvas.value?.getContext('2d')
  if (!context) return
  ctx = context
  ctx.setTransform(.5, 0, 0, .5, -1083 / 2, 0)
  ctx.clip(new Path2D(glass))
  ctx.resetTransform()
  refresh()
})
watch(() => [props.running, props.weather, props.day], refresh)
onUnmounted(() => cancelAnimationFrame(frame))
</script>

<template>
  <canvas ref="canvas" :width="width" :height="height" aria-hidden="true" />
</template>

<style scoped>
canvas {
  position: absolute;
  top: 0;
  right: 0;
  width: calc(960 / 2043 * 100%);
  height: calc(480 / 770 * 100%);
  pointer-events: none;
  image-rendering: pixelated;
}
</style>
