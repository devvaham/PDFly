import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { Input } from "@/components/ui/input";
import { SITE_URL } from "@/lib/config";
import {
  CATEGORIES, CHECKED, JKSSB_PAGES, VIDEO, day, eligibleByAge, jkssbPath, noticesFor, status,
  type Category, type JkssbPage,
} from "@/lib/jkssb";

const chip = "inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:border-primary/40";

const AgeCheck = ({ page }: { page: JkssbPage }) => {
  const [dob, setDob] = useState("");
  const [category, setCategory] = useState<Category>("general");
  const shown = noticesFor(page);
  const found = dob ? eligibleByAge(dob, category).filter((n) => shown.includes(n)) : [];
  return (
    <section className="mt-10 rounded-2xl border border-border bg-card p-5">
      <h2 className="font-display font-bold text-lg">Is your age right for it?</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Date of birth
          <Input type="date" className="mt-1 h-11" value={dob} onChange={(e) => setDob(e.target.value)} />
        </label>
        <label className="text-sm">
          Category
          <select className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>
      </div>
      <div role="status" className="mt-3 text-sm">
        {dob && !found.length && <p className="text-destructive">Your date of birth is outside the age window of {shown.length > 1 ? "these notices" : "this notice"}.</p>}
        {found.length > 0 && (
          <ul className="list-disc pl-5 space-y-1">
            {found.map((n) => <li key={n.advt}><b>{n.post}</b>: age fits. You also need: {n.study}</li>)}
          </ul>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Checked on your device, nothing is sent. Ex-servicemen, Ex-Agniveers and PwBD have extra rules, so read the notice.</p>
    </section>
  );
};

/** Hub and the three post pages; the path picks which. */
const Jkssb = () => {
  const { pathname } = useLocation();
  const page = JKSSB_PAGES.find((p) => jkssbPath(p) === pathname.replace(/\/+$/, "")) ?? JKSSB_PAGES[0];
  const hub = page === JKSSB_PAGES[0];
  const [q, setQ] = useState("");
  const notices = noticesFor(page);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  // Every word of the search must appear; the hub searches the questions of all four pages.
  // This page first, so a shared answer is shown as its own; each answer once.
  const answers = [page, ...JKSSB_PAGES]
    .flatMap((p) => p.faqs.map((f) => ({ ...f, page: p })))
    .filter((f, i, all) => all.findIndex((x) => x.a === f.a) === i);
  const found = words.length ? answers.filter((f) => words.every((w) => `${f.page.h1} ${f.q} ${f.a}`.toLowerCase().includes(w))) : [];
  const share = `https://wa.me/?text=${encodeURIComponent(`${page.h1}\n${notices.map((n) => `${n.post}: last date ${day(n.closes)}`).join("\n")}\n${SITE_URL}${jkssbPath(page)}`)}`;

  return (
    <PdfToolLayout key={page.slug} slug={jkssbPath(page).slice(1)} title={page.h1} metaTitle={page.title} metaDescription={page.description} tagline={page.intro} faqs={page.faqs}>
      <div className="flex flex-wrap gap-2">
        <a href={share} target="_blank" rel="noopener noreferrer" className={chip}>Send these dates on WhatsApp</a>
        <Link to="/exam/jkssb-photo-signature-size" className={chip}>Make your signature 10 to 20 KB</Link>
      </div>

      <label className="mt-6 block text-sm font-medium" htmlFor="jk-search">Search these forms</label>
      <Input id="jk-search" type="search" className="mt-1 h-11" placeholder="last date, height, age, fee, signature…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div role="status">
        {words.length > 0 && !found.length && <p className="mt-3 text-sm">No answer here for that. Open the official notice below.</p>}
        {found.slice(0, 6).map((f) => (
          <div key={f.a} className="mt-3 rounded-xl border border-border bg-card p-4 text-sm">
            <p className="font-medium">{f.q}</p>
            <p className="mt-1 text-muted-foreground">{f.a}</p>
            {f.page !== page && <Link to={jkssbPath(f.page)} className="mt-1 inline-block text-primary underline">{f.page.h1}</Link>}
          </div>
        ))}
      </div>

      <h2 className="mt-10 font-display font-bold text-lg">Form dates</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {notices.map((n) => (
          <li key={n.advt} className="rounded-2xl border border-border bg-card p-5 text-sm">
            <p className="font-semibold text-base">{n.post}</p>
            <p className="mt-1 font-medium text-primary">{status(n)}</p>
            <p className="mt-1">{day(n.opens)} to {day(n.closes)}</p>
            <p className="mt-1 text-muted-foreground">{n.posts.toLocaleString("en-IN")} posts. {n.study}</p>
            <a href={n.pdf} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-primary underline">Official notice {n.advt} of 2026 (PDF)</a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        Checked against jkssb.nic.in on {day(CHECKED)}. JKSSB can move a date, so look at the official site before the last day. PDFly is not connected to JKSSB.
      </p>

      <AgeCheck page={page} />

      {notices.some((n) => n.advt === VIDEO.notice) && (
        <section className="mt-10">
          <h2 className="font-display font-bold text-lg">Watch the exact part (Constable Executive, in Hindi)</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {VIDEO.parts.map((p) => (
              <li key={p.at}>
                <a href={`https://www.youtube.com/watch?v=${VIDEO.id}&t=${p.at}s`} target="_blank" rel="noopener noreferrer" className={chip}>
                  {p.label} ({Math.floor(p.at / 60)}:{String(p.at % 60).padStart(2, "0")})
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">Video by {VIDEO.channel} on YouTube, not by PDFly. If it differs from the notice, the notice is right.</p>
        </section>
      )}

      <nav aria-label="JKSSB pages" className="mt-10 flex flex-wrap gap-2">
        {JKSSB_PAGES.filter((p) => p !== page).map((p) => <Link key={p.slug} to={jkssbPath(p)} className={chip}>{hub || p !== JKSSB_PAGES[0] ? p.h1 : "All JKSSB 2027 form dates"}</Link>)}
      </nav>
    </PdfToolLayout>
  );
};

export default Jkssb;
