// node api/_lib/loveLinks.test.ts
import assert from "node:assert/strict";
import { checkNewLink, isLinkId, newLinkId, MAX_SEALED } from "./loveLinks.ts";

const data = "a".repeat(60);
assert.deepEqual(checkNewLink({ data, days: 7 }), { data, days: 7 });
for (const bad of [null, {}, { data, days: 0 }, { data, days: "7" }, { data: "short", days: 1 }, { data: "a".repeat(MAX_SEALED + 1), days: 1 }, { data: data + "<", days: 1 }]) assert.equal(checkNewLink(bad), null);
assert.ok(isLinkId(newLinkId()));
for (const bad of ["", "abc", "../../etc", "abcdefg/", 12345678]) assert.equal(isLinkId(bad), false);
console.log("love links ok");
