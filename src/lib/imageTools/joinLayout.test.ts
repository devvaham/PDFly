// Photo, name strip and signature must stay on the picture and off each other.
import { strict as assert } from "node:assert";
import { joinLayout, coverCrop, contain, type Box } from "./joinLayout.ts";

const inside = (b: Box, w: number, h: number) => b.x >= 0 && b.y >= 0 && b.w > 0 && b.h >= 0 && b.x + b.w <= w && b.y + b.h <= h;
const apart = (a: Box, b: Box) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

for (const layout of ["below", "beside"] as const) {
  for (const [w, h] of [[100, 100], [300, 400], [500, 300], [2000, 2000]]) {
    for (const lines of [0, 1, 2]) {
      for (const share of [0.15, 0.3, 0.45]) {
        const { photo, text, sig } = joinLayout(w, h, layout, share, lines);
        const where = `${layout} ${w}x${h} lines=${lines} share=${share}`;
        for (const box of [photo, text, sig]) assert.ok(inside(box, w, h), where);
        assert.ok(photo.h > 0 && sig.h > 0, where);
        assert.ok(apart(photo, sig), where);
        if (lines) assert.ok(apart(text, sig) && apart(text, photo), where);
      }
    }
  }
}
assert.deepEqual(coverCrop(200, 400, { x: 0, y: 0, w: 100, h: 100 }, 0), { x: 0, y: 0, w: 200, h: 200 });
assert.deepEqual(coverCrop(400, 200, { x: 0, y: 0, w: 100, h: 100 }, 0.5), { x: 100, y: 0, w: 200, h: 200 });
assert.deepEqual(contain(200, 100, { x: 10, y: 10, w: 100, h: 100 }), { x: 10, y: 35, w: 100, h: 50 });
console.log("[join-layout] boxes stay on the picture and apart");
