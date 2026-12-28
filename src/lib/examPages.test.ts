import assert from "node:assert";
import { EXAM_PAGES, pagePath, REGIONS } from "./examPages.ts";

const seen = { path: new Set<string>(), title: new Set<string>(), description: new Set<string>() };
for (const p of EXAM_PAGES) {
  for (const [key, value] of [["path", pagePath(p)], ["title", p.title], ["description", p.description]] as const) {
    assert(!seen[key].has(value), `duplicate ${key}: ${value}`);
    seen[key].add(value);
  }
  assert(p.region && REGIONS.includes(p.region), `no region: ${p.slug}`);
  assert(p.sources.every((s) => s.url.startsWith("https://")), `source: ${p.slug}`);
  assert(p.title.length <= 70, `title too long (${p.title.length}): ${p.title}`);
  assert(p.description.length <= 160, `description too long (${p.description.length}): ${p.slug}`);
  for (const s of p.specs) {
    assert(!s.image?.minKB || s.image.minKB < s.image.maxKB, `min/max: ${p.slug}`);
    assert(!s.check || s.check.minKB < s.check.maxKB, `check min/max: ${p.slug}`);
  }
}
console.log(`examPages ok: ${EXAM_PAGES.length} pages`);
