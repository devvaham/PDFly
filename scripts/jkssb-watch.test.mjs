import assert from "node:assert";
import { notices, unseen } from "./jkssb-watch.mjs";

const html = `<a href="../Pdf/NEW_01012027.pdf">Extension <b>notice</b> @someone [x]</a>
<a href="../Pdf/Advertisement_15OF2026_28122026.pdf">Advt 15</a><a href="Home.html">Home</a>
<a href="pdf/Advance_Notice.pdf">Recruitment Calendar</a><a href="../Pdf/.pdf"></a>`;
const all = notices(html);
assert.equal(all.length, 2);
assert.equal(all[0].url, "https://jkssb.nic.in/Pdf/NEW_01012027.pdf");
assert.equal(all[0].title, "Extension notice someone x");
assert.deepEqual(unseen(all).map((n) => n.file), ["NEW_01012027"]);
assert.deepEqual(unseen(all, all[0].url), []);
console.log("jkssb-watch ok");
