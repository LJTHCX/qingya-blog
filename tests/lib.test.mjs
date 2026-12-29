import assert from "node:assert/strict";
import test from "node:test";
import {
  escapeHtml,
  formatDateZh,
  parseMarkdownFile,
  readingMinutes,
  renderInline,
  renderMarkdown,
  slugify,
  stripMarkdown,
} from "../scripts/lib.mjs";

test("解析 front matter 的字符串、行内数组和多行数组", () => {
  const source = `---
title: "你好：青芽"
date: 2026-12-27
tags: [开始, 写作]
aliases:
  - 小站
  - 手记
draft: false
---

正文第一段。
`;
  const { meta, body } = parseMarkdownFile(source, "demo.md");
  assert.equal(meta.title, "你好：青芽");
  assert.equal(meta.date, "2026-12-27");
  assert.deepEqual(meta.tags, ["开始", "写作"]);
  assert.deepEqual(meta.aliases, ["小站", "手记"]);
  assert.equal(meta.draft, false);
  assert.equal(body, "正文第一段。");
});

test("缺少配置区时给出清楚的错误", () => {
  assert.throws(() => parseMarkdownFile("只有正文", "lost.md"), /lost\.md 缺少开头的 --- 配置区/);
});

test("渲染标题、段落、列表、引用、分隔线与强调", () => {
  const html = renderMarkdown(`## 第一节

一段包含 **粗体**、*斜体*、~~删除~~ 和 \`code\` 的文字。

- 第一项
- 第二项

> 引用里的一句话

---

1. 甲
2. 乙
`);
  assert.match(html, /<h2 id="第一节">第一节<\/h2>/);
  assert.match(html, /<strong>粗体<\/strong>/);
  assert.match(html, /<em>斜体<\/em>/);
  assert.match(html, /<del>删除<\/del>/);
  assert.match(html, /<code>code<\/code>/);
  assert.match(html, /<ul><li>第一项<\/li><li>第二项<\/li><\/ul>/);
  assert.match(html, /<blockquote><p>引用里的一句话<\/p><\/blockquote>/);
  assert.match(html, /<hr \/>/);
  assert.match(html, /<ol><li>甲<\/li><li>乙<\/li><\/ol>/);
});

test("代码块保留原始内容并转义 HTML，不误判内部配置", () => {
  const html = renderMarkdown("```markdown\n---\ntitle: 示例\n---\n\n<b>原样显示</b>\n```");
  assert.match(html, /class="language-markdown"/);
  assert.match(html, /&lt;b&gt;原样显示&lt;\/b&gt;/);
  assert.match(html, /---\ntitle: 示例/);
  assert.doesNotMatch(html, /<b>原样显示<\/b>/);
});

test("转义正文里的 HTML，并拦截不安全的链接地址", () => {
  assert.equal(escapeHtml('<script>"x"</script>'), "&lt;script&gt;&quot;x&quot;&lt;/script&gt;");
  const html = renderMarkdown('正文 <img src=x onerror=alert(1)> 与 [坏链接](javascript:alert(1))');
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /href="javascript:/);
});

test("链接、图片与外部链接属性", () => {
  assert.equal(
    renderInline("看看 [青芽](https://example.com)").includes('target="_blank" rel="noopener noreferrer"'),
    true,
  );
  assert.equal(
    renderInline("![一枝新芽](./leaf.png)"),
    '<img src="./leaf.png" alt="一枝新芽" loading="lazy" />',
  );
});

test("计算阅读时间、去除 Markdown 标记并生成英文 slug", () => {
  const body = "# 标题\n\n" + "春".repeat(601);
  assert.equal(readingMinutes(body), 3);
  assert.equal(stripMarkdown("## 标题\n\n**正文** 内容"), "标题 正文 内容");
  assert.equal(slugify("My First Post!"), "my-first-post");
  assert.equal(slugify("你好，世界"), "");
  assert.equal(formatDateZh("2026-12-05"), "2026 年 12 月 5 日");
});
