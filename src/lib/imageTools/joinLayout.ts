/** Where the photo, the name strip and the signature sit on the joined picture. No imports, so node can test it. */
export type Layout = "below" | "beside";
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function joinLayout(width: number, height: number, layout: Layout, share: number, lines: number) {
  const gap = Math.max(2, Math.round(Math.min(width, height) * 0.02));
  const lineH = lines ? Math.max(10, Math.round(height * 0.055)) : 0;
  const textH = lineH * lines;
  let photo: Box, sig: Box;
  if (layout === "below") {
    const h = Math.round(height * share);
    photo = { x: gap, y: gap, w: width - gap * 2, h: height - h - textH - gap * 3 };
    sig = { x: gap, y: height - gap - h, w: width - gap * 2, h };
  } else {
    // Beside the photo the box is tall and narrow, so it needs more of the width than it would of the height.
    const w = Math.round(width * (share + 0.15));
    photo = { x: gap, y: gap, w: width - w - gap * 3, h: height - textH - gap * 2 };
    sig = { x: width - gap - w, y: gap, w, h: height - gap * 2 };
  }
  const text: Box = { x: photo.x, y: photo.y + photo.h, w: photo.w, h: textH };
  return { photo, text, sig, lineH };
}

/** The part of a sw x sh picture that fills the box without stretching. `at` 0 keeps the top, 1 the bottom. */
export function coverCrop(sw: number, sh: number, box: Box, at: number): Box {
  const scale = Math.max(box.w / sw, box.h / sh);
  const w = box.w / scale;
  const h = box.h / scale;
  return { x: (sw - w) / 2, y: (sh - h) * at, w, h };
}

/** Where a sw x sh picture lands when the whole of it is centred inside the box. */
export function contain(sw: number, sh: number, box: Box): Box {
  const scale = Math.min(box.w / sw, box.h / sh);
  const w = sw * scale;
  const h = sh * scale;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}
