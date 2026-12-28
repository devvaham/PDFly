import assert from "node:assert/strict";
import { installFailureReporting } from "./reportFailure.ts";

const listeners: Record<string, (e: unknown) => void> = {};
const store = new Map<string, string>();
const sent: { severity: string }[] = [];
let reloads = 0;

Object.assign(globalThis, {
  window: {
    location: { pathname: "/docs", reload: () => reloads++ },
    addEventListener: (type: string, fn: (e: unknown) => void) => (listeners[type] = fn),
  },
  sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
  fetch: async (_url: string, init: { body: string }) => sent.push(JSON.parse(init.body)),
});

const fail = (message: string) => listeners.error({ message });

installFailureReporting();
fail("Failed to fetch dynamically imported module: Docs.js");
// What the next page load does: the guard must still hold.
installFailureReporting();
fail("Failed to fetch dynamically imported module: Docs.js");
assert.equal(reloads, 1, "a chunk that stays missing must not reload again");

fail("Failed to execute 'removeChild' on 'Node': not a child");
fail("TypeError: x is not a function");
assert.deepEqual(sent.map((r) => r.severity), ["info", "info", "warning", "critical"]);
console.log("[failures] reload guard and severity checks passed");
