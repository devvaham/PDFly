import { PDFDocument, StandardFonts, type rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import {
  COUNTRY_LABEL, HOLIDAYS, MONTHS, YEAR, type Country,
  dayOfYear, daysIn, julianCode, longWeekends, monthGrid, weekdayNames,
} from "./calendarData.ts";
import { drawScene, hex, type SceneCountry } from "./calendarArt.ts";

export const PAPER = { A4: [595.28, 841.89], Letter: [612, 792] } as const;
export type Paper = keyof typeof PAPER;

export const THEMES = {
  Teal: { paper: "#FBFAF7", ink: "#14211F", accent: "#00857B", soft: "#E3F2F0", spark: "#FF6B35" },
  Marigold: { paper: "#FFF8EC", ink: "#3A1F12", accent: "#C2410C", soft: "#FFE9C7", spark: "#B91C5C" },
  Midnight: { paper: "#111A2E", ink: "#F4F1E8", accent: "#E8C26A", soft: "#1E2A47", spark: "#7FD4E8" },
  Rose: { paper: "#FFF5F6", ink: "#3B1220", accent: "#B4234F", soft: "#FBE0E7", spark: "#D9822B" },
  // Country looks: each also draws its own emblem (see `emblem`).
  Liberty: { paper: "#FBFCFF", ink: "#14213D", accent: "#B22234", soft: "#E6EBF6", spark: "#1D4E89" },
  Heritage: { paper: "#F7F3E8", ink: "#1B2A22", accent: "#1E5B3A", soft: "#E2EBDD", spark: "#8C1C2B" },
  Maple: { paper: "#FFFCF8", ink: "#2A1514", accent: "#C8102E", soft: "#FBE5E3", spark: "#B5651D" },
  Southern: { paper: "#FDF6EA", ink: "#23302A", accent: "#9A4D1E", soft: "#F3E3C8", spark: "#2F6F62" },
  Rangoli: { paper: "#FFF8F0", ink: "#3A1638", accent: "#C2185B", soft: "#FFE7CC", spark: "#D35F00" },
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
  if (x.o.theme === "Heritage") {
    // A double rule around the sheet.
    for (const [m, borderWidth] of [[10, 1.6], [15, 0.6]]) {
      page.drawRectangle({ x: m, y: m, width: x.W - m * 2, height: x.H - m * 2, borderColor: x.c.accent, borderWidth });
    }
  }
  scene(x, page);
  return page;
};

/** A garland or bunting along the top, for the countries that hang one. */
function scene(x: Ctx, page: PDFPage) {
  const top = x.H - 13;
  const bunting = (colors: ReturnType<typeof rgb>[]) => {
    page.drawLine({ start: { x: 0, y: top }, end: { x: x.W, y: top }, thickness: 0.8, color: x.c.ink, opacity: 0.5 });
    for (let i = 0, left = 4; left < x.W - 16; i++, left += 20) {
      page.drawSvgPath("M0 0 L16 0 L8 15 Z", { x: left, y: top, color: colors[i % colors.length] });
    }
  };
  switch (x.o.theme) {
    case "Liberty":
      bunting([x.c.accent, x.c.spark, x.c.soft]);
      break;
    case "Heritage":
      bunting([x.c.spark, hex("#C9A227"), x.c.accent]);
      break;
    case "Rangoli": {
      // A toran: marigolds on a swag, with a mango leaf where the swags meet.
      for (let left = 6, i = 0; left < x.W; left += 11, i++) {
        const y = top - 2 - Math.sin(((i % 8) / 8) * Math.PI) * 9;
        if (i % 8 === 0) page.drawSvgPath("M0 0 C7 7 5 16 0 22 C-5 16 -7 7 0 0 Z", { x: left, y, color: hex("#2E7D46") });
        page.drawCircle({ x: left, y, size: 5.5, color: i % 2 ? hex("#F59E0B") : x.c.spark });
        page.drawCircle({ x: left, y, size: 2, color: hex("#FFD54A") });
      }
      break;
    }
  }
}

const STAR = "M0 -10 L2.4 -3.1 L9.5 -3.1 L3.8 1.2 L5.9 8.1 L0 4 L-5.9 8.1 L-3.8 1.2 L-9.5 -3.1 L-2.4 -3.1 Z";
const LEAF =
  "M0 -11 L2.2 -6.5 L4.4 -7.6 L3.6 -2 L7 -5.2 L7.6 -3.2 L11 -3.8 L9.6 0.8 L11.2 2 L5 6 L5.6 8 L0.6 7.2 L0.8 12 " +
  "L-0.8 12 L-0.6 7.2 L-5.6 8 L-5 6 L-11.2 2 L-9.6 0.8 L-11 -3.8 L-7.6 -3.2 L-7 -5.2 L-3.6 -2 L-4.4 -7.6 L-2.2 -6.5 Z";

/** The country emblem centred on (cx, cy), about 2r across. Plain themes draw nothing. */
function emblem(x: Ctx, page: PDFPage, cx: number, cy: number, r: number) {
  const s = r / 11;
  const shape = (path: string, dx: number, dy: number, scale: number, color: ReturnType<typeof rgb>) =>
    page.drawSvgPath(path, { x: cx + dx * s, y: cy + dy * s, scale: s * scale, color });
  const dot = (dx: number, dy: number, size: number, color: ReturnType<typeof rgb>) =>
    page.drawCircle({ x: cx + dx * s, y: cy + dy * s, size: size * s, color });
  switch (x.o.theme) {
    case "Liberty":
      shape(STAR, -15, 0, 0.55, x.c.spark);
      shape(STAR, 0, 0, 1, x.c.accent);
      shape(STAR, 15, 0, 0.55, x.c.spark);
      break;
    case "Maple":
      shape(LEAF, 0, 0, 1, x.c.accent);
      break;
    case "Southern":
      // The five stars of the Southern Cross.
      for (const [dx, dy, k] of [[0, 10, 0.5], [0, -10, 0.55], [-9, 2, 0.5], [8, 4, 0.45], [3, -2, 0.25]]) {
        shape(STAR, dx, dy, k, x.c.spark);
      }
      break;
    case "Rangoli":
      dot(0, 0, 2.6, x.c.spark);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        dot(Math.cos(a) * 6, Math.sin(a) * 6, 1.9, x.c.accent);
        dot(Math.cos(a + Math.PI / 8) * 10.5, Math.sin(a + Math.PI / 8) * 10.5, 1.2, x.c.spark);
      }
      break;
    case "Heritage":
      shape("M0 -8 L8 0 L0 8 L-8 0 Z", 0, 0, 1, x.c.spark);
      dot(-13, 0, 2, x.c.accent);
      dot(13, 0, 2, x.c.accent);
      break;
  }
}

/** The five country looks carry pictures; the plain colour themes do not. */
const SCENES: Partial<Record<ThemeName, SceneCountry>> = { Liberty: "US", Heritage: "UK", Maple: "CA", Southern: "AU", Rangoli: "IN" };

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
  const country = photo ? undefined : SCENES[x.o.theme];

  if (photo) {
    const h = inner / PHOTO_ASPECT;
    page.drawImage(photo, { x: M, y: x.H - top - h, width: inner, height: h });
    top += h + 14;
  } else if (country) {
    const h = x.H * 0.265;
    drawScene(page, { x: M, top: 30, w: inner, h }, country, month);
    scene(x, page);
    top = 30 + h + 12;
  } else {
    page.drawRectangle({ x: 0, y: x.H - 14, width: x.W, height: 14, color: x.c.accent });
    top += 18;
  }

  const titleSize = photo ? 26 : country ? 32 : 40;
  text(x, page, MONTHS[month - 1], M, top + titleSize * 0.8, titleSize, { font: x.bold });
  text(x, page, String(YEAR), x.W - M, top + titleSize * 0.8, titleSize, { color: x.c.accent, align: "right" });
  emblem(x, page, x.W / 2 + 45, x.H - top - titleSize * 0.5, titleSize * 0.42);
  top += titleSize + 10;

  const cw = inner / 7;
  weekdayNames(x.o.mondayFirst).forEach((d, i) =>
    text(x, page, d.toUpperCase(), M + i * cw + 4, top + 9, 8, { font: x.bold, color: x.c.accent }),
  );
  top += 14;

  const grid = monthGrid(month, x.o.mondayFirst);
  const notes = photo ? 0 : country ? 58 : 130;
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
    for (let i = 1; i <= (country ? 1 : 4); i++) {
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
    if (SCENES[x.o.theme]) {
      emblem(x, page, x.W - 78, x.H - top - 22, 30);
      emblem(x, page, 78, x.H - top - 66, 20);
    } else {
      firework(x, page, x.W - 78, x.H - top - 22, 34, x.c.spark);
      firework(x, page, 70, x.H - top - 66, 22, x.c.accent);
    }
  } else if (SCENES[x.o.theme]) {
    drawScene(page, { x: M, top: 30, w: inner, h: x.H * 0.5 }, SCENES[x.o.theme]!, x.o.theme === "Rangoli" ? 10 : 12);
    scene(x, page);
    top = x.H * 0.6;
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
  const country = SCENES[o.theme];
  let head = 96;
  if (country) {
    const h = x.H * 0.17;
    // The month each country's picture is at its best in.
    const hero = { US: 7, UK: 5, CA: 9, AU: 2, IN: 10 }[country];
    drawScene(page, { x: M, top: 28, w: x.W - M * 2, h }, country, hero);
    scene(x, page);
    const light = hex("#FFFFFF");
    const shadow = hex("#000000");
    for (const [dx, color] of [[1.5, shadow], [0, light]] as const) {
      text(x, page, String(YEAR), M + 14 + dx, 76 + dx, 46, { font: x.bold, color });
      if (o.name) text(x, page, o.name, M + 15 + dx, 94 + dx, 13, { font: x.bold, color, width: 220 });
    }
    head = 28 + h + 12;
  } else {
    page.drawRectangle({ x: 0, y: x.H - 12, width: x.W, height: 12, color: x.c.accent });
    text(x, page, String(YEAR), x.W / 2, 62, 40, { font: x.bold, color: x.c.accent, align: "center" });
    if (o.name) text(x, page, o.name, x.W / 2, 80, 11, { align: "center", width: x.W - M * 2 });
  }

  const list = [
    ...o.dates.map((d) => ({ month: d.month, day: d.day, label: d.label, own: true })),
    ...(o.country === "none" ? [] : HOLIDAYS[o.country].map(([month, day, label]) => ({ month, day, label, own: false }))),
  ].sort((a, b) => a.month - b.month || a.day - b.day);
  // shortcut: three columns of at most 14 lines; own dates past that are left off the list (still circled).
  const rows = Math.min(14, Math.ceil(list.length / 3));
  const gap = 18;
  const bw = (x.W - M * 2 - gap * 2) / 3;
  const bh = Math.min(156, (x.H - head - M - rows * 11 - 8) / 4);
  const step = Math.min(17, (bh - 53) / 5);
  const cw = bw / 7;
  const away = new Set<number>();
  if (country && o.country !== "none") {
    for (const w of longWeekends(o.country)) for (let n = w.start; n < w.start + w.days; n++) away.add(n);
  }
  for (let month = 1; month <= 12; month++) {
    const left = M + ((month - 1) % 3) * (bw + gap);
    const top = head + Math.floor((month - 1) / 3) * bh;
    const m = marks(x, month);
    if (country) {
      // A card per month, with the long weekends shaded.
      page.drawRectangle({ x: left - 4, y: x.H - top - bh + 8, width: bw + 8, height: bh - 6, color: x.c.paper, borderColor: x.c.accent, borderWidth: 0.6, borderOpacity: 0.35 });
      page.drawRectangle({ x: left - 4, y: x.H - top - 16, width: bw + 8, height: 18, color: x.c.accent });
      text(x, page, MONTHS[month - 1], left + bw / 2, top + 11, 11, { font: x.bold, color: hex("#FFFFFF"), align: "center" });
    } else {
      text(x, page, MONTHS[month - 1], left, top + 12, 12, { font: x.bold });
    }
    weekdayNames(o.mondayFirst).forEach((d, i) =>
      text(x, page, d[0], left + i * cw + cw / 2, top + 26, 7, { font: x.bold, color: x.c.accent, align: "center" }),
    );
    monthGrid(month, o.mondayFirst).forEach((week, row) =>
      week.forEach((day, col) => {
        if (!day) return;
        const cx = left + col * cw + cw / 2;
        const base = top + 41 + row * step;
        const mark = m.get(day);
        if (away.has(dayOfYear(month, day))) {
          page.drawRectangle({ x: cx - cw / 2, y: x.H - base - 4, width: cw, height: 13, color: x.c.spark, opacity: 0.16 });
        }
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
    text(x, page, `${e.day} ${MONTHS[e.month - 1].slice(0, 3)}  ${e.label}`, left, head + 4 * bh + 12 + (i % rows) * 11, 8.5, {
      color: e.own ? x.c.spark : x.c.ink, width: bw,
    });
  });
  if (o.country !== "none") {
    const key = away.size ? "  |  shaded days = long weekend" : "";
    text(x, page, `Holidays: ${COUNTRY_LABEL[o.country]}${key}`, x.W / 2, x.H - 20, 7, { color: x.c.accent, align: "center" });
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
