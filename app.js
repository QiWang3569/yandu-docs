const DOC_META = {
  author: "燕渡项目组",
  updated: "2026-11-30",
};

// 批注作者代码 → 颜色。改名或调整配色时改这里（例如把 wq 改成 wangqi）。
// 不在列表里的作者会显示为灰色。
const COMMENT_AUTHOR_COLORS = {
  wq: "violet",
  cks: "blue",
  zzx: "gold",
  xsh: "green",
};

// 批注 / 卡片中显示的姓名，改这里即可显示全名或别名。
const COMMENT_AUTHOR_NAMES = {
  wq: "王琪",
  cks: "陈楷舜",
  zzx: "郑子轩",
  xsh: "徐硕亨",
};

const DOC_FILES = [
  "index.md",
  "01-background.md",
  "02-requirements.md",
  "03-risk.md",
  "04-design.md",
  "05-offline-testing.md",
  "06-deployment.md",
  "07-monitoring.md",
  "08-ai-telemetry.md",
  "09-reflections.md",
];

const ICONS = {
  target:
    '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  shield:
    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  layers:
    '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0l8.57-3.91a1 1 0 0 0 0-1.83z"/><path d="M2 12.18a1 1 0 0 0 .6.9l8.57 3.91a2 2 0 0 0 1.66 0l8.57-3.91a1 1 0 0 0 .6-.9"/>',
  flask:
    '<path d="M10 2v7.31"/><path d="M14 9.3V1.99"/><path d="M8.5 2h7"/><path d="M14 9.3a6.5 6.5 0 1 1-4 0"/><path d="M5.52 16h12.96"/>',
  server:
    '<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01"/><path d="M6 18h.01"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  radio:
    '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  "message-circle": '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
  alert:
    '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  "arrow-left": '<path d="m15 18-6-6 6-6"/>',
  "arrow-right": '<path d="m9 18 6-6-6-6"/>',
};
const NAV_ICONS = ["target", "shield", "layers", "flask", "server", "activity", "radio"];

const navEl = document.getElementById("doc-nav");
const mainEl = document.getElementById("doc-main");

const pad = (n) => String(n).padStart(2, "0");

function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`;
}

/* ---------- Markdown ---------- */

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(text) {
  return escapeHtml(text).replace(/"/g, "&quot;");
}

function renderInline(raw) {
  const codes = [];
  const comments = [];
  let text = String(raw).replace(/`([^`]+)`/g, (_, code) => {
    codes.push(code);
    return `\u0000${codes.length - 1}\u0000`;
  });
  text = text.replace(/\\[\w一-鿿-]+\{[^}]*\}/g, (token) => {
    const match = token.match(/^\\([\w一-鿿-]+)\{([^}]*)\}$/);
    comments.push({ author: match[1], body: match[2] });
    return `\u0001${comments.length - 1}\u0001`;
  });
  text = escapeHtml(text);
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt, src, title) => {
    return `<img src="${src}" alt="${alt}"${title ? ` title="${title}"` : ""}>`;
  });
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, label, href, title) => {
    const ext = /^https?:\/\//.test(href) ? ' target="_blank" rel="noreferrer"' : "";
    return `<a href="${href}"${ext}${title ? ` title="${title}"` : ""}>${label}</a>`;
  });
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
  text = text.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  text = text.replace(/\u0000(\d+)\u0000/g, (_, index) => `<code>${escapeHtml(codes[+index])}</code>`);
  text = text.replace(/\u0001(\d+)\u0001/g, (_, index) => {
    const { author, body } = comments[+index];
    const tone = COMMENT_AUTHOR_COLORS[author] || "neutral";
    return `<span class="doc-comment doc-comment--${tone}" title="${escapeAttr(author)} 的批注"><span class="doc-comment-author">${escapeHtml(author)}</span><span class="doc-comment-text">${escapeHtml(body)}</span></span>`;
  });
  return text;
}

function splitRow(line) {
  let text = line.trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|")) text = text.slice(0, -1);
  return text.split("|").map((cell) => cell.trim());
}

function buildTable(head, aligns, rows) {
  const cell = (tag, text, index) => {
    const align = aligns[index] ? ` style="text-align:${aligns[index]}"` : "";
    return `<${tag}${align}>${renderInline(text)}</${tag}>`;
  };
  const thead = `<thead><tr>${head.map((text, index) => cell("th", text, index)).join("")}</tr></thead>`;
  const tbody = rows.length
    ? `<tbody>${rows
        .map(
          (row) =>
            `<tr>${head.map((_, index) => cell("td", row[index] || "", index)).join("")}</tr>`,
        )
        .join("")}</tbody>`
    : "";
  return `<table>${thead}${tbody}</table>`;
}

function renderListLevel(items, start, indent) {
  const ordered = items[start].ordered;
  const tag = ordered ? "ol" : "ul";
  let html = `<${tag}>`;
  let i = start;
  while (i < items.length) {
    const item = items[i];
    if (item.indent < indent) break;
    if (item.indent === indent && item.ordered !== ordered) break;
    if (item.indent > indent) {
      const sub = renderListLevel(items, i, item.indent);
      html += sub[0];
      i = sub[1];
      continue;
    }
    let content = renderInline(item.text);
    i++;
    if (i < items.length && items[i].indent > indent) {
      const sub = renderListLevel(items, i, items[i].indent);
      content += sub[0];
      i = sub[1];
    }
    html += `<li>${content}</li>`;
  }
  html += `</${tag}>`;
  return [html, i];
}

function renderList(items) {
  let html = "";
  let i = 0;
  while (i < items.length) {
    const result = renderListLevel(items, i, items[i].indent);
    html += result[0];
    i = result[1];
  }
  return html;
}

function renderMarkdown(source) {
  const lines = String(source).replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;

  const isBlank = (line) => /^\s*$/.test(line);
  const listMatch = (line) => line.match(/^(\s*)([-*+]|(\d+)\.)\s+(.*)$/);
  const isBlockStart = (line) =>
    /^\s*```/.test(line) ||
    /^\s*:::\s*card\b/.test(line) ||
    /^#{1,6}\s/.test(line) ||
    /^\s*>/.test(line) ||
    !!listMatch(line) ||
    /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line);

  let cardGroupOpen = false;
  const openCardGroup = () => {
    if (cardGroupOpen) return;
    out.push('<div class="card-grid">');
    cardGroupOpen = true;
  };
  const closeCardGroup = () => {
    if (!cardGroupOpen) return;
    out.push("</div>");
    cardGroupOpen = false;
  };

  while (i < lines.length) {
    const line = lines[i];

    if (isBlank(line)) {
      i++;
      continue;
    }

    const isCard = /^\s*:::\s*card\b/.test(line);
    if (!isCard) closeCardGroup();

    const fence = line.match(/^\s*```\s*([\w+#-]*)/);
    if (fence) {
      const lang = fence[1];
      const buffer = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        buffer.push(lines[i]);
        i++;
      }
      i++;
      const cls = lang ? ` class="language-${escapeAttr(lang)}"` : "";
      out.push(`<pre><code${cls}>${escapeHtml(buffer.join("\n"))}</code></pre>`);
      continue;
    }

    const card = line.match(/^\s*:::\s*card\s+([^\s]+)\s*$/);
    if (card) {
      const author = card[1];
      const buffer = [];
      i++;
      while (i < lines.length && !/^\s*:::\s*$/.test(lines[i])) {
        buffer.push(lines[i]);
        i++;
      }
      i++;
      const tone = COMMENT_AUTHOR_COLORS[author] || "neutral";
      const name = COMMENT_AUTHOR_NAMES[author] || author;
      openCardGroup();
      out.push(
        `<article class="reflection-card reflection-card--${tone}">` +
          `<header class="reflection-card-head">` +
          `<span class="reflection-card-name">@${escapeHtml(name)}</span>` +
          `</header>` +
          `<div class="reflection-card-body">${renderMarkdown(buffer.join("\n"))}</div>` +
          `</article>`,
      );
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (heading) {
      const depth = heading[1].length;
      const level = depth <= 2 ? 2 : Math.min(depth, 4);
      out.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      i++;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      out.push("<hr>");
      i++;
      continue;
    }

    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])
    ) {
      const head = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map((cell) => {
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        return left && right ? "center" : right ? "right" : left ? "left" : "";
      });
      i += 2;
      const rows = [];
      while (i < lines.length && !isBlank(lines[i]) && lines[i].includes("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      out.push(buildTable(head, aligns, rows));
      continue;
    }

    if (/^\s*>/.test(line)) {
      const buffer = [];
      while (
        i < lines.length &&
        (/^\s*>/.test(lines[i]) ||
          (isBlank(lines[i]) && i + 1 < lines.length && /^\s*>/.test(lines[i + 1])))
      ) {
        buffer.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      const inner = buffer.join("\n");
      const opening = inner.replace(/^[\s*_#>-]+/, "");
      const tone = /^congratulations/i.test(opening)
        ? "gold"
        : /^warning/i.test(opening)
          ? "red"
          : "";
      const callout = tone ? ` class="callout-${tone}"` : "";
      out.push(`<blockquote${callout}>${renderMarkdown(inner)}</blockquote>`);
      continue;
    }

    if (listMatch(line)) {
      const items = [];
      while (i < lines.length) {
        if (isBlank(lines[i])) {
          if (i + 1 < lines.length && listMatch(lines[i + 1])) {
            i++;
            continue;
          }
          break;
        }
        const match = listMatch(lines[i]);
        if (!match) {
          if (items.length && /^\s{2,}\S/.test(lines[i])) {
            items[items.length - 1].text += " " + lines[i].trim();
            i++;
            continue;
          }
          break;
        }
        items.push({
          indent: match[1].replace(/\t/g, "    ").length,
          ordered: /^\d/.test(match[2]),
          text: match[4],
        });
        i++;
      }
      out.push(renderList(items));
      continue;
    }

    const buffer = [line];
    i++;
    while (i < lines.length && !isBlank(lines[i]) && !isBlockStart(lines[i])) {
      buffer.push(lines[i]);
      i++;
    }
    const text = buffer.join(" ").trim();
    const image = text.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (image) {
      const caption = image[1] ? `<figcaption>${renderInline(image[1])}</figcaption>` : "";
      out.push(
        `<figure class="md-figure"><img src="${escapeAttr(image[2])}" alt="${escapeAttr(image[1])}"${image[3] ? ` title="${escapeAttr(image[3])}"` : ""}>${caption}</figure>`,
      );
    } else {
      out.push(`<p>${renderInline(text)}</p>`);
    }
  }

  closeCardGroup();
  return out.join("\n");
}

/* ---------- Front matter ---------- */

function splitFrontMatter(raw) {
  const text = String(raw).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return { meta: {}, body: text };
  const meta = {};
  match[1].split("\n").forEach((line) => {
    const pair = line.match(/^([A-Za-z0-9_-]+)\s*[:：]\s*(.*)$/);
    if (pair) meta[pair[1]] = pair[2].trim().replace(/^["']|["']$/g, "");
  });
  return { meta, body: text.slice(match[0].length) };
}

/* ---------- Pages ---------- */

function slugOf(file) {
  return file.replace(/\.md$/, "").replace(/^\d+[-_]/, "");
}

async function loadDoc(file) {
  const response = await fetch(`docs/${file}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`无法读取 docs/${file}（HTTP ${response.status}）`);
  const { meta, body } = splitFrontMatter(await response.text());
  return {
    file,
    meta,
    slug: slugOf(file),
    title: meta.title || slugOf(file),
    icon: meta.icon || "",
    html: renderMarkdown(body),
  };
}

function pageMeta(doc) {
  const author = doc.meta.author || DOC_META.author;
  const updated = doc.meta.updated || DOC_META.updated;
  return `
      <p class="page-meta">
        <span>撰写者：${escapeHtml(author)}</span>
        <span>最后更新：${escapeHtml(updated)}</span>
      </p>`;
}

function pagerLink(pages, target, direction) {
  const section = pages.find((page) => page.slug === target);
  if (!section) return "";
  const arrow = icon(direction === "prev" ? "arrow-left" : "arrow-right");
  const label = direction === "prev" ? "上一节" : "下一节";
  const body =
    direction === "prev"
      ? `${arrow}<span>${label} · ${escapeHtml(section.title)}</span>`
      : `<span>${label} · ${escapeHtml(section.title)}</span>${arrow}`;
  return `<a class="pager-link pager-${direction}" href="#${section.slug}">${body}</a>`;
}

function buildHome(doc, pages) {
  return `
    <section class="doc-page" id="page-home" data-page="home" hidden>
      <header class="page-head">
        <h1>${escapeHtml(doc.title)}</h1>
        ${pageMeta(doc)}
      </header>
      <div class="md">${doc.html}</div>
      <nav class="doc-pager" aria-label="开始阅读">
        <a class="pager-link pager-next" href="#${pages[0].slug}"><span>开始阅读 · ${escapeHtml(pages[0].title)}</span>${icon("arrow-right")}</a>
      </nav>
    </section>`;
}

function buildPage(doc, index, pages) {
  const prev = pages[index - 1] && pages[index - 1].slug;
  const next = pages[index + 1] && pages[index + 1].slug;
  return `
    <section class="doc-page" id="page-${doc.slug}" data-page="${doc.slug}" hidden>
      <header class="page-head">
        <h1>${escapeHtml(doc.title)}</h1>
        ${pageMeta(doc)}
      </header>
      <div class="md">${doc.html}</div>
      <nav class="doc-pager" aria-label="章节翻页">
        ${pagerLink(pages, prev, "prev")}
        ${pagerLink(pages, next, "next")}
      </nav>
    </section>`;
}

function activate(slugs, slug, scroll) {
  document.querySelectorAll(".doc-page").forEach((page) => {
    page.hidden = page.dataset.page !== slug;
  });
  navEl.querySelectorAll("[data-nav]").forEach((link) => {
    const active = link.dataset.nav === slug;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const section = slugs.find((item) => item.slug === slug);
  document.title = `${section ? section.title : "文档介绍与撰写说明"} · 燕渡项目说明文档`;
  if (scroll) window.scrollTo({ top: 0, behavior: "instant" });
}

function renderLoadError(error) {
  mainEl.innerHTML = `
    <section class="doc-page" data-page="error">
      <header class="page-head">
        <h1>文档加载失败</h1>
        <p class="lead">页面通过 fetch 读取 docs/ 下的 Markdown 文件，直接双击 index.html（file://）会被浏览器拦截。</p>
      </header>
      <div class="md">
        <p>请在 yandu-docs 目录启动本地服务后访问：</p>
        <pre><code>node serve.js</code></pre>
        <p>或使用：</p>
        <pre><code>python -m http.server 8000</code></pre>
        <p>然后打开 http://localhost:8000 。若仍失败，请检查 docs/ 目录与文件名：</p>
        <pre><code>${escapeHtml(error && error.message ? error.message : String(error))}</code></pre>
      </div>
    </section>`;
}

async function boot() {
  try {
    const docs = await Promise.all(DOC_FILES.map(loadDoc));
    const home = docs.find((doc) => doc.file === "index.md");
    const pages = docs.filter((doc) => doc.file !== "index.md");
    pages.forEach((page, index) => {
      page.icon = page.icon || NAV_ICONS[index % NAV_ICONS.length];
    });
    const all = [home, ...pages].filter(Boolean);

    navEl.innerHTML = pages
      .map(
        (page, index) => `
        <a class="nav-item" href="#${page.slug}" data-nav="${page.slug}">
          ${icon(page.icon)}
          <span>${escapeHtml(page.title)}</span>
          <span class="nav-index">${pad(index + 1)}</span>
        </a>`,
      )
      .join("");

    mainEl.innerHTML =
      (home ? buildHome(home, pages) : "") +
      pages.map((page, index) => buildPage(page, index, pages)).join("");

    const currentSlug = () => {
      const slug = location.hash.slice(1);
      return all.some((entry) => entry.slug === slug) ? slug : "home";
    };

    activate(all, currentSlug(), false);
    window.addEventListener("hashchange", () => activate(all, currentSlug(), true));
  } catch (error) {
    renderLoadError(error);
  }
}

boot();
