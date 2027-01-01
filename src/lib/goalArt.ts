/**
 * The user's own goal as a picture: drawn on a canvas, shown as the preview and
 * printed as it is, so any language, font or emoji works and both always match.
 */
export const PAPER = { A4: [595.28, 841.89], Letter: [612, 792] } as const;

export type GoalPlace = "banner" | "corner" | "poster";
export type GoalFont = "bold" | "serif" | "hand";

export interface GoalDesign {
  text: string;
  /** An emoji or a few characters; ignored when `picture` is set. */
  symbol: string;
  picture?: ImageBitmap;
  background: string;
  font: GoalFont;
  capitals: boolean;
}

export const NEW_GOAL: GoalDesign = { text: "", symbol: "🎯", background: "#FFD400", font: "bold", capitals: true };

/** The box each place gets on the sheet, in PDF points. */
export function goalBox(paper: keyof typeof PAPER, place: GoalPlace) {
  const [W, H] = PAPER[paper];
  if (place === "banner") return { w: W - 60, h: H * 0.29 };
  if (place === "corner") return { w: W * 0.56, h: H * 0.14 };
  return { w: W - 60, h: H - 340 };
}

/** Comfortable reading distance for a capital letter of this height (about 28 mm for 3 m). */
export const metresFor = (capMm: number) => capMm / 9.3;

let anton: Promise<unknown> | undefined;
/** The poster font has to be in before anything is drawn on a canvas. */
export const loadGoalFont = () =>
  (anton ??= new FontFace("PDFly Anton", "url(/fonts/anton.woff2)").load().then(
    (face) => void document.fonts.add(face),
    () => { anton = undefined; }, // offline: the fallback font draws instead
  ));

const FONTS: Record<GoalFont, string> = {
  // Anton is tall and narrow, so the same width fits much taller letters.
  bold: '400 {px}px "PDFly Anton", Impact, "Noto Sans Devanagari", sans-serif-condensed, sans-serif',
  serif: '700 {px}px Georgia, "Times New Roman", "Noto Serif Devanagari", serif',
  hand: '700 {px}px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive',
};

/** Black or white, whichever stands out more on `hex`. */
export function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#111111" : "#FFFFFF";
}

/** The line breaks and size that make `text` as large as it can be in w x h. A typed line break is kept. */
export function fitLines(text: string, widthAt100: (line: string) => number, w: number, h: number, maxLines = 2) {
  const typed = text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, maxLines);
  const choices: string[][] = [typed];
  if (typed.length === 1) {
    const words = typed[0].split(/\s+/);
    const split = (from: number, left: number, done: string[]) => {
      if (left === 1) return void choices.push([...done, words.slice(from).join(" ")]);
      for (let to = from + 1; to <= words.length - left + 1; to++) split(to, left - 1, [...done, words.slice(from, to).join(" ")]);
    };
    // shortcut: tries every break; fine for the 40 characters the input allows.
    for (let n = 2; n <= Math.min(maxLines, words.length); n++) split(0, n, []);
  }
  let best = { lines: typed, px: 0, widest: Infinity };
  for (const lines of choices) {
    const widest = Math.max(1, ...lines.map(widthAt100));
    const px = Math.min((w / widest) * 100, h / (lines.length * 1.12));
    // At the same size the evenest lines win, so a short word is not left alone on top.
    if (px > best.px + 0.5 || (px > best.px - 0.5 && widest < best.widest)) best = { lines, px, widest };
  }
  return { lines: best.lines, px: best.px };
}

/** Draw the design for a box of `box` points; returns the capital-letter height in millimetres. 220 dpi is for print. */
export function drawGoal(canvas: HTMLCanvasElement, design: GoalDesign, box: { w: number; h: number }, dpi = 220) {
  const dot = dpi / 72;
  const W = (canvas.width = Math.round(box.w * dot));
  const H = (canvas.height = Math.round(box.h * dot));
  const ctx = canvas.getContext("2d")!;
  const font = (px: number) => FONTS[design.font].replace("{px}", String(px));
  ctx.fillStyle = design.background;
  ctx.fillRect(0, 0, W, H);

  const pad = Math.min(W, H) * 0.06;
  const tall = H > W * 0.75;
  const symbol = design.picture ? "" : design.symbol.trim();
  const side = design.picture || symbol ? (tall ? H * 0.3 : Math.min(H * 0.6, W * 0.2)) : 0;
  const gap = side ? pad : 0;
  const sx = tall ? (W - side) / 2 : pad;
  const sy = tall ? pad : (H - side) / 2;
  if (design.picture) {
    // Whole picture, never cropped: it may be a figure or a logo.
    const p = design.picture;
    const scale = side / Math.max(p.width, p.height);
    ctx.drawImage(p, sx + (side - p.width * scale) / 2, sy + (side - p.height * scale) / 2, p.width * scale, p.height * scale);
  } else if (symbol) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = inkOn(design.background);
    ctx.font = font(100);
    const px = Math.min(side * 0.85, (side / Math.max(1, ctx.measureText(symbol).width)) * 100);
    ctx.font = font(px);
    ctx.fillText(symbol, sx + side / 2, sy + side / 2);
  }

  const left = tall ? pad : pad + side + gap;
  const top = tall ? pad + side + gap : pad;
  const tw = W - left - pad;
  const th = H - top - pad;
  const text = design.capitals ? design.text.toLocaleUpperCase() : design.text;
  ctx.font = font(100);
  const { lines, px } = fitLines(text, (l) => ctx.measureText(l).width, tw, th, tall ? 3 : 2);
  ctx.font = font(px);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = inkOn(design.background);
  const cap = ctx.measureText("H").actualBoundingBoxAscent;
  const step = px * 1.12;
  const first = top + (th - (step * (lines.length - 1) + cap)) / 2 + cap;
  lines.forEach((line, i) => ctx.fillText(line, left + tw / 2, first + i * step, tw));
  return (cap / dot) * (25.4 / 72);
}

/** The drawn design as PNG bytes for the PDF. */
export async function goalPng(design: GoalDesign, box: { w: number; h: number }, dpi?: number) {
  await loadGoalFont();
  const canvas = document.createElement("canvas");
  drawGoal(canvas, design, box, dpi);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (!blob) throw new Error("Could not draw your goal. Try a smaller picture.");
  return new Uint8Array(await blob.arrayBuffer());
}
