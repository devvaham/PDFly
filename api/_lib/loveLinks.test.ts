// node api/_lib/loveLinks.test.ts
import assert from "node:assert/strict";
import { checkNewLink, isLinkId, MAX_SEALED } from "./loveLinks.ts";

const data = "a".repeat(60), id = "A_-9".repeat(5) + "bc";
assert.deepEqual(checkNewLink({ id, data, days: 7 }), { id, data, days: 7 });
for (const bad of [null, {}, { data, days: 7 }, { id: "abcd2345", data, days: 7 }, { id, data, days: 0 }, { id, data, days: 365 }, { id, data, days: "7" }, { id, data: "short", days: 1 }, { id, data: "a".repeat(MAX_SEALED + 1), days: 1 }, { id, data: data + "<", days: 1 }]) assert.equal(checkNewLink(bad), null);
for (const good of [id, "abcd2345"]) assert.ok(isLinkId(good));
for (const bad of ["", "abc", "../../etc", "abcdefg/", 12345678, id + "x"]) assert.equal(isLinkId(bad), false);
console.log("love links ok");
