/**
 * Submits every sitemap URL to IndexNow (Bing, Yandex, Seznam, Naver; not Google).
 * The key is public by design: public/2d7d278d49ac90205c74bdfcc127b1e2.txt proves we own the host.
 * Run after a production deploy: node scripts/indexnow.mjs
 */
const host = "pdfly.3idhmind.in";
const key = "2d7d278d49ac90205c74bdfcc127b1e2";

const res = await fetch(`https://${host}/sitemap.txt`);
if (!res.ok) throw new Error(`sitemap.txt answered ${res.status}`);
const urlList = (await res.text()).split("\n").filter(Boolean);

const sent = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList }),
});
console.log(`IndexNow: ${urlList.length} URLs, answered ${sent.status}`);
if (!sent.ok) process.exit(1);
