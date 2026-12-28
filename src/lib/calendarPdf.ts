import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import {
  COUNTRY_LABEL, HOLIDAYS, MONTHS, YEAR, type Country,
  dayOfYear, daysIn, julianCode, monthGrid, weekdayNames,
} from "./calendarData.ts";

export const PAPER = { A4: [595.28, 841.89], Letter: [612, 792] } as const;
export type Paper = keyof typeof PAPER;

const hex = (h: string) => rgb(...(h.match(/\w\w/g)!.map((x) => parseInt(x, 16) / 255) as [number, number, number]));

export const THEMES = {
  Teal: { paper: "#FBFAF7", ink: "#14211F", accent: "#00857B", soft: "#E3F2F0", spark: "#FF6B35" },
  Marigold: { paper: "#FFF8EC", ink: "#3A1F12", accent: "#C2410C", soft: "#FFE9C7", spark: "#B91C5C" },
  Midnight: { paper: "#111A2E", ink: "#F4F1E8", accent: "#E8C26A", soft: "#1E2A47", spark: "#7FD4E8" },
  Rose: { paper: "#FFF5F6", ink: "#3B1220", accent: "#B4234F", soft: "#FBE0E7", spark: "#D9822B" },
} as const;
export type ThemeName = keyof typeof THEMES;

export interface OwnDate { month: number; day: number; label: string }

export interface CalendarOptions {
  paper: Paper;
  theme: ThemeName;
  country: Country;
  mondayFirst: boolean;
  dates: OwnDate[];
  /** Name printed on the cover and card. */
  name?: string;
  /** JPEG bytes, already cropped to PHOTO_ASPECT. Month i uses photos[i % n]. */
  photos?: Uint8Array[];
}

/** Width / height the photo area is drawn at, so the caller can crop to it. */
export const PHOTO_ASPECT = 1.35;

interface Ctx {
  doc: PDFDocument;
  font: PDFFont;
  bold: PDFFont;
  W: number;
  H: number;
  c: Record<keyof (typeof THEMES)["Teal"], ReturnType<typeof rgb>>;
  o: CalendarOptions;
}

async function setup(o: CalendarOptions): Promise<Ctx> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  // shortcut: the standard PDF fonts only hold Western letters; embed a Unicode font if Hindi names are asked for.
  for (const text of [o.name ?? "", ...o.dates.map((d) => d.label)]) {
    try {
      font.encodeText(text);
    } catch {
      throw new Error(`"${text}" has letters this PDF cannot print yet. Please use English letters.`);
    }
  }
  const [W, H] = PAPER[o.paper];
  const t = THEMES[o.theme];
  const c = { paper: hex(t.paper), ink: hex(t.ink), accent: hex(t.accent), soft: hex(t.soft), spark: hex(t.spark) };
  return { doc, font, bold, W, H, c, o };
}

const newPage = (x: Ctx) => {
  const page = x.doc.addPage([x.W, x.H]);
  page.drawRectangle({ x: 0, y: 0, width: x.W, height: x.H, color: x.c.paper });
  return page;
};

/** Draw text with y measured from the top of the page. */
function text(
  x: Ctx, page: PDFPage, s: string, left: number, top: number, size: number,
  opts: { font?: PDFFont; color?: ReturnType<typeof rgb>; width?: number; align?: "center" | "right" } = {},
) {
  const font = opts.font ?? x.font;
  let out = s;
  if (opts.width) {
    while (out.length > 1 && font.widthOfTextAtSize(out, size) > opts.width) out = out.slice(0, -2) + "…";
  }
  const w = font.widthOfTextAtSize(out, size);
  const shift = opts.align === "center" ? -w / 2 : opts.align === "right" ? -w : 0;
  page.drawText(out, { x: left + shift, y: x.H - top, size, font, color: opts.color ?? x.c.ink });
}

const marks = (x: Ctx, month: number) => {
  const holidays = x.o.country === "none" ? [] : HOLIDAYS[x.o.country];
  const map = new Map<number, { holiday: string[]; own: string[] }>();
  const at = (d: number) => map.get(d) ?? map.set(d, { holiday: [], own: [] }).get(d)!;
  for (const [m, d, name] of holidays) if (m === month) at(d).holiday.push(name);
  for (const d of x.o.dates) if (d.month === month) at(d.day).own.push(d.label);
  return map;
};

/** Split a label over at most two lines of `width`. */
function twoLines(font: PDFFont, s: string, size: number, width: number): string[] {
  const words = s.split(" ");
  let first = words.shift()!;
  while (words.length && font.widthOfTextAtSize(`${first} ${words[0]}`, size) <= width) first += ` ${words.shift()}`;
  return words.length ? [first, words.join(" ")] : [first];
}

function monthPage(x: Ctx, month: number, photo?: PDFImage) {
  const page = newPage(x);
  const M = 32;
  const inner = x.W - M * 2;
  let top = M;

  if (photo) {
    const h = inner / PHOTO_ASPECT;
    page.drawImage(photo, { x: M, y: x.H - top - h, width: inner, height: h });
    top += h + 14;
  } else {
    page.drawRectangle({ x: 0, y: x.H - 14, width: x.W, height: 14, color: x.c.accent });
    top += 18;
  }

  const titleSize = photo ? 26 : 40;
  text(x, page, MONTHS[month - 1], M, top + titleSize * 0.8, titleSize, { font: x.bold });
  text(x, page, String(YEAR), x.W - M, top + titleSize * 0.8, titleSize, { color: x.c.accent, align: "right" });
  top += titleSize + 10;

  const cw = inner / 7;
  weekdayNames(x.o.mondayFirst).forEach((d, i) =>
    text(x, page, d.toUpperCase(), M + i * cw + 4, top + 9, 8, { font: x.bold, color: x.c.accent }),
  );
  top += 14;

  const grid = monthGrid(month, x.o.mondayFirst);
  const notes = photo ? 0 : 130;
  const ch = (x.H - top - M - notes) / grid.length;
  const m = marks(x, month);

  grid.forEach((week, row) =>
    week.forEach((day, col) => {
      const left = M + col * cw;
      const cellTop = top + row * ch;
      const mark = m.get(day);
      page.drawRectangle({
        x: left, y: x.H - cellTop - ch, width: cw, height: ch,
        color: mark ? x.c.soft : undefined,
        borderColor: x.c.ink, borderWidth: 0.4, borderOpacity: 0.25,
      });
      if (!day) return;
      text(x, page, String(day), left + 4, cellTop + 13, 12, { font: x.bold, color: mark?.holiday.length ? x.c.accent : x.c.ink });
      if (!mark) return;
      const size = 7.5;
      const lines = [
        ...mark.own.map((s) => ({ s, color: x.c.spark, font: x.bold })),
        ...mark.holiday.map((s) => ({ s, color: x.c.accent, font: x.font })),
      ].flatMap((l) => twoLines(l.font, l.s, size, cw - 8).map((s) => ({ ...l, s })));
      const room = Math.max(0, Math.floor((ch - 17) / 9));
      lines.slice(0, room).forEach((l, i) =>
        text(x, page, l.s, left + 4, cellTop + 24 + i * 9, size, { font: l.font, color: l.color, width: cw - 8 }),
      );
    }),
  );

  if (notes) {
    const start = x.H - M - notes + 24;
    text(x, page, "NOTES", M, start, 8, { font: x.bold, color: x.c.accent });
    for (let i = 1; i <= 4; i++) {
      page.drawLine({
        start: { x: M, y: x.H - start - i * 24 }, end: { x: x.W - M, y: x.H - start - i * 24 },
        thickness: 0.4, color: x.c.ink, opacity: 0.25,
      });
    }
  }
}

/** A firework: rays with a dot on each tip. */
function firework(x: Ctx, page: PDFPage, cx: number, cy: number, r: number, color: ReturnType<typeof rgb>) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const len = i % 2 ? r : r * 0.66;
    const end = { x: cx + Math.cos(a) * len, y: cy + Math.sin(a) * len };
    page.drawLine({ start: { x: cx + Math.cos(a) * r * 0.25, y: cy + Math.sin(a) * r * 0.25 }, end, thickness: 1.4, color });
    page.drawCircle({ x: end.x, y: end.y, size: 2.2, color });
  }
}

/** The New Year cover, which is also the one-page greeting card. */
function coverPage(x: Ctx, photo?: PDFImage) {
  const page = newPage(x);
  const M = 32;
  const inner = x.W - M * 2;
  const mid = x.W / 2;
  let top = 150;
  if (photo) {
    const h = inner / PHOTO_ASPECT;
    page.drawImage(photo, { x: M, y: x.H - M - h, width: inner, height: h });
    top = M + h + (x.H - M - h - 218) / 2 + 22;
    firework(x, page, x.W - 78, x.H - top - 22, 34, x.c.spark);
    firework(x, page, 70, x.H - top - 66, 22, x.c.accent);
  } else {
    firework(x, page, x.W * 0.24, x.H * 0.8, 70, x.c.accent);
    firework(x, page, x.W * 0.74, x.H * 0.86, 46, x.c.spark);
    firework(x, page, x.W * 0.8, x.H * 0.68, 30, x.c.accent);
    firework(x, page, x.W * 0.3, x.H * 0.14, 38, x.c.spark);
    top = x.H * 0.42;
  }
  text(x, page, "HAPPY NEW YEAR", mid, top, 22, { font: x.bold, align: "center" });
  text(x, page, String(YEAR), mid, top + 120, 128, { font: x.bold, color: x.c.accent, align: "center" });
  text(x, page, "May your days be kind and your plans come true.", mid, top + 156, 13, { align: "center" });
  if (x.o.name) {
    text(x, page, x.o.name, mid, top + 196, 18, { font: x.bold, color: x.c.spark, width: inner, align: "center" });
  }
}

const embedPhotos = (x: Ctx) => Promise.all((x.o.photos ?? []).map((p) => x.doc.embedJpg(p)));

/** 12 monthly pages; with photos, a cover first. */
export async function monthlyCalendar(o: CalendarOptions): Promise<Uint8Array> {
  const x = await setup(o);
  const photos = await embedPhotos(x);
  if (photos.length) coverPage(x, photos[0]);
  for (let m = 1; m <= 12; m++) monthPage(x, m, photos.length ? photos[(m - 1) % photos.length] : undefined);
  return x.doc.save();
}

export async function greetingCard(o: CalendarOptions): Promise<Uint8Array> {
  const x = await setup(o);
  coverPage(x, (await embedPhotos(x))[0]);
  return x.doc.save();
}

/** The whole year on one sheet. */
export async function yearPage(o: CalendarOptions): Promise<Uint8Array> {
  const x = await setup(o);
  const page = newPage(x);
  const M = 30;
  page.drawRectangle({ x: 0, y: x.H - 12, width: x.W, height: 12, color: x.c.accent });
  text(x, page, String(YEAR), x.W / 2, 62, 40, { font: x.bold, color: x.c.accent, align: "center" });
  if (o.name) text(x, page, o.name, x.W / 2, 80, 11, { align: "center", width: x.W - M * 2 });

  const list = [
    ...o.dates.map((d) => ({ month: d.month, day: d.day, label: d.label, own: true })),
    ...(o.country === "none" ? [] : HOLIDAYS[o.country].map(([month, day, label]) => ({ month, day, label, own: false }))),
  ].sort((a, b) => a.month - b.month || a.day - b.day);
  // shortcut: three columns of at most 14 lines; own dates past that are left off the list (still circled).
  const rows = Math.min(14, Math.ceil(list.length / 3));
  const gap = 18;
  const bw = (x.W - M * 2 - gap * 2) / 3;
  const bh = Math.min(156, (x.H - 96 - M - rows * 12 - 16) / 4);
  const step = Math.min(17, (bh - 46) / 5.5);
  const cw = bw / 7;
  for (let month = 1; month <= 12; month++) {
    const left = M + ((month - 1) % 3) * (bw + gap);
    const top = 96 + Math.floor((month - 1) / 3) * bh;
    const m = marks(x, month);
    text(x, page, MONTHS[month - 1], left, top + 12, 12, { font: x.bold });
    weekdayNames(o.mondayFirst).forEach((d, i) =>
      text(x, page, d[0], left + i * cw + cw / 2, top + 26, 7, { font: x.bold, color: x.c.accent, align: "center" }),
    );
    monthGrid(month, o.mondayFirst).forEach((week, row) =>
      week.forEach((day, col) => {
        if (!day) return;
        const cx = left + col * cw + cw / 2;
        const base = top + 41 + row * step;
        const mark = m.get(day);
        if (mark) {
          page.drawCircle({
            x: cx, y: x.H - base + 3, size: 7,
            color: mark.own.length ? x.c.spark : x.c.accent, opacity: 0.22,
          });
        }
        text(x, page, String(day), cx, base, 9.5, {
          font: mark ? x.bold : x.font,
          color: mark?.own.length ? x.c.spark : mark ? x.c.accent : x.c.ink,
          align: "center",
        });
      }),
    );
  }

  list.slice(0, rows * 3).forEach((e, i) => {
    const left = M + Math.floor(i / rows) * (bw + gap);
    text(x, page, `${e.day} ${MONTHS[e.month - 1].slice(0, 3)}  ${e.label}`, left, 96 + 4 * bh + 18 + (i % rows) * 12, 9, {
      color: e.own ? x.c.spark : x.c.ink, width: bw,
    });
  });
  if (o.country !== "none") {
    text(x, page, `Holidays: ${COUNTRY_LABEL[o.country]}`, x.W / 2, x.H - 14, 7, { color: x.c.accent, align: "center" });
  }
  return x.doc.save();
}

/** Day-of-year chart: dates down the side, months across. */
export async function julianPage(o: CalendarOptions): Promise<Uint8Array> {
  const x = await setup(o);
  const page = newPage(x);
  const M = 30;
  text(x, page, `Julian Calendar ${YEAR}`, x.W / 2, 52, 24, { font: x.bold, align: "center" });
  text(x, page, `Day of year. For the 5-digit code put 27 in front: 1 February = ${julianCode(2, 1)}.`, x.W / 2, 70, 9, { align: "center" });
  const cw = (x.W - M * 2) / 13;
  const rh = (x.H - 100 - M) / 32;
  const top = 86;
  ["Date", ...MONTHS.map((n) => n.slice(0, 3))].forEach((h, i) =>
    text(x, page, h, M + i * cw + cw / 2, top + rh - 6, 9, { font: x.bold, color: x.c.accent, align: "center" }),
  );
  for (let day = 1; day <= 31; day++) {
    const y = top + day * rh;
    if (day % 2) page.drawRectangle({ x: M, y: x.H - y - rh, width: cw * 13, height: rh, color: x.c.soft });
    text(x, page, String(day), M + cw / 2, y + rh - 6, 9, { font: x.bold, color: x.c.accent, align: "center" });
    for (let month = 1; month <= 12; month++) {
      if (day > daysIn(month)) continue;
      text(x, page, String(dayOfYear(month, day)).padStart(3, "0"), M + month * cw + cw / 2, y + rh - 6, 9, { align: "center" });
    }
  }
  return x.doc.save();
}
