import { toLines, toMarkdown, type Line } from "./textLayout";
import { openPdf } from "./render";
import { pageItems } from "./redact";

export async function pdfToMarkdown(file: File) {
  const doc = await openPdf(file);
  const pages: Line[][] = [];
  const scanned: number[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const lines = toLines(await pageItems(await doc.getPage(n)));
    if (!lines.length) scanned.push(n);
    pages.push(lines);
  }
  await doc.loadingTask.destroy();
  return { markdown: toMarkdown(pages), pages: pages.length, scanned };
}
