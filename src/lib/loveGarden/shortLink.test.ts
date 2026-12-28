import assert from "node:assert/strict";
import { openShortCode, makeShortCode, newCode, seal, unseal } from "./shortLink.ts";

const text = "रिया, a secret 💌".repeat(50);
const a = await seal(text);
assert.match(a.data, /^[A-Za-z0-9_-]+$/);
assert.equal(a.key.length, 22);
assert.ok(!a.data.includes(Buffer.from("a secret").toString("base64url")));
assert.equal(await unseal(a.data, a.key), text);
await assert.rejects(unseal(a.data, (await seal("x")).key));

// The round trip through a pretend server, and each way it can fail.
const stored = new Map<string, string>();
let sent = "";
globalThis.fetch = (async (url: string, init?: { body: string }) => {
  if (init) {
    sent = init.body;
    const { id, data } = JSON.parse(init.body);
    stored.set(id, data);
    return new Response(JSON.stringify({ id }));
  }
  const id = new URL(url, "http://x").searchParams.get("id")!;
  if (id === "old") return new Response("{}", { status: 410 });
  if (id === "down") throw new Error("no network");
  return stored.has(id) ? new Response(JSON.stringify({ data: stored.get(id) })) : new Response("{}", { status: 404 });
}) as typeof fetch;
const short = await makeShortCode("game", 7);
assert.match(short, /^[0-9A-Za-z]{8}$/);
assert.ok(!sent.includes(short)); // the code itself never leaves the browser
assert.deepEqual(await openShortCode(short), { code: "game" });
assert.equal(await openShortCode(newCode()), "gone");
assert.equal(await openShortCode("short"), "broken");
// Links from the first hours.
const early = await seal("early game");
stored.set("abcd2345", early.data);
assert.deepEqual(await openShortCode(`abcd2345.${early.key}`), { code: "early game" });
assert.equal(await openShortCode("old.key"), "gone");
assert.equal(await openShortCode("down.key"), "offline");
assert.equal(await openShortCode(`abcd2345.${(await seal("x")).key}`), "broken");
console.log("short link ok");
