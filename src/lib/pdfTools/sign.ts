import { PDFDocument, degrees } from "pdf-lib";

export interface Placement {
  page: number;
  /** Where the signature's bottom left lands, in PDF points, and how wide it is. */
  x: number;
  y: number;
  width: number;
  /** The page's own rotation, so the signature reads upright on screen. */
  rotate: number;
}

export async function signPdf(file: File, png: string, places: Placement[]): Promise<Blob> {
  const doc = await PDFDocument.load(await file.arrayBuffer());
  const image = await doc.embedPng(png);
  for (const p of places) {
    doc.getPage(p.page).drawImage(image, {
      x: p.x,
      y: p.y,
      width: p.width,
      height: (p.width * image.height) / image.width,
      rotate: degrees(p.rotate),
    });
  }
  return new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" });
}
