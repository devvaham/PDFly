/**
 * Upload rules for recruitment forms, one entry per page. Plain TS with no
 * imports: scripts/postbuild.mjs reads it too.
 *
 * Add an entry ONLY with a number you read in an official document, and link
 * that document. A wrong spec gets somebody's application rejected.
 */

export interface UploadSpec {
  item: string;
  /** The rule as the source states it, for display. */
  rule: string;
  /** Set for images, which get an on-page resizer. */
  image?: { maxKB: number; minKB?: number; width?: number; height?: number; pad?: boolean };
}

export interface ExamPage {
  slug: string;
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

export const EXAM_PAGES: ExamPage[] = [
  {
    slug: "jkssb-photo-signature-size",
    name: "JKSSB 2027: signature and certificate size",
    title: "JKSSB 2027 Signature Size (10-20 KB) for SI and Junior Assistant | PDFly",
    description:
      "JKSSB Advt 13 and 14 of 2026: signature 10-20 KB, certificates PDF up to 200 KB, photo is captured live. Free resizer that runs in your browser.",
    lang: "en",
    intro:
      "Advertisement 14 of 2026 (274 Sub-Inspector posts) takes applications from 22 January to 20 February 2027. Advertisement 13 of 2026 (409 posts, mostly Junior Assistant) takes them from 5 January to 3 February 2027. Both give the same upload limits.",
    closes: "2027-02-20",
    checked: "2026-12-28",
    sources: [
      { label: "JKSSB Advertisement 14 of 2026 (PDF)", url: "https://jkssb.nic.in/Pdf/Advertisement_Notification_14OF2026_26122026.pdf" },
      { label: "JKSSB Advertisement 13 of 2026 (PDF)", url: "https://jkssb.nic.in/Pdf/ADVT_13OF2026_24122026.pdf" },
    ],
    specs: [
      { item: "Signature", rule: "10 KB to 20 KB", image: { minKB: 10, maxKB: 20 } },
      { item: "Category certificate", rule: "PDF, up to 200 KB" },
      { item: "Qualification and experience certificates", rule: "PDF, up to 200 KB, self attested" },
      { item: "Photograph", rule: "Captured live in the form, no file to upload" },
    ],
    notes: [
      "The notices say blurred or unreadable photographs and signatures are rejected.",
      "JKSSB says detailed online application instructions will be published separately on jkssb.nic.in. Check them before you submit.",
    ],
  },
  {
    slug: "bpsc-signature-size",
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
];
