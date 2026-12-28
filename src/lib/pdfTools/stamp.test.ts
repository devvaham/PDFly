import assert from "node:assert/strict";
import { PDFDocument, degrees } from "pdf-lib";
import { addPageNumbers, addWatermark, organizePages, label, view } from "./stamp.ts";
import { couponBook, cardSheet, COUPON_SETS } from "../printables.ts";

const src = await PDFDocument.create();
for (const turn of [0, 90, 180, 270]) src.addPage([300, 400]).setRotation(degrees(turn));
const bytes = await src.save();
const load = (b: Uint8Array) => PDFDocument.load(b);

// The bottom-left corner the reader sees, per rotation.
const corners = [[0, 0], [300, 0], [300, 400], [0, 400]];
(await load(bytes)).getPages().forEach((p, i) => assert.deepEqual(view(p).at(0, 0), { x: corners[i][0], y: corners[i][1] }));
assert.equal(view((await load(bytes)).getPage(1)).width, 400);

assert.equal(label("page-n-of", 2, 9), "Page 2 of 9");
const numbered = await addPageNumbers(bytes, { format: "n-of", corner: "bottom-center", start: 1, skipFirst: true, size: 12 });
assert.equal((await load(numbered)).getPageCount(), 4);
assert.equal((await load(await addWatermark(bytes, { text: "COPY", opacity: 0.3, diagonal: true, color: "red" }))).getPageCount(), 4);
await assert.rejects(addWatermark(bytes, { text: " ", opacity: 0.3, diagonal: true, color: "red" }), /Type the watermark/);

const out = await load(await organizePages(bytes, [{ page: 4, turn: 90 }, { page: 1, turn: 0 }]));
assert.equal(out.getPageCount(), 2);
assert.equal(out.getPage(0).getRotation().angle, 0); // 270 + 90
await assert.rejects(organizePages(bytes, []), /at least one/);

const book = await couponBook({ coupons: COUPON_SETS["Valentine week"], to: "A", from: "B", theme: "Rose", paper: "A4" });
assert.equal((await load(book)).getPageCount(), 3);

const jpg = Uint8Array.from(atob("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="), (c) => c.charCodeAt(0));
assert.equal((await load(await cardSheet({ front: jpg, back: jpg, paper: "A4", copies: 2 }))).getPageCount(), 1);
console.log("stamp/printables ok");
