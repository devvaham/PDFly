/**
 * 2027 calendar facts and date math. No imports: `scripts/postbuild.mjs` reads
 * this under Node to put the same facts into the prerendered pages.
 */

export const YEAR = 2027;

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type Country = "none" | "IN" | "US" | "UK";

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
};

export const COUNTRY_LABEL: Record<Country, string> = {
  none: "No holidays",
  IN: "India (central gazetted)",
  US: "USA (federal)",
  UK: "England & Wales (bank)",
};

export const HOLIDAY_SOURCE: Record<Exclude<Country, "none">, string> = {
  IN: "DoPT order F. No. 12/2/2023-JCA, 16 July 2026. Dates for Id, Muharram and Milad can move with the moon.",
  US: "US federal holidays, on their calendar date (not the observed weekday).",
  UK: "gov.uk/bank-holidays.",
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
