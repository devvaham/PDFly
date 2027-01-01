/**
 * 2027 calendar facts and date math. No imports: `scripts/postbuild.mjs` reads
 * this under Node to put the same facts into the prerendered pages.
 */

export const YEAR = 2027;

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type Country = "none" | "IN" | "US" | "UK" | "CA" | "AU";

/** [month 1-12, day, name]. Checked 29 Dec 2026 against the sources below. */
export const HOLIDAYS: Record<Exclude<Country, "none">, [number, number, string][]> = {
  IN: [
    [1, 26, "Republic Day"], [3, 10, "Id-ul-Fitr"], [3, 23, "Holi"], [3, 26, "Good Friday"],
    [4, 15, "Ram Navami"], [4, 19, "Mahavir Jayanti"], [5, 17, "Id-ul-Zuha"], [5, 20, "Buddha Purnima"],
    [6, 16, "Muharram"], [8, 15, "Independence Day"], [8, 15, "Milad-un-Nabi"], [8, 25, "Janmashtami"],
    [10, 2, "Gandhi Jayanti"], [10, 9, "Dussehra"], [10, 29, "Diwali"], [11, 14, "Guru Nanak Jayanti"],
    [12, 25, "Christmas"],
  ],
  US: [
    [1, 1, "New Year's Day"], [1, 18, "MLK Jr. Day"], [2, 15, "Washington's Birthday"],
    [5, 31, "Memorial Day"], [6, 19, "Juneteenth"], [7, 4, "Independence Day"], [9, 6, "Labor Day"],
    [10, 11, "Columbus Day"], [11, 11, "Veterans Day"], [11, 25, "Thanksgiving"], [12, 25, "Christmas"],
  ],
  UK: [
    [1, 1, "New Year's Day"], [3, 26, "Good Friday"], [3, 29, "Easter Monday"], [5, 3, "Early May holiday"],
    [5, 31, "Spring bank holiday"], [8, 30, "Summer bank holiday"], [12, 27, "Christmas (substitute)"],
    [12, 28, "Boxing Day (substitute)"],
  ],
  CA: [
    [1, 1, "New Year's Day"], [3, 26, "Good Friday"], [5, 24, "Victoria Day"], [7, 1, "Canada Day"],
    [9, 6, "Labour Day"], [9, 30, "Truth and Reconciliation"], [10, 11, "Thanksgiving"],
    [11, 11, "Remembrance Day"], [12, 27, "Christmas (observed)"], [12, 28, "Boxing Day (observed)"],
  ],
  AU: [
    [1, 1, "New Year's Day"], [1, 26, "Australia Day"], [3, 26, "Good Friday"], [3, 29, "Easter Monday"],
    [4, 25, "Anzac Day"], [6, 14, "King's Birthday (most states)"], [12, 25, "Christmas Day"],
    [12, 26, "Boxing Day"], [12, 27, "Christmas holiday"], [12, 28, "Boxing Day holiday"],
  ],
};

export const COUNTRY_LABEL: Record<Country, string> = {
  none: "No holidays",
  IN: "India (central gazetted)",
  US: "USA (federal)",
  UK: "England & Wales (bank)",
  CA: "Canada (federal)",
  AU: "Australia (national)",
};

export const HOLIDAY_SOURCE: Record<Exclude<Country, "none">, string> = {
  IN: "DoPT order F. No. 12/2/2023-JCA, 16 July 2026. Dates for Id, Muharram and Milad can move with the moon.",
  US: "US federal holidays, on their calendar date (not the observed weekday).",
  UK: "gov.uk/bank-holidays.",
  CA: "Canada Labour Code general holidays. Provinces differ.",
  AU: "fairwork.gov.au, 2027 public holidays. States add their own days and differ on a few of these.",
};

export const daysIn = (month: number) => new Date(Date.UTC(YEAR, month, 0)).getUTCDate();

/** 0 = Sunday. */
export const weekday = (month: number, day: number) => new Date(Date.UTC(YEAR, month - 1, day)).getUTCDay();

export const dayOfYear = (month: number, day: number) =>
  (Date.UTC(YEAR, month - 1, day) - Date.UTC(YEAR, 0, 1)) / 86_400_000 + 1;

/** "27032" for 1 February 2027: the YYDDD form used on labels and in logistics. */
export const julianCode = (month: number, day: number) =>
  `${String(YEAR).slice(2)}${String(dayOfYear(month, day)).padStart(3, "0")}`;

/** Weeks of a month as rows of 7, with 0 for blank cells. */
export function monthGrid(month: number, mondayFirst: boolean): number[][] {
  const lead = (weekday(month, 1) - (mondayFirst ? 1 : 0) + 7) % 7;
  const cells = [...Array<number>(lead).fill(0), ...Array.from({ length: daysIn(month) }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(0);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

export const weekdayNames = (mondayFirst: boolean) => {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return mondayFirst ? [...days.slice(1), days[0]] : days;
};

/** One page per country whose searches justify it (Bing, Sep-Dec 2026). */
export const COUNTRY_PAGES = [
  {
    code: "US", slug: "2027-calendar-usa", name: "USA", paper: "Letter", mondayFirst: false, theme: "Liberty",
    title: "2027 Calendar with US Holidays",
    tagline: "Federal holidays, Sunday-first weeks, US Letter paper. One page or 12 monthly pages.",
  },
  {
    code: "UK", slug: "2027-calendar-uk", name: "UK", paper: "A4", mondayFirst: true, theme: "Heritage",
    title: "2027 Calendar UK with Bank Holidays",
    tagline: "England and Wales bank holidays, Monday-first weeks, A4. One page or 12 monthly pages.",
  },
  {
    code: "CA", slug: "2027-calendar-canada", name: "Canada", paper: "Letter", mondayFirst: false, theme: "Maple",
    title: "2027 Calendar Canada with Holidays",
    tagline: "Federal statutory holidays on Letter paper, with a maple leaf design.",
  },
  {
    code: "AU", slug: "2027-calendar-australia", name: "Australia", paper: "A4", mondayFirst: true, theme: "Southern",
    title: "2027 Calendar Australia with Holidays",
    tagline: "National public holidays, Monday-first weeks, A4, under the Southern Cross.",
  },
  {
    code: "IN", slug: "2027-calendar-india", name: "India", paper: "A4", mondayFirst: false, theme: "Rangoli",
    title: "2027 Calendar India with Holidays",
    tagline: "Central government gazetted holidays on A4, with a rangoli design.",
  },
] as const;

export type CountryPage = (typeof COUNTRY_PAGES)[number];

export const GOAL_FAQS = [
  {
    q: "Can I put my own goal on the 2027 calendar?",
    a: "Yes. Type your goal or daily task, then pick an emoji or add your own picture. It prints large across the top or in the top right corner. Nothing is uploaded, because your browser makes the PDF.",
  },
  {
    q: "How big should the letters be to read them from bed?",
    a: "For about 3 metres, capital letters near 3 cm tall work well. Keep the goal to two or three words, or print the one-page goal poster, which also has a box to tick for every day of 2027.",
  },
];

const short = (ms: number) => `${new Date(ms).getUTCDate()} ${MONTHS[new Date(ms).getUTCMonth()].slice(0, 3)}`;

/** Runs of three or more days off made by weekends touching this country's holidays. */
export function longWeekends(country: Exclude<Country, "none">): { start: number; from: string; to: string; days: number; names: string[] }[] {
  const holidays = new Map<number, string[]>();
  for (const [m, d, name] of HOLIDAYS[country]) {
    const n = dayOfYear(m, d);
    holidays.set(n, [...(holidays.get(n) ?? []), name]);
  }
  const off = (n: number) => holidays.has(n) || [0, 6].includes(new Date(Date.UTC(YEAR, 0, n)).getUTCDay());
  const out = [];
  for (let start = 1; start <= 365; start++) {
    if (!off(start)) continue;
    let end = start;
    while (end < 365 && off(end + 1)) end++;
    const names: string[] = [];
    for (let n = start; n <= end; n++) names.push(...(holidays.get(n) ?? []));
    if (end - start >= 2 && names.length) {
      out.push({ start, from: short(Date.UTC(YEAR, 0, start)), to: short(Date.UTC(YEAR, 0, end)), days: end - start + 1, names });
    }
    start = end;
  }
  return out;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Thursday, 25 November 2027" */
const longDate = (month: number, day: number) => `${WEEKDAYS[weekday(month, day)]}, ${day} ${MONTHS[month - 1]} ${YEAR}`;

const KIND: Record<CountryPage["code"], string> = {
  US: "federal", UK: "bank", CA: "federal", AU: "national public", IN: "gazetted",
};

/** The holidays people search for by name. */
const ASKED: Record<CountryPage["code"], string[]> = {
  US: ["Thanksgiving", "Memorial Day", "Labor Day"],
  UK: ["Good Friday", "Easter Monday", "Summer bank holiday"],
  CA: ["Victoria Day", "Thanksgiving", "Truth and Reconciliation"],
  AU: ["Good Friday", "King's Birthday (most states)", "Anzac Day"],
  IN: ["Holi", "Diwali", "Dussehra"],
};

/** The short answer and the questions for a country page, shown on it and prerendered. */
export function countryAnswers(page: CountryPage) {
  const list = HOLIDAYS[page.code];
  const weekends = longWeekends(page.code);
  const where = page.code === "US" || page.code === "UK" ? `the ${page.name}` : page.name;
  const summary =
    `The 2027 calendar for ${where} has ${new Set(list.map(([m, d]) => `${m}-${d}`)).size} ` +
    `${KIND[page.code]} holiday dates and ${weekends.length} long weekends. ` +
    `2027 starts on a Friday and is not a leap year.`;
  const faqs = [
    ...ASKED[page.code].map((name) => {
      const [month, day] = list.find(([, , n]) => n === name)!;
      return { q: `When is ${name.replace(/ \(.*\)/, "")} 2027 in ${where}?`, a: `${longDate(month, day)}.` };
    }),
    {
      q: `How many long weekends are there in 2027 in ${where}?`,
      a: `${weekends.length}: ${weekends.map((w) => `${w.from} to ${w.to}`).join(", ")}.`,
    },
    {
      q: `Is this 2027 ${page.name} calendar free to print?`,
      a: `Yes, with no signup. The only mark is a small PDFly link at the bottom. It is set to ${page.paper === "A4" ? "A4" : "US Letter"} paper with weeks starting on ${page.mondayFirst ? "Monday" : "Sunday"}. Print at 100% scale.`,
    },
    { q: "Where do the holiday dates come from?", a: HOLIDAY_SOURCE[page.code] },
    ...GOAL_FAQS,
  ];
  return { summary, faqs };
}

/** Routes and words shared by the page component and the prerenderer. */
export const CALENDAR_PAGES = {
  print: {
    slug: "2027-calendar",
    title: "Printable 2027 Calendar PDF",
    tagline: "One page for the wall or 12 monthly pages, with holidays and your own dates marked.",
  },
  photo: {
    slug: "2027-photo-calendar",
    title: "2027 Photo Calendar Maker",
    tagline: "Your photos on every month, a New Year cover, and a printable PDF. The photos never leave your device.",
  },
  julian: {
    slug: "julian-calendar-2027",
    title: "Julian Calendar 2027",
    tagline: "Day-of-year number for every date in 2027, as a one-page printable PDF.",
  },
} as const;

export type CalendarMode = keyof typeof CALENDAR_PAGES;
