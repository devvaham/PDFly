/** pdf.js loading and page rendering, shared by the tools that look at pages. */

export async function loadPdfjs() {
  const pdfjs = await import("pdfjs-dist");
  const worker: { default: string } = await import(
    /* @vite-ignore */ "pdfjs-dist/build/pdf.worker.min.mjs?url"
  );
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs;
}

export async function openPdf(file: File, password?: string) {
  const pdfjs = await loadPdfjs();
  return pdfjs.getDocument({ data: await file.arrayBuffer(), password }).promise;
}

export type PdfDoc = Awaited<ReturnType<typeof openPdf>>;
export type PdfPage = Awaited<ReturnType<PdfDoc["getPage"]>>;

// Browsers refuse or crash on very large canvases.
const MAX_SIDE = 4000;

export async function renderPage(page: PdfPage, scale: number, canvas = document.createElement("canvas")) {
  const base = page.getViewport({ scale: 1 });
  const safe = Math.min(scale, MAX_SIDE / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale: safe });
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  await page.render({ canvas, canvasContext: ctx, viewport } as Parameters<typeof page.render>[0]).promise;
  return { canvas, ctx, viewport };
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
