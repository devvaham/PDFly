// What a developer's request gets back, using the real compiled handlers with
// fake auth and database (no network, no key). Run: node scripts/api-handlers-test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PDFDocument } from "pdf-lib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, ".routes");
rmSync(out, { recursive: true, force: true });
execFileSync(process.execPath, [join(root, "node_modules/typescript/bin/tsc"), "-p", "tsconfig.smoke.json", "--outDir", ".routes"], { cwd: root, stdio: "inherit" });
writeFileSync(join(out, "api/_lib/requireUser.js"), `export async function requireUser(){return {uid:"test",authType:"apiKey",rateLimitPerMin:1000,isAdmin:false,scopes:[]}}`);
writeFileSync(join(out, "api/_lib/firebase.js"), `const n=()=>({collection:n,doc:n,where:n,limit:n,get:async()=>({exists:false,docs:[]}),set:async()=>{},add:async()=>{}}); export const db=n, adminAuth=()=>({}), adminApp=()=>({}), PRODUCT_ID="pdfly", FREE_TIER_MONTHLY_QUOTA=100, DEFAULT_RATE_LIMIT_PER_MIN=60;`);
const { default: pdf } = await import(pathToFileURL(join(out, "api/pdf.js")).href);

async function call(op, body) {
  const res = { statusCode: 200, setHeader() { return this; }, status(c) { this.statusCode = c; return this; }, json(p) { this.body = p; return this; }, end() { return this; } };
  const req = { method: "POST", query: { op }, headers: {} };
  // Vercel's req.body is a getter that throws on bad JSON.
  Object.defineProperty(req, "body", { get: () => (typeof body === "string" ? JSON.parse(body) : body) });
  await pdf(req, res);
  return { status: res.statusCode, ...res.body };
}

const d = await PDFDocument.create();
d.addPage();
const one = Buffer.from(await d.save()).toString("base64");
const doc = (title, content) => ({ documents: [{ title, content }] });

assert.equal((await call("generate", { ...doc("a", "b"), pageSize: "Letter" })).documents[0].page_size, "Letter");
assert.equal((await call("generate", { ...doc("a", "b"), page_size: "A5" })).documents[0].page_size, "A5");
assert.equal((await call("generate", doc("चालान 42", "b"))).documents[0].title, "चालान_42.pdf");
assert.equal((await call("generate", doc("???", "b"))).documents[0].title, "document.pdf");
assert.match((await call("generate", doc("a", "Total ₹500"))).warnings.join(), /₹/);
assert.equal((await call("generate", doc("a", "Total Rs. 500"))).warnings, undefined);
assert.equal((await call("basic/merge", { pdfs: [one, one] })).pages_merged, 2);
assert.equal((await call("basic/merge", { pdfs: [one, "aGVsbG8="] })).status, 400);
assert.equal((await call("basic/merge", { pdfs: [one, "http://example.com/a.pdf"] })).status, 400);
for (const op of ["generate", "basic/merge", "optimize/compress"]) {
  assert.equal((await call(op, "{broken")).status, 400, op);
}

rmSync(out, { recursive: true, force: true });
console.log("[api-handlers] all checks passed");
