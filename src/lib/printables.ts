import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";

export const PAPER = { A4: [595.28, 841.89], Letter: [612, 792] } as const;
export type Paper = keyof typeof PAPER;

export const COUPON_THEMES = {
  Rose: { sky: "#FFE3EC", paper: "#FFF4F6", card: "#FFFFFF", ink: "#47172A", accent: "#C92A5E", soft: "#FFDCE6", leaf: "#79C27A" },
  Marigold: { sky: "#FFE6C2", paper: "#FFF7E9", card: "#FFFFFF", ink: "#43230F", accent: "#C2500C", soft: "#FFE4BA", leaf: "#8DBC55" },
  Mint: { sky: "#D6F6EC", paper: "#F0FBF6", card: "#FFFFFF", ink: "#12392F", accent: "#0E7C62", soft: "#CDF0E1", leaf: "#4FB585" },
  Lavender: { sky: "#E9E0FF", paper: "#F7F3FF", card: "#FFFFFF", ink: "#2C1F55", accent: "#6B46C8", soft: "#E4D9FF", leaf: "#7DB884" },
  Midnight: { sky: "#1C2650", paper: "#131C3D", card: "#1F2A55", ink: "#F6F1FF", accent: "#FFD27A", soft: "#2C3A70", leaf: "#4FA388" },
} as const;
export type CouponTheme = keyof typeof COUPON_THEMES;

export const COUPON_SETS = {
  "Valentine week": [
    "Rose Day (7 Feb): flowers of your choice",
    "Propose Day (8 Feb): a yes to one plan you pick",
    "Chocolate Day (9 Feb): your favourite chocolate",
    "Teddy Day (10 Feb): one long, soft hug",
    "Promise Day (11 Feb): one promise, you write it",
    "Hug Day (12 Feb): hugs on demand all day",
    "Kiss Day (13 Feb): one kiss, any time",
    "Valentine's Day (14 Feb): dinner, your choice",
  ],
  "Any day": [
    "Breakfast in bed",
    "Movie night, you choose the film",
    "A long walk with phones away",
    "I do your chores for one day",
    "A head massage",
    "You win the next argument",
    "Your favourite home-cooked meal",
    "A day trip planned by me",
  ],
} satisfies Record<string, string[]>;

const hex = (h: string) => rgb(...(h.match(/\w\w/g)!.map((x) => parseInt(x, 16) / 255) as [number, number, number]));

// Heart around (0,0), about 40 wide; SVG coordinates, y down.
const HEART = "M 0 16 C -28 -2 -20 -24 -8 -20 C -3 -18 0 -14 0 -10 C 0 -14 3 -18 8 -20 C 20 -24 28 -2 0 16 Z";

/** Break `s` into lines no wider than `width`. */
function wrap(font: PDFFont, s: string, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const word of s.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last && font.widthOfTextAtSize(`${last} ${word}`, size) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

const PETAL_CYCLE = ["#FF6B8B", "#FF9F4A", "#FFC531", "#A983FF", "#4FBDEB", "#F0405F"];

/** Rounded rectangle; x, y is the bottom-left corner like drawRectangle. */
function roundRect(page: PDFPage, x: number, y: number, w: number, h: number, r: number, style: Parameters<PDFPage["drawSvgPath"]>[1]) {
  const d = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;
  page.drawSvgPath(d, { borderWidth: 0, ...style, x, y: y + h });
}

/** A six-petal flower with a smiling face, the same one that grows in the garden on the page. */
function flower(page: PDFPage, x: number, y: number, r: number, petal: string) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 2;
    page.drawCircle({ x: x + Math.cos(a) * r * 0.62, y: y + Math.sin(a) * r * 0.62, size: r * 0.4, color: hex(petal) });
  }
  page.drawCircle({ x, y, size: r * 0.46, color: hex("#FFD54A") });
  face(page, x, y, r * 0.3);
}

function face(page: PDFPage, x: number, y: number, s: number) {
  const dark = hex("#3A2430");
  for (const side of [-1, 1]) {
    page.drawCircle({ x: x + side * s * 0.5, y: y + s * 0.15, size: s * 0.17, color: dark });
    page.drawCircle({ x: x + side * s * 0.85, y: y - s * 0.22, size: s * 0.2, color: hex("#FF9DB0") });
  }
  page.drawSvgPath(`M ${-s * 0.28} 0 Q 0 ${s * 0.34} ${s * 0.28} 0`, { x, y: y - s * 0.16, borderColor: dark, borderWidth: s * 0.12 });
}

/** Pip, the garden courier. (x, y) is the middle of the body, r its half width. */
function pip(page: PDFPage, x: number, y: number, r: number, leaf: string) {
  const dark = hex("#3A2430");
  for (const side of [-1, 1]) page.drawEllipse({ x: x + side * r * 0.42, y: y - r * 1.02, xScale: r * 0.3, yScale: r * 0.18, color: hex("#F2B98C") });
  page.drawRectangle({ x: x - r * 0.04, y: y + r * 0.9, width: r * 0.08, height: r * 0.45, color: hex(leaf) });
  for (const side of [-1, 1]) page.drawEllipse({ x: x + side * r * 0.3, y: y + r * 1.38, xScale: r * 0.33, yScale: r * 0.14, rotate: degrees(side * 28), color: hex(leaf) });
  page.drawEllipse({ x, y, xScale: r, yScale: r * 1.04, color: hex("#FFF3DC"), borderColor: hex("#E9C9A4"), borderWidth: r * 0.035 });
  for (const side of [-1, 1]) {
    page.drawEllipse({ x: x + side * r * 0.34, y: y + r * 0.26, xScale: r * 0.13, yScale: r * 0.17, color: dark });
    page.drawCircle({ x: x + side * r * 0.34 + r * 0.04, y: y + r * 0.33, size: r * 0.045, color: hex("#FFFFFF") });
    page.drawEllipse({ x: x + side * r * 0.62, y: y - r * 0.02, xScale: r * 0.17, yScale: r * 0.1, color: hex("#FF9DB0") });
  }
  page.drawSvgPath(`M ${-r * 0.14} 0 Q 0 ${r * 0.17} ${r * 0.14} 0`, { x, y: y + r * 0.04, borderColor: dark, borderWidth: r * 0.05 });
  page.drawSvgPath(`M ${-r * 0.9} 0 Q 0 ${r * 0.62} ${r * 0.9} 0`, { x, y: y - r * 0.3, borderColor: hex("#FF5A73"), borderWidth: r * 0.17 });
}

const heart = (page: PDFPage, x: number, y: number, size: number, color: string) =>
  page.drawSvgPath(HEART, { x, y, scale: size / 40, color: hex(color), borderWidth: 0 });

/** An illustrated cover, then four cut-out coupons per page. */
export async function couponBook(o: {
  coupons: string[]; to: string; from: string; theme: CouponTheme; paper: Paper; colors?: string[];
}): Promise<Uint8Array> {
  const items = o.coupons
    .map((c, i) => ({ text: c.trim(), petal: o.colors?.[i] ?? PETAL_CYCLE[i % PETAL_CYCLE.length] }))
    .filter((c) => c.text);
  if (!items.length) throw new Error("Write at least one coupon.");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const script = await doc.embedFont(StandardFonts.TimesRomanBoldItalic);
  const [to, from] = [o.to.trim(), o.from.trim()];
  for (const s of [to, from, ...items.map((c) => c.text)]) {
    try {
      font.encodeText(s);
    } catch {
      throw new Error(`"${s}" has letters this PDF cannot print yet. Please use English letters.`);
    }
  }
  const [W, H] = PAPER[o.paper];
  const t = COUPON_THEMES[o.theme];
  const centre = (page: PDFPage, s: string, y: number, size: number, f: PDFFont, color: string) => {
    const fit = Math.min(size, ((W - 100) / f.widthOfTextAtSize(s, size)) * size);
    page.drawText(s, { x: (W - f.widthOfTextAtSize(s, fit)) / 2, y, size: fit, font: f, color: hex(color) });
  };
  const newPage = () => {
    const page = doc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: hex(t.paper) });
    return page;
  };

  // Cover: Pip on a little hill, ringed by the flowers from this book.
  const cover = newPage();
  for (let i = 0; i < 60; i++) {
    const x = 30 + ((i * 0.754877) % 1) * (W - 60);
    const y = 30 + ((i * 0.569840) % 1) * (H - 60);
    if (i % 4) cover.drawCircle({ x, y, size: 2 + (i % 3), color: hex(t.soft) });
    else heart(cover, x, y, 11 + (i % 8), t.soft);
  }
  const cy = H * 0.64;
  cover.drawCircle({ x: W / 2, y: cy, size: 168, color: hex(t.sky) });
  cover.drawEllipse({ x: W / 2, y: cy - 108, xScale: 150, yScale: 46, color: hex(t.leaf) });
  const ring = Math.min(Math.max(items.length, 7), 11);
  for (let i = 0; i < ring; i++) {
    const a = Math.PI * 1.13 - (i / (ring - 1)) * Math.PI * 1.26;
    flower(cover, W / 2 + Math.cos(a) * 170, cy + Math.sin(a) * 170, 25, items[i % items.length].petal);
  }
  pip(cover, W / 2, cy - 30, 66, t.leaf);
  heart(cover, W / 2 + 92, cy + 44, 34, "#FF5A80");
  heart(cover, W / 2 - 98, cy + 20, 22, "#FF8FA8");
  for (const [dx, dy, i] of [[-104, -102, 0], [-70, -122, 1], [74, -120, 2], [108, -98, 3]]) flower(cover, W / 2 + dx, cy + dy, 15, items[i % items.length].petal);

  centre(cover, "Love Coupons", H * 0.29, 56, script, t.accent);
  if (to) centre(cover, `for ${to}`, H * 0.29 - 44, 28, script, t.ink);
  if (from) centre(cover, `from ${from}`, H * 0.29 - 76, 18, font, t.ink);
  centre(cover, `${items.length} little promise${items.length === 1 ? "" : "s"}, one for each flower`, 62, 12, bold, t.accent);
  centre(cover, "Cut along the dashed lines and give them one at a time", 44, 10, font, t.ink);

  // Coupons: a ticket with its flower on the stub, four to a page.
  const [M, gap, stub] = [30, 16, 120];
  const ch = (H - M * 2 - gap * 3) / 4;
  const cw = W - M * 2;
  let page = cover;
  items.forEach(({ text, petal }, i) => {
    if (i % 4 === 0) page = newPage();
    const y = H - M - ch - (i % 4) * (ch + gap);
    roundRect(page, M, y, cw, ch, 18, { color: hex(t.card), borderColor: hex(t.accent), borderWidth: 1.2, borderDashArray: [6, 4] });
    roundRect(page, M + 9, y + 9, stub - 9, ch - 18, 12, { color: hex(t.soft) });
    flower(page, M + 9 + (stub - 9) / 2, y + ch / 2 + 14, 36, petal);
    const no = `No. ${i + 1}`;
    page.drawText(no, { x: M + 9 + (stub - 9 - bold.widthOfTextAtSize(no, 11)) / 2, y: y + 24, size: 11, font: bold, color: hex(t.accent) });

    const left = M + stub + 20;
    const width = cw - stub - 42;
    page.drawText("LOVE COUPON", { x: left, y: y + ch - 30, size: 9, font: bold, color: hex(t.accent) });
    heart(page, left + bold.widthOfTextAtSize("LOVE COUPON", 9) + 12, y + ch - 25, 11, petal);
    const longest = Math.max(...text.split(/\s+/).map((w) => script.widthOfTextAtSize(w, 24)));
    let size = Math.min(24, (24 * width) / longest);
    let lines = wrap(script, text, size, width);
    while (lines.length > 3 && size > 12) lines = wrap(script, text, (size -= 1), width);
    const top = y + ch / 2 + (lines.length * size * 1.2) / 2 + 2;
    lines.forEach((line, n) => page.drawText(line, { x: left, y: top - size - n * size * 1.2 + 4, size, font: script, color: hex(t.ink) }));

    const names = [to && `For ${to}`, from && `From ${from}`].filter(Boolean).join("   ");
    if (names) page.drawText(names, { x: left, y: y + 36, size: 10, font: bold, color: hex(t.accent), maxWidth: width - 50 });
    page.drawText("Used on ____________", { x: left, y: y + 18, size: 9, font, color: hex(t.ink), opacity: 0.6 });
    pip(page, M + cw - 34, y + 30, 15, t.leaf);
  });
  return doc.save();
}

/** ID-1 card (Aadhaar, PAN, voter, licence): 85.6 x 53.98 mm, in PDF points. */
export const CARD = { width: (85.6 / 25.4) * 72, height: (53.98 / 25.4) * 72 };

/** Front and back of a card side by side at real size on one sheet, with a cut outline. */
export async function cardSheet(o: { front: Uint8Array; back?: Uint8Array; paper: Paper; copies: number }): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const [W, H] = PAPER[o.paper];
  const page = doc.addPage([W, H]);
  const images = [await doc.embedJpg(o.front), ...(o.back ? [await doc.embedJpg(o.back)] : [])];
  const gap = 12;
  const rowWidth = images.length * CARD.width + (images.length - 1) * gap;
  for (let row = 0; row < Math.min(Math.max(o.copies, 1), 4); row++) {
    const y = H - 48 - CARD.height - row * (CARD.height + 24);
    images.forEach((img, i) => {
      const x = (W - rowWidth) / 2 + i * (CARD.width + gap);
      const scale = Math.min(CARD.width / img.width, CARD.height / img.height);
      const [w, h] = [img.width * scale, img.height * scale];
      page.drawImage(img, { x: x + (CARD.width - w) / 2, y: y + (CARD.height - h) / 2, width: w, height: h });
      page.drawRectangle({ x, y, ...CARD, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
    });
  }
  return doc.save();
}
