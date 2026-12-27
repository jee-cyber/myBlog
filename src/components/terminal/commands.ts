import { articlePath, articles } from '@/content'
import { profile } from '@/config/profile'
import { disciplines } from '@/config/skills'

const demos: Record<string, string> = {
  'kubectl get pods': 'NAME                 READY   STATUS\nneural-forge-0       1/1     Running',
  'docker ps': 'CONTAINER ID   IMAGE                  STATUS\nabc123         neural-forge:latest    Up 42 hours',
  'helm list': 'NAME           NAMESPACE   STATUS\nneural-forge   default     deployed',
}

export const welcome = `Neural Forge  /  ${profile.name}@local\n输入 help 查看命令，试试 blog 或 kubectl get pods。`
export function run(input: string, visit: (path: string) => void): string {
  const [cmd, arg] = input.toLowerCase().split(/\s+/)
  if (Object.prototype.hasOwnProperty.call(demos, input)) return '本地模拟输出\n' + demos[input]
  const say = (url: string) => { visit(url); return '→ ' + url }
  if (!articles.length && (cmd === 'blog' || cmd === 'read')) return '暂时没有已发布的文章。'
  switch (cmd) {
    case 'help':
      return [
        'blog               列出文章',
        'read <编号>        阅读文章',
        'stars / beat       文章星图 / 像素音乐机',
        'random             随机阅读',
        'projects           浏览项目',
        'lab                进入实验室',
        'about / skills     关于我 / 技术栈',
        'deploy / contact   部署方式 / 联系我',
        'clear / exit       清屏 / 关闭',
      ].join('\n')
    case 'skills': return disciplines.map(d => d.label + '  ' + d.skills.map(s => s.label).join(' · ')).join('\n')
    case 'blog': return articles.map((post, i) => `${i+1}  ${post.title}`).join('\n') + '\n输入 read 1 阅读第一篇'
    case 'read': {
      const post = articles[Number(arg) - 1]
      return post ? say(articlePath(post.slug)) : `请输入 read 1 到 read ${articles.length}`
    }
    case 'stars': return say('/articles/?view=stars')
    case 'beat': return say('/lab/?demo=pixel-sequencer')
    case 'random': return articles.length ? say(articlePath(articles[Math.floor(Math.random()*articles.length)].slug)) : '暂时没有已发布的文章。'
    case 'projects': return say('/projects/')
    case 'lab': return say('/lab/')
    case 'about': return say('/about/')
    case 'deploy': return 'Vue 3 + Vite 静态预渲染 → GitHub Actions → GitHub Pages'
    case 'contact': return 'GitHub  ' + profile.github
    default: return `找不到命令「${cmd}」，输入 help 查看命令。`
  }
}
