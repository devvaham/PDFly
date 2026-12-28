import assert from "node:assert/strict";
import { decodeGift, encodeGift, MAX_COUPONS, type Gift } from "./gift.ts";

const gift: Gift = { to: "रिया", from: "Dev ❤", theme: "Midnight", title: "Sirf tumhare liye 🌷", coupons: [{ text: "Movie night", petal: 3 }] };
const code = encodeGift(gift);
assert.match(code, /^[A-Za-z0-9_-]+$/);
assert.deepEqual(decodeGift(code), gift);

const raw = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
assert.equal(decodeGift("not a gift"), null);
assert.equal(decodeGift(raw([2, "a", "b", "Rose", [["x", 0]]])), null);
assert.equal(decodeGift(raw([1, "a", "b", "Rose", [["  ", 0], 5]])), null);
const odd = decodeGift(raw([1, "a".repeat(99), "", "Neon", Array(99).fill(["y".repeat(100), 77])]))!;
assert.equal(odd.to.length, 30);
assert.equal(odd.theme, "Rose");
assert.equal(odd.title, "");
assert.equal(decodeGift(raw([1, "", "", "Rose", [["x", 1]]]))!.coupons[0].petal, 1);
assert.equal(odd.coupons.length, MAX_COUPONS);
assert.deepEqual(odd.coupons[0], { text: "y".repeat(90), petal: 0 });
console.log("love gift ok");
