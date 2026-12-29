import { access, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { slugify } from "./lib.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function localDateStamp(date, withTime = false) {
  const pad = (value) => String(value).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return withTime ? `${day}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}` : day;
}

const rawTitle = process.argv.slice(2).join(" ").trim().replace(/^["']|["']$/g, "");
if (!rawTitle) {
  console.log('用法：npm run new -- "文章标题"');
  console.log('例如：npm run new -- "我的一篇新文章"');
  process.exitCode = 1;
} else {
  const now = new Date();
  const date = localDateStamp(now);
  const slug = slugify(rawTitle) || `post-${localDateStamp(now, true)}`;
  const target = path.join(projectRoot, "content", "posts", `${slug}.md`);

  let exists = true;
  try {
    await access(target);
  } catch {
    exists = false;
  }

  if (exists) {
    console.error(`已经存在同名文章：content/posts/${slug}.md，请换一个标题或在 VS Code 中修改原文件。`);
    process.exitCode = 1;
  } else {
    const template = `---
title: ${JSON.stringify(rawTitle)}
description: "在这里用一两句话概括这篇文章，它会显示在首页。"
date: ${date}
category: 随笔
tags: [记录]
draft: true
---

从这里开始写正文。

## 第一个小标题

把想说的话，慢慢写下来。
`;
    await writeFile(target, template, { encoding: "utf8", flag: "wx" });
    console.log(`草稿已创建：content/posts/${slug}.md`);
    console.log("写完后，把文件里的 draft: true 改成 draft: false，再运行 npm run build。");
  }
}
