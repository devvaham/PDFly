import assert from "node:assert/strict";
import { addMade } from "./madeFiles.ts";

let made = addMade({ at: 0, files: [] as { name: string }[] }, { name: "a.pdf" }, 10_000);
made = addMade(made, { name: "b.pdf" }, 10_500);
made = addMade(made, { name: "b.pdf" }, 10_600); // same download seen twice
assert.deepEqual(made.files.map((f) => f.name), ["a.pdf", "b.pdf"]);
assert.deepEqual(addMade(made, { name: "c.pdf" }, 60_000).files.map((f) => f.name), ["c.pdf"]);
console.log("madeFiles ok");
