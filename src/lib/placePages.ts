/**
 * Upload limits by place, one page each. Same rule as examPages.ts: a number goes
 * in only if it was read on the owner's own page, linked below. No page without
 * its own rule and a tool for it (near-copies per city get a site deindexed).
 * Keep a page only if people search for it and no strong tool site already ranks.
 * Plain TS: scripts/postbuild.mjs reads it through examPages.ts.
 */
import type { ExamPage, UploadSpec } from "./examPages.ts";

type Page = Omit<ExamPage, "lang" | "checked"> & { region: string };
const p = (page: Page): ExamPage => ({ lang: "en", checked: "2026-12-29", ...page });
const src = (label: string, url: string) => [{ label, url }];

const img = (item: string, rule: string, image: NonNullable<UploadSpec["image"]>): UploadSpec => ({ item, rule, image });
const pdf = (item: string, rule: string, maxKB: number): UploadSpec => ({ item, rule, pdf: { maxKB } });

const exam = (region: string, page: Omit<Page, "region">) => p({ region, ...page });
const photo = (region: string, page: Omit<Page, "region" | "dir">) => p({ region, dir: "photo", ...page });
const upload = (region: string, page: Omit<Page, "region" | "dir">) => p({ region, dir: "upload", ...page });

export const PLACE_PAGES: ExamPage[] = [
  exam("India", {
    slug: "madras-high-court-photo-signature-size",
    name: "Madras High Court: photo, signature and certificate size",
    title: "Madras High Court Photo and Signature Size (20-50 KB) | PDFly",
    description:
      "Tamil Nadu: Madras High Court notification 212/2026. Photo 20-50 KB, signature under 20 KB, certificates PDF under 200 KB. Free resizer.",
    intro: "These are the upload limits in the Madras High Court's instructions to candidates for its 2026 notification.",
    sources: src(
      "Madras High Court: common instructions to candidates (PDF)",
      "https://www.mhc.tn.gov.in/recruitment/docs/COMMON%20INSTRUCTION%20TO%20THE%20CANDIDATES-Junior%20Transcriptor,%20Bearer,%20Transport%20Assistant%20-2026.pdf",
    ),
    specs: [
      img("Photograph", "200 x 230 pixels (width x height), 20 KB to 50 KB, JPG", { minKB: 20, maxKB: 50, width: 200, height: 230 }),
      img("Signature", "140 x 60 pixels, under 20 KB, JPG", { maxKB: 19, width: 140, height: 60, pad: true }),
      pdf("Each certificate", "PDF, under 200 KB, greyscale", 195),
    ],
    notes: ["The photo must be taken professionally, not with a mobile phone, and be no more than 3 months old when the notification was published.", "This is the High Court's recruitment, not TNPSC."],
  }),
  exam("India", {
    slug: "gujcet-photo-signature-size",
    name: "GUJCET 2027: photo and signature size",
    title: "GUJCET 2027 Photo and Signature Size: 120x120, under 50 KB | PDFly",
    description: "Gujarat GUJCET 2027: photo and signature as JPG, 120 x 120 pixels, 5 KB to 50 KB. Resize both free in your browser.",
    intro: "GSEB's GUJCET 2027 asks for your photo and signature as JPG files of about 120 x 120 pixels. The form closes on 30 December 2026.",
    closes: "2026-12-30",
    sources: src("GUJCET: technical instructions", "https://gujcet.gseb.org/Instructions/gujcet-TechnicalInstruction.html"),
    specs: [
      img("Photograph", "120 x 120 pixels, 5 KB to 50 KB, JPG", { minKB: 5, maxKB: 50, width: 120, height: 120 }),
      img("Signature", "120 x 120 pixels, 5 KB to 50 KB, JPG", { minKB: 5, maxKB: 50, width: 120, height: 120, pad: true }),
    ],
    notes: ["The instructions also ask for 300 DPI or above and say not to use a photo taken on a mobile phone."],
  }),
  exam("India", {
    slug: "kerala-psc-photo-size",
    name: "Kerala PSC: photo size",
    title: "Kerala PSC Photo Size: 150x200 pixels, under 30 KB | PDFly",
    description: "Kerala PSC profile photo: JPG, 150 pixels wide, 200 high, at most 30 KB. Resize yours free, nothing uploaded.",
    intro: "Kerala PSC asks for a JPG photo 150 pixels wide and 200 pixels high, no bigger than 30 KB, on a white or light background.",
    sources: src("Kerala PSC notification, September 2026 (PDF)", "https://www.keralapsc.gov.in/sites/default/files/2026-09/dept-divisional-accountant-sep-2026.pdf"),
    specs: [img("Photograph", "150 x 200 pixels, up to 30 KB, JPG", { maxKB: 30, width: 150, height: 200 })],
    notes: ["Your name and the date the photo was taken should be printed at the bottom of the photo.", "New profiles made from 1 January 2026 need a photo taken in the last 6 months. These rules are from a September 2026 notification."],
  }),
  exam("India", {
    slug: "wbjee-photo-signature-size",
    name: "WBJEE: photo and signature size",
    title: "WBJEE Photo and Signature Size in KB (West Bengal) | PDFly",
    description: "West Bengal WBJEE 2026 bulletin: photo 10-200 KB, signature 4-30 KB, JPG. Check the 2027 notice, and resize free.",
    intro: "The WBJEE 2026 bulletin asks for a photo of 10 to 200 KB and a signature of 4 to 30 KB. The 2027 notice was not out when we checked.",
    sources: src("WBJEE 2026 information bulletin (PDF)", "https://cdnbbsr.s3waas.gov.in/s3d2a27e83d429f0dcae6b937cf440aeb1/uploads/2026/03/202603101506582412.pdf"),
    specs: [
      img("Photograph", "10 KB to 200 KB, JPG", { minKB: 10, maxKB: 200 }),
      img("Signature", "4 KB to 30 KB, JPG", { minKB: 4, maxKB: 30 }),
    ],
    notes: ["Both files are uploaded together in the form."],
  }),
  exam("India", {
    slug: "ojee-photo-signature-size",
    name: "Odisha OJEE: photo and signature size",
    title: "OJEE Photo and Signature Size: 20-200 KB JPG (Odisha) | PDFly",
    description: "OJEE 2026 form instructions: photo and signature as JPG, 20 to 200 KB each. Check the current notice, resize free.",
    intro: "The OJEE 2026 instructions ask for photo and signature as JPG files of 20 to 200 KB each.",
    sources: src("OJEE 2026 application instructions (PDF)", "https://cdnbbsr.s3waas.gov.in/s36832a7b24bc06775d02b7406880b93fc/uploads/2026/01/20260128233667574.pdf"),
    specs: [
      img("Photograph", "20 KB to 200 KB, 3.5 x 4.5 cm, JPG", { minKB: 20, maxKB: 200 }),
      img("Signature", "20 KB to 200 KB, 3.5 x 1.5 cm, JPG", { minKB: 20, maxKB: 200 }),
    ],
    notes: ["Keep numbers and special characters out of the file names. The form also takes a live photo, and asks for photos taken on or after 1 January 2026 with your name on them."],
  }),
  exam("India", {
    slug: "comedk-photo-signature-size",
    name: "COMEDK UGET (Karnataka): upload size",
    title: "COMEDK Photo and Signature Size: under 160 KB JPEG | PDFly",
    description: "COMEDK UGET 2026 brochure: photo, signature, ID and marks card scans under 160 KB each, JPEG. Free resizer.",
    intro: "COMEDK UGET 2026 asked for each scan under 160 KB in JPEG. COMEDK is a group of private colleges in Karnataka, not the government's KCET.",
    sources: src("COMEDK UGET 2026 brochure (PDF)", "https://www.comedk.org/uploads/Information-brochure-2026-version-1.0.pdf"),
    specs: [
      img("Photograph", "Under 160 KB, JPEG", { maxKB: 155 }),
      img("Signature", "Under 160 KB, JPEG", { maxKB: 155 }),
      img("ID proof or marks card", "Under 160 KB, JPEG, upright", { maxKB: 155 }),
    ],
    notes: ["Do not upload photos taken with a mobile phone. The photo should be under 3 months old on a light background.", "The parent's signature and ID follow the same limit."],
  }),
  photo("India", {
    slug: "oci-card-photo-signature-size",
    name: "OCI card: photo and signature size",
    title: "OCI Photo and Signature Size: under 500 KB, 1:3 | PDFly",
    description: "OCI card upload: square photo 200-1500 px, signature in a 1:3 shape, JPG up to 500 KB each. Free resizer.",
    intro: "The VFS checklist for OCI (US) asks for a square photo and a 1:3 signature, both JPG up to 500 KB.",
    sources: src("VFS Global: OCI checklist (PDF)", "https://www.vfsglobal.com/one-pager/india/united-states-of-america/oci-services/pdf/New-OCI-Adult-Foreign-National-by-Naturalization.pdf"),
    specs: [
      img("Photo", "Square, 200 to 1500 pixels, up to 500 KB, JPG", { maxKB: 490, width: 600, height: 600 }),
      img("Signature", "1:3 shape, 200 x 67 to 1500 x 500 pixels, up to 500 KB, JPG", { maxKB: 490, width: 600, height: 200, pad: true }),
    ],
    notes: ["The background should be a plain light colour, not white. The photo should be under 6 months old and match the printed one.", "This checklist is for adults in the United States who became citizens by naturalisation. Other cases may list other rules."],
  }),
  upload("Europe", {
    slug: "uk-planning-portal-file-size",
    name: "Planning Portal file size limit (England and Wales)",
    title: "Planning Portal File Size Limit: 10 MB per Document | PDFly",
    description: "Planning Portal supporting documents: up to 10 MB each. Compress drawings and reports free in your browser.",
    intro: "The Planning Portal limits each supporting document to 10 MB.",
    sources: src("Planning Portal FAQ: file size", "https://www.planningportal.co.uk/services/help/faq/applications/what-is-the-file-size-limit-on-supporting-documents/"),
    specs: [pdf("Each document", "Up to 10 MB", 10000)],
    links: [{ href: "/split-pdf", label: "Split a long report into parts" }],
    notes: ["Check that drawings stay readable and to scale after compressing."],
  }),
  upload("Europe", {
    slug: "uni-assist-file-size",
    name: "uni-assist file size limit (Germany)",
    title: "uni-assist Upload Limit: 10 MB, PDF Only | PDFly",
    description: "Applying to German universities through uni-assist: each file up to 10 MB, PDF only. Compress and merge free.",
    intro: "uni-assist takes PDF files of up to 10 MB each in My assist.",
    sources: src("uni-assist: apply online FAQ", "https://www.uni-assist.de/en/faqs/apply-online/"),
    specs: [pdf("Each file", "PDF, up to 10 MB", 10000)],
    links: [{ href: "/images-to-pdf", label: "Turn photos of certificates into PDF" }],
    notes: ["Only PDF is accepted."],
  }),
  upload("India", {
    slug: "india-evisa-passport-pdf-size",
    name: "India e-Visa passport PDF size",
    title: "India e-Visa Passport PDF Size: 10 KB to 300 KB | PDFly",
    description: "Indian e-Visa: passport page and business or medical papers as PDF, 10 KB to 300 KB. Compress free.",
    intro: "The Indian e-Visa site asks for the passport page as a PDF between 10 KB and 300 KB.",
    sources: src("indianvisaonline.gov.in: e-Visa", "https://indianvisaonline.gov.in/evisa/"),
    specs: [pdf("Passport page", "PDF, 10 KB to 300 KB", 295)],
    links: [{ href: "/images-to-pdf", label: "Turn a passport photo into PDF" }],
    notes: ["Business and medical visa papers follow the same limit."],
  }),
  upload("India", {
    slug: "kerala-edistrict-file-size",
    name: "Kerala e-District PDF size",
    title: "Kerala e-District Upload Size: 100 KB per Page | PDFly",
    description: "Kerala e-District certificate applications: 100 KB per page, up to 10 pages per file. Compress free.",
    intro: "Kerala e-District sets the limit per page: 100 KB a page, up to 10 pages in a file.",
    sources: src("edistrict.kerala.gov.in: FAQ", "https://edistrict.kerala.gov.in/generalService.htm?event=faq"),
    specs: [pdf("One-page document", "PDF, up to 100 KB", 98)],
    links: [{ href: "/split-pdf", label: "Split a file longer than 10 pages" }],
    notes: ["The limit applies to every page, so a longer file must keep each single page under 100 KB."],
  }),
];
