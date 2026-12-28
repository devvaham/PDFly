import assert from "node:assert/strict";
import { openShortCode, makeShortCode, seal, unseal } from "./shortLink.ts";

const text = "रिया, a secret 💌".repeat(50);
const a = await seal(text);
assert.match(a.data, /^[A-Za-z0-9_-]+$/);
assert.equal(a.key.length, 22);
assert.ok(!a.data.includes(Buffer.from("a secret").toString("base64url")));
assert.equal(await unseal(a.data, a.key), text);
await assert.rejects(unseal(a.data, (await seal("x")).key));

// The round trip through a pretend server, and each way it can fail.
let kept = "";
globalThis.fetch = (async (url: string, init?: { body: string }) => {
  if (init) kept = JSON.parse(init.body).data;
  if (url.includes("id=old")) return new Response("{}", { status: 410 });
  if (url.includes("id=down")) throw new Error("no network");
  return new Response(JSON.stringify(init ? { id: "abcd2345" } : { data: kept }));
}) as typeof fetch;
const short = await makeShortCode("game", 7);
assert.match(short, /^abcd2345\.[A-Za-z0-9_-]{22}$/);
assert.deepEqual(await openShortCode(short), { code: "game" });
assert.equal(await openShortCode("old.key"), "gone");
assert.equal(await openShortCode("down.key"), "offline");
assert.equal(await openShortCode("nokey"), "broken");
assert.equal(await openShortCode(`abcd2345.${(await seal("x")).key}`), "broken");
console.log("short link ok");
