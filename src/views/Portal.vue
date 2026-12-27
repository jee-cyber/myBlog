<script setup lang="ts">
import { ref } from 'vue'
import { ArrowRight, BookOpen, SquareTerminal, Orbit, AudioLines, History } from 'lucide-vue-next'
import { useReading } from '@/stores/reading'
import { profile } from '@/config/profile'
import { articles, projects } from '@/content'
import Workstation from '@/components/effects/Workstation.vue'
import PixelIcon from '@/components/PixelIcon.vue'
import ArticleGrid from '@/components/ArticleGrid.vue'
import ProjectList from '@/components/ProjectList.vue'
import { useEntrance } from '@/composables/useEntrance'

defineEmits<{ terminal: [] }>()
const reading = useReading()
const sections = ref<HTMLElement>()
useEntrance(sections)
</script>

<template>
  <div>
    <section id="hero" class="intro">
      <Workstation @terminal="$emit('terminal')" />
      <div class="wrap foreground">
        <div class="intro-text">
          <h1 class="arrive">Hi, I'm <span>{{ profile.name }}</span><i aria-hidden="true" /></h1>
          <p class="role arrive">{{ profile.title }}</p>
          <p class="bio arrive">从 AI Agent 到分布式系统，<br />记录我的工程实践、技术思考与创意实验。</p>
          <div class="cta arrive">
            <RouterLink to="/articles/" class="btn primary"><BookOpen />阅读文章</RouterLink>
            <button class="btn secondary" @click="$emit('terminal')"><SquareTerminal />打开终端</button>
          </div>
          <div class="explore arrive">
            <RouterLink v-if="articles.length" to="/articles/?view=stars" class="more"><Orbit :size="18" />文章星图</RouterLink>
            <RouterLink to="/lab/?demo=pixel-sequencer" class="more"><AudioLines :size="18" />像素音乐机</RouterLink>
          </div>
        </div>
      </div>
    </section>
    <div ref="sections" class="wrap">
      <section v-if="articles.length" class="posts">
        <RouterLink v-if="reading.recent[0]" :to="reading.recent[0].to" class="resume">
          <History :size="18"/><span>继续阅读</span>
          <strong>{{ reading.recent[0].post.title }}</strong>
          <span class="chapter">第 {{ reading.recent[0].chapter+1 }} 章</span><ArrowRight :size="17"/>
        </RouterLink>
        <div class="section-title">
          <h2><PixelIcon kind="post" />精选文章</h2>
          <RouterLink class="more" to="/articles/">全部 {{ articles.length }} 篇 <ArrowRight /></RouterLink>
        </div>
        <ArticleGrid :posts="articles.slice(0, 3)" />
      </section>
      <section v-if="projects.length" class="work">
        <div class="section-title">
          <h2><PixelIcon kind="folder" />项目精选</h2>
          <RouterLink class="more" to="/projects/">全部项目 <ArrowRight /></RouterLink>
        </div>
        <ProjectList />
      </section>
    </div>
  </div>
</template>

<style scoped>
.intro { position: relative; max-width: 1850px; margin-inline: auto; }
.foreground { position: relative; display: flex; align-items: center; min-height: clamp(428px, 36.2vw, 668px); pointer-events: none; }
.intro-text { pointer-events: auto; max-width: 100%; padding-block: 42px; }
h1 { font: 400 clamp(76px, 7.25vw, 116px)/.96 var(--pixel); overflow-wrap: anywhere; margin-left: -.022em; }
h1 span, h1 i { color: var(--accent); }
h1 i { display: inline-block; width: .33em; height: .07em; background: currentColor; margin-left: .05em; animation: cursor 1.1s steps(1) infinite; }
@keyframes cursor { 50% { opacity: .48; } }
.intro:has(.stopped) h1 i { animation-play-state: paused; }
.role { font-size: clamp(24px, 2vw, 32px); line-height: 1.4; font-weight: 650; margin-top: 12px; --delay: .08s; }
.bio { color: var(--muted); font-size: clamp(16px, 1.25vw, 19px); line-height: 1.85; margin-top: 18px; --delay: .16s; }
.cta { display: flex; gap: 15px; margin-top: 33px; --delay: .24s; }
.explore { display:flex; align-items:center; gap:26px; margin-top:12px; --delay:.32s; }
.explore a { color:var(--ink); }
.explore a:hover,.explore a svg { color:var(--accent); }
.resume { display:flex; align-items:center; gap:10px; margin-bottom:24px; padding:14px 18px; border-radius:9px; color:var(--accent); background:var(--surface); font-size:15px; }
.resume strong { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--ink); font-weight:500; }
.resume:hover strong { color:var(--accent); }
.resume .chapter { color:var(--muted); }
@media(max-width:640px) { .resume .chapter { display:none; } .resume { padding:12px; font-size:14px; gap:7px; } }
.posts { padding-top: clamp(38px, 3.6vw, 64px); }
.work { padding-block: clamp(70px, 7vw, 108px) 24px; }
@media (max-width: 1000px) {
  h1 { font-size: 7.7vw; }
  .bio { font-size: 15px; }
  .cta { gap: 12px; }
  .btn { padding-inline: 15px; font-size: 15px; }
  .foreground { min-height: max(365px, 43vw); }
}
@media (min-width: 741px) and (max-width: 900px) {
  .intro-text { padding-block: 28px; }
  .foreground { min-height: 345px; }
  .cta { margin-top: 24px; }
}
@media (max-width: 740px) {
  .intro { display: flex; flex-direction: column-reverse; background: var(--sky); }
  .foreground { min-height: 0; }
  .intro-text { padding-block: 28px 12px; }
  h1 { font-size: clamp(62px, 16.5vw, 90px); }
  .role { margin-top: 8px; font-size: 22px; }
  .bio { margin-top: 12px; font-size: 16px; line-height: 1.75; }
  .cta { margin-top: 24px; }
  .btn { padding-inline: 18px; }
  .posts { padding-top: 27px; }
}
@media (max-width: 355px) {
  .bio { font-size: 14px; }
  .btn { padding-inline: 13px; }
}
</style>
