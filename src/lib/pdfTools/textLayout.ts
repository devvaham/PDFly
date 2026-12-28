/** Turns pdf.js text items into lines and Markdown. Pure, no imports: tested with node. */

export interface TextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
  fontName?: string;
}

export interface Line {
  text: string;
  y: number;
  size: number;
  /** Where each item sits inside `text`. */
  parts: { item: TextItem; start: number }[];
}

/** Keeps the file's own reading order, so two columns stay two columns. */
export function toLines(items: TextItem[]): Line[] {
  const lines: Line[] = [];
  let line: Line | null = null;
  let endX = 0;
  for (const item of items) {
    if (!item.str.trim()) continue;
    const x = item.transform[4];
    const y = item.transform[5];
    const size = item.height || Math.hypot(item.transform[2], item.transform[3]);
    const sameLine = line && Math.abs(y - line.y) < size * 0.5 && x > endX - size;
    if (!sameLine) {
      line = { text: "", y, size, parts: [] };
      lines.push(line);
    } else if (x - endX > size * 0.15 && !line!.text.endsWith(" ")) {
      line!.text += " ";
    }
    line!.parts.push({ item, start: line!.text.length });
    line!.text += item.str;
    line!.size = Math.max(line!.size, size);
    endX = x + item.width;
  }
  return lines;
}

/** The font size most of the document is written in. */
export function bodySize(pages: Line[][]): number {
  const chars = new Map<number, number>();
  for (const line of pages.flat()) {
    const s = Math.round(line.size * 2) / 2;
    chars.set(s, (chars.get(s) ?? 0) + line.text.length);
  }
  return [...chars].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10;
}

export function toMarkdown(pages: Line[][]): string {
  const body = bodySize(pages);
  return pages
    .map((lines) => {
      const blocks: string[] = [];
      let prev: Line | null = null;
      for (const line of lines) {
        const text = line.text.trim();
        const head = text.length < 120 ? (line.size > body * 1.5 ? "## " : line.size > body * 1.15 ? "### " : "") : "";
        const bullet = /^[•‣▪●◦–*-]\s+/.test(text);
        const gap = prev ? prev.y - line.y : 0;
        const newBlock =
          !prev || head || bullet || gap > line.size * 1.8 || gap < 0 || prev.size > body * 1.15;
        if (bullet) blocks.push("- " + text.replace(/^[•‣▪●◦–*-]\s+/, ""));
        else if (newBlock) blocks.push(head + text);
        else {
          const last = blocks[blocks.length - 1];
          blocks[blocks.length - 1] =
            last.endsWith("-") && /^[a-z]/.test(text) ? last.slice(0, -1) + text : `${last} ${text}`;
        }
        prev = line;
      }
      return blocks.join("\n\n");
    })
    .filter(Boolean)
    .join("\n\n");
}

/** Rough size in AI tokens: about four characters each for English. */
export const estimateTokens = (text: string): number => Math.ceil(text.length / 4);
