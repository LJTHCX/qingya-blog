import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  dateParts,
  parseMarkdownFile,
  readingMinutes,
  renderMarkdown,
  slugify,
  stripMarkdown,
} from "./lib.mjs";
import { renderAbout, renderHome, renderPost } from "./templates.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");

async function readJson(relativePath) {
  const raw = await readFile(path.join(projectRoot, relativePath), "utf8");
  return JSON.parse(raw.replace(/^\uFEFF/, ""));
}

function assertText(value, message) {
  if (typeof value !== "string" || !value.trim()) throw new Error(message);
}

async function loadPosts() {
  const postsDir = path.join(projectRoot, "content", "posts");
  let files;
  try {
    files = (await readdir(postsDir)).filter((name) => name.endsWith(".md")).sort();
  } catch {
    throw new Error("找不到 content/posts 文件夹，请确认文章源文件还在。");
  }

  const posts = [];
  const seenSlugs = new Set();
  for (const file of files) {
    const source = await readFile(path.join(postsDir, file), "utf8");
    const { meta, body } = parseMarkdownFile(source, file);
    if (meta.draft === true) continue;

    assertText(meta.title, `${file} 缺少 title（文章标题）。`);
    assertText(meta.description, `${file} 缺少 description（文章摘要）。`);
    assertText(meta.date, `${file} 缺少 date（发布日期）。`);
    if (!body.trim()) throw new Error(`${file} 的正文是空的，写点内容再发布吧。`);

    // 日期既用于展示，也用于排序，因此先校验格式。
    dateParts(meta.date);
    const category = typeof meta.category === "string" && meta.category.trim() ? meta.category.trim() : "随笔";
    const tags = Array.isArray(meta.tags) ? meta.tags.filter((tag) => String(tag).trim()) : [];
    const slug = slugify(meta.slug || path.basename(file, ".md"));
    if (!slug) throw new Error(`${file} 的文件名或 slug 需要包含英文字母、数字或连字符。`);
    if (seenSlugs.has(slug)) throw new Error(`文章地址重复：${slug}。请修改文件名或配置 slug。`);
    seenSlugs.add(slug);

    posts.push({
      slug,
      title: String(meta.title).trim(),
      description: String(meta.description).trim(),
      date: String(meta.date),
      category,
      tags: tags.map(String),
      featured: meta.featured === true,
      minutes: readingMinutes(body),
      html: renderMarkdown(body),
      plainText: stripMarkdown(body),
      sourceFile: file,
    });
  }

  return posts.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);
  });
}

async function writeGenerated(relativePath, content) {
  const target = path.join(projectRoot, relativePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content, "utf8");
}

export async function buildSite() {
  const config = await readJson("site.config.json");
  assertText(config.title, "site.config.json 缺少 title。");
  assertText(config.author?.name, "site.config.json 缺少 author.name。");
  const posts = await loadPosts();

  // 先在内存中生成全部页面：任何一篇文章出错，都不会留下半成品。
  const pages = new Map();
  pages.set("index.html", renderHome({ config, posts }));
  pages.set("about.html", renderAbout({ config }));

  posts.forEach((post, index) => {
    const html = renderPost({
      config,
      post,
      newer: posts[index - 1] || null,
      older: posts[index + 1] || null,
    });
    pages.set(`posts/${post.slug}/index.html`, html);
  });

  const outputPostsDir = path.join(projectRoot, "posts");
  await rm(outputPostsDir, { recursive: true, force: true });
  for (const [relativePath, html] of pages) {
    await writeGenerated(relativePath, html);
  }

  return { posts, pages };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  try {
    const { posts, pages } = await buildSite();
    console.log(`青芽博客已生成：${posts.length} 篇文章，${pages.size} 个页面。`);
    for (const post of posts) {
      console.log(`  · ${post.date}  ${post.title}  →  posts/${post.slug}/index.html`);
    }
  } catch (error) {
    console.error(`构建失败：${error.message}`);
    process.exitCode = 1;
  }
}
