/**
 * The tool list, as plain data.
 *
 * Split out of `toolsList.ts` because that file imports lucide-react icons, and
 * `scripts/postbuild.mjs` runs under Node where a React import cannot be
 * resolved. The consequence was that the prerenderer — the only thing a crawler
 * without JavaScript ever sees — had no access to the one authoritative list of
 * what this site actually does. Keep this file free of imports.
 */

export interface ToolData {
  href: string;
  slug: string;
  label: string;
  desc: string;
  /** What the tool takes, in the words shown to a person. */
  accepts: string;
}

export const TOOLS_DATA: ToolData[] = [
  {
    href: "/redact-pdf",
    slug: "redact-pdf",
    label: "Redact PDF",
    desc: "Black out Aadhaar, PAN, phone numbers and emails so they are really gone.",
    accepts: "One PDF",
  },
  {
    href: "/pdf-safety-check",
    slug: "pdf-safety-check",
    label: "PDF Hidden Text Check",
    desc: "Find invisible text, hidden orders to AI, scripts and attachments.",
    accepts: "One PDF",
  },
  {
    href: "/pdf-to-markdown",
    slug: "pdf-to-markdown",
    label: "PDF to Markdown for AI",
    desc: "Clean text to paste into ChatGPT or Claude, with personal details hidden.",
    accepts: "One PDF",
  },
  {
    href: "/bank-statement-to-excel",
    slug: "bank-statement-to-excel",
    label: "Bank Statement to Excel",
    desc: "Turn a statement PDF into Excel or CSV, each row checked against the balance.",
    accepts: "One statement PDF",
  },
  {
    href: "/sign-pdf",
    slug: "sign-pdf",
    label: "Sign PDF",
    desc: "Draw or upload your signature, tap where it goes and download.",
    accepts: "One PDF",
  },
  {
    href: "/protect-pdf",
    slug: "protect-pdf",
    label: "Protect PDF",
    desc: "Put a password on a PDF with AES-256, in your browser, then share it.",
    accepts: "One PDF",
  },
  {
    href: "/unlock-pdf",
    slug: "unlock-pdf",
    label: "Unlock PDF",
    desc: "Remove a password you know, for a copy that opens straight away.",
    accepts: "One locked PDF",
  },
  {
    href: "/merge-pdf",
    slug: "merge-pdf",
    label: "Merge PDF",
    desc: "Combine multiple PDFs into one file, in any order.",
    accepts: "PDF files",
  },
  {
    href: "/split-pdf",
    slug: "split-pdf",
    label: "Split PDF",
    desc: "Extract pages, split every N pages, or build custom ranges.",
    accepts: "One PDF",
  },
  {
    href: "/compress-pdf",
    slug: "compress-pdf",
    label: "Compress PDF",
    desc: "Shrink file size for email and uploads without losing quality.",
    accepts: "One PDF",
  },
  {
    href: "/pdf-to-images",
    slug: "pdf-to-images",
    label: "PDF to Images",
    desc: "Turn every page into a PNG or JPG and download as a zip.",
    accepts: "One PDF",
  },
  {
    href: "/images-to-pdf",
    slug: "images-to-pdf",
    label: "Images to PDF",
    desc: "Bundle photos and scans into a single tidy PDF.",
    accepts: "JPG, PNG, WebP, HEIC…",
  },
  {
    href: "/app",
    slug: "app",
    label: "Text to PDF",
    desc: "Beautiful, multi-language PDFs from plain text, 15 templates.",
    accepts: "Text",
  },
  {
    href: "/resize-image",
    slug: "resize-image",
    label: "Resize Image to KB",
    desc: "Shrink a photo or signature to an exact KB target, for exam and portal uploads.",
    accepts: "JPG, PNG, HEIC…",
  },
  {
    href: "/merge-photo-and-signature",
    slug: "merge-photo-and-signature",
    label: "Photo + Signature Joiner",
    desc: "Put your photo and signature in one image at the size and KB your form asks for.",
    accepts: "Two images",
  },
  {
    href: "/id-photo-crop",
    slug: "id-photo-crop",
    label: "ID Photo Crop",
    desc: "Crop a photo to exact Aadhaar/PAN/Voter ID dimensions for PVC printing.",
    accepts: "One photo",
  },
  {
    href: "/rotate-pdf",
    slug: "rotate-pdf",
    label: "Rotate PDF",
    desc: "Fix sideways or upside-down pages, rotate all or just the ones you pick.",
    accepts: "One PDF",
  },
  {
    href: "/delete-pdf-pages",
    slug: "delete-pdf-pages",
    label: "Delete PDF Pages",
    desc: "Remove the pages you don't want, keep the rest exactly as they were.",
    accepts: "One PDF",
  },
  {
    href: "/reorder-pdf-pages",
    slug: "reorder-pdf-pages",
    label: "Reorder PDF Pages",
    desc: "Move pages up or down into the order you actually want.",
    accepts: "One PDF",
  },
  {
    href: "/2027-calendar",
    slug: "2027-calendar",
    label: "2027 Calendar",
    desc: "Printable 2027 calendar with holidays and your own dates, one page or monthly.",
    accepts: "Your dates",
  },
  {
    href: "/2027-photo-calendar",
    slug: "2027-photo-calendar",
    label: "2027 Photo Calendar",
    desc: "A photo calendar or New Year card as a printable PDF. Photos stay on your device.",
    accepts: "JPG, PNG, WebP",
  },
  {
    href: "/organize-pdf",
    slug: "organize-pdf",
    label: "Organize PDF",
    desc: "See every page: drag to reorder, rotate or delete.",
    accepts: "One PDF",
  },
  {
    href: "/add-page-numbers-to-pdf",
    slug: "add-page-numbers-to-pdf",
    label: "Add Page Numbers",
    desc: "Number the pages of a PDF where you want.",
    accepts: "One PDF",
  },
  {
    href: "/watermark-pdf",
    slug: "watermark-pdf",
    label: "Watermark PDF",
    desc: "Put a text mark across every page before sharing.",
    accepts: "One PDF",
  },
  {
    href: "/id-card-front-back-print",
    slug: "id-card-front-back-print",
    label: "ID Card Front & Back",
    desc: "Both sides of an Aadhaar, PAN or voter card on one page at real size.",
    accepts: "Two photos",
  },
  {
    href: "/love-coupon-maker",
    slug: "love-coupon-maker",
    label: "Love Game Maker",
    desc: "A game with your secret messages. Send it as a link.",
    accepts: "Your words",
  },
];

/** Lookup by route path, for the prerenderer and anything else keyed on URL. */
export const toolByHref = (href: string): ToolData | undefined =>
  TOOLS_DATA.find((t) => t.href === href);

/**
 * Exam pages a given tool should point at.
 *
 * STRATEGY.md picked exact-KB uploads for Indian exam portals as the one gap to
 * win, and listed this as its own open item: the exam pages linked down to the
 * tools, nothing linked back up, so the cluster was a fan rather than a web.
 * Someone who lands on the resizer mid-rejection is exactly the person who
 * needs the page explaining what the portal actually requires.
 *
 * Keyed by tool slug. Lives here, with no imports, so the prerenderer can read
 * it as well as the React layout.
 */
export interface RelatedGuide {
  href: string;
  label: string;
  blurb: string;
}

export const EXAM_GUIDES: Record<string, RelatedGuide[]> = {
  "resize-signature-to-10kb": [
    {
      href: "/exam/ssc-signature-size",
      label: "SSC CGL signature size for 2026",
      blurb: "The notification gives two different dimensions. Here is both, and which one to use.",
    },
    {
      href: "/exam/upsc-photo-signature-size",
      label: "UPSC photo and signature sizes",
      blurb: "Signature 20-100KB at 350-500px, and why a file can be rejected for being too small.",
    },
  ],
  "compress-image-to-20kb": [
    {
      href: "/exam/ssc-signature-size",
      label: "SSC CGL 2026 photo and signature specs",
      blurb: "CGL 2026 has no photo upload step at all. Here is what is actually required.",
    },
    {
      href: "/exam/upsc-photo-signature-size",
      label: "UPSC photo size (20-200KB)",
      blurb: "The portal enforces a minimum as well as a maximum.",
    },
  ],
  "resize-image": [
    {
      href: "/exam/jkssb-photo-signature-size",
      label: "JKSSB 2027 signature size",
      blurb: "Signature 10-20 KB, certificates up to 200 KB. Applications open January 2027.",
    },
    {
      href: "/exam/dsssb-photo-signature-size",
      label: "DSSSB photo and signature size",
      blurb: "Photo 480 x 672 pixels at 50-300 KB, signature and thumb up to 40 KB.",
    },
    {
      href: "/exam/upsc-photo-signature-size",
      label: "UPSC photo and signature sizes",
      blurb: "Photo 20-200KB, signature 20-100KB, certificates 50-300KB.",
    },
    {
      href: "/exam/ssc-signature-size",
      label: "SSC CGL signature size for 2026",
      blurb: "10-20KB JPEG, with the dimension conflict explained.",
    },
  ],
  "id-photo-crop": [
    {
      href: "/exam/upsc-photo-signature-size",
      label: "UPSC photo requirements",
      blurb: "Dimensions and file size the portal accepts, including the minimums.",
    },
  ],
};

export const guidesForSlug = (slug: string): RelatedGuide[] => EXAM_GUIDES[slug] ?? [];
