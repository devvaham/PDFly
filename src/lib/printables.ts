import { PDFDocument, rgb } from "pdf-lib";

export const PAPER = { A4: [595.28, 841.89], Letter: [612, 792] } as const;
export type Paper = keyof typeof PAPER;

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
