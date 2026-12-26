<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CornerDownLeft } from 'lucide-vue-next'
import { run, welcome } from './commands'

const emit = defineEmits<{ close: [] }>()
const router = useRouter()
const input = ref('')
const output = ref([welcome])
const screen = ref<HTMLElement>()
const history: string[] = []
let cursor = 0
function recall(step: number) {
  cursor = Math.min(history.length, Math.max(0, cursor + step))
  input.value = history[cursor] ?? ''
}
async function submit() {
  const cmd = input.value.trim()
  if (!cmd) return
  input.value = ''
  cursor = history.push(cmd)
  if (cmd === 'exit') return emit('close')
  if (cmd === 'clear') output.value = []
  else {
    output.value.push('$ ' + cmd, run(cmd, url => { emit('close'); router.push(url) }))
  }
  await nextTick()
  screen.value?.scrollTo(0, screen.value.scrollHeight)
}
</script>

<template>
  <div class="terminal">
    <div ref="screen" class="display" role="log">
      <pre v-for="(text, i) in output" :key="i">{{ text }}</pre>
    </div>
    <form @submit.prevent="submit">
      <code>$</code>
      <input v-model="input" aria-label="终端命令" autocomplete="off" autocapitalize="none" spellcheck="false"
        @keydown.up.prevent="recall(-1)" @keydown.down.prevent="recall(1)" />
      <button class="icon-btn" aria-label="运行命令"><CornerDownLeft /></button>
    </form>
  </div>
</template>

<style scoped>
.terminal { padding: 0 22px 16px; color: var(--accent); }
.display { max-height: 48svh; overflow: auto; }
pre, input, code { font: 15px/1.8 ui-monospace, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
pre { margin-bottom: 10px; }
form { display: flex; align-items: center; gap: 10px; }
input { font-size: 16px; flex: 1; min-width: 0; color: var(--ink); }
input:focus { outline: none; }
</style>
