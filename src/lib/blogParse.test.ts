import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { parsePost, publishedPosts, renderMarkdown } from "./blogParse.ts";
import { padJpeg } from "./imageTools/padJpeg.ts";

const dir = new URL("../../content/blog/", import.meta.url);
const posts = readdirSync(dir).map((f) => parsePost(f.replace(/\.md$/, ""), readFileSync(new URL(f, dir), "utf8")));
assert.ok(posts.length >= 16, "a blog post went missing");
for (const p of posts) assert.ok(renderMarkdown(p.content).includes("<p>"), p.slug);

assert.equal(publishedPosts([{ ...posts[0], publishAt: "2999-01-01" }]).length, 0);
assert.equal(
  renderMarkdown("## A\n\n**b** `c` [d](/e) [x](javascript:alert(1)) <i>"),
  '<h2>A</h2>\n<p><strong>b</strong> <code>c</code> <a href="/e">d</a> [x](javascript:alert(1)) &lt;i&gt;</p>',
);
assert.equal(renderMarkdown("2. a\n3. b\n\n```\n<x>\n```"), '<ol start="2"><li>a</li><li>b</li></ol>\n<pre><code>&lt;x&gt;</code></pre>');

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
for (const size of [5, 100, 70_000]) {
  const out = padJpeg(jpeg, size);
  assert.ok(out.length >= size && out.length <= size + 5, `padJpeg ${size}: got ${out.length}`);
  assert.deepEqual([...out.slice(-2)], [0xff, 0xd9]);
}
assert.equal(padJpeg(jpeg, 2), jpeg);
assert.equal(renderMarkdown("![A](/a.webp)"), '<p><img src="/a.webp" alt="A" loading="lazy"></p>');
assert.doesNotMatch(renderMarkdown("![x](https://evil.example/a.png)"), /<img/);

console.log("[blog] parse, render and jpeg padding checks passed");
