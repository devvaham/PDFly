/**
 * Small page previews, one blob URL per page. Blob URLs (not data URLs) so a
 * page's picture never becomes part of the DOM that analytics can copy.
 */
export async function renderThumbs(file: File, onThumb: (page: number, url: string) => void, stop: () => boolean, width = 220) {
  const pdfjs = await import("pdfjs-dist");
  const workerMod: { default: string } = await import(/* @vite-ignore */ "pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  const doc = await task.promise;
  for (let i = 1; i <= doc.numPages && !stop(); i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport } as Parameters<typeof page.render>[0]).promise;
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
    if (blob && !stop()) onThumb(i, URL.createObjectURL(blob));
  }
  await task.destroy();
}
