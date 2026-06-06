<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { executeCommand, getWelcomeText } from './commands'

const expanded = ref(false)
const input = ref('')
const history = ref<string[]>([])
const outputLines = ref<string[]>([])
const terminalRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)

function toggle(): void {
  expanded.value = !expanded.value
  if (expanded.value) {
    nextTick(() => inputRef.value?.focus())
  }
}

function write(text: string): void {
  if (text.includes('\r\n')) {
    outputLines.value.push(...text.split('\r\n').filter(Boolean))
  } else if (text.startsWith('\x1b[2J')) {
    outputLines.value = []
  } else {
    outputLines.value.push(text)
  }
  nextTick(() => {
    if (terminalRef.value) {
      terminalRef.value.scrollTop = terminalRef.value.scrollHeight
    }
  })
}

function submit(): void {
  const cmd = input.value.trim()
  if (!cmd) return
  outputLines.value.push(`> ${cmd}`)
  history.value.push(cmd)
  executeCommand(cmd, write)
  input.value = ''
}

onMounted(() => {
  write(getWelcomeText())
})

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter') submit()
}
</script>

<template>
  <div class="terminal-wrapper">
    <button
      class="terminal-toggle hud-panel px-4 py--2 w-full text-left font-mono text-sm"
      :aria-expanded="expanded"
      @click="toggle"
    >
      <span style="color: var(--color-accent-green)">●</span>
      COCKPIT TERMINAL — 点击{{ expanded ? '收起' : '展开' }}
    </button>

    <div v-if="expanded" class="terminal-body hud-panel mt-2 font-mono text-sm">
      <div ref="terminalRef" class="terminal-output p-4 max-h-64 overflow-y-auto">
        <div
          v-for="(line, i) in outputLines"
          :key="i"
          class="leading-relaxed"
          style="color: var(--color-accent-green)"
        >
          {{ line }}
        </div>
      </div>
      <div class="terminal-input flex items-center gap-2 px-4 py-2 border-t border-cyan-900">
        <span style="color: var(--color-accent-cyan)">$</span>
        <input
          ref="inputRef"
          v-model="input"
          type="text"
          class="flex-1 bg-transparent outline-none font-mono text-sm"
          style="color: var(--color-text-primary)"
          aria-label="终端命令输入"
          @keydown="onKeydown"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.terminal-body {
  border-color: rgba(0, 240, 255, 0.2);
}

.terminal-output {
  background: rgba(0, 0, 0, 0.4);
}

.terminal-input {
  border-color: rgba(0, 240, 255, 0.15);
}
</style>
