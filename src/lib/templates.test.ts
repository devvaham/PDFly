// Every template must look different in the finished PDF, not only in name.
import { strict as assert } from "node:assert";
import { pdfTemplates } from "../types/pdf.ts";

const looks = pdfTemplates.map((t) => JSON.stringify([t.colors, t.font, t.header, t.titleSize, t.bodySize]));
assert.equal(pdfTemplates.length, 15);
assert.equal(new Set(looks).size, 15, "two templates render the same");
console.log("[templates] 15 distinct looks");
