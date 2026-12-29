import {
  escapeHtml,
  formatDateEn,
  formatDateShort,
  formatDateZh,
} from "./lib.mjs";

const arrowRight =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" /></svg>';
const arrowLeft =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H5M9 5l-5 5 5 5" /></svg>';
const arrowUpRight =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 15 15 5M7 5h8v8" /></svg>';
const githubIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.55v-1.94c-3.13.68-3.79-1.5-3.79-1.5-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.64 1.22 3.28.93.1-.73.39-1.22.71-1.5-2.5-.29-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .94-.3 3.09 1.15a10.76 10.76 0 0 1 5.63 0c2.15-1.45 3.09-1.15 3.09-1.15.61 1.55.23 2.7.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.64 5.26-5.15 5.54.4.35.76 1.04.76 2.1v3.12c0 .31.2.66.78.55A11.2 11.2 0 0 0 12 .8Z"/></svg>';

const sproutMark = `<svg viewBox="0 0 32 32" aria-hidden="true">
  <path d="M16 27.5V14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  <path d="M16 18.2C9.2 18.2 5.7 14.3 5.7 8.2c6 0 10.3 3.3 10.3 10Z" fill="currentColor"/>
  <path d="M16 13.6c.1-6 3.7-9.5 9.6-9.6.1 6-3.4 9.6-9.6 9.6Z" fill="currentColor" opacity=".58"/>
</svg>`;

function brand(config, root, footer = false) {
  return `<a class="brand${footer ? " brand--footer" : ""}" href="${root}index.html" aria-label="${escapeHtml(config.title)} 首页">
    <span class="brand-mark">${sproutMark}</span>
    <span class="brand-words">
      <span class="brand-name">${escapeHtml(config.title)}</span>
      <span class="brand-en">${escapeHtml(config.englishTitle)}</span>
    </span>
  </a>`;
}

function layout({ config, title, description, root, active = "", bodyClass = "", content }) {
  const year = new Date().getFullYear();
  const navItem = (key, href, label) =>
    `<a href="${href}"${active === key ? ' class="is-active" aria-current="page"' : ""}>${label}</a>`;

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="author" content="${escapeHtml(config.author.name)}" />
  <meta name="theme-color" content="#f6f9f6" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <link rel="icon" href="${root}assets/images/favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="${root}assets/css/style.css" />
</head>
<body id="top" class="${escapeHtml(bodyClass)}">
  <a class="skip-link" href="#main-content">跳到正文</a>
  <div class="page-wash" aria-hidden="true"></div>

  <header class="site-header">
    <div class="shell header-inner">
      ${brand(config, root)}
      <nav class="site-nav" aria-label="主导航">
        ${navItem("home", `${root}index.html`, "首页")}
        ${navItem("posts", `${root}index.html#posts`, "文章")}
        ${navItem("about", `${root}about.html`, "关于")}
      </nav>
    </div>
  </header>

  ${content}

  <footer class="site-footer">
    <div class="shell footer-inner">
      ${brand(config, root, true)}
      <p>© ${year} ${escapeHtml(config.title)} · 由 ${escapeHtml(config.author.name)} 用心维护</p>
      <a class="back-top" href="#top">回到顶部 <span aria-hidden="true">↑</span></a>
    </div>
  </footer>
</body>
</html>
`;
}

function botanicalArt(note) {
  return `<div class="hero-visual">
      <div class="art-window">
        <span class="art-sun" aria-hidden="true"></span>
        <span class="art-ring" aria-hidden="true"></span>
        <svg class="art-plant" viewBox="0 0 380 460" fill="none" aria-hidden="true">
          <path d="M176 460c16-82 1-150 31-230 18-49 41-94 64-138" stroke="#3D7D6A" stroke-width="3.4" stroke-linecap="round"/>
          <path d="M188 374c-55-5-89-39-95-86 50 2 87 33 95 86Z" fill="#77A894"/>
          <path d="M186 348c49-8 86-40 100-81-49 0-88 32-100 81Z" fill="#A9C9BA"/>
          <path d="M192 287c-45-9-70-45-69-85 42 5 66 38 69 85Z" fill="#4A8E79"/>
          <path d="M210 225c27-30 37-67 29-103-32 21-46 58-29 103Z" fill="#8AB8A5"/>
          <path d="M239 165c-22-22-31-49-24-78 28 14 39 43 24 78Z" fill="#6CA08C"/>
          <path d="M183 319c-30-11-47-33-51-61M230 310c27-12 43-33 48-60M195 252c-21-11-32-27-35-49M226 207c16-14 24-32 25-53" stroke="#E7F1EC" stroke-width="2" stroke-linecap="round" opacity=".72"/>
        </svg>
        <span class="art-small-dot" aria-hidden="true"></span>
        <span class="art-label">${escapeHtml(note)}</span>
      </div>
      <span class="art-leaf-float" aria-hidden="true"></span>
    </div>`;
}

function postCard(post, root, number, featured = false) {
  const href = `${root}posts/${post.slug}/index.html`;
  const tags = post.tags.map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`).join("");
  return `<article class="post-card${featured ? " post-card--featured" : ""}">
      ${featured ? '<span class="featured-mark" aria-hidden="true">芽</span>' : ""}
      <div class="post-meta">
        <span class="post-number">${String(number).padStart(2, "0")}</span>
        <span class="meta-line" aria-hidden="true"></span>
        <time datetime="${escapeHtml(post.date)}">${formatDateShort(post.date)}</time>
        <span class="meta-dot" aria-hidden="true">·</span>
        <span>${post.minutes} 分钟阅读</span>
      </div>
      <div class="post-card-copy">
        <span class="post-category">${escapeHtml(post.category)}</span>
        <h3><a href="${href}">${escapeHtml(post.title)}</a></h3>
        <p>${escapeHtml(post.description)}</p>
      </div>
      <div class="post-card-foot">
        <div class="post-tags" aria-label="文章标签">${tags}</div>
        <a class="read-more" href="${href}" aria-label="阅读《${escapeHtml(post.title)}》">
          <span>阅读全文</span>
          <span class="icon-circle">${arrowRight}</span>
        </a>
      </div>
    </article>`;
}

export function renderHome({ config, posts }) {
  const cards = posts
    .map((post, index) => postCard(post, "", index + 1, index === 0))
    .join("\n");

  const content = `<main id="main-content" class="home-main">
    <section class="hero shell" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>A SMALL GARDEN OF THOUGHTS</p>
        <h1 id="hero-title">${escapeHtml(config.hero.lineOne)}<br /><em>${escapeHtml(config.hero.lineTwo)}</em></h1>
        <p class="hero-lead">${escapeHtml(config.hero.lead)}</p>
        <div class="hero-actions">
          <a class="button button--primary" href="#posts">开始阅读 ${arrowRight}</a>
          <a class="quiet-link" href="about.html">认识这个小站</a>
        </div>
      </div>
      ${botanicalArt(config.hero.note)}
    </section>

    <section class="posts-section shell" id="posts" aria-labelledby="posts-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">RECENT NOTES</p>
          <h2 id="posts-title">最近写下的</h2>
        </div>
        <p class="section-note">共 ${posts.length} 篇 <span aria-hidden="true">·</span> 慢慢更新</p>
      </div>
      <div class="post-grid">
        ${cards || '<p class="empty-state">这里还很安静。写下第一篇文章，再运行一次构建吧。</p>'}
      </div>
    </section>

    <section class="about-strip shell" aria-labelledby="strip-title">
      <div class="about-strip-inner">
        <div class="strip-copy">
          <p class="eyebrow eyebrow--light">ABOUT THIS GARDEN</p>
          <h2 id="strip-title">一座安静的小站，<br />留给正在生长的想法。</h2>
        </div>
        <div class="strip-side">
          <p>青芽是一本公开的线上手记。这里没有算法和喧闹，只有认真写下的文字，以及愿意停下来读一读的你。</p>
          <a class="strip-link" href="about.html">关于这里 ${arrowRight}</a>
        </div>
        <span class="strip-ring" aria-hidden="true"></span>
      </div>
    </section>
  </main>`;

  return layout({
    config,
    title: `${config.title} ${config.englishTitle} · ${config.hero.lineOne}${config.hero.lineTwo}`,
    description: config.description,
    root: "",
    active: "home",
    bodyClass: "page-home",
    content,
  });
}

export function renderAbout({ config }) {
  const author = config.author;
  const about = config.about;
  const paragraphs = about.paragraphs
    .map((paragraph, index) => `<p${index === 0 ? ' class="about-opening"' : ""}>${escapeHtml(paragraph)}</p>`)
    .join("\n");

  const content = `<main id="main-content" class="about-main">
    <section class="page-hero shell">
      <div class="page-hero-copy">
        <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>ABOUT QINGYA</p>
        <h1>${escapeHtml(about.title)}</h1>
        <p class="page-lead">${escapeHtml(about.lead)}</p>
      </div>
      <div class="about-seal" aria-hidden="true">
        <span class="seal-orb"></span>
        <svg viewBox="0 0 180 180" fill="none">
          <path d="M87 163c7-41 1-72 12-107 7-21 18-36 27-48" stroke="#3D7D6A" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M91 134c-29-3-47-21-50-48 28 2 48 19 50 48Z" fill="#5B967F"/>
          <path d="M92 109c27-5 47-23 54-47-27 1-47 19-54 47Z" fill="#A6C8B8"/>
          <path d="M103 79c-20-8-30-25-28-45 22 7 32 24 28 45Z" fill="#7CAA97"/>
        </svg>
        <span class="seal-name">${escapeHtml(config.title)}</span>
        <span class="seal-en">EST. ${new Date().getFullYear()}</span>
      </div>
    </section>

    <section class="about-content shell">
      <div class="about-story">
        ${paragraphs}
        <blockquote class="about-quote">${escapeHtml(about.closing)}</blockquote>
      </div>
      <aside class="about-aside" aria-label="作者与博客信息">
        <div class="info-card">
          <p class="info-eyebrow">A LITTLE NOTE</p>
          <div class="info-author">
            <span class="author-avatar" aria-hidden="true">${sproutMark}</span>
            <div>
              <strong>${escapeHtml(author.name)}</strong>
              <span>${escapeHtml(author.role)}</span>
            </div>
          </div>
          <p class="info-bio">${escapeHtml(author.bio)}</p>
          <dl class="info-list">
            <div><dt>名字</dt><dd>${escapeHtml(config.title)} · ${escapeHtml(config.englishTitle)}</dd></div>
            <div><dt>主题</dt><dd>阅读 · 学习 · 生活</dd></div>
            <div><dt>更新</dt><dd>不赶时间，认真记录</dd></div>
          </dl>
          <a class="button button--dark" href="${escapeHtml(author.github)}" target="_blank" rel="noopener noreferrer">
            ${githubIcon}<span>在 GitHub 找到我</span>${arrowUpRight}
          </a>
        </div>
      </aside>
    </section>

    <section class="topics shell" aria-labelledby="topics-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">WHAT YOU WILL FIND</p>
          <h2 id="topics-title">在这里，你会读到</h2>
        </div>
      </div>
      <div class="topic-grid">
        <article class="topic">
          <span class="topic-number">01</span>
          <h3>学习手记</h3>
          <p>把学会的东西讲明白，把踩过的坑记下来。慢一点，但每一步都算数。</p>
        </article>
        <article class="topic">
          <span class="topic-number">02</span>
          <h3>日常观察</h3>
          <p>留意生活里那些容易被忽略的细节：一杯茶、一阵风，一次难得的专注。</p>
        </article>
        <article class="topic">
          <span class="topic-number">03</span>
          <h3>偶尔的随想</h3>
          <p>一些还没有标准答案的问题，和此刻真实的想法。不追求深刻，只求真诚。</p>
        </article>
      </div>
    </section>

    <div class="about-back shell">
      <a class="quiet-link" href="index.html#posts">去看看最近的文章 ${arrowRight}</a>
    </div>
  </main>`;

  return layout({
    config,
    title: `关于 · ${config.title}`,
    description: `关于${config.title}和它的写作者 ${author.name}。`,
    root: "",
    active: "about",
    bodyClass: "page-about",
    content,
  });
}

export function renderPost({ config, post, newer, older }) {
  const author = config.author;
  const root = "../../";
  const tags = post.tags.map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`).join("");

  const navCard = (target, direction) => {
    if (!target) return "";
    const label = direction === "newer" ? "上一篇" : "下一篇";
    const arrow = direction === "newer" ? arrowLeft : arrowRight;
    const classDirection = direction === "newer" ? "post-nav--newer" : "post-nav--older";
    return `<a class="post-nav-card ${classDirection}" href="../${target.slug}/index.html">
      <span class="post-nav-label">${label}</span>
      <strong>${escapeHtml(target.title)}</strong>
      <span class="post-nav-date">${formatDateShort(target.date)}</span>
      <span class="post-nav-arrow">${arrow}</span>
    </a>`;
  };

  const content = `<main id="main-content" class="article-main">
    <article class="article">
      <header class="article-header shell">
        <a class="back-link" href="${root}index.html#posts">${arrowLeft}<span>回到文章列表</span></a>
        <div class="article-kicker">
          <span class="post-category">${escapeHtml(post.category)}</span>
          <time datetime="${escapeHtml(post.date)}">${formatDateZh(post.date)}</time>
          <span class="meta-dot" aria-hidden="true">·</span>
          <span>${post.minutes} 分钟阅读</span>
        </div>
        <h1>${escapeHtml(post.title)}</h1>
        <p class="article-lead">${escapeHtml(post.description)}</p>
        <div class="article-byline">
          <span class="author-avatar author-avatar--small" aria-hidden="true">${sproutMark}</span>
          <div>
            <strong>${escapeHtml(author.name)}</strong>
            <span>${formatDateEn(post.date)}</span>
          </div>
        </div>
      </header>

      <div class="article-body shell">
        <div class="prose">
          ${post.html}
        </div>
        <footer class="article-footer">
          <div class="article-end" aria-hidden="true">
            <span></span><span class="end-sprout">${sproutMark}</span><span></span>
          </div>
          <p class="end-note">感谢你读到这里</p>
          <div class="post-tags post-tags--center" aria-label="文章标签">${tags}</div>
        </footer>
      </div>
    </article>

    <nav class="post-nav shell" aria-label="继续阅读">
      ${navCard(newer, "newer")}
      ${navCard(older, "older")}
    </nav>
  </main>`;

  return layout({
    config,
    title: `${post.title} · ${config.title}`,
    description: post.description,
    root,
    active: "posts",
    bodyClass: "page-article",
    content,
  });
}
