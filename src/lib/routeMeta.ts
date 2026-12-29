/**
 * Single source of truth for per-route SEO metadata.
 *
 * Read by two consumers that must never disagree:
 *   1. `scripts/postbuild.mjs` — bakes a real <title>/<meta>/<link rel=canonical>
 *      into a static HTML file per route, so a crawler sees actual content.
 *      Node strips the TypeScript types natively, which is why this file must
 *      stay plain TS: no JSX, no imports from anything React-shaped.
 *   2. The app itself, for anything that wants the same strings at runtime.
 *
 * WHY THIS EXISTS: before prerendering, every URL on the site returned a
 * byte-identical 6,275-byte SPA shell carrying the homepage's title. `/compress-pdf`
 * contained zero occurrences of the word "compress". There was, quite literally,
 * nothing on any page for Google to rank.
 *
 * Adding a route: add it here. The prerenderer and sitemap both pick it up with
 * no further edits — the previous sitemap was hand-maintained and stayed in sync
 * by luck rather than by construction.
 */

import { EXAM_PAGES, LIMITS_HUB, pagePath } from "./examPages.ts";
import { COUNTRY_PAGES } from "./calendarData.ts";
import { JKSSB_PAGES, jkssbPath } from "./jkssb.ts";

export interface RouteMeta {
  /** Path as served, no trailing slash. "/" for the homepage. */
  path: string;
  title: string;
  description: string;
  /** Sitemap priority, 0.0–1.0. */
  priority: number;
  changefreq: "daily" | "weekly" | "monthly";
  /** <html lang> for the prerendered page. Defaults to the shell's "en". */
  lang?: string;
  /** Excluded from the sitemap — private or no search value. Still prerendered. */
  noindex?: boolean;
}

export const SITE_ORIGIN = "https://pdfly.3idhmind.in";

/**
 * Titles are written for the query, not for the brand. The India tool pages
 * lead with the task a person actually types ("compress pdf to 200kb"), because
 * the target visitor arrives mid-task from a search result, not from a homepage.
 */
export const ROUTES: RouteMeta[] = [
  {
    path: "/",
    title: "PDFly: Free PDF Tools That Never Upload Your Files",
    description:
      "Merge, split, compress and convert PDFs entirely in your browser. Your files are never uploaded. Free, no signup, no watermark, open source.",
    priority: 1.0,
    changefreq: "weekly",
  },

  // ---------------------------------------------------------------- tools
  {
    path: "/redact-pdf",
    title: "Redact PDF Free: Remove Text for Good, No Upload | PDFly",
    description:
      "Black out Aadhaar, PAN, phone numbers, emails and card numbers in a PDF. The hidden text is removed for good, and the file never leaves your device.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/pdf-safety-check",
    title: "PDF Hidden Text and AI Prompt Checker, No Upload | PDFly",
    description:
      "Find invisible text, hidden AI instructions, scripts, attachments and stored details in a PDF. Free check that runs on your device.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/pdf-to-markdown",
    title: "PDF to Markdown for ChatGPT and Claude, No Upload | PDFly",
    description:
      "Get clean Markdown text from a PDF to paste into ChatGPT, Claude or Gemini. Hide personal details first. Free, and the PDF never leaves your device.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/bank-statement-to-excel",
    title: "Bank Statement PDF to Excel Free, No Upload | PDFly",
    description:
      "Turn a bank statement PDF into Excel or CSV on your own device. Opens password-protected statements and checks each row against the balance.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/compress-pdf-to-5mb",
    title: "Compress PDF to 5MB Free, In Your Browser | PDFly",
    description:
      "Get a PDF under 5 MB, the limit for attachments on the Indian income tax portal's e-Proceedings. Runs in your browser, nothing uploaded.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/sign-pdf",
    title: "Sign PDF Free: Draw or Upload Your Signature | PDFly",
    description:
      "Draw your signature or upload a photo of it, tap the page where it goes and download. Free, no account, and your document stays on your device.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/protect-pdf",
    title: "Password Protect PDF Free: AES-256, No Upload | PDFly",
    description:
      "Put a password on a PDF and share it. AES-256 encryption runs in your browser, so the file and the password are never uploaded. Free, no account.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/unlock-pdf",
    title: "Unlock PDF Free: Remove a Password You Know | PDFly",
    description:
      "Make a copy of your locked PDF that opens without a password. You type the password once, and neither it nor the file leaves your device.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/merge-pdf",
    title: "Merge PDF Free: Combine PDF Files in Your Browser | PDFly",
    description:
      "Combine multiple PDFs into one, free and unlimited. Runs entirely in your browser. Your files are never uploaded. No signup, no watermark.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/split-pdf",
    title: "Split PDF Free: Extract Pages or Page Ranges | PDFly",
    description:
      "Split a PDF into separate files or pull out specific page ranges. 100% browser-based, nothing is uploaded. Free, no signup, no watermark.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/compress-pdf",
    title: "Compress PDF to an Exact Size: Free, In Your Browser | PDFly",
    description:
      "Reduce PDF file size to an exact KB target. Picks the best quality that still fits, instead of crushing the file. Runs in your browser, no upload.",
    priority: 0.9,
    changefreq: "monthly",
  },
  // -------------------------------------------------- compress KB presets
  // Google India's autocomplete for "compress pdf to " orders as 200kb, 100kb,
  // 500kb, 1mb, 300kb, 50kb — a portal-upload audience, not an email-attachment
  // one. Each is its own prerendered page (not a query param) so it has its
  // own indexable title/H1. Component: src/pages/CompressPdf.tsx via presetKB prop.
  {
    path: "/compress-pdf-to-200kb",
    title: "Compress PDF to 200KB: Free PDF Compressor | PDFly",
    description:
      "Free PDF compressor to reduce PDF size to 200KB or under for portal uploads. Best quality that still fits. Runs in your browser, no upload.",
    priority: 0.85,
    changefreq: "monthly",
  },
  {
    path: "/compress-pdf-to-100kb",
    title: "Compress PDF to 100KB: Free PDF Compressor | PDFly",
    description:
      "Free PDF compressor to reduce PDF size to 100KB or under for portal uploads. Best quality that still fits. Runs in your browser, no upload.",
    priority: 0.85,
    changefreq: "monthly",
  },
  {
    path: "/compress-pdf-to-500kb",
    title: "Compress PDF to 500KB: Free PDF Compressor | PDFly",
    description:
      "Free PDF compressor to reduce PDF size to 500KB or under for portal uploads. Best quality that still fits. Runs in your browser, no upload.",
    priority: 0.8,
    changefreq: "monthly",
  },
  {
    path: "/compress-pdf-to-300kb",
    title: "Compress PDF to 300KB: Free PDF Compressor | PDFly",
    description:
      "Free PDF compressor to reduce PDF size to 300KB or under for portal uploads. Best quality that still fits. Runs in your browser, no upload.",
    priority: 0.8,
    changefreq: "monthly",
  },
  {
    path: "/compress-pdf-to-50kb",
    title: "Compress PDF to 50KB: Free PDF Compressor | PDFly",
    description:
      "Free PDF compressor to reduce PDF size to 50KB or under for portal uploads. Best quality that still fits. Runs in your browser, no upload.",
    priority: 0.75,
    changefreq: "monthly",
  },
  {
    path: "/resize-image",
    title: "Resize Image to Exact KB: Photo & Signature | PDFly",
    description:
      "Resize a photo or signature to an exact KB target, 10KB to 200KB presets or any custom size. Runs in your browser, nothing uploaded.",
    priority: 0.85,
    changefreq: "monthly",
  },
  {
    path: "/merge-photo-and-signature",
    title: "Merge Photo and Signature in One Image, Set KB | PDFly",
    description:
      "Put your photo and signature in one JPG at the pixel size and KB range your form asks for. Cleans the shadow off a signature photo. Nothing is uploaded.",
    priority: 0.85,
    changefreq: "monthly",
  },
  {
    path: "/compress-image-to-20kb",
    title: "Compress Image to 20KB: Free Photo Resizer | PDFly",
    description:
      "Make a JPG, PNG or HEIC photo 20KB or smaller for exam and job forms. Free, no signup. Your photo stays on your device.",
    priority: 0.8,
    changefreq: "monthly",
  },
  {
    path: "/resize-signature-to-10kb",
    title: "Resize Signature to 10KB Free: Online Tool | PDFly",
    description:
      "Resize a signature scan or photo to exactly 10KB or under, the size most application forms ask for. Runs in your browser, nothing uploaded.",
    priority: 0.8,
    changefreq: "monthly",
  },
  {
    path: "/id-photo-crop",
    title: "Crop Aadhaar Photo Online Free (PVC Card Size) | PDFly",
    description:
      "Crop your Aadhaar (Aadhar) photo to PVC card size at 600 DPI. Works for PAN and Voter ID too. Free, and your ID is never uploaded.",
    priority: 0.8,
    changefreq: "monthly",
  },
  {
    path: "/rotate-pdf",
    title: "Rotate PDF Free: Fix Page Orientation in Browser | PDFly",
    description:
      "Rotate PDF pages free online. Rotate every page or just the ones you pick, by 90, 180 or 270 degrees, 100% browser-based, no upload, no signup.",
    priority: 0.8,
    changefreq: "monthly",
  },
  {
    path: "/delete-pdf-pages",
    title: "Delete PDF Pages Free: Remove Pages in Browser | PDFly",
    description:
      "Remove pages from a PDF free online. Pick the pages you don't want and delete them, 100% browser-based, no upload, no signup, no watermark.",
    priority: 0.8,
    changefreq: "monthly",
  },
  {
    path: "/reorder-pdf-pages",
    title: "Rearrange PDF Pages Free: Reorder in Your Browser | PDFly",
    description:
      "Rearrange or reorder PDF pages free. Move pages up or down into a new order, in your browser. Your file is not uploaded. No signup, no watermark.",
    priority: 0.8,
    changefreq: "monthly",
  },
  {
    path: "/exam/ssc-signature-size",
    title: "SSC CGL Signature Size 2026 (10-20KB): Free Resizer | PDFly",
    description:
      "SSC CGL 2026 signature spec: 10-20KB JPEG. The notification gives two conflicting dimensions (6.0x2.0cm vs 4.0x2.0cm). Here's both, plus why CGL 2026 has no photo upload at all.",
    priority: 0.75,
    changefreq: "monthly",
  },
  {
    path: "/exam/upsc-photo-signature-size",
    title: "UPSC Photo & Triple Signature Size 2027: Free Resizer | PDFly",
    description:
      "UPSC photo: JPG, 20-200KB. Signature: sign three times in one JPG, 20-100KB, 350-500px. Resize both free. Your files stay on your device.",
    priority: 0.75,
    changefreq: "monthly",
  },
  { path: LIMITS_HUB.path, title: LIMITS_HUB.metaTitle, description: LIMITS_HUB.description, priority: 0.85, changefreq: "weekly" },
  ...EXAM_PAGES.map((e): RouteMeta => ({
    path: pagePath(e),
    title: e.title,
    description: e.description,
    lang: e.lang,
    priority: 0.8,
    changefreq: "weekly",
  })),
  // ------------------------------------------------- organize, stamp, printables
  {
    path: "/organize-pdf",
    title: "Organize PDF Pages Free: Reorder, Rotate, Delete | PDFly",
    description:
      "Organize a PDF with page previews: drag to reorder, rotate or delete pages and download. Free, no signup, and your file is not uploaded.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/add-page-numbers-to-pdf",
    title: "Add Page Numbers to PDF Free: No Upload | PDFly",
    description:
      "Add page numbers to a PDF in your browser: choose the position, style and starting number, and skip the cover. Free, no signup, not uploaded.",
    priority: 0.85,
    changefreq: "monthly",
  },
  {
    path: "/watermark-pdf",
    title: "Watermark PDF Free: Add Text to Every Page | PDFly",
    description:
      "Add a text watermark such as CONFIDENTIAL or COPY to every page of a PDF, in your browser. Free, no signup, and your file is not uploaded.",
    priority: 0.85,
    changefreq: "monthly",
  },
  {
    path: "/id-card-front-back-print",
    title: "Aadhaar / PAN Card Front and Back on One A4 Page: PDF | PDFly",
    description:
      "Put the front and back of an Aadhaar, PAN, voter or licence card on one A4 page at real size and download a PDF. Free, and your ID is not uploaded.",
    priority: 0.85,
    changefreq: "monthly",
  },
  {
    path: "/love-coupon-maker",
    title: "Love Game Maker: Send a Secret Message Game by Link | PDFly",
    description:
      "Make a love game with your own secret messages, roses and a letter. Your partner plays it from a link: find flowers, catch hearts, match pairs. Free.",
    priority: 0.85,
    changefreq: "monthly",
  },
  ...JKSSB_PAGES.map((p): RouteMeta => ({ path: jkssbPath(p), title: p.title, description: p.description, priority: 0.85, changefreq: "daily" })),
  // ------------------------------------------------------------ 2027 calendars
  ...COUNTRY_PAGES.map((c): RouteMeta => ({
    path: `/${c.slug}`,
    title: `${c.title}: Free PDF | PDFly`,
    description: `Free printable ${c.title}. ${c.tagline} Long weekends listed, your own dates marked.`,
    priority: 0.8,
    changefreq: "weekly",
  })),
  {
    path: "/2027-calendar",
    title: "Printable 2027 Calendar PDF: One Page or Monthly | PDFly",
    description:
      "Free printable 2027 calendar PDF: whole year on one page or 12 monthly pages, with India, US or UK holidays and your own birthdays marked. No signup.",
    priority: 0.85,
    changefreq: "weekly",
  },
  {
    path: "/2027-photo-calendar",
    title: "Free 2027 Photo Calendar Maker: Printable PDF | PDFly",
    description:
      "Make a 2027 photo calendar or a Happy New Year 2027 card with your own photos. Printable PDF, built in your browser, photos are never uploaded.",
    priority: 0.85,
    changefreq: "weekly",
  },
  {
    path: "/julian-calendar-2027",
    title: "Julian Calendar 2027: Printable Day of Year PDF | PDFly",
    description:
      "Julian date calendar for 2027: the day-of-year number for every date, the 27DDD code, and a free one-page printable PDF in A4 or Letter.",
    priority: 0.8,
    changefreq: "monthly",
  },
  {
    path: "/pdf-to-images",
    title: "PDF to Image Free: Convert PDF Pages to PNG or JPG | PDFly",
    description:
      "Turn every page of a PDF into a PNG or JPG at your chosen DPI, downloaded as a zip. Rendered in your browser. Your file never leaves the device.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/images-to-pdf",
    title: "Image to PDF Free: JPG, PNG, HEIC & 25+ Formats | PDFly",
    description:
      "Combine photos into a single PDF. Supports JPG, PNG, WebP, HEIC from iPhone, TIFF and RAW. Converted in your browser, never uploaded.",
    priority: 0.9,
    changefreq: "monthly",
  },
  {
    path: "/app",
    title: "Text to PDF: 15 Templates, Free, No Signup | PDFly",
    description:
      "Turn plain text, HTML or Markdown into a clean PDF with 15 templates and 11 page sizes. Generated in your browser. Free, no watermark.",
    priority: 0.8,
    changefreq: "monthly",
  },

  // ------------------------------------------------------- feature pages
  {
    path: "/text-to-pdf",
    title: "Text to PDF Converter: Free Online, No Upload | PDFly",
    description:
      "Convert text, HTML or Markdown to a professional PDF free. 15 templates, 11 page sizes, batch generation. Runs client-side in your browser.",
    priority: 0.7,
    changefreq: "monthly",
  },
  {
    path: "/image-to-pdf",
    title: "Image to PDF Converter: 25+ Formats, Free | PDFly",
    description:
      "Convert JPG, PNG, HEIC, WebP, TIFF and RAW images into one PDF. Unlimited images, no signup, no watermark, nothing uploaded.",
    priority: 0.7,
    changefreq: "monthly",
  },
  {
    path: "/create",
    title: "All PDF Tools: Merge, Split, Compress & Convert Free | PDFly",
    description:
      "Every PDFly tool in one place: merge, split, compress, image to PDF, PDF to image and text to PDF. All free and all client-side.",
    priority: 0.6,
    changefreq: "monthly",
  },

  // -------------------------------------------------------------- content
  {
    path: "/blog",
    title: "PDFly Blog: PDF Generation, APIs & Document Tooling",
    description:
      "Practical guides on PDF generation, REST APIs, compression and document workflows. Written from what we actually shipped, not filler.",
    priority: 0.7,
    changefreq: "weekly",
  },
  {
    path: "/docs",
    title: "PDFly API Documentation: Free REST API for PDF Generation",
    description:
      "REST API reference for PDFly. Generate PDFs from text or HTML, convert images, merge and split. Free tier, examples in cURL, JavaScript and Python.",
    priority: 0.8,
    changefreq: "weekly",
  },
  {
    path: "/api-playground",
    title: "API Playground: Try the PDFly API Live | PDFly",
    description:
      "Run every PDFly API endpoint from the browser with prefilled samples. See the request, the response and the generated PDF side by side.",
    priority: 0.6,
    changefreq: "monthly",
  },
  {
    path: "/pricing",
    title: "Pricing: Free PDF Tools and a Free API Tier | PDFly",
    description:
      "Every PDFly browser tool is free with no signup, no watermark and no limits. The REST API has a free tier of 100 documents a month with 10 MB jobs. Growth and Enterprise plans are priced on request.",
    priority: 0.6,
    changefreq: "monthly",
  },
  {
    path: "/status",
    title: "System Status | PDFly",
    description: "Live status of PDFly's API, database and PDF engines.",
    priority: 0.3,
    changefreq: "daily",
  },

  // ---------------------------------------------------------------- legal
  {
    path: "/privacy",
    title: "Privacy Policy | PDFly",
    description:
      "What PDFly does and does not collect. Web tools run entirely in your browser and never upload your files, here is exactly how that works.",
    priority: 0.4,
    changefreq: "monthly",
  },
  {
    path: "/terms",
    title: "Terms of Service | PDFly",
    description: "The terms covering use of PDFly's web tools and REST API.",
    priority: 0.3,
    changefreq: "monthly",
  },

  // ------------------------------------- private: prerendered, not indexed
  // Must be listed even though it is private: the SPA catch-all rewrite is
  // gone (D-014), so a path with no prerendered file now genuinely 404s.
  // `noindex` keeps it out of the sitemap; the entry keeps the URL reachable.
  {
    path: "/admin",
    title: "Admin | PDFly",
    description: "Feedback inbox and blog management.",
    priority: 0.1,
    changefreq: "monthly",
    noindex: true,
  },
  {
    path: "/admin/security",
    title: "Admin · Security | PDFly",
    description: "Security event log.",
    priority: 0.1,
    changefreq: "monthly",
    noindex: true,
  },
  {
    path: "/settings",
    title: "API dashboard | PDFly",
    description: "Your API usage, keys and available downloads.",
    priority: 0.1,
    changefreq: "monthly",
    noindex: true,
  },
  {
    path: "/reset-password",
    title: "Reset Password | PDFly",
    description: "Set a new password for your PDFly account.",
    priority: 0.1,
    changefreq: "monthly",
    noindex: true,
  },
  {
    path: "/auth",
    title: "Sign In: PDFly by 3idhMinds",
    description:
      "Sign in to manage your PDFly API keys. The web PDF tools are free and need no account at all.",
    priority: 0.1,
    changefreq: "monthly",
    noindex: true,
  },
];

/** Routes that belong in sitemap.xml. */
export const indexableRoutes = (): RouteMeta[] => ROUTES.filter((r) => !r.noindex);

export const routeByPath = (path: string): RouteMeta | undefined =>
  ROUTES.find((r) => r.path === path);
