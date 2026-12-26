<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { Check, Clock3, Inbox, Mail, Package, RotateCcw } from 'lucide-vue-next'

type Phase = 'pending' | 'running' | 'review' | 'done'
const labels = { pending: '待领取', running: '执行中', review: '待核对', done: '已完成' }
const delivery = ref(false)
const phase = ref<Phase>('pending')
const attempts = ref(0)
const remaining = ref(0)
const seconds = 8
let timer: ReturnType<typeof setInterval> | undefined

const explanation = computed(() => {
  if (phase.value === 'running') return '租约有效，Worker 可以提交结果。'
  if (phase.value === 'done') return '租约内提交成功，任务已完成。'
  if (phase.value === 'review') return delivery.value
    ? '回执可能已经送达，先核对发送记录，避免重复投递。'
    : '已尝试三次，暂停自动重试，等待人工检查。'
  return attempts.value ? '本地收件可以重做，任务已重新入队。' : '领取任务后，观察租约到期会发生什么。'
})
function reset(send: boolean) {
  clearInterval(timer)
  phase.value = 'pending'
  delivery.value = send
  attempts.value = remaining.value = 0
}
function finish(success: boolean) {
  if (phase.value !== 'running') return
  clearInterval(timer)
  remaining.value = 0
  if (success) phase.value = 'done'
  else phase.value = delivery.value || attempts.value >= 3 ? 'review' : 'pending'
}
function claim() {
  if (phase.value !== 'pending') return
  attempts.value++
  remaining.value = seconds
  phase.value = 'running'
  const deadline = Date.now() + seconds * 1000
  timer = setInterval(() => {
    remaining.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
    if (!remaining.value) finish(false)
  }, 200)
}
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="sim" :class="phase">
    <div class="monitor">
      <span>WORKER_01</span><span>{{ attempts }} 次尝试</span>
    </div>
    <div class="process">
      <div class="step"><Inbox /><span>收件箱</span></div>
      <div class="step">
        <svg class="robot" viewBox="0 0 32 25" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">
          <path d="M15 1h3v6h-3zM6 6h20v2h3v14h-3v2H6v-2H3V8h3zM0 11h2v8H0zm30 0h2v8h-2z"/>
          <path fill="#0e1627" d="M7 10h18v10H7z"/>
          <path class="eyes" d="M10 12h3v5h-3zm9 0h3v5h-3z"/>
        </svg>
        <span>Worker</span>
      </div>
      <div class="step"><Check v-if="phase === 'done'" /><Mail v-else /><span>{{ phase === 'done' ? '完成' : '核对' }}</span></div>
      <div class="track"><Package class="packet" :size="28" /></div>
    </div>
    <div>
      <div class="monitor">
        <span>{{ labels[phase] }}</span>
        <span>租约 {{ remaining }} s</span>
      </div>
      <div class="meter"><i :style="{ width: remaining / seconds * 100 + '%' }"></i></div>
    </div>
  </div>
  <section class="controls">
    <h2>让 Worker 掉线</h2>
    <p>切换任务类型，试试同样的超时会得到什么结果。所有操作都在本地模拟。</p>
    <div class="choices" role="group" aria-label="切换任务类型并重置">
      <button type="button" :aria-pressed="!delivery" @click="reset(false)">本地收件</button>
      <button type="button" :aria-pressed="delivery" @click="reset(true)">发送回执</button>
    </div>
    <p class="feedback" aria-live="polite">{{ explanation }}</p>
    <div class="actions" v-if="phase === 'running'">
      <button type="button" class="btn primary" @click="finish(false)"><Clock3 :size="16" />模拟超时</button>
      <button type="button" class="btn secondary" @click="finish(true)"><Check :size="16" />提交</button>
    </div>
    <div class="actions" v-else>
      <button v-if="phase === 'pending'" type="button" class="btn primary" @click="claim">
        {{ attempts ? '重试' : '领取任务' }}
      </button>
      <button type="button" class="btn secondary" @click="reset(delivery)"><RotateCcw :size="16" />复位</button>
    </div>
  </section>
</template>

<style scoped>
.sim {
  --glow: #57efca;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 46px;
  min-height: 390px;
  padding: clamp(20px, 4vw, 50px);
  color: #c9d9f3;
  background-color: #0e1627;

}
.review { --glow: #ffbc6f; }
.monitor { display: flex; justify-content: space-between; font-size: 14px; font-variant-numeric: tabular-nums; color: var(--glow); }
.process { display: flex; align-items: end; justify-content: space-between; position: relative; padding-bottom: 48px; }
.step { display: grid; justify-items: center; font-size: 14px; font-variant-numeric: tabular-nums; gap: 9px; width: 60px; }
.step svg { width: 32px; height: 32px; }
.step .robot { width: 75px; height: 60px; color: var(--glow); }
.track { position: absolute; bottom: 10px; left: 30px; right: 30px; height: 0; border-bottom: 3px dashed #475f85; }
.packet { position: absolute; top: -13px; left: 0; transform: translateX(-50%); color: var(--glow); background: #0e1627; }
.running .packet { left: 50%; }
.review .packet, .done .packet { left: 100%; }
.meter { margin-top: 12px; height: 7px; background: #263753; }
.meter i { display: block; background: var(--glow); height: 100%; }
@media (prefers-reduced-motion: no-preference) {
  .running .robot { animation: bob .75s ease-in-out infinite alternate; }
  .robot .eyes { animation: blink 3s steps(1) infinite; }
  .packet { transition: left .5s ease; }
  .meter i { transition: width .3s; }
  @keyframes bob { to { transform: translateY(-9px); } }
  @keyframes blink { 95% { opacity: 0; } }
}
@media (max-width: 920px) { .sim { min-height: 250px; gap: 24px; } }
</style>
