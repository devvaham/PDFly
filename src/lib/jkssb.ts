/**
 * JKSSB notices 13 to 17 of 2026: one source for the pages, the prerender and the age check.
 * Plain TS, no React: scripts/postbuild.mjs reads it too.
 *
 * Every number here was read in the linked notice. When a notice changes, edit here
 * and move CHECKED. scripts/jkssb-watch.mjs only says that something new appeared.
 */
export const CHECKED = "2026-12-29";

const pdf = (file: string) => `https://jkssb.nic.in/Pdf/${file}`;

export const NOTICES = [
  {
    advt: 13, post: "Junior Assistant", posts: 409, opens: "2027-01-05", closes: "2027-02-03",
    study: "Graduation and typing at 35 words a minute for most posts. Check your item in the notice.",
    bornFrom: { general: "1986-01-01", reserved: "1983-01-01", police: "", spo: "" },
    pdf: pdf("ADVT_13OF2026_24122026.pdf"),
  },
  {
    advt: 14, post: "Sub-Inspector (with Telecom)", posts: 274, opens: "2027-01-22", closes: "2027-02-20",
    study: "Any bachelor's degree. SI Telecom needs a 4 year B.E. or B.Tech in a listed branch.",
    bornFrom: { general: "1998-01-01", reserved: "1998-01-01", police: "1996-01-01", spo: "" },
    pdf: pdf("Advertisement_Notification_14OF2026_26122026.pdf"),
  },
  {
    advt: 17, post: "Constable (Telecom and Photographer)", posts: 187, opens: "2027-01-30", closes: "2027-02-28",
    study: "10+2 with Science. Photographer also needs a 6 month computer course and 2 years of photo or video work.",
    bornFrom: { general: "1998-01-01", reserved: "1998-01-01", police: "1996-01-01", spo: "1986-01-01" },
    pdf: pdf("Advertisement_17OF2026_28122026.pdf"),
  },
  {
    advt: 15, post: "Constable (Executive Police)", posts: 1346, opens: "2027-02-08", closes: "2027-03-09",
    study: "Matriculation (10th pass).",
    bornFrom: { general: "1998-01-01", reserved: "1998-01-01", police: "1996-01-01", spo: "1986-01-01" },
    pdf: pdf("Advertisement_15OF2026_28122026.pdf"),
  },
  {
    advt: 16, post: "Constable (Armed and SDRF)", posts: 1111, opens: "2027-02-15", closes: "2027-03-16",
    study: "Matriculation (10th pass).",
    bornFrom: { general: "1998-01-01", reserved: "1998-01-01", police: "1996-01-01", spo: "1986-01-01" },
    pdf: pdf("Advertisement_16OF2026_28122026.pdf"),
  },
];
export type Notice = (typeof NOTICES)[number];
export type Category = keyof Notice["bornFrom"];

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "general", label: "General (OM)" },
  { value: "reserved", label: "SC, ST, OBC, RBA, ALC/IB or EWS" },
  { value: "police", label: "J&K Police, in service" },
  { value: "spo", label: "SPO or Volunteer Home Guard" },
];

/** Notices whose date of birth window holds this birth date (yyyy-mm-dd). */
export const eligibleByAge = (dob: string, category: Category): Notice[] =>
  NOTICES.filter((n) => dob >= (n.bornFrom[category] || n.bornFrom.general) && dob <= "2008-01-01");

export const day = (iso: string): string =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function status(n: Pick<Notice, "opens" | "closes">, now = Date.now()): string {
  const days = (ms: number) => Math.ceil(ms / 86_400_000);
  const opens = Date.parse(`${n.opens}T00:00:00+05:30`);
  const closes = Date.parse(`${n.closes}T23:59:59+05:30`);
  if (now < opens) return days(opens - now) === 1 ? "Opens tomorrow" : `Opens in ${days(opens - now)} days`;
  if (now > closes) return "Closed";
  const left = days(closes - now);
  return left <= 1 ? "Last day today" : `Open, ${left} days left`;
}

const PHYSICAL = [
  {
    q: "What height and chest do SI and Constable candidates need?",
    a: "Men: at least 5 feet 6 inches, chest 32 inches and 33.5 inches expanded. Women: at least 5 feet 2 inches. Gorkha and Bot Tribe candidates get 2 inches off the height.",
  },
  {
    q: "What is the JK Police physical endurance test?",
    a: "Men run 1600 m in 6.5 minutes and do 20 push-ups. Women run 1000 m in 6.5 minutes and put a 4 kg shot 14.5 feet, with three attempts. Ex-servicemen have easier limits by age.",
  },
];

const FORM = [
  {
    q: "What photo and signature does the JKSSB form take?",
    a: "The photo is taken live inside the form. The signature is a file of 10 KB to 20 KB. Certificates are self attested PDFs of up to 200 KB.",
  },
  {
    q: "Which mistakes get a JKSSB form rejected?",
    a: "A blurred photo or signature, a wrong or unpaid fee, a name or date of birth that does not match your 10th certificate, and a qualification other than the one asked for.",
  },
  {
    q: "Can I correct the form after I submit it?",
    a: "No. The notices say corrections are not accepted, so read every field before you submit.",
  },
  {
    q: "Can I apply twice for the same post?",
    a: "Send one form per item number. If there are several, JKSSB uses the latest. Sitting the exam twice for one item cancels your candidature and can get you debarred.",
  },
  {
    q: "What happens without a valid reservation certificate?",
    a: "It must be in the prescribed format and valid on your last date. If not, your claim is not accepted and you may be counted in Open Merit.",
  },
];

const FEE = {
  q: "What is the application fee?",
  a: "Rs 700. It is Rs 600 for SC, ST-1, ST-2 and EWS (also PwBD for Junior Assistant). You pay online and it is not refunded.",
};

const EXAM_MONTH = {
  q: "When will the written exam be?",
  a: "The notices give no exam date. JKSSB's 2027 calendar, dated 24 December 2026, lists August or September 2027 for a coming SI and Constable notice and November or December 2027 for Junior Assistant. It came out before these notices, so treat it as tentative.",
};

export const VIDEO = {
  id: "HUuVZ7RcNx0",
  channel: "Edusphere",
  notice: 15,
  parts: [
    { at: 120, label: "Form dates" },
    { at: 210, label: "Posts by category" },
    { at: 300, label: "Age limit" },
    { at: 390, label: "Height and chest" },
    { at: 480, label: "Ex-servicemen physical test" },
    { at: 570, label: "Documents to keep ready" },
    { at: 660, label: "How to apply" },
  ],
};

export interface JkssbPage {
  slug: string;
  h1: string;
  title: string;
  description: string;
  intro: string;
  advts: number[];
  faqs: { q: string; a: string }[];
}

const born = "Age is counted on 1 January 2026.";

export const JKSSB_PAGES: JkssbPage[] = [
  {
    slug: "jkssb-2027",
    h1: "JKSSB 2027: police and Junior Assistant form dates",
    title: "JKSSB 2027 Form Dates: SI, Constable, Junior Assistant | PDFly",
    description:
      "Last dates, posts, age check and form mistakes for JKSSB notices 13 to 17 of 2026: 3,327 posts. Each with its official PDF.",
    intro:
      "Five JKSSB notices for 3,327 posts take forms between 5 January and 16 March 2027. All dates, age limits and rules here come from the notices, linked below.",
    advts: [13, 14, 17, 15, 16],
    faqs: [
      { q: "Do I need a J&K domicile certificate?", a: "Yes. It must be valid on or before the last date of the notice you apply under." },
      FEE, EXAM_MONTH, ...FORM, ...PHYSICAL,
    ],
  },
  {
    slug: "jk-police-constable-2027",
    h1: "JK Police Constable 2027: 2,644 posts",
    title: "JK Police Constable 2027: Last Date, Age, Height | PDFly",
    description:
      "JKSSB Constable notices 15, 16 and 17 of 2026: form dates, 10th or 12th pass rule, age limit, height, running test and a free age check.",
    intro:
      "Three Constable notices: Executive Police (1,346 posts), Armed and SDRF (1,111) and Telecom and Photographer (187). Each has its own form dates.",
    advts: [17, 15, 16],
    faqs: [
      { q: "What is the age limit for JK Police Constable?", a: `18 to 28 years. ${born} Born from 1 January 1998 to 1 January 2008. In service police may be born from 1996, and SPOs and Volunteer Home Guards from 1986. Ex-Agniveers get 3 more years.` },
      { q: "Is 10th pass enough?", a: "Yes for Executive, Armed and SDRF. Telecom and Photographer need 10+2 with Science." },
      ...PHYSICAL, FEE,
      { q: "How are Constables selected?", a: "A written test in English with multiple choice questions and a quarter mark off for a wrong answer, then the physical standard test, the endurance test, document check and medical." },
      EXAM_MONTH, ...FORM,
    ],
  },
  {
    slug: "jkssb-si-2027",
    h1: "JKSSB Sub-Inspector 2027: 274 posts",
    title: "JKSSB SI 2027: Last Date 20 Feb, Age, Physical Test | PDFly",
    description:
      "JKSSB notice 14 of 2026: 274 Sub-Inspector posts, forms 22 January to 20 February 2027. Degree, age, height, running test and a free age check.",
    intro: "244 Sub-Inspector and 30 Sub-Inspector (Telecom) posts. Forms open 22 January and close 20 February 2027.",
    advts: [14],
    faqs: [
      { q: "What is the age limit for JKSSB SI?", a: `18 to 28 years. ${born} Born from 1 January 1998 to 1 January 2008. In service police may be born from 1996.` },
      { q: "Who can apply?", a: "A bachelor's degree for Sub-Inspector. Telecom needs a 4 year B.E. or B.Tech in a listed branch. The notice says PwBD candidates are not eligible." },
      ...PHYSICAL, FEE, EXAM_MONTH, ...FORM,
    ],
  },
  {
    slug: "jkssb-junior-assistant-2027",
    h1: "JKSSB Junior Assistant 2027: 409 posts",
    title: "JKSSB Junior Assistant 2027: Last Date 3 Feb, Typing | PDFly",
    description:
      "JKSSB notice 13 of 2026: 409 posts, forms 5 January to 3 February 2027. Graduation and typing rule, age limit, fee and a free age check.",
    intro: "409 posts, mostly Junior Assistant. Forms open 5 January and close 3 February 2027.",
    advts: [13],
    faqs: [
      { q: "Who can apply for Junior Assistant?", a: "Most posts need graduation and typing at 35 words a minute with 90% accuracy. Some ask for computer typing, so read your item in the notice." },
      { q: "What is the age limit?", a: `Up to 40 for General, 43 for reserved categories and 42 for PwBD. ${born}` },
      { q: "What is the exam pattern?", a: "A written OMR exam of 80 marks in English, with a quarter mark off for a wrong answer, then a typing test of 20 marks." },
      FEE, EXAM_MONTH, ...FORM,
    ],
  },
];

export const jkssbPath = (p: JkssbPage) => `/exam/${p.slug}`;
export const noticesFor = (p: JkssbPage) => p.advts.map((a) => NOTICES.find((n) => n.advt === a)!);

/** [heading, lines] pairs for the no-JavaScript copy of each page. */
export function jkssbFacts(path: string): [string, string[]][] {
  const page = JKSSB_PAGES.find((p) => jkssbPath(p) === path);
  if (!page) return [];
  return [
    [page.intro, noticesFor(page).map((n) => `${n.post}, notice ${n.advt} of 2026: ${n.posts} posts, forms ${day(n.opens)} to ${day(n.closes)}. ${n.study}`)],
    ["Frequently asked", page.faqs.map((f) => `${f.q} ${f.a}`)],
    [`Official notices, checked ${day(CHECKED)}`, noticesFor(page).map((n) => n.pdf)],
  ];
}
