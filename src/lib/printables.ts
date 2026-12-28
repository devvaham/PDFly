import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

export const PAPER = { A4: [595.28, 841.89], Letter: [612, 792] } as const;
export type Paper = keyof typeof PAPER;

export const COUPON_THEMES = {
  Rose: { paper: "#FFF5F6", ink: "#3B1220", accent: "#B4234F" },
  Marigold: { paper: "#FFF8EC", ink: "#3A1F12", accent: "#C2410C" },
  Midnight: { paper: "#111A2E", ink: "#F4F1E8", accent: "#E8C26A" },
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

/** A cover page, then four cut-out coupons per page. */
export async function couponBook(o: {
  coupons: string[]; to: string; from: string; theme: CouponTheme; paper: Paper;
}): Promise<Uint8Array> {
  const coupons = o.coupons.map((c) => c.trim()).filter(Boolean);
  if (!coupons.length) throw new Error("Write at least one coupon.");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const s of [o.to, o.from, ...coupons]) {
    try {
      font.encodeText(s);
    } catch {
      throw new Error(`"${s}" has letters this PDF cannot print yet. Please use English letters.`);
    }
  }
  const [W, H] = PAPER[o.paper];
  const t = COUPON_THEMES[o.theme];
  const [paper, ink, accent] = [hex(t.paper), hex(t.ink), hex(t.accent)];
  const centre = (page: PDFPage, s: string, y: number, size: number, f: PDFFont, color = ink) => {
    const fit = Math.min(size, ((W - 80) / f.widthOfTextAtSize(s, size)) * size);
    page.drawText(s, { x: (W - f.widthOfTextAtSize(s, fit)) / 2, y, size: fit, font: f, color });
  };
  const newPage = () => {
    const page = doc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: paper });
    return page;
  };

  const cover = newPage();
  cover.drawSvgPath(HEART, { x: W / 2, y: H * 0.66, scale: 5, color: accent });
  centre(cover, "Love Coupons", H * 0.4, 48, bold);
  if (o.to.trim()) centre(cover, `For ${o.to.trim()}`, H * 0.4 - 46, 20, font, accent);
  if (o.from.trim()) centre(cover, `From ${o.from.trim()}`, H * 0.4 - 74, 20, font, accent);

  // Each coupon is a ticket: a colour stub with a heart, the promise, and who it is from.
  const [M, gap, stub] = [28, 14, 112];
  const ch = (H - M * 2 - gap * 3) / 4;
  const names = [o.to.trim() && `For ${o.to.trim()}`, o.from.trim() && `From ${o.from.trim()}`].filter(Boolean).join("   ");
  let page = cover;
  coupons.forEach((text, i) => {
    if (i % 4 === 0) page = newPage();
    const y = H - M - ch - (i % 4) * (ch + gap);
    page.drawRectangle({ x: M, y, width: stub, height: ch, color: accent });
    page.drawRectangle({ x: M, y, width: W - M * 2, height: ch, borderColor: accent, borderWidth: 1.4, borderDashArray: [7, 4] });
    page.drawSvgPath(HEART, { x: M + stub / 2, y: y + ch / 2 + 16, scale: 1.6, color: paper });
    const no = `No. ${i + 1}`;
    page.drawText(no, { x: M + (stub - bold.widthOfTextAtSize(no, 12)) / 2, y: y + 30, size: 12, font: bold, color: paper });
    const left = M + stub + 22;
    const width = W - M - 20 - left;
    const lines = wrap(bold, text, 23, width).slice(0, 4);
    const top = y + ch / 2 + (lines.length * 29) / 2 + 8;
    lines.forEach((line, n) => page.drawText(line, { x: left, y: top - 22 - n * 29, size: 23, font: bold, color: ink }));
    if (names) page.drawText(names, { x: left, y: y + 16, size: 10, font, color: accent, maxWidth: width });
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
