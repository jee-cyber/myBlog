<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { radarDimensions } from '@/config/modules'

const canvasRef = ref<HTMLCanvasElement | null>(null)
const hoveredDim = ref<string | null>(null)

const dims = radarDimensions
const count = dims.length
const angleStep = (Math.PI * 2) / count
const center = 150
const maxR = 100

onMounted(() => draw())

function getPoint(i: number, value: number): [number, number] {
  const angle = angleStep * i - Math.PI / 2
  const r = (value / 100) * maxR
  return [center + Math.cos(angle) * r, center + Math.sin(angle) * r]
}

function draw(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, 300, 300)

  // 网格
  for (let level = 1; level <= 4; level++) {
    ctx.beginPath()
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.1)'
    for (let i = 0; i <= count; i++) {
      const angle = angleStep * i - Math.PI / 2
      const r = (level / 4) * maxR
      const x = center + Math.cos(angle) * r
      const y = center + Math.sin(angle) * r
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.stroke()
  }

  // 轴线
  dims.forEach((_, i) => {
    const angle = angleStep * i - Math.PI / 2
    ctx.beginPath()
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)'
    ctx.moveTo(center, center)
    ctx.lineTo(center + Math.cos(angle) * maxR, center + Math.sin(angle) * maxR)
    ctx.stroke()
  })

  // 数据区域
  ctx.beginPath()
  dims.forEach((d, i) => {
    const [x, y] = getPoint(i, d.value)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
  ctx.fillStyle = 'rgba(0, 240, 255, 0.15)'
  ctx.fill()
  ctx.strokeStyle = '#00f0ff'
  ctx.lineWidth = 2
  ctx.stroke()

  // 标签
  dims.forEach((d, i) => {
    const angle = angleStep * i - Math.PI / 2
    const x = center + Math.cos(angle) * (maxR + 24)
    const y = center + Math.sin(angle) * (maxR + 24)
    ctx.fillStyle = hoveredDim.value === d.id ? '#00f0ff' : '#94a3b8'
    ctx.font = '11px IBM Plex Sans SC'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(d.label, x, y)
  })
}

function onMouseMove(e: MouseEvent): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const mx = e.clientX - rect.left
  const my = e.clientY - rect.top
  let found: string | null = null
  dims.forEach((d, i) => {
    const [x, y] = getPoint(i, d.value)
    if (Math.hypot(mx - x, my - y) < 16) found = d.id
  })
  if (found !== hoveredDim.value) {
    hoveredDim.value = found
    draw()
  }
}
</script>

<template>
  <div class="flex flex-col md:flex-row items-center gap-6">
    <canvas
      ref="canvasRef"
      width="300"
      height="300"
      class="max-w-full"
      role="img"
      aria-label="六维度能力雷达图"
      @mousemove="onMouseMove"
      @mouseleave="hoveredDim = null; draw()"
    />
    <Transition name="fade">
      <div v-if="hoveredDim" class="hud-panel p-4 flex-1">
        <p class="hud-label mb-2">
          {{ dims.find((d) => d.id === hoveredDim)?.label }}
        </p>
        <ul class="space-y-1">
          <li
            v-for="skill in dims.find((d) => d.id === hoveredDim)?.skills"
            :key="skill"
            class="text-sm font-mono"
            style="color: var(--color-accent-cyan)"
          >
            › {{ skill }}
          </li>
        </ul>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
