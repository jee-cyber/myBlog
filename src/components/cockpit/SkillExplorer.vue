<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  useDocumentVisibility, useElementVisibility, usePreferredReducedMotion, useResizeObserver,
} from '@vueuse/core'
import { disciplines } from '@/config/skills'
import type { createGalaxy } from '@/three/SkillGalaxy'

const nodes = disciplines.map((discipline, index) => {
  const angle = 2 * Math.PI * index / disciplines.length - Math.PI / 2
  return {
    ...discipline,
    angle,
    x: 270 + Math.round(178 * Math.cos(angle)),
    y: 220 + Math.round(178 * Math.sin(angle)),
  }
})
const outline = nodes.map(({ x, y }) => `${x},${y}`).join(' ')
const selected = ref(nodes[0])
const canvas = ref<HTMLCanvasElement>()
const visible = useElementVisibility(canvas)
const documentState = useDocumentVisibility()
const motion = usePreferredReducedMotion()
const animated = computed(() => visible.value && documentState.value === 'visible' && motion.value !== 'reduce')
const ready = ref(false)
let galaxy: ReturnType<typeof createGalaxy> | undefined

function unavailable() {
  ready.value = false
  galaxy?.dispose()
  galaxy = undefined
}

onMounted(() => {
  let failed = false
  watch(animated, async (run, _, onCleanup) => {
    if (!run || failed || !canvas.value) return
    let stale = false
    onCleanup(() => {
      stale = true
      galaxy?.pause()
    })
    if (!galaxy) {
      try {
        const context = canvas.value.getContext('webgl2', { alpha: true, antialias: true })
        if (!context) return
        const { createGalaxy } = await import('@/three/SkillGalaxy')
        if (stale || !canvas.value || context.isContextLost()) return
        galaxy = createGalaxy(canvas.value, context)
        galaxy.resize()
        ready.value = true
      } catch {
        // The radar, text and controls remain available without the 3D layer.
        failed = true
        unavailable()
        return
      }
    }
    galaxy.lookAt(selected.value.angle)
    galaxy.play()
  }, { immediate: true })
})
watch(selected, node => galaxy?.lookAt(node.angle))
useResizeObserver(canvas, () => galaxy?.resize())
onBeforeUnmount(unavailable)
</script>

<template>
  <div class="explorer">
    <div class="radar" role="group" aria-label="选择技术方向">
      <svg aria-hidden="true" viewBox="0 0 540 440">
        <g fill="none" stroke="currentColor" opacity=".3" stroke-width="2">
          <polygon :points="outline" stroke-dasharray="5 8" />
          <circle cx="270" cy="220" r="122" stroke-dasharray="2 6" />
          <line v-for="node in nodes" :key="node.id" x1="270" y1="220" :x2="node.x" :y2="node.y" />
        </g>
        <line x1="270" y1="220" :x2="selected.x" :y2="selected.y" stroke="var(--accent)" stroke-width="4" />
        <g v-if="!ready || motion === 'reduce'" transform="translate(180 130) scale(10)">
          <path fill="var(--ink)" d="M8 2h2v2h4v1h1v10h-1v1H4v-1H3V5h1V4h4z"/>
          <path fill="var(--surface)" d="M4 6h10v8H4z"/>
          <path fill="var(--accent)" d="M8 0h2v2H8zM1 8h2v4H1zm14 0h2v4h-2zM6 8h2v4H6zm4 0h2v4h-2z"/>
        </g>
      </svg>
      <canvas
        ref="canvas"
        aria-hidden="true"
        :class="{ rendered: ready && motion !== 'reduce' }"
        @webglcontextlost="unavailable"
      />
      <button
        v-for="node in nodes"
        :key="node.id"
        type="button"
        :aria-pressed="node.id === selected.id"
        :style="{ left: node.x / 540 * 100 + '%', top: node.y / 440 * 100 + '%' }"
        @click="selected = node"
      >
        {{ node.label }}
      </button>
    </div>

    <div aria-live="polite" aria-atomic="true">
      <dl :key="selected.id" :aria-label="selected.label">
        <div v-for="skill in selected.skills" :key="skill.id">
          <dt>{{ skill.label }}</dt>
          <dd>{{ skill.description }}</dd>
        </div>
      </dl>
    </div>
  </div>
</template>

<style scoped>
.explorer {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(24px, 5vw, 80px);
}

.radar {
  position: relative;
  width: 100%;
  max-width: 580px;
  aspect-ratio: 540 / 440;
  color: var(--muted);
  justify-self: center;
}

svg, canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

canvas { opacity: 0; }
canvas.rendered { opacity: 1; }

button {
  position: absolute;
  transform: translate(-50%, -50%);
  background: var(--surface);
  color: var(--ink);
  min-height: 44px;
  min-width: 86px;
  border: 0;
  font: inherit;
  font-weight: 600;
  padding: 0 clamp(8px, 1.4vw, 22px);
  cursor: pointer;
  white-space: nowrap;
}

button[aria-pressed="true"] {
  background: var(--accent);
  color: var(--bg);
}

button:hover, button:focus-visible { transform: translate(-50%, -50%) scale(1.06); }
button:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
button:active { transform: translate(-50%, -50%) scale(.97); }

dl {
  display: grid;
  gap: 22px;
  margin: 0;
}

dt {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 6px;
  line-height: 1.35;
  color: var(--ink);
}

dd {
  margin: 0;
  font-size: 16px;
  line-height: 1.65;
  color: var(--muted);
}

@media (max-width: 850px) {
  .explorer { grid-template-columns: 1fr; }
  button { font-size: 14px; }
}

@media (prefers-reduced-motion: no-preference) {
  button { transition: transform .18s ease; }
  dl > div { animation: select .3s ease-out backwards; }
  dl > div:nth-child(2) { animation-delay: 60ms; }
  dl > div:nth-child(3) { animation-delay: 120ms; }
}

@keyframes select {
  from { opacity: 0; transform: translateY(10px); }
}
</style>
