import { TOOLS, type ToolEntry } from "./toolsList";

/** One place for how tools are grouped and coloured: home, menu, search, footer and tool pages read it. */
export interface Category {
  id: string;
  title: string;
  short: string;
  /** Icon tile colours, light and dark. */
  tile: string;
  slugs: string[];
}

export const CATEGORIES: Category[] = [
  { id: "private", title: "Private files and AI", short: "Privacy & AI", tile: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    slugs: ["pdf-safety-check", "redact-pdf", "pdf-to-markdown", "bank-statement-to-excel", "protect-pdf", "unlock-pdf"] },
  { id: "pages", title: "Edit and arrange pages", short: "Edit", tile: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    slugs: ["merge-pdf", "split-pdf", "organize-pdf", "sign-pdf", "rotate-pdf", "delete-pdf-pages", "reorder-pdf-pages", "add-page-numbers-to-pdf", "watermark-pdf"] },
  { id: "size", title: "Size and format", short: "Size & convert", tile: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
    slugs: ["compress-pdf", "images-to-pdf", "pdf-to-images", "app", "resize-image", "merge-photo-and-signature", "id-photo-crop"] },
  { id: "print", title: "Print and celebrate", short: "Print", tile: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    slugs: ["2027-calendar", "2027-photo-calendar", "id-card-front-back-print", "love-coupon-maker"] },
];

const listed = new Set(CATEGORIES.flatMap((c) => c.slugs));
// A tool added without a category still shows up.
const rest = TOOLS.filter((t) => !listed.has(t.slug));
if (rest.length) CATEGORIES.push({ id: "more", title: "More tools", short: "More", tile: CATEGORIES[1].tile, slugs: rest.map((t) => t.slug) });

export const toolsIn = (c: Category): ToolEntry[] =>
  c.slugs.map((slug) => TOOLS.find((t) => t.slug === slug)).filter((t): t is ToolEntry => !!t);

export const categoryOf = (slug: string): Category => CATEGORIES.find((c) => c.slugs.includes(slug)) ?? CATEGORIES[1];

// Words people type that are not in a tool's name or description.
const ALSO: Record<string, string> = {
  "protect-pdf": "password lock encrypt secure",
  "unlock-pdf": "password remove open decrypt",
  "compress-pdf": "reduce size kb mb smaller email upload limit",
  "merge-pdf": "join combine add together",
  "split-pdf": "separate extract cut",
  "redact-pdf": "hide blur black out censor aadhaar pan",
  "sign-pdf": "signature esign",
  "resize-image": "photo signature kb exam form compress jpg",
  "id-photo-crop": "passport aadhaar pan voter photo",
  "merge-photo-and-signature": "merge combine photo sign signature exam form join kb",
  "images-to-pdf": "jpg jpeg png heic photo to pdf scan",
  "pdf-to-images": "jpg jpeg png convert",
  "pdf-to-markdown": "chatgpt claude text extract ai",
  "bank-statement-to-excel": "xlsx csv spreadsheet",
  "app": "write create type text",
  "rotate-pdf": "turn sideways",
  "organize-pdf": "move remove pages",
};

export const matches = (t: ToolEntry, query: string): boolean => {
  const hay = `${t.label} ${t.desc} ${ALSO[t.slug] ?? ""}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
};
export const searchText = (t: ToolEntry) => `${t.label} ${t.desc} ${ALSO[t.slug] ?? ""}`;
