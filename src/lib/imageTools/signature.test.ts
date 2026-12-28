// A shaded photo of paper with one dark stroke must end up as just the stroke.
import { strict as assert } from "node:assert";
import { cutPaper, inkBox } from "./signature.ts";

const w = 200, h = 100;
const data = new Uint8ClampedArray(w * h * 4);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const stroke = y >= 48 && y < 52 && x >= 60 && x < 140;
    const value = stroke ? 40 : 235 - Math.round(x * 0.45); // paper darkens from 235 to 145
    data.set([value, value, value, 255], (y * w + x) * 4);
  }
}
cutPaper(data, w, h);
const alpha = (x: number, y: number) => data[(y * w + x) * 4 + 3];
assert.equal(alpha(0, 0), 0);
assert.equal(alpha(w - 1, h - 1), 0, "shadowed paper must not count as ink");
assert.equal(alpha(100, 50), 255);
assert.deepEqual(inkBox(data, w, h), { left: 60, top: 48, width: 80, height: 4 });
assert.equal(inkBox(new Uint8ClampedArray(16), 2, 2), null);
console.log("[signature] paper removed, ink box found");
