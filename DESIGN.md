---
version: alpha
name: Jee's Blog
colors:
  primary: "#55F3C4"
  ink: "#F2F6FF"
  muted: "#AAB8D1"
  background: "#080D1B"
  surface: "#10192B"
  raised: "#1B2840"
  on-primary: "#032521"
  day-primary: "#007459"
  day-background: "#F7FBFF"
  day-ink: "#12203A"
typography:
  display:
    fontFamily: Jersey 10
    fontWeight: 400
    fontSize: 104px
    lineHeight: 0.96
  body:
    fontFamily: system-ui
    fontWeight: 400
    fontSize: 16px
    lineHeight: 1.65
  article:
    fontFamily: system-ui
    fontWeight: 400
    fontSize: 17px
    lineHeight: 2
rounded:
  button: 7px
  art: 12px
spacing:
  small: 8px
  medium: 16px
  large: 24px
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
  page-day:
    backgroundColor: "{colors.day-background}"
    textColor: "{colors.day-ink}"
    typography: "{typography.body}"
  meta:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    height: 46px
    rounded: "{rounded.button}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.button}"
    height: 46px
  button-day:
    backgroundColor: "{colors.day-primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.button}"
    height: 46px
---

## Overview

Jee 的像素工作台。首屏介绍作者，文章讲清工程决策，实验室让读者亲手复现其中的行为。Neural Forge 保留为站点工程名和终端名称。

## Colors

深蓝夜景配薄荷色操作按钮，浅色模式改用日景和深绿色。颜色变量统一维护在 `src/assets/styles/tokens.css`。代码块和取景器始终保留深色底。

## Typography

Jersey 10 只用于站名和首页英文问候。正文采用系统中文字体，代码使用系统等宽字体。首页标题随视口缩放，正文阅读宽度上限为 740px。

## Layout

桌面横幅左边为文字，右边为工作台。手机先显示身份和入口，再显示从右侧裁出的工作台。导航和正文保持相同外边距。首页的文章按封面浏览，项目用可聚焦的名称列表联动预览图。

## Components

封面按 16:9 制作，重点留在画面中心。首页日夜图共用 2043 × 770 的坐标，替换场景时须同步检查月亮、屏幕和猫的触控区域。正文仅保留阅读进度与局部操作反馈。动画遵循系统减少动态效果的偏好，3D 场景在不可见时暂停。
