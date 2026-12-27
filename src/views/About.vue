<script setup lang="ts">
import { ArrowUpRight, Github } from 'lucide-vue-next'
import { profile } from '@/config/profile'
import SkillExplorer from '@/components/cockpit/SkillExplorer.vue'

const githubName = new URL(profile.github).pathname.split('/')[1] || 'GitHub'
</script>

<template>
  <div class="wrap page">
    <section class="letter">
      <h1 class="page-title">关于我</h1>
      <p>我是 {{ profile.name }}，来自{{ profile.region }}，有 {{ profile.experience }}的全栈开发经验。最近我在做 AI Agent，研究怎样把它接进真实的开发流程。</p>
      <p>我做过运输管理系统，也做过编程助手和个人账本。我常常从界面上的一个细节追到数据库里。比如用户清空一个输入框，几秒钟后 AI 返回识别结果，系统还记得这个决定吗？</p>
      <p>这也是我写博客的方式。把一个问题讲清楚，给出能读懂的代码，再想办法证明它在断线、重试和并发时依然成立。</p>
      <p>我给自己的编程助手加过一个小检查。它准备收工时，会比较最后一次改代码和最后一次构建成功的时间。只要又动过代码，就提醒我重新验证。</p>
      <p>工作之外，我用 Three.js 做了个摄影游戏，也试过把一段 105 秒的动画拆成 10 段并行渲染，合并后逐帧找黑帧和卡顿。想试试摄影游戏里的取景算法，可以去<RouterLink to="/lab/">实验室</RouterLink>。</p>
      <a class="more" :href="profile.github" target="_blank" rel="noopener noreferrer">
        <Github /> {{ githubName }} <ArrowUpRight />
      </a>
    </section>
    <section id="skills">
      <div class="section-title"><h2>技术星系</h2></div>
      <SkillExplorer />
    </section>
  </div>
</template>

<style scoped>
.letter { max-width: 680px; margin: 0 auto 76px; }
.letter p { line-height: 1.95; font-size: 17px; margin-bottom: 20px; }
.letter a { color: var(--accent); }
</style>
