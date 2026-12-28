import { openPdf } from "../pdfTools/render";
import { pageItems } from "../pdfTools/redact";
import { parseStatement, type Word } from "./statement";

/** Reads the words of every page as they sit on screen, then finds the rows. Throws pdf.js's PasswordException for a locked file. */
export async function readStatement(file: File, password?: string) {
  const doc = await openPdf(file, password);
  const pages: Word[][] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const view = page.getViewport({ scale: 1 });
    pages.push(
      (await pageItems(page))
        .filter((i) => i.str.trim())
        .map((i) => {
          const [x, down] = view.convertToViewportPoint(i.transform[4], i.transform[5]) as number[];
          return { str: i.str, x, y: view.height - down, w: i.width, size: i.height || 10 };
        }),
    );
  }
  await doc.loadingTask.destroy();
  return { ...parseStatement(pages), pages: pages.length, scanned: pages.filter((p) => !p.length).length };
}
