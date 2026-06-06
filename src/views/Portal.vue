<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import CockpitCanvas from '@/components/cockpit/CockpitCanvas.vue'
import TypeWriterSlogan from '@/components/cockpit/hud/TypeWriterSlogan.vue'
import StatusBar from '@/components/cockpit/hud/StatusBar.vue'
import SkillTooltip from '@/components/cockpit/hud/SkillTooltip.vue'
import ModulePanelGrid from '@/components/cockpit/hud/ModulePanelGrid.vue'
import CapabilityRadar2D from '@/components/cockpit/hud/CapabilityRadar2D.vue'
import TerminalEasterEgg from '@/components/terminal/TerminalEasterEgg.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import { skills } from '@/config/skills'
import type { ModuleCard } from '@/types/portal'

const cockpitRef = ref<InstanceType<typeof CockpitCanvas> | null>(null)
const scrolled = ref(false)
const webglFailed = ref(false)
const hoveredNodeId = ref<string | null>(null)
const cameraProgress = ref(0)

function onScroll(): void {
  scrolled.value = window.scrollY > 40
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  cameraProgress.value = docHeight > 0 ? window.scrollY / docHeight : 0
}

function onNodeHover(nodeId: string | null): void {
  hoveredNodeId.value = nodeId
  if (nodeId) {
    const skill = skills.find((s) => s.id === nodeId)
    if (skill) {
      cockpitRef.value?.setAccentFromCategory(skill.category)
    }
  }
}

function onModuleClick(mod: ModuleCard): void {
  if (mod.externalUrl) {
    window.open(mod.externalUrl, '_blank', 'noopener,noreferrer')
  } else if (mod.id === 'contact') {
    document.getElementById('terminal')?.scrollIntoView({ behavior: 'smooth' })
  } else if (mod.id === 'resume') {
    document.getElementById('status')?.scrollIntoView({ behavior: 'smooth' })
  }
}

function onModuleHover(id: string | null): void {
  cockpitRef.value?.highlightMarker(id)
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <div class="portal">
    <div v-if="webglFailed" class="cockpit-fallback-bg" aria-hidden="true" />

    <CockpitCanvas
      ref="cockpitRef"
      :camera-progress="cameraProgress"
      @webgl-failed="webglFailed = true"
      @node-hover="onNodeHover"
    />

    <AppHeader :scrolled="scrolled" />

    <main class="portal-content relative z-10 pointer-events-none">
      <!-- Hero -->
      <section id="hero" class="min-h-screen flex flex-col items-center justify-center px-4 pointer-events-none">
        <TypeWriterSlogan />
        <div class="mt-6 pointer-events-auto">
          <SkillTooltip :node-id="hoveredNodeId" />
        </div>
        <p
          v-if="webglFailed"
          class="mt-4 text-xs font-mono text-center pointer-events-auto"
          style="color: var(--color-text-muted)"
        >
          3D 驾驶舱不可用，已切换至 2D HUD 模式
        </p>
        <a
          href="#modules"
          class="mt-12 text-xs font-mono animate-float pointer-events-auto"
          style="color: var(--color-accent-cyan)"
        >
          ↓ 进入控制台
        </a>
      </section>

      <!-- Status -->
      <section id="status" class="max-w-4xl mx-auto px-4 py-16 pointer-events-auto">
        <h2 class="hud-label mb-4">// SYSTEM STATUS</h2>
        <StatusBar />
      </section>

      <!-- Modules -->
      <section id="modules" class="max-w-5xl mx-auto px-4 py-16 pointer-events-auto">
        <h2 class="hud-label mb-4">// MODULE CONSOLES</h2>
        <ModulePanelGrid
          @module-click="onModuleClick"
          @module-hover="onModuleHover"
        />
      </section>

      <!-- Capabilities -->
      <section id="capabilities" class="max-w-4xl mx-auto px-4 py-16 pointer-events-auto">
        <h2 class="hud-label mb-6">// CAPABILITY SPHERE</h2>
        <CapabilityRadar2D />
      </section>

      <!-- Terminal -->
      <section id="terminal" class="max-w-3xl mx-auto px-4 py-16 pointer-events-auto">
        <h2 class="hud-label mb-4">// COCKPIT TERMINAL</h2>
        <TerminalEasterEgg />
      </section>

      <div class="pointer-events-auto">
        <AppFooter />
      </div>
    </main>
  </div>
</template>

<style scoped>
.portal-content {
  padding-top: 3.5rem;
}
</style>
