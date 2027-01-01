/**
 * Postbuild: prerender one real HTML file per route, then generate the sitemap.
 *
 * THE PROBLEM THIS SOLVES
 * PDFly is a client-rendered SPA. Before this script, every URL — /merge-pdf,
 * /compress-pdf, /docs, all 40 of them — returned the same 6,275-byte shell
 * carrying the homepage's <title>, with an empty <div id="root">. /compress-pdf
 * contained zero occurrences of the word "compress". Google had nothing to rank
 * on any page, which made every other piece of SEO work pointless.
 *
 * HOW IT WORKS
 * Vercel checks the filesystem BEFORE applying the rewrites in vercel.json.
 * So writing dist/merge-pdf/index.html means that file is served for
 * /merge-pdf, and only unmatched paths fall through to the SPA catch-all.
 * React then hydrates over it exactly as before — the user-facing behaviour is
 * unchanged, but a crawler now gets a real document on first response.
 *
 * This is deliberately a string transform on the built shell rather than a
 * headless-browser render. It cannot go stale relative to the bundle, it adds
 * ~no build time, and it needs no extra dependency. The tradeoff is that the
 * <body> is still the empty root div — crawlers get real metadata and real
 * <h1>/<p> content from the injected block below, not a full DOM snapshot.
 * That is enough to be indexed and ranked; full SSR is a V2 conversation.
 *
 * Run: node scripts/postbuild.mjs   (wired into `npm run build`)
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

/* ------------------------------------------------------------------ inputs */

if (!existsSync(join(dist, "index.html"))) {
  console.error("[postbuild] dist/index.html not found — run `vite build` first.");
  process.exit(1);
}

// Node strips the TypeScript types natively, so the app and this script share
// one metadata source instead of drifting apart.
const { TOOLS_DATA, toolByHref, guidesForSlug } = await import(
  pathToFileURL(join(root, "src/lib/toolsData.ts")).href
);

const { ROUTES, SITE_ORIGIN } = await import(
  pathToFileURL(join(root, "src/lib/routeMeta.ts")).href
);

const { TOOL_FAQS } = await import(pathToFileURL(join(root, "src/lib/toolCopy.ts")).href);
const cal = await import(pathToFileURL(join(root, "src/lib/calendarData.ts")).href);
const { EXAM_PAGES, LIMITS_HUB, pagePath, REGIONS } = await import(pathToFileURL(join(root, "src/lib/examPages.ts")).href);
const { parsePost, publishedPosts, renderMarkdown } = await import(
  pathToFileURL(join(root, "src/lib/blogParse.ts")).href
);

/** Posts are markdown files in the repo. A broken one fails the build. */
const blogDir = join(root, "content/blog");
const blogPosts = publishedPosts(
  readdirSync(blogDir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => parsePost(f.slice(0, -3), readFileSync(join(blogDir, f), "utf8"))),
);

/** Extra facts for the 2027 calendar pages, as [heading, lines]. */
const jk = await import(pathToFileURL(join(root, "src/lib/jkssb.ts")).href);
const facts = (path) => (calendarFacts(path).length ? calendarFacts(path) : jk.jkssbFacts(path));

function calendarFacts(path) {
  const local = cal.COUNTRY_PAGES.find((c) => `/${c.slug}` === path);
  if (local) {
    const { summary, faqs } = cal.countryAnswers(local);
    return [
      [summary, []],
      [local.tagline, []],
      [`2027 holidays, ${cal.COUNTRY_LABEL[local.code]}`, cal.HOLIDAYS[local.code].map(([m, d, n]) => `${d} ${cal.MONTHS[m - 1]}: ${n}`)],
      [`Long weekends in 2027: ${local.name}`, cal.longWeekends(local.code).map((w) => `${w.from} to ${w.to} (${w.days} days): ${w.names.join(", ")}`)],
      ["Frequently asked", faqs.map((f) => `${f.q} ${f.a}`)],
    ];
  }
  const page = Object.entries(cal.CALENDAR_PAGES).find(([, p]) => `/${p.slug}` === path);
  if (!page) return [];
  const [mode, { tagline }] = page;
  const out = [[tagline, []]];
  if (mode === "print") {
    for (const [code, list] of Object.entries(cal.HOLIDAYS)) {
      out.push([`2027 holidays, ${cal.COUNTRY_LABEL[code]}`, list.map(([m, d, n]) => `${d} ${cal.MONTHS[m - 1]}: ${n}`)]);
    }
    out.push(["Put your goal on your 2027 calendar", cal.GOAL_FAQS.map((f) => `${f.q} ${f.a}`)]);
  }
  if (mode === "julian") {
    out.push(["First day of each month, 2027", cal.MONTHS.map((n, i) => `1 ${n}: day ${cal.dayOfYear(i + 1, 1)}, code ${cal.julianCode(i + 1, 1)}`)]);
  }
  return out;
}

/* ------------------------------------------------------------ transformation */

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const shell = readFileSync(join(dist, "index.html"), "utf8");

function buildHtml({ path, title, description, noindex, lang }, post = null) {
  const canonical = path === "/" ? SITE_ORIGIN : `${SITE_ORIGIN}${path}`;
  const t = esc(title);
  const d = esc(description);

  let html = lang ? shell.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`) : shell;

  // Replace, don't append — leaving the shell's homepage tags in place would
  // give every page two titles and two descriptions.
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${d}">`,
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/g,
    `<meta property="og:title" content="${t}">`,
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/g,
    `<meta property="og:description" content="${d}">`,
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/g,
    `<meta name="twitter:title" content="${t}">`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/g,
    `<meta name="twitter:description" content="${d}">`,
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/g,
    `<meta property="og:url" content="${canonical}">`,
  );

  // Replace the shell's robots tag rather than adding a second one. Appending
  // left /auth carrying both `index, follow` and `noindex` — and the shell's
  // came first, so the page advertised itself as indexable.
  const robots = noindex ? "noindex, follow" : "index, follow";
  const robotsTag = `<meta name="robots" content="${robots}">`;
  html = /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/.test(html)
    ? html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/, robotsTag)
    : html.replace("</head>", `    ${robotsTag}\n  </head>`);

  // Canonical is appended, not replaced: the site-wide canonical was removed
  // from index.html precisely because it pointed every URL at the homepage.
  html = html.replace("</head>", `    <link rel="canonical" href="${canonical}">\n  </head>`);

  // A crawler that does not execute JS still needs words on the page. This is
  // hidden from sighted users (React replaces #root on hydrate) but is real,
  // non-duplicated content matching the page's own metadata — not keyword
  // stuffing, and not text that contradicts what the rendered page says.
  // A blog page ships its whole body, not just its excerpt. Only the title and
  // description were injected before, which left the actual article invisible
  // to anything that does not run JavaScript — on the pages where the text IS
  // the product. `white-space:nowrap` is dropped for the same reason: it was
  // fine for one line and wrong for an article.
  /*
   * What a crawler with no JavaScript actually reads.
   *
   * This used to be the meta description repeated once — 24 to 36 words on
   * every page that is not a blog post, against 877 on the posts. The pages the
   * site most wants ranked were the emptiest ones in the index. Everything
   * below comes from data the rendered page shows too, so the crawled copy and
   * the visible copy say the same thing.
   */
  const tool = toolByHref(path);
  const guides = guidesForSlug(path.slice(1));
  const link = (href, label) => `<a href="${SITE_ORIGIN}${href}">${esc(label)}</a>`;

  let body;
  const exam = EXAM_PAGES.find((e) => pagePath(e) === path);
  if (post) {
    body = renderMarkdown(post.content);
  } else if (exam) {
    body =
      `<p>${esc(exam.intro)}</p><ul>` +
      exam.specs.map((x) => `<li>${esc(x.item)}: ${esc(x.rule)}</li>`).join("") +
      "</ul>" +
      exam.notes.map((n) => `<p>${esc(n)}</p>`).join("") +
      `<p>Official source, checked ${exam.checked}: ` +
      exam.sources.map((x) => `<a href="${esc(x.url)}">${esc(x.label)}</a>`).join(", ") +
      `.</p><p>${link(LIMITS_HUB.path, "All upload limits")}</p>`;
  } else if (path === LIMITS_HUB.path) {
    body =
      `<p>${esc(LIMITS_HUB.intro)}</p>` +
      REGIONS.filter((region) => EXAM_PAGES.some((e) => e.region === region)).map(
        (region) =>
          `<h2>${esc(region)}</h2><ul>` +
          EXAM_PAGES.filter((e) => e.region === region).map((e) => `<li>${link(pagePath(e), e.name)}</li>`).join("") +
          "</ul>",
      ).join("") + `<p>${link(jk.jkssbPath(jk.JKSSB_PAGES[0]), jk.JKSSB_PAGES[0].h1)}</p>`;
  } else if (facts(path).length) {
    body = facts(path)
      .map(([head, lines]) => `<p>${esc(head)}</p>` + (lines.length ? `<ul>${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""))
      .join("");
    // Crawlers reach the country pages from each other and from the main calendar.
    if (jk.jkssbFacts(path).length) {
      body += `<p>${jk.JKSSB_PAGES.map((p) => link(jk.jkssbPath(p), p.h1)).join(", ")}</p>`;
    }
    if (path.startsWith("/2027-calendar")) {
      body += `<p>${[link("/2027-calendar", "2027 calendar"), ...cal.COUNTRY_PAGES.map((c) => link(`/${c.slug}`, c.title))].join(", ")}</p>`;
    }
  } else if (path === "/create") {
    // The tool index. Its whole purpose is the list, so the list is the content.
    body =
      `<p>${d}</p><ul>` +
      TOOLS_DATA.map(
        (t) => `<li>${link(t.href, t.label)} — ${esc(t.desc)} Accepts ${esc(t.accepts)}.</li>`,
      ).join("") +
      "</ul>";
  } else {
    const parts = [`<p>${d}</p>`];

    if (tool) {
      parts.push(`<p>${esc(tool.desc)} Accepts ${esc(tool.accepts)}.</p>`);
      for (const f of TOOL_FAQS[tool.slug] ?? []) parts.push(`<h2>${esc(f.q)}</h2><p>${esc(f.a)}</p>`);
    }

    // Preset routes (/compress-pdf-to-200kb and friends) are not entries in the
    // tool list — they are the same component with a target size — so they were
    // falling through with nothing but their description. They are also the
    // pages STRATEGY.md is betting on, which made this the worst place to be
    // thin.
    if (tool || guides.length || /^\/(compress|resize)-/.test(path)) {
      parts.push(
        "<p>Runs entirely in your browser: the file is never uploaded, there is no size limit " +
          "and no account is required.</p>",
      );
    }

    if (guides.length) {
      parts.push(
        "<p>Uploading for an exam? " +
          guides.map((g) => `${link(g.href, g.label)} — ${esc(g.blurb)}`).join(" ") +
          "</p>",
      );
    }

    if (tool || guides.length || /^\/(compress|resize)-/.test(path)) {
      parts.push(
        "<p>Other free tools: " +
          TOOLS_DATA.filter((t) => t.href !== path)
            .slice(0, 6)
            .map((t) => link(t.href, t.label))
            .join(", ") +
          ".</p>",
      );
    }

    body = parts.join("");
  }

  // Real links on every page, mirroring the footer, so a crawler that runs no
  // JavaScript can get from any page to every tool and guide.
  const nav = [
    ...TOOLS_DATA.map((x) => link(x.href, x.label)),
    link(LIMITS_HUB.path, "Upload size limits"),
    link("/blog", "Blog"),
  ];
  if (path === "/blog") nav.push(...blogPosts.map((p) => link(`/blog/${p.slug}`, p.title)));
  body += `<nav><ul>${nav.map((a) => `<li>${a}</li>`).join("")}</ul></nav>`;

  const noscript =
    `<div id="prerender-content" style="position:absolute;width:1px;height:1px;` +
    `overflow:hidden;clip:rect(0 0 0 0)">` +
    `<h1>${t}</h1>${body}</div>`;
  html = html.replace('<div id="root"></div>', `<div id="root"></div>\n    ${noscript}`);


  /*
   * Article schema, for blog pages only.
   *
   * The shell carries a site-wide WebApplication/Organization block and every
   * blog post was inheriting it unchanged, so the one content type on this site
   * that Google has a dedicated rich result for was describing itself as a
   * piece of software. The React page adds BlogPosting after hydration, which
   * is too late for the crawl. Appended rather than replacing the shell's: both
   * statements are true, and a page may carry more than one type.
   */
  if (post) {
    const ld = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      url: canonical,
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
      author: { "@type": "Organization", name: post.author || "3idhMinds" },
      publisher: { "@type": "Organization", name: "3idhMinds", url: SITE_ORIGIN },
      ...(post.publishAt ? { datePublished: String(post.publishAt).slice(0, 10) } : {}),
      ...(post.tags?.length ? { keywords: post.tags.join(", ") } : {}),
      ...(post.category ? { articleSection: post.category } : {}),
      inLanguage: "en",
    };
    html = html.replace(
      "</head>",
      `    <script type="application/ld+json">${JSON.stringify(ld)}</script>
  </head>`,
    );
  }
  return html;
}

/**
 * Markdown copy of a page for AI agents, from the same data as the HTML.
 * Null for pages whose text lives only in a React component.
 */
function markdownFor({ path, title, description }, post) {
  const exam = EXAM_PAGES.find((e) => pagePath(e) === path);
  const tool = toolByHref(path);
  const url = path === "/" ? SITE_ORIGIN : `${SITE_ORIGIN}${path}`;
  let lines;
  if (post) {
    lines = [post.content];
  } else if (exam) {
    lines = [
      exam.intro,
      exam.specs.map((x) => `- ${x.item}: ${x.rule}`).join("\n"),
      ...exam.notes,
      `Official source, checked ${exam.checked}:\n` + exam.sources.map((x) => `- [${x.label}](${x.url})`).join("\n"),
    ];
  } else if (path === "/" || path === "/create") {
    lines = [
      TOOLS_DATA.map((x) => `- [${x.label}](${SITE_ORIGIN}${x.href}): ${x.desc} Accepts ${x.accepts}.`).join("\n"),
    ];
  } else if (facts(path).length) {
    lines = facts(path).map(([head, rows]) => [head, ...rows.map((r) => `- ${r}`)].join("\n"));
  } else if (tool || /^\/(compress|resize)-/.test(path)) {
    lines = [
      ...(tool ? [`${tool.desc} Accepts ${tool.accepts}.`] : []),
      ...(TOOL_FAQS[tool?.slug] ?? []).map((f) => `## ${f.q}\n${f.a}`),
      "Runs entirely in your browser: the file is never uploaded, there is no size limit and no account is required.",
    ];
  } else {
    return null;
  }
  return [`# ${post ? post.title : title}`, description, ...lines, `Page: ${url}`].join("\n\n") + "\n";
}

function writeRoute(path, html) {
  const dir = path === "/" ? dist : join(dist, path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html, "utf8");
}

/* ---------------------------------------------------------------- prerender */

const allRoutes = [
  ...ROUTES,
  ...blogPosts.map((p) => ({
    path: `/blog/${p.slug}`,
    title: `${p.metaTitle ?? p.title} | PDFly`,
    description: p.excerpt,
    priority: 0.6,
    changefreq: "monthly",
  })),
];

for (const route of allRoutes) {
  // Blog pages carry their own body, so the crawler sees the article and the
  // app can hydrate from the same HTML without a second request.
  const post = route.path.startsWith("/blog/")
    ? blogPosts.find((p) => `/blog/${p.slug}` === route.path)
    : null;
  let html = buildHtml(route, post);
  const markdown = markdownFor(route, post);
  if (markdown) {
    const mdPath = route.path === "/" ? "/index.md" : `${route.path}.md`;
    html = html.replace(
      "</head>",
      `    <link rel="alternate" type="text/markdown" href="${SITE_ORIGIN}${mdPath}">\n  </head>`,
    );
    mkdirSync(dirname(join(dist, mdPath)), { recursive: true });
    writeFileSync(join(dist, mdPath), markdown, "utf8");
  }
  writeRoute(route.path, html);
}

/* ---------------------------------------------------------------- soft 404s */
/**
 * Every unknown URL used to answer HTTP 200 with the SPA shell, because
 * vercel.json rewrote `/(.*)` to /index.html. Google calls that a soft 404 and
 * treats those URLs as thin duplicates worth re-crawling — measured live:
 * /this-page-does-not-exist-12345 returned 200 with a 6,319-byte body.
 *
 * Vercel serves `404.html` from the output root with a real 404 status for any
 * path that matches no file, so writing it here plus dropping the catch-all
 * rewrite is the whole fix. Every real route is prerendered to its own file
 * above, so deep links still resolve — only genuinely unknown paths fall
 * through. That also means a route added to App.tsx but not to routeMeta.ts now
 * 404s, which is the correct failure: it would not have been indexable anyway.
 */
writeFileSync(
  join(dist, "404.html"),
  buildHtml({
    path: "/404",
    title: "Page Not Found (404) | PDFly",
    description:
      "That page doesn't exist. Browse PDFly's free browser-based PDF and image tools instead.",
    noindex: true,
  }),
  "utf8",
);

/* ------------------------------------------------------------------ sitemap */

/**
 * `lastmod` is emitted only where a real content date exists.
 *
 * It used to be `new Date()` on every URL, so all 47 claimed to have changed
 * the moment the site was deployed, including pages untouched for months.
 * Google's guidance is that lastmod reflects when the content meaningfully
 * changed; a value that is always "today" is not a signal, and a feed that
 * cries wolf on every deploy teaches the crawler to ignore the field. Omitting
 * it is explicitly allowed and is the honest option, so static routes carry no
 * lastmod and blog posts carry their real publish date.
 */
const sitemapEntries = allRoutes
  .filter((r) => !r.noindex)
  .map((r) => {
    const loc = r.path === "/" ? SITE_ORIGIN : `${SITE_ORIGIN}${r.path}`;
    const post = r.path.startsWith("/blog/")
      ? blogPosts.find((b) => `/blog/${b.slug}` === r.path)
      : null;
    const lastmod = post?.publishAt ? String(post.publishAt).slice(0, 10) : null;
    return [
      "  <url>",
      `    <loc>${loc}</loc>`,
      ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
      `    <changefreq>${r.changefreq}</changefreq>`,
      `    <priority>${r.priority.toFixed(1)}</priority>`,
      "  </url>",
    ].join("\n");
  })
  .join("\n");

/* ---------------------------------------------------------------- robots */
/**
 * Generated from the same ROUTES list, so a private page cannot be added
 * without robots.txt learning about it. The hand-maintained version had no
 * Disallow at all, which meant /admin, /settings and /analytics were fully
 * crawlable the moment they existed.
 *
 * Two independent mechanisms, because they fail differently:
 *   - `noindex` (baked into each page's HTML by buildHtml) is what actually
 *     keeps a URL out of the index, and it is the one that works even if a
 *     crawler reaches the page from an external link.
 *   - `Disallow` below stops well-behaved crawlers spending budget there at
 *     all, and covers agents that read robots.txt but ignore meta tags.
 *
 * Both are safe together here only because these paths have never been indexed
 * and nothing public links to them. On a URL that is already in the index the
 * correct move is noindex ALONE — a Disallow would stop Google re-crawling the
 * page and therefore stop it ever seeing the noindex that removes it.
 */
const privatePaths = ROUTES.filter((r) => r.noindex).map((r) => r.path);

writeFileSync(
  join(dist, "robots.txt"),
  [
    "# Generated by scripts/postbuild.mjs — do not edit public/robots.txt by hand.",
    "",
    "User-agent: *",
    "Allow: /",
    ...privatePaths.map((p) => `Disallow: ${p}`),
    "Disallow: /api/",
    "",
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    `Sitemap: ${SITE_ORIGIN}/sitemap.txt`,
    "",
  ].join("\n"),
  "utf8",
);

writeFileSync(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${sitemapEntries}\n` +
    `</urlset>\n`,
  "utf8",
);

// The plain-text form of the same list, for when a search engine fails to read the XML.
writeFileSync(
  join(dist, "sitemap.txt"),
  allRoutes
    .filter((r) => !r.noindex)
    .map((r) => (r.path === "/" ? SITE_ORIGIN : `${SITE_ORIGIN}${r.path}`))
    .join("\n") + "\n",
  "utf8",
);

console.log(
  `[postbuild] prerendered ${allRoutes.length} routes ` +
    `(${ROUTES.length} static + ${blogPosts.length} blog), ` +
    `sitemap has ${allRoutes.filter((r) => !r.noindex).length} URLs`,
);
