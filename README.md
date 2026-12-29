# 青芽 QINGYA

一座安静、清爽、零依赖的静态博客。用 Markdown 写文章，用一个小脚本生成页面，托管在 GitHub Pages 上。

在线访问：<https://ljthcx.github.io/qingya-blog/>

## 快速开始

环境要求：Node.js 20 或更高版本（已在本机验证 Node.js 26）。

```powershell
# 1. 进入项目目录
cd D:\博客搭建

# 2. 启动本地预览（会先自动生成页面）
npm run dev

# 打开浏览器访问 http://127.0.0.1:4173/
# 停止预览：在终端按 Ctrl + C
```

其他命令：

| 命令 | 作用 |
| --- | --- |
| `npm run build` | 重新生成首页、关于页和全部文章页 |
| `npm test` | 运行 Markdown 生成器的单元测试 |
| `npm run new -- "文章标题"` | 新建一篇草稿 |

项目没有任何第三方依赖，不需要先运行 `npm install`。

## 在 VS Code 里写文章

1. 用 VS Code 打开本项目文件夹。
2. 在 `content/posts/` 里新建或编辑 `.md` 文件（也可以使用 `npm run new -- "文章标题"`）。
3. 保存后运行 `npm run build`，本地预览页面会立即更新（如果预览服务正在运行，刷新浏览器即可）。
4. 提交并推送到 GitHub，`main` 分支的推送会自动触发部署。

Minimal example：

```markdown
---
title: "一篇文章的标题"
description: "显示在首页卡片和搜索结果里的一两句摘要。"
date: 2026-12-29
category: 随笔
tags: [生活, 记录]
---

正文从这里开始。支持常用的 Markdown 语法。
```

### 文章配置字段

| 字段 | 是否必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 文章标题 |
| `description` | 是 | 文章摘要 |
| `date` | 是 | 发布日期，格式 `YYYY-MM-DD`，首页按日期从新到旧排列 |
| `category` | 否 | 分类，默认「随笔」 |
| `tags` | 否 | 标签，例如 `[生活, 记录]` |
| `featured` | 否 | 设为 `true` 时会置顶并显示为首页的大卡片（建议只设置一篇） |
| `draft` | 否 | 设为 `true` 时只在本地源文件中保留，不生成页面 |
| `slug` | 否 | 自定义文章网址；不写时使用文件名 |

文章文件名决定了它的访问地址，例如 `content/posts/hello-qingya.md` 会生成 `posts/hello-qingya/index.html`。文件名建议使用英文小写字母、数字和连字符。

### 支持的 Markdown 语法

标题、段落、粗体、斜体、删除线、链接、图片、有序与无序列表、引用、分隔线、行内代码、代码块和表格。正文里的 HTML 会被转义，链接只允许安全的地址。

## 改名字、简介和主题色

- **站点名称、口号、个人介绍、关于页文案**：编辑根目录的 `site.config.json`。
- **主题颜色与字体**：编辑 `assets/css/style.css` 最上面的 `:root` 变量，例如 `--accent`（主色）、`--bg`（背景色）、`--apricot`（点缀色）。
- **网站图标**：替换 `assets/images/favicon.svg`。

## 项目结构

```text
博客搭建/
├─ content/posts/          文章源文件（Markdown，日常只改这里）
├─ scripts/
│  ├─ build.mjs            读取文章并生成静态页面
│  ├─ lib.mjs              Markdown 解析与格式化工具
│  ├─ templates.mjs        页面模板
│  ├─ serve.mjs            本地预览服务器
│  └─ new-post.mjs         新建文章草稿
├─ assets/
│  ├─ css/style.css        全站样式
│  └─ images/favicon.svg   网站图标
├─ tests/lib.test.mjs      单元测试
├─ posts/                  自动生成的各篇文章页面（不要手改）
├─ index.html              自动生成的首页（不要手改）
├─ about.html              自动生成的关于页（不要手改）
├─ site.config.json        站点配置
├─ .github/workflows/pages.yml   GitHub Pages 自动部署
└─ .vscode/                VS Code 任务与推荐扩展
```

> `index.html`、`about.html` 和 `posts/` 都是构建产物。修改源文件后重新运行 `npm run build` 即可，不要直接编辑生成的 HTML，否则下次构建会被覆盖。

## 发布到 GitHub Pages

仓库地址：<https://github.com/LJTHCX/qingya-blog>

日常发布只需要三步：

```powershell
npm run build
git add -A
git commit -m "写一篇新文章：标题"
git push
```

推送到 `main` 分支后，GitHub Actions 会自动运行 `npm run build` 并把网站部署到 Pages。可以在仓库的 **Actions** 页查看进度，通常一两分钟后上线。

首次启用 Pages 无需手动选择分支：仓库已配置 GitHub Actions 作为 Pages 的发布来源，工作流为 `.github/workflows/pages.yml`。

## 本地预览没有更新？

- 确认已经运行过 `npm run build`（或正在使用 `npm run dev`）。
- 强制刷新浏览器（`Ctrl + F5`）。
- 检查 4173 端口是否被占用；可以改用其他端口：`$env:PORT=4174; npm run dev`。
- 构建失败时终端会指出具体是哪个文件的哪项配置有问题，按提示修正即可。

## 几个小提醒

- 写文章时优先用「纯文本 / Markdown」保存，不要存成 Word 的 `.docx`。
- 图片可以放在 `content/posts/` 下的独立文件夹里，并在 Markdown 中用相对路径引用；发布前请检查图片路径。
- 目前是基础版：没有评论、搜索、分页和后台管理。需要这些功能时可以在现有结构上继续添加。

愿这里成为你愿意常常回来写几行字的地方。
