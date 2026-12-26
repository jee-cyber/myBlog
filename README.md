# Jee's Blog · Neural Forge

个人技术博客，使用 Vue 3、TypeScript、Pinia、Vue Router 和 Vite 构建。首页展示像素工作台，技术文章和项目可以直接用独立链接访问。关于页按需载入 Three.js。

## 本地运行

使用 Node.js 20 或 22，pnpm 版本由 `package.json` 的 `packageManager` 指定。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

打开终端打印的地址，保留 `/myBlog/` 前缀。要检查静态页面、RSS 和站点地图，运行以下命令。

```bash
pnpm build
pnpm preview
```

## 阅读和交互

- 按 `⌘ K`、`Ctrl K` 或 `/` 搜索文章正文、代码和项目。上下键选择，回车打开，Esc 退出。
- 点击屏幕或按反引号打开终端。试试 `help`、`blog`、`read 1`、`skills` 和 `lab`。终端只执行站内命令，容器命令的示例输出已标注为模拟。
- 点击窗外的月亮或太阳切换主题，点击猫会出现像素爱心。动画可暂停，支持减少动态效果和禁用 WebGL 的设备。
- 文章支持目录、阅读进度、复制代码和链接。收藏和主题仅在当前浏览器中保存。
- 实验室提供相机取景与任务重试两个本地演示。切换实验会清空当前实验状态。

## 添加内容

1. 参考 [agent.ts](src/content/agent.ts)，在 `src/content/` 新增一个导出 `Chapter[]` 的文件。代码示例使用 TypeScript，高亮语言在 [Reader.vue](src/views/Reader.vue) 注册。
2. 在 [内容索引](src/content/index.ts) 添加文章的唯一 slug、标题、分类、关键词、简介、正文和日期，放入同名的 `public/art/<slug>.webp`。列表前三篇为首页精选。文章链接、搜索、RSS 和站点地图随构建生成。
3. 在同一索引维护项目。项目的 `id` 对应插画文件名，`article` 指向文章 slug，前四个项目会在首页展示。避免写入客户资料、内部地址、真实单据和凭证。
4. [个人资料](src/config/profile.ts) 维护署名、链接和站点地址。调整托管路径时同步修改 [Vite 配置](vite.config.ts) 中的 base 和个人资料中的 site。
5. [视觉规范](DESIGN.md) 记录日夜配色、字体和交互规则。[插画目录](public/art) 使用生成的像素插画，封面并非业务系统截图。字体、图标与代码高亮许可见 [licenses](public/licenses)。

## 构建与发布

`pnpm build` 先运行类型检查和客户端构建，再通过 [预渲染脚本](scripts/prerender.mjs) 为每个路由生成独立 HTML，以及 `404.html`、`feed.xml` 和 `sitemap.xml`。站内没有服务端运行时依赖。

推送到 `main` 会触发 [GitHub Pages 工作流](.github/workflows/deploy.yml)，目标地址为 [jee-cyber.github.io/myBlog](https://jee-cyber.github.io/myBlog/)。本地构建和公开发布是独立步骤。

## 本地复检 · 2026-12-26

以原门户 30faa67 为基线。文章与项目按本地实现整理并脱敏，示例用于解释工程取舍。首批六篇文章日期统一按整理日填写。

| 范围 | 结果 |
| --- | --- |
| 构建和启动 | Node.js 22、pnpm 9.15.9 下类型检查、生产构建、开发服务器、静态预览均通过 |
| 内容和链接 | 11 个页面与 404 包含静态正文，站内资源及锚点检查通过。RSS 6 篇，站点地图 11 项。关闭 JavaScript 后文章正文仍可读 |
| 原入口与新功能 | Chrome 验证主题切换及刷新、终端命令、搜索、主题筛选、收藏增删及刷新、链接与代码复制、锚点、项目联动和技术方向切换 |
| 实验与动画 | 触控模拟完成吊箱取景和拍摄，验证收件重试、次数上限、回执待核对及正常完成。验证动画暂停、日夜交互、3D 渲染与禁用 WebGL 时的降级 |
| 布局 | 检查桌面、平板、手机宽度，修复日间主题、目录偏移、平板触控区域和手机目录样式。移动端为浏览器模拟 |
| 未验证 | 真实手机、Safari 和线上 GitHub Pages 部署未验证 |
