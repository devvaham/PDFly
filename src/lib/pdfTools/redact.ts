/**
 * Redaction that cannot be undone: every page is redrawn as a picture with the
 * boxes painted into it, and a new file is built from those pictures. No text,
 * link, script, attachment or metadata from the original is carried over.
 */
import { PDFDocument } from "pdf-lib";
import { findPii, type PiiKind } from "./pii";
import { toLines, type TextItem } from "./textLayout";
import { openPdf, renderPage, type PdfPage } from "./render";

/** Fractions of the page, from its top left, as it is shown on screen. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export async function flattenPdf(file: File, boxes: Box[][] = [], onProgress?: (done: number, total: number) => void, password?: string) {
  const src = await openPdf(file, password);
  const out = await PDFDocument.create();
  for (let n = 1; n <= src.numPages; n++) {
    const page = await src.getPage(n);
    const { canvas, ctx } = await renderPage(page, 2);
    ctx.fillStyle = "#000";
    for (const b of boxes[n - 1] ?? []) {
      ctx.fillRect(b.x * canvas.width, b.y * canvas.height, b.w * canvas.width, b.h * canvas.height);
    }
    const jpg = await new Promise<Blob>((ok, fail) =>
      canvas.toBlob((b) => (b ? ok(b) : fail(new Error(`Page ${n} is too large for this device`))), "image/jpeg", 0.85),
    );
    const image = await out.embedJpg(await jpg.arrayBuffer());
    const { width, height } = page.getViewport({ scale: 1 });
    out.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
    canvas.width = 0; // release the memory before the next page
    onProgress?.(n, src.numPages);
  }
  await src.loadingTask.destroy();
  return new Blob([(await out.save()) as BlobPart], { type: "application/pdf" });
}

export async function pageItems(page: PdfPage): Promise<TextItem[]> {
  const content = await page.getTextContent();
  return content.items.filter((i) => "str" in i) as unknown as TextItem[];
}

/** Box around characters `from` to `to` of one text item, in page fractions. */
function itemBox(page: PdfPage, item: TextItem, from: number, to: number, measure: (s: string) => number): Box {
  const view = page.getViewport({ scale: 1 });
  const [a, b, c, d, e, f] = item.transform;
  const toView = (x: number, y: number) => view.convertToViewportPoint(x, y) as number[];
  const along = Math.hypot(a, b) || 1;
  const up = Math.hypot(c, d) || 1;
  const size = item.height || up;
  const full = measure(item.str) || 1;
  // Half a letter of padding: the screen font only approximates the file's font.
  const x0 = (measure(item.str.slice(0, from)) / full) * item.width - size * 0.3;
  const x1 = (measure(item.str.slice(0, to)) / full) * item.width + size * 0.3;
  const corners = [x0, x1].flatMap((x) =>
    [-0.3 * size, 1.05 * size].map((y) => toView(e + (a / along) * x + (c / up) * y, f + (b / along) * x + (d / up) * y)),
  );
  const xs = corners.map((p) => p[0] / view.width);
  const ys = corners.map((p) => p[1] / view.height);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

export interface Hit {
  page: number;
  kind: PiiKind | "word";
  text: string;
  box: Box;
}

/** Finds personal details, and any word the visitor typed, with where each one sits. */
export async function findOnPages(file: File, kinds: Set<PiiKind>, word: string) {
  const doc = await openPdf(file);
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = "100px sans-serif";
  const measure = (s: string) => ctx.measureText(s).width;
  const hits: Hit[] = [];
  const scanned: number[] = [];
  const needle = word.trim().toLowerCase();

  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const lines = toLines(await pageItems(page));
    if (!lines.length) scanned.push(n);
    for (const line of lines) {
      const spans: { kind: Hit["kind"]; start: number; end: number }[] = findPii(line.text).filter((m) => kinds.has(m.kind));
      if (needle) {
        const hay = line.text.toLowerCase();
        for (let at = hay.indexOf(needle); at >= 0; at = hay.indexOf(needle, at + needle.length)) {
          spans.push({ kind: "word", start: at, end: at + needle.length });
        }
      }
      for (const span of spans) {
        for (const { item, start } of line.parts) {
          const from = Math.max(0, span.start - start);
          const to = Math.min(item.str.length, span.end - start);
          if (from < to) {
            hits.push({ page: n, kind: span.kind, text: line.text.slice(span.start, span.end), box: itemBox(page, item, from, to, measure) });
          }
        }
      }
    }
  }
  await doc.loadingTask.destroy();
  return { hits, scanned };
}
