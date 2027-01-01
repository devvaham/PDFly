import assert from "node:assert/strict";
import { fitLines, goalBox, inkOn, metresFor } from "./goalArt.ts";

const wide = (l: string) => l.length * 60; // 60 units a letter at size 100
assert.deepEqual(fitLines("READ 20 PAGES", wide, 1000, 600).lines, ["READ 20", "PAGES"]);
assert.deepEqual(fitLines("GYM", wide, 1000, 600).lines, ["GYM"]);
assert.deepEqual(fitLines("A\nLONG SECOND LINE", wide, 1000, 600).lines, ["A", "LONG SECOND LINE"], "typed break is kept");
assert.deepEqual(fitLines("ONE TWO SIX", wide, 500, 900, 3).lines, ["ONE", "TWO", "SIX"]);
assert.ok(fitLines("WAKE AT 6", wide, 1000, 600).px > fitLines("WAKE AT SIX EVERY SINGLE DAY", wide, 1000, 600).px);
assert.deepEqual(fitLines("NO PHONE IN BED", wide, 1000, 300).lines, ["NO PHONE", "IN BED"], "equal size: even lines win");
assert.equal(inkOn("#FFD400"), "#111111");
assert.equal(inkOn("#14213D"), "#FFFFFF");
assert.ok(metresFor(28) >= 3);
assert.ok(goalBox("A4", "poster").h > goalBox("A4", "banner").h && goalBox("A4", "banner").h > goalBox("A4", "corner").h);
console.log("goal art ok");
