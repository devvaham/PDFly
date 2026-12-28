// Client-side PDF generator — 100% browser-only, zero upload.
// Mirrors the server `generate-pdf` Edge Function for the Web UI Text-to-PDF flow.
// REST API consumers continue to use the server function; this file is for the GUI only.

// jsPDF is dynamically imported inside generatePdfsClient() so the ~350KB
// library only loads when the user actually clicks Generate (code splitting).
import type { jsPDF as JsPdfType } from "jspdf";
import { pageSizes, pdfTemplates, DocumentSection } from "@/types/pdf";

export interface ClientGeneratedPdf {
  title: string;
  url: string;       // object URL (blob:)
  blob: Blob;
  sizeBytes: number;
}

export interface GenerateClientOptions {
  documents: DocumentSection[];
  template: string;
  pageSize: string;
  language: string;
  onProgress?: (current: number, total: number, stage: string) => void;
}

const RTL_LANGUAGES = new Set(["ar", "he", "fa", "ur"]);

const PAGE_DIMS: Record<string, { w: number; h: number }> = Object.fromEntries(
  pageSizes.map((s) => [s.id, { w: s.width, h: s.height }])
);

// ─── HTML → block parser (mirrors server's parser, simplified) ──────
interface TextBlock {
  type: "heading" | "paragraph" | "text" | "bullet" | "numbered" | "linebreak";
  content: string;
  level?: number;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, "").trim());
}

function parseHtmlToBlocks(html: string): TextBlock[] {
  const blocks: TextBlock[] = [];

  // Plain text (no HTML) → split by lines
  if (!/<[a-z][\s\S]*>/i.test(html)) {
    const lines = html.split(/\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed === "") {
        blocks.push({ type: "linebreak", content: "" });
      } else {
        blocks.push({ type: "text", content: decodeEntities(trimmed) });
      }
    }
    return blocks;
  }

  const normalized = html.replace(/<br\s*\/?>/gi, "\n").replace(/\r\n/g, "\n");

  interface Token { pos: number; end: number; block: TextBlock }
  const tokens: Token[] = [];
  let m: RegExpExecArray | null;

  // Headings
  const hRe = /<h([1-6])[^>]*>([\s\S]*?)<\/h[1-6]>/gi;
  while ((m = hRe.exec(normalized)) !== null) {
    const inner = stripTags(m[2]);
    if (inner) tokens.push({ pos: m.index, end: m.index + m[0].length, block: { type: "heading", content: inner, level: parseInt(m[1]) } });
  }

  // Unordered lists
  const ulRe = /<ul[^>]*>([\s\S]*?)<\/ul>/gi;
  while ((m = ulRe.exec(normalized)) !== null) {
    const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
    let li: RegExpExecArray | null;
    while ((li = liRe.exec(m[1])) !== null) {
      const inner = stripTags(li[1]);
      if (inner) tokens.push({ pos: m.index, end: m.index + m[0].length, block: { type: "bullet", content: inner } });
    }
  }

  // Ordered lists
  const olRe = /<ol[^>]*>([\s\S]*?)<\/ol>/gi;
  while ((m = olRe.exec(normalized)) !== null) {
    const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
    let li: RegExpExecArray | null;
    let n = 1;
    while ((li = liRe.exec(m[1])) !== null) {
      const inner = stripTags(li[1]);
      if (inner) tokens.push({ pos: m.index, end: m.index + m[0].length, block: { type: "numbered", content: inner, level: n++ } });
    }
  }

  // Paragraphs / Divs
  for (const re of [/<p[^>]*>([\s\S]*?)<\/p>/gi, /<div[^>]*>([\s\S]*?)<\/div>/gi]) {
    while ((m = re.exec(normalized)) !== null) {
      const pos = m.index;
      if (tokens.some((t) => pos >= t.pos && pos < t.end)) continue;
      const inner = stripTags(m[1]);
      if (inner) tokens.push({ pos: m.index, end: m.index + m[0].length, block: { type: "paragraph", content: inner } });
    }
  }

  tokens.sort((a, b) => a.pos - b.pos);

  if (tokens.length === 0) {
    const plain = stripTags(normalized);
    if (plain) {
      for (const line of plain.split(/\n+/)) {
        if (line.trim()) blocks.push({ type: "text", content: line.trim() });
      }
    }
  } else {
    for (const t of tokens) blocks.push(t.block);
  }

  return blocks;
}

// ─── Single PDF render ──────────────────────────────────────────────
function renderPdf(
  pdf: JsPdfType,
  doc: DocumentSection,
  templateId: string,
  pageSize: string,
  language: string,
  fontFamily: string,
): Blob {
  const dims = PAGE_DIMS[pageSize] || PAGE_DIMS.A4;
  const look = pdfTemplates.find((t) => t.id === templateId) ?? pdfTemplates[1];
  const { primary, secondary, accent, background, text } = look.colors;
  // A script font, when one was loaded, wins over the template's typeface.
  const font = fontFamily === "helvetica" ? look.font : fontFamily;
  const isRtl = RTL_LANGUAGES.has(language);
  const muted = "#8a8f98";

  const margin = look.header === "sidebar" ? 22 : 15;
  const maxWidth = dims.w - margin - 15;
  const footerHeight = 14;
  const pageBottom = dims.h - footerHeight;
  const startX = isRtl ? dims.w - 15 : margin;
  const align = isRtl ? "right" : "left";
  const centred = look.header === "centered" || look.header === "frame";
  let y = margin;

  // Page colour and the parts of a look that repeat on every page.
  const paintPage = () => {
    pdf.setFillColor(background);
    pdf.rect(0, 0, dims.w, dims.h, "F");
    pdf.setDrawColor(secondary);
    pdf.setFillColor(primary);
    if (look.header === "sidebar") pdf.rect(0, 0, 8, dims.h, "F");
    if (look.header === "frame") {
      pdf.setLineWidth(0.4);
      pdf.rect(7, 7, dims.w - 14, dims.h - 14);
    }
    if (look.header === "edges") {
      pdf.rect(0, 0, dims.w, 6, "F");
      pdf.rect(0, dims.h - 3, dims.w, 3, "F");
    }
  };
  paintPage();

  // Title
  pdf.setFont(font, "bold");
  pdf.setFontSize(look.titleSize);
  const titleLines: string[] = pdf.splitTextToSize(doc.title, maxWidth);
  const titleStep = look.titleSize * 0.42;
  const titleTop = look.header === "frame" ? 30 : 25;
  const titleEnd = titleTop + (titleLines.length - 1) * titleStep;
  let titleColor = primary;

  if (look.header === "band") {
    pdf.setFillColor(primary);
    pdf.rect(0, 0, dims.w, titleEnd + 10, "F");
    titleColor = "#ffffff";
  } else if (look.header === "dots") {
    pdf.setFillColor(accent);
    pdf.circle(dims.w - 12, 10, 18, "F");
    pdf.setFillColor(secondary);
    pdf.circle(dims.w - 34, 4, 9, "F");
  } else if (look.header === "stripes") {
    [primary, secondary, accent].forEach((c, i) => {
      pdf.setFillColor(c);
      pdf.rect(margin + i * 14, 8, 12, 5, "F");
    });
  } else if (look.header === "bar") {
    pdf.setFillColor(primary);
    pdf.rect(margin - 6, titleTop - look.titleSize * 0.3, 2.5, titleEnd - titleTop + look.titleSize * 0.36, "F");
  }

  pdf.setTextColor(titleColor);
  titleLines.forEach((line, i) => {
    pdf.text(line, centred ? dims.w / 2 : startX, titleTop + i * titleStep, { align: centred ? "center" : align });
  });

  // Line under the title
  pdf.setDrawColor(secondary);
  const titleWidth = Math.max(...titleLines.map((l) => pdf.getTextWidth(l)));
  if (look.header === "underline") {
    pdf.setLineWidth(1);
    pdf.line(margin, titleEnd + 3.5, dims.w - 15, titleEnd + 3.5);
  } else if (look.header === "rule") {
    pdf.setLineWidth(0.3);
    pdf.line(margin, titleEnd + 3.5, dims.w - 15, titleEnd + 3.5);
  } else if (look.header === "double") {
    pdf.setLineWidth(0.4);
    pdf.line(margin, titleEnd + 3, dims.w - 15, titleEnd + 3);
    pdf.line(margin, titleEnd + 4.6, dims.w - 15, titleEnd + 4.6);
  } else if (look.header === "centered" || look.header === "frame") {
    pdf.setLineWidth(0.6);
    pdf.line(dims.w / 2 - 14, titleEnd + 4, dims.w / 2 + 14, titleEnd + 4);
  } else if (look.header === "box") {
    pdf.setLineWidth(0.7);
    pdf.rect(margin - 4, titleTop - 10, Math.min(titleWidth + 8, maxWidth + 8), titleEnd - titleTop + 15);
  }

  y = titleEnd + (look.header === "band" ? 18 : 10);
  pdf.setFontSize(9);
  pdf.setTextColor(muted);
  pdf.setFont(font, "normal");
  pdf.text(new Date().toLocaleDateString(), centred ? dims.w / 2 : startX, y, { align: centred ? "center" : align });
  y += 8;

  // Body
  const blocks = parseHtmlToBlocks(doc.content);
  const bodySize = look.bodySize;
  const bodyLine = bodySize * 0.55;
  const headingSizes: Record<number, number> = { 1: bodySize + 8, 2: bodySize + 6, 3: bodySize + 4, 4: bodySize + 2, 5: bodySize + 1, 6: bodySize };

  const checkBreak = (need: number) => {
    if (y + need > pageBottom) {
      pdf.addPage();
      paintPage();
      y = margin + 4;
    }
  };

  const writeWrapped = (content: string, size: number, bold: boolean, color: string, indent = 0) => {
    pdf.setFontSize(size);
    pdf.setFont(font, bold ? "bold" : "normal");
    const lh = size * 0.55;
    const wrapWidth = maxWidth - indent;
    const lines: string[] = pdf.splitTextToSize(content, wrapWidth);
    for (const line of lines) {
      checkBreak(lh);
      pdf.setTextColor(color); // set here: a new page repaints with other colours
      pdf.text(line, isRtl ? startX - indent : margin + indent, y, { align });
      y += lh;
    }
  };

  for (const b of blocks) {
    switch (b.type) {
      case "heading": {
        const size = headingSizes[b.level || 1] || bodySize + 4;
        y += size * 0.4;
        writeWrapped(b.content, size, true, primary);
        y += size * 0.2;
        break;
      }
      case "paragraph":
      case "text":
        writeWrapped(b.content, bodySize, false, text);
        y += bodyLine * 0.4;
        break;
      case "bullet":
        writeWrapped(`• ${b.content}`, bodySize, false, text, 4);
        break;
      case "numbered":
        writeWrapped(`${b.level}. ${b.content}`, bodySize, false, text, 4);
        break;
      case "linebreak":
        y += bodyLine;
        break;
    }
  }

  // Footer page numbers
  const total = pdf.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    pdf.setPage(p);
    pdf.setFontSize(8);
    pdf.setTextColor(muted);
    pdf.setFont(font, "normal");
    pdf.text(`Page ${p} of ${total}`, dims.w / 2, dims.h - 6, { align: "center" });
  }

  return pdf.output("blob");
}

// ─── Font lazy loading for non-Latin scripts ────────────────────────
// Detects script of content; loads matching Noto Sans variant on demand.
// Fonts are fetched from jsDelivr CDN (gstatic mirror) only when needed.
const FONT_URLS: Record<string, { url: string; family: string }> = {
  // MUST be .ttf. This previously fetched .woff from @fontsource and it never
  // worked: jsPDF's parser reads raw TrueType, WOFF is table-wise compressed,
  // and addFont fails with "No unicode cmap for font". jsPDF routes that error
  // through its PubSub, so nothing throws and nothing looks broken at the call
  // site — the text just silently doesn't render. Verified against jspdf@4.2.1.
  //
  // googlefonts/noto-fonts ships real hinted TTFs. @fontsource v5 publishes
  // woff/woff2 only, and the @expo-google-fonts CJK packages are OTF/CFF at
  // 4MB+ which jsPDF also cannot parse — hence no CJK entry here.
  devanagari: {
    url: "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf",
    family: "NotoDevanagari",
  },
  arabic: {
    url: "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansArabic/NotoSansArabic-Regular.ttf",
    family: "NotoArabic",
  },
};

const fontCache = new Map<string, string>(); // family -> base64

function detectScript(text: string, language: string): keyof typeof FONT_URLS | null {
  // Only scripts we have a working font for. ja/ko/zh used to map to a
  // Simplified-Chinese font containing no kana and no hangul, and `he` mapped
  // to the Arabic font — a different script entirely. Both produced
  // confident-looking garbage, which is worse than falling back to Latin.
  if (["hi", "mr", "sa", "ne"].includes(language)) return "devanagari";
  if (["ar", "fa", "ur"].includes(language)) return "arabic";
  if (/[\u0900-\u097F]/.test(text)) return "devanagari";
  if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF]/.test(text)) return "arabic";
  // No CJK branch: jsPDF cannot parse the OTF/CFF CJK fonts, and a full CJK
  // TTF is multi-megabyte \u2014 not something to push down a 4G connection mid-job.
  // CJK content falls back to Latin, which at least fails visibly rather than
  // pretending to have worked.
  return null;
}

async function loadFontBase64(url: string): Promise<string> {
  if (fontCache.has(url)) return fontCache.get(url)!;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Font fetch failed: ${res.status}`);
  const buf = await res.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const b64 = btoa(binary);
  fontCache.set(url, b64);
  return b64;
}

async function ensureFont(
  pdfDoc: JsPdfType,
  scriptKey: keyof typeof FONT_URLS,
): Promise<string> {
  const { url, family } = FONT_URLS[scriptKey];
  const fileName = `${family}.ttf`;
  const b64 = await loadFontBase64(url);
  // jsPDF VFS API
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (pdfDoc as any).addFileToVFS(fileName, b64);
  pdfDoc.addFont(fileName, family, "normal");
  pdfDoc.addFont(fileName, family, "bold");
  return family;
}

// ─── Public API ─────────────────────────────────────────────────────
export async function generatePdfsClient(opts: GenerateClientOptions): Promise<ClientGeneratedPdf[]> {
  const { documents, template, pageSize, language, onProgress } = opts;
  const results: ClientGeneratedPdf[] = [];
  const total = documents.length;

  onProgress?.(0, total, "Loading PDF engine...");
  // Code-split: jsPDF only loaded when user actually generates
  const { jsPDF } = await import("jspdf");

  for (let i = 0; i < total; i++) {
    const doc = documents[i];
    onProgress?.(i, total, `Preparing "${doc.title}"...`);
    await new Promise((r) => setTimeout(r, 0));

    // Detect non-Latin script and lazy-load matching font
    const combined = `${doc.title}\n${doc.content}`;
    const scriptKey = detectScript(combined, language);
    let fontFamily = "helvetica";

    // Build a temp doc to attach the font (jsPDF needs font registered per-doc)
    const tempDims = PAGE_DIMS[pageSize] || PAGE_DIMS.A4;
    const probe = new jsPDF({
      orientation: tempDims.w > tempDims.h ? "landscape" : "portrait",
      unit: "mm",
      format: [tempDims.w, tempDims.h],
    });
    if (scriptKey) {
      try {
        onProgress?.(i, total, `Loading ${scriptKey} font...`);
        fontFamily = await ensureFont(probe, scriptKey);
      } catch (e) {
        console.warn("Font load failed, falling back to helvetica:", e);
      }
    }

    onProgress?.(i, total, `Generating "${doc.title}"...`);
    // We use the probe doc itself as our render target (already has font loaded)
    const blob = renderPdf(probe, doc, template, pageSize, language, fontFamily);
    const url = URL.createObjectURL(blob);
    results.push({ title: doc.title, url, blob, sizeBytes: blob.size });
  }

  onProgress?.(total, total, "Complete!");
  return results;
}
