# JulY 的博客 · 基于 Firefly

这是我的个人静态博客，基于原有的 [LJTHCX/Firefly](https://github.com/LJTHCX/Firefly) 仓库改造。当前主站通过 **Vercel** 部署，并使用自定义域名 `7a7a68.xyz` 访问；GitHub Pages 配置保留为备用发布方式。

- **正式访问地址：** <https://7a7a68.xyz/>
- **Vercel 项目：** <https://vercel.com/ljthcxs-projects/qingya-blog>
- **Vercel 默认域名：** <https://qingya-blog.vercel.app/>
- **GitHub Pages 备用源站：** <https://ljthcx.github.io/qingya-blog/>
- **当前仓库：** <https://github.com/LJTHCX/qingya-blog>
- **主题上游：** [CuteLeaf/Firefly](https://github.com/CuteLeaf/Firefly)（MIT License，见 [LICENSE](./LICENSE)）
- **原始仓库：** <https://github.com/LJTHCX/Firefly>（保持原样，未改动）

当前版本保留了原始 Firefly 仓库里的 **77 篇文章**、个人资料、导航链接、背景壁纸、音乐播放器、Pagefind 搜索、归档、分类、标签、加密文章与主题配置。

## 相比原始 Firefly 仓库的调整

1. 将站点部署位置适配为自定义域名根路径 `https://7a7a68.xyz/`，统一修正了导航、图标、重定向与搜索链接；构建结果仍是可部署在 Vercel 或任意静态服务器上的 HTML、CSS、JS 与图片。
2. 原仓库的 77 篇文章都引用了同目录的 `cover.jpg`，但仓库里没有这些图片文件。这里使用 Firefly 仓库自带的 `cover.avif` 插画生成了统一的 `cover.jpg`，并补齐到文章根目录及 9 个子目录，避免首页卡片出现空白封面。你可以随时替换为喜欢的图片。
3. 给首页横幅标题增加了 `text-wrap: balance`，让手机端换行更均衡。
4. 主站使用 Vercel 托管，构建命令与输出目录由 `vercel.json` 定义；同时保留 GitHub Actions 工作流 `.github/workflows/pages.yml`，用于备份部署到 GitHub Pages。
5. 保留了升级前的「青芽」基础版博客，位于本仓库的 `qingya-basic` 分支。
6. 首页文章卡片与文章详情页正文首部均不显示封面：通过 `siteConfig.postListLayout.showCover = false` 和 `coverImageConfig.enableInPost = false` 关闭展示；标签与圆形阅读按钮放在卡片底部，移动端阅读按钮移到右上角。文章原有封面数据和分享海报资源仍保留。

Cloudflare Worker 配置没有用于本次部署；`wrangler.toml` 中的名称取自你原有仓库的 `update_worker_name_to_ljthcx` 分支。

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
# 打开 http://127.0.0.1:4321/

# 生成生产站点 + Pagefind 搜索索引
pnpm run build

# 预览生产构建
pnpm preview
# 打开 http://127.0.0.1:4321/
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
| 站点部署根路径（自定义域名时保持 `"/"`） | [sitePath.ts](./src/config/sitePath.ts) |
| GitHub Pages 备用域名声明 | [public/CNAME](./public/CNAME) |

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
├─ .github/workflows/     GitHub Pages 备用自动部署
├─ astro.config.mjs       Astro 配置（base 来自 sitePath.ts）
├─ package.json           pnpm 脚本与依赖
├─ pnpm-lock.yaml         依赖锁文件
└─ README-FIREFLY.md      上游 Firefly 原始 README（保留供参考）
```

## 发布到 Vercel

日常更新只需要：

```powershell
pnpm run build          # 先在本地确认构建通过
git add -A
git commit -m "更新博客内容"
git push
```

当前 Vercel 项目为 `qingya-blog`，已关联 GitHub 仓库 `LJTHCX/qingya-blog` 的 `main` 分支。推送到 `main` 后，Vercel 会自动：

1. 读取 [vercel.json](./vercel.json) 中的 `installCommand`、`buildCommand` 与 `outputDirectory`；
2. 安装依赖并运行 `pnpm build`（包含 Pagefind 搜索索引）；
3. 将 `dist/` 作为纯静态文件发布到 Vercel Edge Network。

也可以在本机使用 Vercel CLI 部署：`vercel --prod`。Vercel 会为每次提交生成不可变的部署版本，并可将自定义域名绑定到生产部署。

推送到 `main` 后，原有的 [GitHub Actions](https://github.com/LJTHCX/qingya-blog/actions) 仍会构建并发布一份 GitHub Pages 备用站点。

## 自定义域名 7a7a68.xyz

这是一个纯静态站点：Astro 在构建时生成 `dist/` 目录，不运行数据库或应用服务器。主站运行在 Vercel，域名通过 **Spaceship** 注册并管理，DNS 记录指向 Vercel。

- `src/config/siteConfig.ts` 中的 `site_url` 为 `https://7a7a68.xyz/`；
- `src/config/sitePath.ts` 中的 `BASE_PATH` 为 `"/"`；
- `public/robots.txt` 中的 Sitemap 指向 `https://7a7a68.xyz/sitemap-index.xml`；
- Vercel 项目关联域名 `7a7a68.xyz`，并同时配置 `www.7a7a68.xyz`；
- `public/CNAME` 与 GitHub Pages 的自定义域名 `www.noz.xyz` 仅属于旧备用部署，不影响 Vercel 主站。

### DNS 设置

域名注册商为 Spaceship，名称服务器已切换到 `launch1.spaceship.net` 与 `launch2.spaceship.net`。当前 DNS 记录为：

| 类型 | 主机记录 / 名称 | 记录值 |
| --- | --- | --- |
| A | `@`（`7a7a68.xyz`） | `216.198.79.65` |
| A | `@`（`7a7a68.xyz`） | `64.29.17.65` |
| CNAME | `www` | `63eae9e83996a116.vercel-dns-017.com` |

`216.198.79.65` 与 `64.29.17.65` 是新 Vercel 项目 DNS 目标解析出的两个 IPv4 地址。Vercel 会自动为已验证的域名签发并续期 HTTPS 证书。DNS 修改的全球生效时间通常为几分钟到数小时；更换名称服务器时，最长可能需要 24–48 小时。

### 如果以后换站点地址

需要同时修改：

- `src/config/siteConfig.ts` 中的 `site_url`；
- `src/config/sitePath.ts` 中的 `BASE_PATH`（自定义域名使用 `"/"`；部署在账号的项目子路径时改为对应子路径）；
- Vercel 项目的域名绑定与 HTTPS 设置；
- 域名服务商 Spaceship 的 DNS 记录（`public/CNAME` 和 GitHub Pages 域名仅用于备用站）。

然后重新构建并推送。

## 本次迁移的验证

- 原始 Firefly 仓库完整快照构建通过，生成 95 个页面与 Pagefind 搜索索引。
- 首页、归档页、文章页、关于页在桌面端 1440px 与手机端 390px 下检查通过，无横向溢出。
- 所有站内链接、样式与脚本在自定义域名根路径下均正确解析，Pagefind 能返回正确的文章地址。
- 修复后所有文章封面引用都能解析到本地 `cover.jpg`。

> 说明：Firefly 是一个功能丰富的主题，本仓库中仍保留了原始仓库的壁纸、音乐、个人链接、加密文章等设置。如果你的隐私预期发生变化，可以自行在配置文件中关闭或替换对应内容。
