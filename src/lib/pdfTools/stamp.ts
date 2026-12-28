import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";

export type NumberFormat = "n" | "page-n-of" | "n-of";
export type Corner = "bottom-center" | "bottom-right" | "bottom-left" | "top-center" | "top-right" | "top-left";

export const label = (format: NumberFormat, n: number, last: number) =>
  format === "n" ? String(n) : format === "n-of" ? `${n} / ${last}` : `Page ${n} of ${last}`;

/** The page as the reader sees it: size after /Rotate, and a map back to PDF coordinates. */
export function view(page: PDFPage) {
  const { x, y, width: w, height: h } = page.getCropBox();
  const turn = ((page.getRotation().angle % 360) + 360) % 360;
  const side = turn === 90 || turn === 270;
  const at = (vx: number, vy: number) =>
    turn === 90 ? { x: x + w - vy, y: y + vx }
    : turn === 180 ? { x: x + w - vx, y: y + h - vy }
    : turn === 270 ? { x: x + vy, y: y + h - vx }
    : { x: x + vx, y: y + vy };
  return { width: side ? h : w, height: side ? w : h, turn, at };
}

async function open(bytes: ArrayBuffer | Uint8Array) {
  try {
    return await PDFDocument.load(bytes);
  } catch (e) {
    if (/encrypted/i.test((e as Error).message)) throw new Error("This PDF is password protected. Remove the password first.");
    throw new Error("This file could not be read as a PDF.");
  }
}

// shortcut: the standard PDF fonts only hold Western letters; embed a Unicode font if Hindi text is asked for.
function printable(font: PDFFont, text: string) {
  try {
    font.encodeText(text);
  } catch {
    throw new Error(`"${text}" has letters this tool cannot print yet. Please use English letters.`);
  }
}

export async function addPageNumbers(
  bytes: ArrayBuffer | Uint8Array,
  o: { format: NumberFormat; corner: Corner; start: number; skipFirst: boolean; size: number },
): Promise<Uint8Array> {
  const doc = await open(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages().slice(o.skipFirst ? 1 : 0);
  if (!pages.length) throw new Error("There is no page left to number.");
  const last = o.start + pages.length - 1;
  const [vertical, horizontal] = o.corner.split("-");
  pages.forEach((page, i) => {
    const text = label(o.format, o.start + i, last);
    const v = view(page);
    const tw = font.widthOfTextAtSize(text, o.size);
    const vx = horizontal === "center" ? (v.width - tw) / 2 : horizontal === "right" ? v.width - tw - 36 : 36;
    const vy = vertical === "top" ? v.height - 24 - o.size : 24;
    page.drawText(text, { ...v.at(vx, vy), size: o.size, font, color: rgb(0.1, 0.1, 0.1), rotate: degrees(v.turn) });
  });
  return doc.save();
}

export async function addWatermark(
  bytes: ArrayBuffer | Uint8Array,
  o: { text: string; opacity: number; diagonal: boolean; color: "grey" | "red" | "blue" },
): Promise<Uint8Array> {
  const text = o.text.trim();
  if (!text) throw new Error("Type the watermark text first.");
  const doc = await open(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  printable(font, text);
  const color = { grey: rgb(0.45, 0.45, 0.45), red: rgb(0.8, 0.1, 0.1), blue: rgb(0.1, 0.3, 0.75) }[o.color];
  for (const page of doc.getPages()) {
    const v = view(page);
    const angle = o.diagonal ? Math.atan2(v.height, v.width) : 0;
    // Fit the text to 80% of the line it sits on.
    const room = 0.8 * (o.diagonal ? Math.hypot(v.width, v.height) : v.width);
    const size = Math.min(96, room / font.widthOfTextAtSize(text, 1));
    const half = font.widthOfTextAtSize(text, size) / 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const vx = v.width / 2 - half * cos + size * 0.35 * sin;
    const vy = v.height / 2 - half * sin - size * 0.35 * cos;
    page.drawText(text, {
      ...v.at(vx, vy), size, font, color, opacity: o.opacity,
      rotate: degrees(v.turn + (angle * 180) / Math.PI),
    });
  }
  return doc.save();
}

export interface PagePick { page: number; turn: number }

/** A new PDF with the picked 1-indexed pages in this order, each turned clockwise by `turn` degrees. */
export async function organizePages(bytes: ArrayBuffer | Uint8Array, picks: PagePick[]): Promise<Uint8Array> {
  if (!picks.length) throw new Error("Keep at least one page.");
  const src = await open(bytes);
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, picks.map((p) => p.page - 1));
  pages.forEach((p, i) => {
    p.setRotation(degrees((p.getRotation().angle + picks[i].turn) % 360));
    out.addPage(p);
  });
  return out.save();
}
