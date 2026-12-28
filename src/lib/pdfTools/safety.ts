/**
 * What a PDF carries that a reader does not see. Text is judged by looking at
 * the rendered page: if the pixels where a word should be are one flat colour,
 * nobody can read it, whether it is white on white, switched off, or sitting
 * under a box. A scan with a real picture behind its text layer is not flagged.
 */
import { findInjections } from "./pii";
import { toLines } from "./textLayout";
import { openPdf, renderPage } from "./render";
import { pageItems } from "./redact";

export interface Finding {
  level: "high" | "medium" | "info";
  title: string;
  page?: number;
  text?: string;
}

const clip = (s: string) => (s.length > 200 ? s.slice(0, 200) + "…" : s);

export async function checkPdf(file: File, onProgress?: (done: number, total: number) => void) {
  const doc = await openPdf(file);
  const findings: Finding[] = [];

  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const items = await pageItems(page);
    const { canvas, ctx, viewport } = await renderPage(page, 1.5);
    const unseen: string[] = [];
    const tiny: string[] = [];
    const outside: string[] = [];

    for (const item of items) {
      if ((item.str.match(/[\p{L}\p{N}]/gu)?.length ?? 0) < 3) continue;
      const [a, b, c, d, e, f] = item.transform;
      const along = Math.hypot(a, b) || 1;
      const up = Math.hypot(c, d) || 1;
      const size = item.height || up;
      if (size < 3) {
        tiny.push(item.str);
        continue;
      }
      const corners = [0, item.width].flatMap((x) =>
        [-0.15 * size, 0.75 * size].map(
          (y) => viewport.convertToViewportPoint(e + (a / along) * x + (c / up) * y, f + (b / along) * x + (d / up) * y) as number[],
        ),
      );
      const x0 = Math.floor(Math.min(...corners.map((p) => p[0])));
      const x1 = Math.ceil(Math.max(...corners.map((p) => p[0])));
      const y0 = Math.floor(Math.min(...corners.map((p) => p[1])));
      const y1 = Math.ceil(Math.max(...corners.map((p) => p[1])));
      if (x1 <= 0 || y1 <= 0 || x0 >= canvas.width || y0 >= canvas.height) {
        outside.push(item.str);
        continue;
      }
      const px = ctx.getImageData(Math.max(0, x0), Math.max(0, y0), Math.max(1, x1 - Math.max(0, x0)), Math.max(1, y1 - Math.max(0, y0))).data;
      let lo = 255;
      let hi = 0;
      for (let i = 0; i < px.length; i += 4) {
        const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        if (lum < lo) lo = lum;
        if (lum > hi) hi = lum;
      }
      if (hi - lo < 24) unseen.push(item.str);
    }

    if (unseen.length) findings.push({ level: "high", page: n, title: "Text you cannot see (hidden or covered by a box)", text: clip(unseen.join(" ")) });
    if (tiny.length) findings.push({ level: "medium", page: n, title: "Text too small to read", text: clip(tiny.join(" ")) });
    if (outside.length) findings.push({ level: "medium", page: n, title: "Text placed outside the page", text: clip(outside.join(" ")) });

    const all = toLines(items).map((l) => l.text).join(" ");
    for (const text of findInjections(all)) {
      findings.push({ level: "high", page: n, title: "Words that read as orders to an AI", text });
    }

    for (const ann of await page.getAnnotations()) {
      if (ann.url) findings.push({ level: "info", page: n, title: "Link", text: clip(ann.url) });
    }
    if (await page.getJSActions()) findings.push({ level: "high", page: n, title: "A script runs on this page" });
    canvas.width = 0;
    onProgress?.(n, doc.numPages);
  }

  if (await doc.getJSActions()) findings.push({ level: "high", title: "The file contains a script" });
  const attached = await doc.getAttachments();
  for (const name of attached ? attached.keys() : []) {
    findings.push({ level: "medium", title: "Hidden attachment", text: name });
  }
  const info = (await doc.getMetadata()).info as Record<string, unknown>;
  const meta = ["Title", "Author", "Subject", "Keywords", "Creator", "Producer"]
    .filter((k) => typeof info[k] === "string" && info[k])
    .map((k) => `${k}: ${info[k]}`);
  if (meta.length) findings.push({ level: "info", title: "Details stored in the file", text: clip(meta.join(" · ")) });

  const pages = doc.numPages;
  await doc.loadingTask.destroy();
  const rank = { high: 0, medium: 1, info: 2 };
  return { pages, findings: findings.sort((a, b) => rank[a.level] - rank[b.level]) };
}
