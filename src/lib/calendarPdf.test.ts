import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { dayOfYear, julianCode, monthGrid, weekday, HOLIDAYS, COUNTRY_PAGES, longWeekends } from "./calendarData.ts";
import { PDFLY_MARK } from "./pdflyMark.ts";
import { THEMES, goalPoster, greetingCard, julianPage, monthlyCalendar, yearPage, type CalendarOptions } from "./calendarPdf.ts";

assert.equal(weekday(1, 1), 5, "1 Jan 2027 is a Friday");
assert.equal(dayOfYear(12, 31), 365);
assert.equal(julianCode(2, 1), "27032");
assert.equal(monthGrid(2, true).length, 4, "Feb 2027 starts on Monday and fits four weeks");
assert.equal(monthGrid(1, false)[0][5], 1);
assert.equal(weekday(3, 26), 5, "Good Friday");
assert.equal(HOLIDAYS.US.find(([, , n]) => n === "Thanksgiving")![1], 25);
assert.equal(weekday(11, 25), 4);

const o: CalendarOptions = { paper: "A4", theme: "Teal", country: "IN", mondayFirst: false, dates: [{ month: 2, day: 14, label: "Anniversary" }] };
const pages = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPageCount();
assert.equal(await pages(await monthlyCalendar(o)), 12);
assert.equal(await pages(await yearPage(o)), 1);
assert.equal(await pages(await julianPage(o)), 1);
assert.equal(await pages(await greetingCard(o)), 1);
await assert.rejects(yearPage({ ...o, name: "शर्मा" }), /English letters/);
assert.deepEqual(longWeekends("UK")[1], { start: 85, from: "26 Mar", to: "29 Mar", days: 4, names: ["Good Friday", "Easter Monday"] });
assert.equal(longWeekends("US")[0].from, "1 Jan");
for (const c of COUNTRY_PAGES) {
  assert.ok(c.theme in THEMES && longWeekends(c.code).length > 0, c.code);
  assert.equal(await pages(await monthlyCalendar({ ...o, country: c.code, theme: c.theme, paper: c.paper })), 12);
}
const dot = Uint8Array.from(Buffer.from(PDFLY_MARK.split(",")[1], "base64"));
for (const place of ["banner", "corner"] as const) {
  for (const c of [{ theme: "Teal", country: "none", paper: "A4" }, ...COUNTRY_PAGES.map((p) => ({ theme: p.theme, country: p.code, paper: p.paper }))] as const) {
    const opts: CalendarOptions = { ...o, ...c, goal: { png: dot, place } };
    assert.equal(await pages(await yearPage(opts)), 1);
    assert.equal(await pages(await monthlyCalendar(opts)), 12);
  }
}
assert.equal(await pages(await goalPoster(o, dot)), 1);
console.log("calendar ok");
