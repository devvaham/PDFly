/**
 * Blog posts are markdown files in content/blog/<slug>.md. This file parses and
 * renders them for both the app and scripts/postbuild.mjs, so it stays plain TS
 * with no imports.
 */

export interface BlogPost {
  slug: string;
  title: string;
  /** Shorter <title> for search results; the H1 keeps `title`. */
  metaTitle?: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  author: string;
  publishAt: string;
  readMinutes: number;
}

export function parsePost(slug: string, raw: string): BlogPost {
  const match = raw.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`content/blog/${slug}.md: missing the --- header block`);

  const meta: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  for (const key of ["title", "excerpt", "date"]) {
    if (!meta[key]) throw new Error(`content/blog/${slug}.md: "${key}:" is required`);
  }
  if (Number.isNaN(Date.parse(meta.date))) {
    throw new Error(`content/blog/${slug}.md: date must look like 2027-01-15`);
  }

  const content = match[2].trim();
  return {
    slug,
    title: meta.title,
    metaTitle: meta.metaTitle,
    excerpt: meta.excerpt,
    content,
    category: meta.category ?? "",
    tags: (meta.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
    author: meta.author ?? "3idhMinds",
    publishAt: meta.date,
    readMinutes: Number(meta.readMinutes) || Math.max(1, Math.round(content.split(/\s+/).length / 200)),
  };
}

/** Newest first, future-dated posts held back. */
export function publishedPosts(posts: BlogPost[], now = Date.now()): BlogPost[] {
  return posts
    .filter((p) => Date.parse(p.publishAt) <= now)
    .sort((a, b) => b.publishAt.localeCompare(a.publishAt));
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const inline = (s: string) =>
  escapeHtml(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    // Pictures from this site only.
    .replace(/!\[([^\]]*)\]\((\/(?!\/)[^\s)]*)\)/g, '<img src="$2" alt="$1" loading="lazy">')
    // Only site paths and http(s), so a post can never smuggle in a javascript: link.
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/(?!\/))[^\s)]*)\)/g, '<a href="$2">$1</a>');

/**
 * shortcut: headings, lists, fenced code, bold, inline code, links and site pictures only.
 * Add a markdown library if a post ever needs tables or nested lists.
 */
export function renderMarkdown(markdown: string): string {
  const out: string[] = [];
  let para: string[] = [];
  let list: { tag: "ul" | "ol"; start: number; items: string[] } | null = null;
  let code: string[] | null = null;

  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    para = [];
    if (list) {
      const start = list.tag === "ol" && list.start !== 1 ? ` start="${list.start}"` : "";
      out.push(`<${list.tag}${start}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.tag}>`);
    }
    list = null;
  };

  for (const line of markdown.split("\n")) {
    if (line.startsWith("```")) {
      if (code) {
        out.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
        code = null;
      } else {
        flush();
        code = [];
      }
      continue;
    }
    if (code) {
      code.push(line);
      continue;
    }

    const heading = line.match(/^(#{2,4}) (.*)/);
    const item = line.match(/^(?:[-*]|(\d+)\.) (.*)/);
    if (heading) {
      flush();
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (item) {
      const tag = item[1] ? "ol" : "ul";
      if (para.length || (list && list.tag !== tag)) flush();
      list ??= { tag, start: Number(item[1] ?? 1), items: [] };
      list.items.push(item[2]);
    } else if (!line.trim()) {
      flush();
    } else {
      if (list) flush();
      para.push(line.trim());
    }
  }
  if (code) out.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
  flush();
  return out.join("\n");
}
