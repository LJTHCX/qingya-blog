# JulY 的博客 · 基于 Firefly

这是我的个人博客，基于原有的 [LJTHCX/Firefly](https://github.com/LJTHCX/Firefly) 仓库改造并部署到 GitHub Pages。

- **在线访问：** <https://ljthcx.github.io/qingya-blog/>
- **当前仓库：** <https://github.com/LJTHCX/qingya-blog>
- **主题上游：** [CuteLeaf/Firefly](https://github.com/CuteLeaf/Firefly)（MIT License，见 [LICENSE](./LICENSE)）
- **原始仓库：** <https://github.com/LJTHCX/Firefly>（保持原样，未改动）

当前版本保留了原始 Firefly 仓库里的 **77 篇文章**、个人资料、导航链接、背景壁纸、音乐播放器、Pagefind 搜索、归档、分类、标签、加密文章与主题配置。

## 相比原始 Firefly 仓库的调整

1. 将站点部署位置适配为 GitHub Pages 项目站点 `https://ljthcx.github.io/qingya-blog/`，统一修正了子路径下的导航、图标、重定向与搜索链接。
2. 原仓库的 77 篇文章都引用了同目录的 `cover.jpg`，但仓库里没有这些图片文件。这里使用 Firefly 仓库自带的 `cover.avif` 插画生成了统一的 `cover.jpg`，并补齐到文章根目录及 9 个子目录，避免首页卡片出现空白封面。你可以随时替换为喜欢的图片。
3. 给首页横幅标题增加了 `text-wrap: balance`，让手机端换行更均衡。
4. 将云端部署流程合并为唯一的 GitHub Actions 工作流 `.github/workflows/pages.yml`，使用 pnpm 构建 `dist/`，并上传到 GitHub Pages。
5. 保留了升级前的「青芽」基础版博客，位于本仓库的 `qingya-basic` 分支。

原始仓库中的 Vercel、Cloudflare Worker 配置没有用于本次部署；`wrangler.toml` 中的名称取自你原有仓库的 `update_worker_name_to_ljthcx` 分支。

## 快速开始

环境要求：Node.js 22 或更高版本、pnpm 9.14.4（版本已写在 `package.json` 的 `packageManager` 中）。

```powershell
cd D:\博客搭建

# 如果本机还没有 pnpm（本机已经安装并完成依赖安装，可跳过）
npm install -g pnpm@9.14.4

# 安装依赖（仅在依赖变化或新电脑首次使用时需要）
pnpm install --frozen-lockfile

# 启动本地开发服务器
pnpm dev
# 打开 http://127.0.0.1:4321/qingya-blog/

# 生成生产站点 + Pagefind 搜索索引
pnpm run build

# 预览生产构建
pnpm preview
# 打开 http://127.0.0.1:4321/qingya-blog/
```

也可以在 VS Code 中按 `Ctrl + Shift + B` 运行「Firefly：构建博客」，或通过「终端 → 运行任务」启动「Firefly：本地预览」。

## 写文章

在 VS Code 中新建文章：

```powershell
pnpm new-post -- my-new-post
```

这会在 `src/content/posts/` 下生成 `my-new-post.md`。编辑文件顶部的配置和正文即可：

```markdown
---
title: "文章标题"
published: 2026-12-29
description: "显示在文章列表里的摘要"
image: ""
tags: [随笔]
category: 随笔
draft: false
---

正文从这里开始，支持 Markdown、数学公式、代码块等 Firefly 原有功能。
```

- `draft: true` 的文章不会出现在正式站点中。
- `image` 留空时不显示封面；如果需要封面，可以填写相对文章目录的 `./cover.jpg`，或填写 `/assets/...` 这样的 public 目录路径。
- 原文里的 `password`、`passwordHint` 字段可继续用于加密文章；本次迁移原样保留了这些设置。
- 文章支持 HTML、`:::note` 提示块、KaTeX、代码高亮、图片网格等主题扩展语法，详见 [Firefly 上游文档](https://docs-firefly.cuteleaf.cn/)。

## 常用配置

所有配置文件都在 `src/config/`：

| 想修改什么 | 配置文件 |
| --- | --- |
| 博客标题、副标题、主题色、站点起始日期、页面开关、分页 | [siteConfig.ts](./src/config/siteConfig.ts) |
| 头像、名字、签名、社交链接 | [profileConfig.ts](./src/config/profileConfig.ts) |
| 顶部导航与搜索方式 | [navBarConfig.ts](./src/config/navBarConfig.ts) |
| 首页横幅文字、桌面/手机壁纸、水波与毛玻璃效果 | [backgroundWallpaper.ts](./src/config/backgroundWallpaper.ts) |
| 侧边栏组件、移动端底部组件 | [sidebarConfig.ts](./src/config/sidebarConfig.ts) |
| 公告内容 | [announcementConfig.ts](./src/config/announcementConfig.ts) |
| 音乐播放器（当前为本地音乐） | [musicConfig.ts](./src/config/musicConfig.ts) |
| 评论系统（当前 `none`，未启用） | [commentConfig.ts](./src/config/commentConfig.ts) |
| 相册（当前原配置已开启页面，但未添加相册） | [galleryConfig.ts](./src/config/galleryConfig.ts) |
| 站点部署子路径 | [sitePath.ts](./src/config/sitePath.ts) |

背景图片放在 `src/assets/images/`，头像在 `src/assets/images/a.jpg`，公开静态资源放在 `public/`。

## 目录结构

```text
博客搭建/
├─ src/
│  ├─ content/posts/      你的文章与图片（77 篇）
│  ├─ content/spec/       关于页、友链页等补充内容
│  ├─ config/             站点、个人资料、导航、壁纸等配置
│  ├─ components/         主题组件
│  ├─ layouts/            页面布局
│  ├─ pages/              路由页面
│  ├─ styles/             主题样式
│  └─ assets/             参与优化的图片资源
├─ public/                壁纸、音乐、Live2D、字体等原样复制的静态资源
├─ scripts/               图标生成与新建文章脚本
├─ docs/                  上游 Firefly 多语言说明与截图
├─ .github/workflows/     GitHub Pages 自动部署
├─ astro.config.mjs       Astro 配置（base 来自 sitePath.ts）
├─ package.json           pnpm 脚本与依赖
├─ pnpm-lock.yaml         依赖锁文件
└─ README-FIREFLY.md      上游 Firefly 原始 README（保留供参考）
```

## 发布到 GitHub Pages

日常更新只需要：

```powershell
pnpm run build          # 先在本地确认构建通过
git add -A
git commit -m "更新博客内容"
git push
```

推送到 `main` 分支后，[GitHub Actions](https://github.com/LJTHCX/qingya-blog/actions) 会自动：

1. 安装 pnpm 与 Node.js 22；
2. 按 `pnpm-lock.yaml` 安装依赖；
3. 运行 `pnpm run build`（包含 Pagefind 搜索索引）；
4. 将 `dist/` 发布到 GitHub Pages。

通常需要几分钟。原有 Firefly 仓库中的 `deploy.yml`（推送到 `pages` 分支）和 `build.yml` 没有复制到本仓库，避免与当前 Pages 配置冲突。

### 如果以后换站点地址

需要同时修改：

- `src/config/siteConfig.ts` 中的 `site_url`；
- `src/config/sitePath.ts` 中的 `BASE_PATH`（例如使用自定义域名时改为 `"/"`）。

然后重新构建并推送。

## 本次迁移的验证

- 原始 Firefly 仓库完整快照构建通过，生成 95 个页面与 Pagefind 搜索索引。
- 首页、归档页、文章页、关于页在桌面端 1440px 与手机端 390px 下检查通过，无横向溢出。
- 所有站内链接、样式与脚本均位于 `/qingya-blog/` 子路径下，Pagefind 能返回正确的子路径文章地址。
- 修复后所有文章封面引用都能解析到本地 `cover.jpg`。

> 说明：Firefly 是一个功能丰富的主题，本仓库中仍保留了原始仓库的壁纸、音乐、个人链接、加密文章等设置。如果你的隐私预期发生变化，可以自行在配置文件中关闭或替换对应内容。
