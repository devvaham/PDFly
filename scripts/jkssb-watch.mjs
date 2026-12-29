/**
 * Lists notices on jkssb.nic.in "What's New" that are not reported yet, as an issue body.
 * It never changes the site: a person opens the PDF, then edits src/lib/jkssb.ts.
 * usage: node scripts/jkssb-watch.mjs "<text of earlier issues>"
 */
const PAGE = "https://jkssb.nic.in/Whatsnew.html";
// Files already on the page when the watch was set up (newest first, 29 Dec 2026).
const SEEN = [
  "POSTPONEMENT_NOTICE_COSNTABLE_29122026", "Advertisement_17OF2026_28122026", "Advertisement_16OF2026_28122026",
  "Advertisement_15OF2026_28122026", "Extension_Notice_11OF2026_28122026", "WAITING_PANCHAYAT_SECRETARY_28122026",
  "Advertisement_Notification_14OF2026_26122026", "Postpone_Notice_26122026", "Annual_Calendar_2027_24122026",
  "Dv_Notice_24122026", "ADVT_13OF2026_24122026", "POSTPONEMENT_NOTICE_CONSTABLE_TELECOM_24122026",
  "Provisional_Answer_key_23122026", "Final_List_Electrician_23122026", "Final_List_PASO_23122026",
];

/** The newest `top` notices of the table, as {file, url, title}. Menu links are "pdf/...", rows "../Pdf/...". */
export const notices = (html, top = 15) =>
  [...html.matchAll(/<a\b[^>]*href\s*=\s*["'](\.\.\/Pdf\/[^"']+\.pdf)["'][^>]*>([\s\S]*?)<\/a>/gi)]
    .map(([, href, text]) => {
      const url = new URL(href.trim(), PAGE);
      return {
        file: decodeURIComponent(url.pathname.split("/").pop()).replace(/\.pdf$/i, ""),
        url: url.href,
        // Another site's text going into an issue: no tags, mentions or markdown.
        title: text.replace(/<[^>]*>/g, " ").replace(/[^\p{L}\p{N} .,()/&:-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 200),
      };
    })
    .filter((n) => n.file && n.title)
    .slice(0, top);

export const unseen = (list, reported = "") =>
  list.filter((n) => !SEEN.includes(n.file) && !reported.includes(n.url));

if (import.meta.url === `file://${process.argv[1]}`) {
  const res = await fetch(PAGE, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`jkssb.nic.in answered ${res.status}`);
  const all = notices(await res.text());
  if (!all.length) throw new Error("No PDF links found: the page layout changed");
  const fresh = unseen(all, process.argv[2]);
  if (fresh.length) {
    console.log("New on jkssb.nic.in. Open each PDF; if a date or rule changed, edit src/lib/jkssb.ts.\n");
    for (const n of fresh) console.log(`- ${n.title}\n  ${n.url}`);
  }
}
