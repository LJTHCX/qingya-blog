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

日常写文章、上传 GitHub、部署排查与访问统计维护，请看 [使用指南.md](./使用指南.md)。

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
| 访问统计（计数域名、存储键、排除页面） | [visitStatsConfig.ts](./src/config/visitStatsConfig.ts) |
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
│  ├─ scripts/            访问统计追踪与统计页前端脚本
│  ├─ styles/             主题样式
│  └─ assets/             参与优化的图片资源
├─ api/                   Vercel Functions（/api/track、/api/stats）
├─ lib/                   访问统计核心、Blob 存储与请求处理
├─ tests/                 访问统计单元测试（node --test）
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
3. 将 `dist/` 作为静态文件发布到 Vercel Edge Network，并把 `api/` 下的两个文件部署为 Vercel Functions。

也可以在本机使用 Vercel CLI 部署：`vercel --prod`。Vercel 会为每次提交生成不可变的部署版本，并可将自定义域名绑定到生产部署。

推送到 `main` 后，原有的 [GitHub Actions](https://github.com/LJTHCX/qingya-blog/actions) 仍会构建并发布一份 GitHub Pages 备用站点。

## 访问统计

顶部导航的「我的」下拉菜单中已加入「访问统计」（与「相册」同级），页面地址为 `/stats/`。手机上从菜单按钮打开「我的」也能看到该入口。

页面展示全站浏览量、独立访客、今日浏览量、今日访客、近 7 天浏览趋势、热门页面前 10 名，以及构建时统计的博客档案（文章、分类、标签、字数）。

### 数据如何记录

- 浏览记录由 `src/scripts/pageviews.ts` 随 `src/layouts/Layout.astro` 加载，在所有公开页面发送到 `POST /api/track`；站内 Swup 跳转时监听 `astro:page-load`，每次页面呈现只记一次。
- `GET /api/stats` 返回公开的汇总数据，不包含访客标识。
- 记录逻辑位于 `lib/visits-core.js`、`lib/visits-store.js`、`lib/visits-http.js`，两个 Vercel Functions 入口是 `api/track.js` 与 `api/stats.js`。
- 存储：Vercel 原生 **Blob** 私有存储 `qingya-blog-visits`（区域 `iad1`），数据文件为 `stats/visits.json`。项目通过 OIDC（`BLOB_STORE_ID` + 自动轮换的 `VERCEL_OIDC_TOKEN`）访问，不需要长期 `BLOB_READ_WRITE_TOKEN`。
- 所有计数保存在同一个 JSON 中，通过 Vercel Blob 的 ETag 条件写入（`ifMatch`）做乐观并发控制；写入前用 `head()` 获取强 ETag（私有下载响应的 ETag 可能是弱 ETag，不能用于 `If-Match`），冲突时重新读取后重试，避免并发浏览丢计数。

### 统计口径与隐私

- 只统计在正式域名 `7a7a68.xyz`、`www.7a7a68.xyz` 和 `qingya-blog.vercel.app` 上打开、启用了 JavaScript 的公开页面；本地开发、Vercel 预览部署和其他域名不计数。`/stats/`、404 页面、接口与静态资源被排除。
- 每次页面呈现（含刷新、站内跳转）计为一次浏览。独立访客通过 `localStorage` 中随机的匿名标识（键 `firefly-visits-visitor-id`）去重；服务端只保存它的截断 SHA-256 哈希。清除站点数据或换浏览器会被视为新访客。
- 今日数据按北京时间（`Asia/Shanghai`，UTC+8）自然日计算，每天零点重置。
- 不保存原始 IP 或 User-Agent（UA 仅在内存中用于过滤常见爬虫）；不加载第三方统计脚本；统计接口响应均设置 `Cache-Control: no-store`。
- 存储上限：最多保留 20,000 个匿名访客哈希、500 个页面与 30 天趋势；达到上限后不再为新的访客或页面增加去重记录，但浏览量仍会累计。

### 配额与维护

- Vercel Hobby 方案的 Blob 每月包含 1 GB 存储、10,000 次简单操作、2,000 次高级操作和 10 GB 数据传输，额度与项目内其他服务共享。每次记录浏览通常消耗 1 次读取（简单操作）和 1 次写入（高级操作）；打开统计页还会读取一次。如果访问量较大，请留意 Vercel 用量页面；超出 Hobby 额度后 Blob 会暂停访问，不会产生超额费用。
- 重置统计：在 Vercel 项目的 **Storage → qingya-blog-visits → Manage Blobs** 中删除 `stats/visits.json`。下一位访客访问时文件会自动以空数据重建。
- 允许计数的主机名、API 基础路径、本地存储键与排除页面在 `src/config/visitStatsConfig.ts` 中配置。修改允许的主机名时，请同步检查 `lib/visits-core.js` 中的路径排除规则。

### 本地测试

```powershell
pnpm test:visits    # 访问去重、日期轮换、请求校验、ETag 并发重试等单元测试
pnpm run build      # 构建静态页面与 Pagefind 索引
pnpm exec astro check
```

本地 `pnpm dev` 或 `pnpm preview` 打开 `/stats/` 时会提示统计仅在正式域名启用；本地不会发送计数请求，也不会读取线上统计。上线后的计数与并发写入测试通过推送到 `main` 触发 Vercel 部署后验证。

## 自定义域名 7a7a68.xyz

站点页面仍是静态构建：Astro 在构建时生成 `dist/` 目录；只有访问统计使用两个 Vercel Functions（`/api/stats`、`/api/track`），数据保存在 Vercel Blob 私有存储，不运行自建数据库或应用服务器。主站运行在 Vercel，域名通过 **Spaceship** 注册并管理，DNS 记录指向 Vercel。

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
