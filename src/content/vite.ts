import type { Chapter } from './types'

export default [
  {
    heading: '页面进了分包，代码留在了主包',
    paragraphs: [
      '小程序预览提示主包超限。我打开分包配置，体积最大的那批页面明明都已经分出去了。再看编译目录，根目录下却多出几块跟这些页面同名的 JavaScript。把页面目录的大小加起来算了半天，漏掉的正是这几块。',
      '在这个项目里，同一个 Vue 文件既能作为页面打开，也会被另一个页面当组件引入。构建工具发现它有多个使用者，就可能提取出共享代码。两个使用者明明在同一个分包，生成的共享块却落到了主包目录。',
    ],
  },
  {
    heading: '只移动能确定归属的代码块',
    paragraphs: [
      '我先把分包根目录和每个共享块包含的模块路径列出来对照。一个代码块里只要混进公共工具、第三方库，或者来自另一个分包的模块，就继续交给原来的打包逻辑。入口和动态入口也保持原样。',
      '下面把归属判断抽成一个小函数。示例假设根目录和模块 ID 已经统一为绝对路径，使用正斜杠，根目录末尾没有斜杠。比较时特意补上目录分隔符，避免把名字有相同前缀的两个包认成一个。',
    ],
    code: {
      lang: 'typescript',
      text: `function owner(chunk: Chunk, roots: string[]) {
  if (chunk.isEntry || chunk.isDynamicEntry) return
  if (!chunk.moduleIds.length) return

  return roots.find(root => {
    const prefix = root + '/'
    return chunk.moduleIds.every(id => id.startsWith(prefix))
  })
}`,
    },
  },
  {
    heading: '让打包工具自己改引用',
    paragraphs: [
      '我把这个判断接到 Vite 插件里，只在小程序目标下调整 Rollup 的 chunkFileNames。归属明确时返回分包内的输出路径，其余情况沿用原来的函数或命名模板。这样文件位置在生成引用时就已经确定，省掉了构建后搬文件、改相对路径的麻烦。',
      '这里有一个容易忽略的边界。模块都属于某个分包，只能说明这个块里装了什么。谁会引用它，是另一个问题。万一主包也引用了它，移动文件反而会把原来能打开的页面弄坏。',
    ],
  },
  {
    heading: '最后查一次生成目录里的依赖关系',
    paragraphs: [
      '我用 Python 从编译后的 app.json 读出页面和分包，再沿着 JavaScript 里的静态 require 和组件配置里的路径找目标文件。主包引用分包、分包直接引用其他普通分包、引用的文件缺失，都把来源和目标一起打印出来。这样定位时可以直接顺着路径回到页面。',
      '体积也要看两遍。先按生成目录统计，方便找出是哪块代码变大了，再拿同一次构建的预览报告核对包名和实际大小。脚本能查到静态引用，却看不出运行时拼出来的路径，所以我还会从主包进入刚调整过的页面，点开那个被复用的组件。',
    ],
  },
] satisfies Chapter[]
