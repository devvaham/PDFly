/** Turning a drawn or photographed signature into a tight picture with a clear background. */

const BLOCK_SHARE = 12; // the photo is judged in blocks about 1/12 of its short side

/**
 * Makes the paper see-through, in place. Paper brightness is measured block by block,
 * so a shadow across a phone photo does not turn into ink.
 */
export function cutPaper(data: Uint8ClampedArray, width: number, height: number): void {
  const size = Math.max(8, Math.round(Math.min(width, height) / BLOCK_SHARE));
  const cols = Math.ceil(width / size);
  const rows = Math.ceil(height / size);
  const lum = new Uint8Array(width * height);
  for (let i = 0; i < lum.length; i++) lum[i] = (data[i * 4] * 299 + data[i * 4 + 1] * 587 + data[i * 4 + 2] * 114) / 1000;

  const paper = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const seen: number[] = [];
      for (let y = r * size; y < Math.min(height, (r + 1) * size); y++) {
        for (let x = c * size; x < Math.min(width, (c + 1) * size); x++) seen.push(lum[y * width + x]);
      }
      seen.sort((a, b) => a - b);
      paper[r * cols + c] = Math.max(1, seen[Math.floor(seen.length * 0.9)]);
    }
  }

  const at = (c: number, r: number) => paper[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))];
  for (let y = 0; y < height; y++) {
    const gy = y / size - 0.5;
    const r = Math.floor(gy);
    for (let x = 0; x < width; x++) {
      const gx = x / size - 0.5;
      const c = Math.floor(gx);
      const tx = gx - c;
      const top = at(c, r) * (1 - tx) + at(c + 1, r) * tx;
      const bottom = at(c, r + 1) * (1 - tx) + at(c + 1, r + 1) * tx;
      const share = lum[y * width + x] / (top + (bottom - top) * (gy - r));
      // Under 62% of the paper's brightness is ink, over 82% is paper, between is a soft edge.
      data[y * width * 4 + x * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, (0.82 - share) / 0.2)));
    }
  }
}

/** The rectangle that holds the ink. A lone pixel in a row or column is ignored as a speck. */
export function inkBox(data: Uint8ClampedArray, width: number, height: number) {
  const inRow = new Array<number>(height).fill(0);
  const inCol = new Array<number>(width).fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 96) {
        inRow[y]++;
        inCol[x]++;
      }
    }
  }
  const inked = (n: number) => n > 1;
  const top = inRow.findIndex(inked);
  const left = inCol.findIndex(inked);
  if (top < 0 || left < 0) return null;
  const last = (counts: number[]) => counts.length - 1 - [...counts].reverse().findIndex(inked);
  return { left, top, width: last(inCol) - left + 1, height: last(inRow) - top + 1 };
}

/** A new canvas holding only the ink with a small margin, or null if there is none. */
export function cropToInk(source: HTMLCanvasElement): HTMLCanvasElement | null {
  const box = inkBox(source.getContext("2d")!.getImageData(0, 0, source.width, source.height).data, source.width, source.height);
  if (!box) return null;
  const gap = Math.round(Math.max(box.width, box.height) * 0.04) + 2;
  const out = document.createElement("canvas");
  out.width = box.width + gap * 2;
  out.height = box.height + gap * 2;
  out.getContext("2d")!.drawImage(source, box.left, box.top, box.width, box.height, gap, gap, box.width, box.height);
  return out;
}

/** A photo or scan of a signature, ready to place: optionally without its paper, always cropped. */
export async function readSignaturePhoto(file: Blob, removePaper: boolean): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const g = canvas.getContext("2d")!;
  // White underneath, so an already see-through PNG is read as ink on paper.
  if (removePaper) {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
  }
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  if (!removePaper) return canvas;
  const image = g.getImageData(0, 0, canvas.width, canvas.height);
  cutPaper(image.data, canvas.width, canvas.height);
  g.putImageData(image, 0, 0);
  const cropped = cropToInk(canvas);
  if (!cropped) throw new Error("No signature found. Try a sharper photo with a dark pen, or turn off background removal.");
  return cropped;
}
