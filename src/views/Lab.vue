<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowUpRight, Camera, Workflow, AudioLines } from 'lucide-vue-next'
import { articlePath, articles } from '@/content'
import CameraLab from '@/components/lab/CameraLab.vue'
import WorkerLab from '@/components/lab/WorkerLab.vue'

import BeatLab from '@/components/lab/BeatLab.vue'

const demos = [
  { name: '港口取景', icon: Camera, view: CameraLab, article: 'camera', topic: '取景坐标与对焦算法' },
  { name: '任务重试', icon: Workflow, view: WorkerLab, article: 'agent', topic: 'Agent 断线恢复策略' },
  { name: '像素音乐机', icon: AudioLines, view: BeatLab, article: 'pixel-sequencer', topic: '用音频时钟给旋律打拍子' },
]
const route = useRoute()
const active = computed(() => Math.max(0, demos.findIndex(item => item.article === route.query.demo)))
</script>

<template>
  <div class="wrap page">
    <div class="lab-header">
      <h1 class="page-title">实验室</h1>
      <div role="group" aria-label="切换实验" class="switcher">
        <button v-for="(demo, i) in demos" :key="demo.article" :aria-pressed="active === i"
          type="button" @click="$router.replace({ query: { demo: demo.article } })">
          <component :is="demo.icon" :size="17" aria-hidden="true" />{{ demo.name }}
        </button>
      </div>
    </div>
    <div :key="active" class="bench">
      <component :is="demos[active].view" />
    </div>
    <RouterLink v-if="articles.some(a => a.slug === demos[active].article)"
      class="lab-article" :to="articlePath(demos[active].article)">
      阅读原理 · {{ demos[active].topic }} <ArrowUpRight :size="17" />
    </RouterLink>
  </div>
</template>

<style scoped>
.lab-header, .switcher, .switcher button, .lab-article, .bench :deep(.actions) {
  display: flex;
  align-items: center;
  gap: 10px;
}
.lab-header { flex-wrap: wrap; justify-content: space-between; gap: 22px; margin-bottom: 30px; }
.lab-header h1 { margin: 0; }
.switcher { padding: 4px; background: var(--surface); border-radius: 10px; gap: 2px; }
.switcher button {
  background: transparent;
  color: var(--muted);
  font: inherit;
  font-size: 14px;
  padding: 11px 16px;
  border-radius: 7px;
  cursor: pointer;
  justify-content: center;
}
.switcher button:hover { color: var(--ink); }
.switcher button[aria-pressed="true"] { color: var(--accent); background: var(--raised); }
.bench {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(300px, 30%, 370px);
  background: var(--surface);
  border-radius: 14px;
  overflow: hidden;
}
.bench :deep(.controls) {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(20px, 2.3vw, 34px);
  gap: 17px;
  min-width: 0;
}
.bench :deep(.controls h2) { font-size: 22px; line-height: 1.35; margin: 0; }
.bench :deep(.controls p) { font-size: 14px; line-height: 1.7; color: var(--muted); margin: 0; }
.bench :deep(.controls .feedback) { color: var(--ink); }
.bench :deep(.choices) { display: flex; gap: 7px; }
.bench :deep(.choices button) {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 3px;
  flex: 1;
  padding: 10px 0;
  font-size: 14px;
  color: var(--muted);
  background: var(--raised);
  border-radius: 6px;
  cursor: pointer;
}
.bench :deep(.choices button:hover),
.bench :deep(.choices button[aria-pressed="true"]) {
  color: var(--accent);
  outline: 2px solid var(--accent);
  background: color-mix(in srgb, var(--accent) 6%, transparent);
}
.bench :deep(.choices button:disabled),
.bench :deep(.actions button:disabled) { opacity: .48; cursor: not-allowed; }
.bench :deep(.actions .btn) { flex: 1; justify-content: center; white-space: nowrap; padding-inline: 10px; }
.lab-article { display: inline-flex; font-size: 15px; margin-top: 24px; color: var(--accent); }
.lab-article svg { transition: transform .2s; }
@media (prefers-reduced-motion: no-preference) {
  .lab-article:hover svg { transform: translate(3px, -3px); }
  .bench { animation: reveal .28s ease-out; }
  @keyframes reveal { from { opacity: .6; transform: translateY(5px); } }
}
@media (max-width: 920px) {
  .bench { grid-template-columns: 1fr; }
  .bench :deep(.controls) { gap: 14px; }
}
@media (max-width: 560px) {
  .lab-header { margin-bottom: 18px; }
  .switcher { width: 100%; }
  .switcher button { flex: 1; padding-inline: 0; white-space: nowrap; font-size: 13px; gap: 4px; }
}
@media (max-width: 360px) { .switcher :deep(svg) { display: none; } }
</style>
