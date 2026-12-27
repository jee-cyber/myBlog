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

## 本地管理后台

后台使用 React 19、TypeScript 和 Ant Design 6，Java 服务通过 JDBC 读写 SQLite。前台保留 Vue 和静态预渲染。只运行前台或构建 GitHub Pages 无需 Java。

安装 JDK 17 或 21，确保终端能够运行 `java -version`。在仓库根目录执行以下命令。首次启动会通过项目自带的 Maven Wrapper 下载构建工具和依赖。

```bash
pnpm install --frozen-lockfile
pnpm admin
```

默认打开 [http://localhost:5173/myBlog/admin/](http://localhost:5173/myBlog/admin/)。端口占用时以终端为准。点击「访问博客」在同一个开发服务预览前台。按 Ctrl+C 结束 Vite 和 Java 进程。

- **文章管理**支持搜索、筛选、列表和网格视图、批量删除、草稿、发布和撤回。路径使用小写字母、数字和连字符，保存后固定。回车分段，每章可以附加一个 TypeScript 代码块。日期是展示日期，不提供定时发布。
- **分类管理**可新建、重命名和删除空分类。重命名会同步处理已发布文章和草稿。
- **项目管理**可编辑项目、技术栈和关联文章。撤回或删除文章时会提示并解除关联。
- **媒体库**可上传 JPG、PNG、WebP 并预览封面。上传时浏览器转为 WebP，写入 `public/art/`。只有未使用的上传图片可以删除。即使只用于草稿，图片也会随站点构建，请勿上传隐私素材。
- **首页精选**调整文章和项目顺序，首页展示前三篇已发布文章和前四个项目。**站点设置**可编辑博客名称、简介、作者资料和链接。若要更换部署路径，同时修改 [Vite 配置](vite.config.ts) 的 base 和 [公开内容](src/content/blog.json) 中的 profile.site。

### 保存、备份和发布

首次启动会将 [公开内容](src/content/blog.json) 导入 `.blog-private/blog.sqlite`。之后后台读写 SQLite，保存公开变更时同步导出该 JSON，已打开的前台会刷新。草稿正文只保存在本机数据库中。备份草稿时先停止后台，再复制 `.blog-private/` 目录并妥善保管。换机器时还要迁移未提交的图片。

从 Git 更新公开内容后，后台下次读取时会重新导入公开数据并保留草稿。若新文章路径与草稿重复或分类、图片缺失，请恢复对应的公开文件并解决冲突。多个页面同时编辑时，旧版本保存会被拒绝，先复制未保存的内容再刷新。

「发布文章」只更新本地博客。线上发布前运行 `pnpm build`，确认公开内容与图片，再提交并推送到 `main`。GitHub Pages 仅部署 `dist/`，不包含后台、数据库、Java 或草稿。后台限可信本机使用，未设置多用户账号，不要将开发端口暴露到公网。`pnpm dev` 和 `pnpm preview` 不启动管理服务。

`pnpm test:admin` 在临时目录启动 Java 和 SQLite，覆盖数据校验、读写权限、草稿隔离、服务重启、并发冲突和图片引用保护。

[视觉规范](DESIGN.md) 记录日夜配色、字体和交互规则。[插画目录](public/art) 使用生成的像素插画，封面并非业务系统截图。字体、图标与代码高亮许可见 [licenses](public/licenses)。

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
