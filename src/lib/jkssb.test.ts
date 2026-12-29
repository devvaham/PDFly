import assert from "node:assert";
import { JKSSB_PAGES, NOTICES, eligibleByAge, jkssbFacts, jkssbPath, noticesFor, status } from "./jkssb.ts";

for (const n of NOTICES) {
  assert(n.opens < n.closes && n.pdf.startsWith("https://jkssb.nic.in/"), `notice ${n.advt}`);
}
assert.equal(NOTICES.reduce((sum, n) => sum + n.posts, 0), 3327);
for (const p of JKSSB_PAGES) {
  assert(p.title.length <= 70, `title ${p.title.length}: ${p.slug}`);
  assert(p.description.length <= 160, `description ${p.description.length}: ${p.slug}`);
  assert(noticesFor(p).every(Boolean) && jkssbFacts(jkssbPath(p)).length, p.slug);
}
const advts = (dob: string, c: "general" | "reserved" | "police" | "spo") => eligibleByAge(dob, c).map((n) => n.advt);
assert.deepEqual(advts("2000-05-01", "general"), [13, 14, 17, 15, 16]);
assert.deepEqual(advts("1997-12-31", "general"), [13]);
assert.deepEqual(advts("1998-01-01", "general"), [13, 14, 17, 15, 16]);
assert.deepEqual(advts("2008-01-02", "general"), []);
assert.deepEqual(advts("1996-06-01", "police"), [13, 14, 17, 15, 16]);
assert.deepEqual(advts("1990-01-01", "spo"), [13, 17, 15, 16]);
assert.deepEqual(advts("1984-01-01", "reserved"), [13]);

const n = { opens: "2027-01-05", closes: "2027-02-03" };
assert.equal(status(n, Date.parse("2027-01-04T00:00:00+05:30")), "Opens tomorrow");
assert.equal(status(n, Date.parse("2027-02-03T12:00:00+05:30")), "Last day today");
assert.equal(status(n, Date.parse("2027-02-04T00:00:00+05:30")), "Closed");
console.log(`jkssb ok: ${JKSSB_PAGES.length} pages, ${NOTICES.length} notices`);
