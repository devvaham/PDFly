import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { dayOfYear, julianCode, monthGrid, weekday, HOLIDAYS } from "./calendarData.ts";
import { greetingCard, julianPage, monthlyCalendar, yearPage, type CalendarOptions } from "./calendarPdf.ts";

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
console.log("calendar ok");
