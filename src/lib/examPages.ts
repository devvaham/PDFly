/**
 * Upload rules for forms and portals, one entry per page. Plain TS, no React
 * imports: scripts/postbuild.mjs reads it too.
 *
 * Add an entry ONLY with a number you read in an official document, and link
 * that document. A wrong spec gets somebody's application rejected.
 */
import { PLACE_PAGES } from "./placePages.ts";

export interface UploadSpec {
  item: string;
  /** The rule as the source states it, for display. */
  rule: string;
  /** Set where the office forbids editing: the file is only checked, never changed. */
  check?: { minKB: number; maxKB: number; minWidth: number; minHeight: number; maxWidth?: number; maxHeight?: number; types?: string[] };
  /** Set for documents: they get an on-page PDF compressor. */
  pdf?: { maxKB: number };
  /** Set for images, which get an on-page resizer. */
  image?: { maxKB: number; minKB?: number; width?: number; height?: number; pad?: boolean };
}

export interface ExamPage {
  slug: string;
  /** URL folder. Recruitment pages are under /exam. */
  dir?: "photo" | "tax" | "upload";
  /** Group heading on /upload-limits. */
  region?: string;
  /** A tool this page sends the visitor to. */
  links?: { href: string; label: string }[];
  name: string;
  title: string;
  description: string;
  /** Language of the page, for <html lang>. */
  lang: string;
  intro: string;
  /** Last day to apply, when the page is about specific notices. */
  closes?: string;
  checked: string;
  sources: { label: string; url: string }[];
  specs: UploadSpec[];
  notes: string[];
}

export const pagePath = (p: ExamPage): string => `/${p.dir ?? "exam"}/${p.slug}`;

const CORE_PAGES: ExamPage[] = [
  {
    slug: "jkssb-photo-signature-size",
    region: "India",
    name: "JKSSB 2027: signature and certificate size",
    title: "JKSSB 2027 Signature Size (10-20 KB): SI, Constable, JA | PDFly",
    description:
      "JKSSB Advt 13 to 17 of 2026: signature 10-20 KB, certificates PDF up to 200 KB, photo is captured live. Free resizer that runs in your browser.",
    lang: "en",
    intro:
      "Advertisement 14 of 2026 (274 Sub-Inspector posts) takes applications from 22 January to 20 February 2027. Advertisement 13 of 2026 (409 posts, mostly Junior Assistant) takes them from 5 January to 3 February 2027. Constable notices 15 to 17 take them from 30 January to 16 March 2027. All give the same signature limit.",
    closes: "2027-03-16",
    checked: "2026-12-29",
    sources: [
      { label: "JKSSB Advertisement 14 of 2026 (PDF)", url: "https://jkssb.nic.in/Pdf/Advertisement_Notification_14OF2026_26122026.pdf" },
      { label: "JKSSB Advertisement 13 of 2026 (PDF)", url: "https://jkssb.nic.in/Pdf/ADVT_13OF2026_24122026.pdf" },
      { label: "JKSSB Advertisement 15 of 2026 (PDF)", url: "https://jkssb.nic.in/Pdf/Advertisement_15OF2026_28122026.pdf" },
      { label: "JKSSB Advertisement 16 of 2026 (PDF)", url: "https://jkssb.nic.in/Pdf/Advertisement_16OF2026_28122026.pdf" },
      { label: "JKSSB Advertisement 17 of 2026 (PDF)", url: "https://jkssb.nic.in/Pdf/Advertisement_17OF2026_28122026.pdf" },
    ],
    specs: [
      { item: "Signature", rule: "10 KB to 20 KB", image: { minKB: 10, maxKB: 20 } },
      { item: "Category certificate", rule: "PDF, up to 200 KB" },
      { item: "Qualification and experience certificates", rule: "PDF, up to 200 KB, self attested" },
      { item: "Photograph", rule: "Captured live in the form, no file to upload" },
    ],
    links: [{ href: "/exam/jkssb-2027", label: "All JKSSB 2027 form dates and age check" }],
    notes: [
      "The notices say blurred or unreadable photographs and signatures are rejected.",
      "JKSSB says detailed online application instructions will be published separately on jkssb.nic.in. Check them before you submit.",
    ],
  },
  {
    slug: "bpsc-signature-size",
    region: "India",
    name: "BPSC: signature size",
    title: "BPSC Signature Size (under 20 KB), Hindi and English | PDFly",
    description:
      "BPSC online application: Hindi and English signature images under 20 KB, photo captured live. What the official user manual says, with a free resizer.",
    lang: "en",
    intro:
      "The BPSC online application asks for your signature in Hindi and in English, and takes your photograph live through the camera. These rules come from BPSC's own user manual, which carries no date.",
    checked: "2026-12-28",
    sources: [{ label: "BPSC online application user manual (PDF)", url: "https://bpsconline.bihar.gov.in/downloads/User_Manual.pdf" }],
    specs: [
      { item: "Signature (Hindi)", rule: "Less than 20 KB", image: { maxKB: 19 } },
      { item: "Signature (English)", rule: "Less than 20 KB", image: { maxKB: 19 } },
      { item: "Photograph", rule: "Live photo: light background, no cap, glasses or mask" },
    ],
    notes: [
      "The manual also says width 150 to 220 and height 250 to 320 pixels. That is taller than it is wide, unusual for a signature, so it may be a mistake in the manual. Go by what the upload box on the form shows.",
    ],
  },
  {
    slug: "ippb-photo-signature-size",
    region: "India",
    name: "IPPB 2026-27: photo, signature, thumb and declaration size",
    title: "IPPB 2026-27 Photo, Signature, Thumb and Declaration Size | PDFly",
    description:
      "IPPB advertisement 2026-27/09: photo 20-50 KB, signature 10-20 KB, thumb 20-50 KB, declaration 50-100 KB with pixel sizes, and a free resizer.",
    lang: "en",
    intro:
      "Advertisement IPPB/CO/HR/RECT/2026-27/09 (285 Junior Associate and Assistant Manager posts, filled on deputation) takes applications from 21 December 2026 to 10 January 2027. Check that you are eligible to apply on deputation.",
    closes: "2027-01-10",
    checked: "2026-12-28",
    sources: [{ label: "IPPB advertisement 2026-27/09 (PDF)", url: "https://ippbonline.bank.in/documents/20133/133019/1797669188153.pdf" }],
    specs: [
      { item: "Photograph", rule: "200 x 230 pixels, 20 KB to 50 KB, JPG", image: { minKB: 20, maxKB: 50, width: 200, height: 230 } },
      { item: "Signature", rule: "140 x 60 pixels, 10 KB to 20 KB, JPG", image: { minKB: 10, maxKB: 20, width: 140, height: 60 } },
      { item: "Left thumb impression", rule: "240 x 240 pixels, 20 KB to 50 KB, JPG", image: { minKB: 20, maxKB: 50, width: 240, height: 240 } },
      { item: "Handwritten declaration", rule: "800 x 400 pixels, 50 KB to 100 KB, JPG", image: { minKB: 50, maxKB: 100, width: 800, height: 400 } },
    ],
    notes: [
      "Sign in black ink on white paper. A signature in capital letters is not accepted.",
      "The declaration is written by you, in English, in black ink. A live photo is also taken during the application.",
    ],
  },
  {
    slug: "dsssb-photo-signature-size",
    region: "India",
    name: "DSSSB: photo, signature and thumb size",
    title: "DSSSB Photo, Signature and Thumb Impression Size | PDFly",
    description:
      "DSSSB general instructions: photo 480 x 672 pixels, 50-300 KB; signature and thumb impression up to 40 KB. Free resizer that runs in your browser.",
    lang: "en",
    intro:
      "These limits come from the Delhi Subordinate Services Selection Board's general instructions to applicants. A particular advertisement can differ, so check yours.",
    checked: "2026-12-28",
    sources: [{ label: "DSSSB general instructions to applicants (PDF)", url: "https://dsssb.delhi.gov.in/sites/default/files/DSSSB/circulars-orders/gen_inst_1.pdf" }],
    specs: [
      { item: "Photograph", rule: "480 x 672 pixels, 50 KB to 300 KB, JPG", image: { minKB: 50, maxKB: 300, width: 480, height: 672 } },
      { item: "Signature", rule: "110 wide x 140 high, up to 40 KB, JPG", image: { maxKB: 40, width: 110, height: 140 } },
      { item: "Thumb impression", rule: "110 wide x 140 high, up to 40 KB, JPG", image: { maxKB: 40, width: 110, height: 140 } },
      { item: "Disability certificate, if it applies", rule: "PDF, up to 2 MB" },
    ],
    notes: [
      "The photograph is a postcard size upper body colour photo showing your face, both ears and both shoulders.",
      "The signature box is listed as taller than it is wide. That is how the instructions give it.",
    ],
  },
  {
    slug: "us-visa-photo-size",
    region: "Americas",
    dir: "photo",
    name: "US visa photo size (DS-160)",
    title: "US Visa Photo Size: 600x600 to 1200x1200, max 240 KB | PDFly",
    description:
      "US visa digital photo: square JPEG, 600 to 1200 pixels, at most 240 KB. Resize yours free in your browser, nothing uploaded.",
    lang: "en",
    intro:
      "The US State Department asks for a square JPEG photo, between 600 x 600 and 1200 x 1200 pixels, no bigger than 240 KB.",
    checked: "2026-12-29",
    sources: [{ label: "travel.state.gov: digital image requirements", url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html" }],
    specs: [{ item: "Visa photo", rule: "Square, 600 to 1200 pixels, JPEG, up to 240 KB", image: { maxKB: 240, width: 600, height: 600 } }],
    notes: [
      "Resizing fixes the file, not the picture. Background, head size and how recent the photo is must also meet the rules on the State Department's photo page.",
      "Do not use filters or AI edits on a visa photo.",
    ],
  },
  {
    slug: "india-e-visa-photo-size",
    region: "India",
    dir: "photo",
    name: "India e-Visa photo size",
    title: "India e-Visa Photo Size: Square JPEG, 10 KB to 300 KB | PDFly",
    description:
      "Indian visa online photo: square JPEG between 10 KB and 300 KB. Resize yours free in your browser, nothing uploaded.",
    lang: "en",
    intro: "The Indian visa website asks for a square JPEG photo between 10 KB and 300 KB. It gives no pixel size.",
    checked: "2026-12-29",
    sources: [{ label: "indianvisaonline.gov.in: photo instructions", url: "https://indianvisaonline.gov.in/visa/instruction.html" }],
    specs: [{ item: "e-Visa photo", rule: "Square, JPEG, 10 KB to 300 KB", image: { minKB: 10, maxKB: 300, width: 600, height: 600 } }],
    notes: ["We make it 600 x 600 pixels. The photo is cropped from the centre, so check that your whole head is in the preview."],
  },
  {
    slug: "uk-passport-photo-size",
    region: "Europe",
    dir: "photo",
    name: "UK passport digital photo: check your file",
    title: "UK Passport Digital Photo Size Checker (600x750, 50 KB+) | PDFly",
    description:
      "UK digital passport photo: at least 600 x 750 pixels, 50 KB to 10 MB, not edited. Check your file free, without changing it or uploading it.",
    lang: "en",
    intro:
      "GOV.UK asks for at least 600 x 750 pixels and a file between 50 KB and 10 MB. It also says not to crop or edit the photo, so this page only checks your file.",
    checked: "2026-12-29",
    sources: [{ label: "GOV.UK: digital passport photos", url: "https://www.gov.uk/photos-for-passports" }],
    specs: [{ item: "Your photo", rule: "At least 600 x 750 pixels, 50 KB to 10 MB", check: { minKB: 50, maxKB: 10240, minWidth: 600, minHeight: 750 } }],
    notes: ["If the check fails, take a new photo instead of resizing the old one."],
  },
  {
    slug: "canada-passport-photo-size",
    region: "Americas",
    dir: "photo",
    name: "Canada online passport photo: check your file",
    title: "Canada Passport Photo Size Online: Check Your File | PDFly",
    description:
      "Canada online passport renewal photo: JPEG, 1200x1800 to 3000x4500 pixels, 200 KB to 5 MB, unaltered. Check your file free, without uploading it.",
    lang: "en",
    intro:
      "For online renewals, Canada asks for a JPEG from 1200 x 1800 to 3000 x 4500 pixels, 200 KB to 5 MB, taken by a commercial photographer and not altered in any way. This page only checks the file you were given.",
    checked: "2026-12-29",
    sources: [{ label: "Canada.ca: passport photos", url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html" }],
    specs: [{ item: "Your photo", rule: "1200 x 1800 to 3000 x 4500 pixels, 200 KB to 5 MB", check: { minKB: 200, maxKB: 5120, minWidth: 1200, minHeight: 1800, maxWidth: 3000, maxHeight: 4500 } }],
    notes: ["Cropping or resizing counts as altering the photo. Ask the photographer for a new file if this one does not fit."],
  },
  {
    slug: "income-tax-attachment-size",
    region: "India",
    dir: "tax",
    name: "Income tax portal: attachment size limit",
    title: "Income Tax Portal Attachment Size: 5 MB per File | PDFly",
    description:
      "Replying to an income tax notice in India: up to 5 MB per attachment, 10 attachments, 50 MB in all. Compress and merge your PDFs free.",
    lang: "en",
    intro:
      "When you reply to a notice on the e-filing portal (e-Proceedings), one attachment can be up to 5 MB. You can add 10, and they can total 50 MB.",
    checked: "2026-12-29",
    sources: [{ label: "incometax.gov.in: e-Proceedings FAQ", url: "https://www.incometax.gov.in/iec/foportal/help/respond-to-e-proceedings-faq" }],
    links: [
      { href: "/compress-pdf-to-5mb", label: "Compress a PDF under 5 MB" },
      { href: "/merge-pdf", label: "Merge several proofs into one PDF" },
      { href: "/redact-pdf", label: "Black out details you do not need to share" },
    ],
    specs: [
      { item: "Each attachment", rule: "Up to 5 MB" },
      { item: "All attachments together", rule: "Up to 10 files and 50 MB" },
    ],
    notes: ["These limits are for replies to notices. Filing a return usually needs no attachments. Check the due date on the portal."],
  },
  {
    slug: "tax-return-pdf-attachments",
    region: "Americas",
    dir: "tax",
    name: "US tax season: PDF attachments for e-file",
    title: "IRS e-file PDF Attachments: No Password Allowed | PDFly",
    description:
      "IRS e-file does not accept password-protected or encrypted PDF attachments. Merge and tidy your tax PDFs free, on your own device.",
    lang: "en",
    intro:
      "The IRS e-file rules say a PDF attached to a return must not be password protected or encrypted, and should have a clear file name.",
    checked: "2026-12-29",
    sources: [{ label: "IRS Publication 4163, section 3.11 (PDF)", url: "https://www.irs.gov/pub/irs-pdf/p4163.pdf" }],
    links: [
      { href: "/merge-pdf", label: "Merge W-2s, 1099s and receipts" },
      { href: "/compress-pdf", label: "Make a large PDF smaller" },
      { href: "/redact-pdf", label: "Black out account numbers before sharing with a helper" },
      { href: "/bank-statement-to-excel", label: "Turn a bank statement into Excel" },
    ],
    specs: [{ item: "Attached PDF", rule: "No password, no encryption, meaningful file name" }],
    notes: ["Your tax software or preparer may have its own size limit. Follow that."],
  },
];

export const EXAM_PAGES: ExamPage[] = [...CORE_PAGES, ...PLACE_PAGES];

export const REGIONS = ["India", "Asia", "Middle East", "Europe", "Americas", "Africa", "Australia and New Zealand"];

/** The /upload-limits index page. */
export const LIMITS_HUB = {
  path: "/upload-limits",
  title: "Upload size limits by country and form",
  metaTitle: "Photo and PDF Upload Size Limits by Country and Form | PDFly",
  description: "Photo, signature and PDF size limits for government forms and portals, each with its official source and a free tool that runs in your browser.",
  intro: "Pick your form or portal. Each page shows the limit, links the official source and fixes your file on your own device.",
};
