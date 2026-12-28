// node src/lib/loveGarden/offline.test.ts
import assert from "node:assert/strict";
import { offlineGame, offlineName } from "./offline.ts";

const notes = Array.from({ length: 7 }, (_, i) => ({ text: i ? `secret ${i}` : "</script><img src=x onerror=alert(1)>", petal: i % 6, kind: i % 4 }));
const html = offlineGame({ to: 'Ri<y>"a', from: "Dev", theme: "Rose", letter: "रिया 💌", until: 0, notes }, "#fff");
assert.equal(html.split("</script>").length, 2); // a message cannot close the script
assert.ok(!html.includes("<y>") || html.indexOf("<y>") > html.indexOf("<script>"));
assert.ok(!/<title>[^<]*<y>/.test(html));
const script = html.slice(html.indexOf("<script>") + 8, html.indexOf("</script>"));
new Function(script); // parses
const G = JSON.parse(script.slice(script.indexOf("const G=") + 8, script.indexOf(";\nconst app")));
assert.equal(G.levels.flat().length, 7);
assert.equal(G.hearts[G.goal], G.levels[1].length);
assert.deepEqual(G.reveals.flat().sort(), G.levels[2].map((_: unknown, i: number) => i));
assert.ok(!/https?:\/\//.test(html)); // nothing is fetched
assert.equal(offlineName(" Riya Sharma/.. "), "love-game-for-Riya-Sharma-.html");
assert.equal(offlineName("रिया"), "love-game-for-रिया.html");
assert.equal(offlineName(""), "love-game.html");
console.log("offline game ok");
