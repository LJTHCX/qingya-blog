/**
 * 青芽博客的构建工具库：不依赖任何第三方包。
 * 只实现写博客常用的 Markdown 语法，保持生成过程清晰、可读、可修改。
 */

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

/** 去掉首尾空白，同时保留缩进和内部空行。 */
function trimBlock(lines) {
  let start = 0;
  let end = lines.length;
  while (start < end && lines[start].trim() === "") start += 1;
  while (end > start && lines[end - 1].trim() === "") end -= 1;
  return lines.slice(start, end);
}

/** 把每行共同的前导空格去掉，便于处理列表和引用块里的缩进。 */
function dedent(lines) {
  const indents = lines
    .filter((line) => line.trim() !== "")
    .map((line) => line.match(/^ */)[0].length);
  const width = indents.length ? Math.min(...indents) : 0;
  return lines.map((line) => line.slice(width));
}

function unquote(value) {
  const trimmed = value.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  return trimmed;
}

function parseScalar(raw) {
  const value = raw.trim();
  if (value.startsWith("[") && value.endsWith("]")) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(",").map((item) => unquote(item));
  }
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "null" || value === "~") return null;
  return unquote(value);
}

/**
 * 解析 Markdown 顶部的 front matter（两个 --- 之间的配置）。
 * 支持字符串、数字、布尔值、行内数组和以 - 开头的多行数组。
 */
export function parseMarkdownFile(source, filename = "未命名文章") {
  const normalized = String(source).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const match = normalized.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!match) {
    throw new Error(`${filename} 缺少开头的 --- 配置区。`);
  }

  const meta = {};
  let currentKey = null;
  for (const rawLine of match[1].split("\n")) {
    if (!rawLine.trim() || rawLine.trim().startsWith("#")) continue;
    const item = rawLine.match(/^\s+-\s+(.*)$/);
    if (item && currentKey) {
      if (!Array.isArray(meta[currentKey])) meta[currentKey] = [];
      meta[currentKey].push(unquote(item[1]));
      continue;
    }
    const pair = rawLine.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!pair) throw new Error(`${filename} 的配置区无法解析这一行：${rawLine}`);
    const [, key, value] = pair;
    currentKey = key;
    meta[key] = value.trim() === "" ? [] : parseScalar(value);
  }

  const body = normalized.slice(match[0].length).trim();
  return { meta, body };
}

function isSafeUrl(url) {
  return /^(https?:\/\/|mailto:|tel:|#|\/|\.\/|\.\.\/)/i.test(url);
}

/** 处理行内语法：代码、图片、链接、粗体、斜体、删除线和自动分隔的破折号。 */
export function renderInline(text) {
  const tokens = [];
  const stash = (html) => {
    const token = `\u0000TOKEN${tokens.length}\u0000`;
    tokens.push(html);
    return token;
  };

  let output = String(text).replace(/`([^`]+)`/g, (_, code) =>
    stash(`<code>${escapeHtml(code)}</code>`),
  );

  output = output.replace(
    /!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)/g,
    (whole, alt, url, title) => {
      if (!isSafeUrl(url)) return whole;
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
      return stash(
        `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}"${titleAttr} loading="lazy" />`,
      );
    },
  );

  output = output.replace(
    /\[([^\]]+)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)/g,
    (whole, label, url, title) => {
      if (!isSafeUrl(url)) return whole;
      const external = /^https?:\/\//i.test(url);
      const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : "";
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
      return stash(`<a href="${escapeHtml(url)}"${titleAttr}${attrs}>${renderEmphasis(label)}</a>`);
    },
  );

  output = renderEmphasis(output);
  return output.replace(/\u0000TOKEN(\d+)\u0000/g, (_, index) => tokens[Number(index)]);
}

function renderEmphasis(text) {
  return escapeHtml(text)
    .replace(/~~(.+?)~~/g, "<del>$1</del>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<em>$2</em>")
    .replace(/(^|[^\w])_([^_\s][^_]*?)_(?!\w)/g, "$1<em>$2</em>")
    .replace(/ {2}\n/g, "<br />\n");
}

function headingId(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-") || "section";
}

function splitTableRow(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line);
}

function startsBlock(lines, index) {
  const line = lines[index];
  return (
    /^ {0,3}(#{1,6})\s+/.test(line) ||
    /^ {0,3}```/.test(line) ||
    /^ {0,3}>\s?/.test(line) ||
    /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line) ||
    /^\s*[-*+]\s+/.test(line) ||
    /^\s*\d+[.)]\s+/.test(line) ||
    (line.includes("|") && index + 1 < lines.length && isTableSeparator(lines[index + 1]))
  );
}

function renderBlocks(sourceLines, state) {
  const lines = trimBlock(sourceLines);
  const html = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (line.trim() === "") {
      index += 1;
      continue;
    }

    const fence = line.match(/^ {0,3}(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/);
    if (fence) {
      const marker = fence[1];
      const language = fence[2];
      const code = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith(marker)) {
        code.push(lines[index]);
        index += 1;
      }
      if (index >= lines.length) {
        throw new Error("代码块缺少结束的 ```。");
      }
      index += 1;
      const langClass = language ? ` class="language-${escapeHtml(language)}"` : "";
      html.push(`<pre><code${langClass}>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      // 页面标题已经是 h1，所以正文里的 # 用 h2；## 保持 h2，作为文章小节标题。
      const level = heading[1].length === 1 ? 2 : Math.min(6, heading[1].length);
      const label = heading[2];
      let id = headingId(label);
      const seen = state.headingCounts.get(id) || 0;
      state.headingCounts.set(id, seen + 1);
      if (seen) id = `${id}-${seen + 1}`;
      const tag = `h${level}`;
      html.push(`<${tag} id="${escapeHtml(id)}">${renderInline(label)}</${tag}>`);
      index += 1;
      continue;
    }

    if (/^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      html.push("<hr />");
      index += 1;
      continue;
    }

    if (/^ {0,3}>\s?/.test(line)) {
      const quote = [];
      while (index < lines.length && /^ {0,3}>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^ {0,3}>\s?/, ""));
        index += 1;
      }
      html.push(`<blockquote>${renderBlocks(quote, state)}</blockquote>`);
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      const pattern = /^\s*[-*+]\s+(.*)$/;
      while (index < lines.length) {
        const item = lines[index].match(pattern);
        if (!item) break;
        const content = [item[1]];
        index += 1;
        while (
          index < lines.length &&
          lines[index].trim() !== "" &&
          /^\s+/.test(lines[index]) &&
          !pattern.test(lines[index])
        ) {
          content.push(lines[index].trim());
          index += 1;
        }
        while (index < lines.length && lines[index].trim() === "" && pattern.test(lines[index + 1] || "")) {
          index += 1;
        }
        items.push(`<li>${renderInline(content.join("\n"))}</li>`);
        if (index < lines.length && lines[index].trim() !== "" && !pattern.test(lines[index])) break;
      }
      html.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      const pattern = /^\s*\d+[.)]\s+(.*)$/;
      while (index < lines.length) {
        const item = lines[index].match(pattern);
        if (!item) break;
        const content = [item[1]];
        index += 1;
        while (
          index < lines.length &&
          lines[index].trim() !== "" &&
          /^\s+/.test(lines[index]) &&
          !pattern.test(lines[index])
        ) {
          content.push(lines[index].trim());
          index += 1;
        }
        while (index < lines.length && lines[index].trim() === "" && pattern.test(lines[index + 1] || "")) {
          index += 1;
        }
        items.push(`<li>${renderInline(content.join("\n"))}</li>`);
        if (index < lines.length && lines[index].trim() !== "" && !pattern.test(lines[index])) break;
      }
      html.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    if (line.includes("|") && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
      const headers = splitTableRow(line);
      const separators = splitTableRow(lines[index + 1]);
      const aligns = separators.map((cell) => {
        if (/^:.*:$/.test(cell)) return "center";
        if (/:$/.test(cell)) return "right";
        return "left";
      });
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].includes("|") && lines[index].trim() !== "") {
        rows.push(splitTableRow(lines[index]));
        index += 1;
      }
      const head = headers
        .map((cell, i) => `<th style="text-align:${aligns[i] || "left"}">${renderInline(cell)}</th>`)
        .join("");
      const body = rows
        .map(
          (row) =>
            `<tr>${headers
              .map((_, i) => `<td style="text-align:${aligns[i] || "left"}">${renderInline(row[i] || "")}</td>`)
              .join("")}</tr>`,
        )
        .join("\n");
      html.push(`<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`);
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (index < lines.length && lines[index].trim() !== "" && !startsBlock(lines, index)) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    html.push(`<p>${renderInline(paragraph.join("\n"))}</p>`);
  }

  return html.join("\n");
}

/** 把 Markdown 正文转换成排版好的 HTML 片段。 */
export function renderMarkdown(source) {
  const state = { headingCounts: new Map() };
  return renderBlocks(String(source).replace(/\r\n?/g, "\n").split("\n"), state);
}

export function stripMarkdown(source) {
  return String(source)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "")
    .replace(/[*_~`|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingMinutes(markdownText) {
  const text = stripMarkdown(markdownText);
  const cjkCount = (text.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || []).length;
  const words = (text.replace(/[\u3400-\u9fff\uf900-\ufaff]/g, " ").match(/[A-Za-z0-9]+/g) || []).length;
  return Math.max(1, Math.ceil(cjkCount / 300 + words / 200));
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function dateParts(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error(`日期格式应为 YYYY-MM-DD：${value}`);
  const [, year, month, day] = match;
  return { year, month, day, monthName: MONTHS[Number(month) - 1] };
}

export function formatDateZh(value) {
  const { year, month, day } = dateParts(value);
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`;
}

export function formatDateShort(value) {
  const { year, month, day } = dateParts(value);
  return `${year}.${month}.${day}`;
}

export function formatDateEn(value) {
  const { monthName, day, year } = dateParts(value);
  return `${monthName} ${Number(day)}, ${year}`;
}

export function slugify(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export { dedent };
