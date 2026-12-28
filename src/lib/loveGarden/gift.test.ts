import assert from "node:assert/strict";
import { decodeGift, encodeGift, MAX_NOTES, type Gift } from "./gift.ts";
import { deck, heartGoal, levelOf, revealOnMatch, split, unlockedBy } from "./game.ts";

const gift: Gift = { to: "रिया", from: "Dev ❤", theme: "Midnight", letter: "बस तुम 🌷", until: 1900000000000, notes: [{ text: "You make chai taste better", petal: 3, kind: 2 }] };
const code = encodeGift(gift);
assert.match(code, /^[A-Za-z0-9_-]+$/);
assert.deepEqual(decodeGift(code), gift);

const raw = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
assert.equal(decodeGift("not a gift"), null);
assert.deepEqual(decodeGift(raw([1, "a", "b", "Mint", [["One hug", 2]], "title"]))!.notes, [{ text: "One hug", petal: 2, kind: 0 }]);
assert.equal(decodeGift(raw([3, "a", "b", "Rose", "", 0, [["x", 0]]])), null);
assert.equal(decodeGift(raw([2, "a", "b", "Rose", "", 0, [["  ", 0], 5]])), null);
const odd = decodeGift(raw([2, "a".repeat(99), "", "Neon", 7, -1, Array(99).fill(["y".repeat(200), 77, 9])]))!;
assert.equal(odd.to.length, 30);
assert.deepEqual([odd.theme, odd.letter, odd.until], ["Rose", "", 0]);
assert.equal(odd.notes.length, MAX_NOTES);
assert.deepEqual(odd.notes[0], { text: "y".repeat(160), petal: 0, kind: 0 });

// Every note lands in exactly one level, whatever the count.
for (let n = 0; n <= MAX_NOTES; n++) {
  const [a, b, c] = split(n);
  assert.equal(a + b + c, n);
  assert.deepEqual([0, 1, 2].map((l) => Array.from({ length: n }, (_, i) => levelOf(i, n)).filter((x) => x === l).length), [a, b, c]);
  assert.equal(unlockedBy(0, b), 0);
  assert.equal(unlockedBy(heartGoal(b), b), b);
  const cards = deck(c);
  const pairs = cards.length / 2;
  assert.ok(pairs >= 3 && pairs <= 6);
  for (let p = 0; p < pairs; p++) assert.equal(cards.filter((x) => x === p).length, 2);
  assert.deepEqual(Array.from({ length: pairs }, (_, m) => revealOnMatch(m, pairs, c)).flat(), Array.from({ length: c }, (_, i) => i));
}
console.log("love game ok");
