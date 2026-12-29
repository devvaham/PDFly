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
    <section id="age" className="mt-8 scroll-mt-20 rounded-2xl border border-border bg-card p-4">
      <h2 className="font-display font-bold text-lg">Check your age</h2>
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

const QUICK = [["Age", "age"], ["Height", "height"], ["Fee", "fee"], ["Signature", "signature"], ["Exam date", "written exam"], ["Mistakes", "mistakes"]];

/** Hub and the three post pages; the path picks which. */
const Jkssb = () => {
  const { pathname } = useLocation();
  const page = JKSSB_PAGES.find((p) => jkssbPath(p) === pathname.replace(/\/+$/, "")) ?? JKSSB_PAGES[0];
  const hub = page === JKSSB_PAGES[0];
  const [q, setQ] = useState("");
  const notices = noticesFor(page);
  const video = notices.some((n) => n.advt === VIDEO.notice);
  const words = q.toLowerCase().split(/\W+/).filter(Boolean);
  // This page first, so a shared answer is shown as its own; each answer once.
  const answers = [page, ...JKSSB_PAGES]
    .flatMap((p) => p.faqs.map((f) => ({ ...f, page: p })))
    .filter((f, i, all) => all.findIndex((x) => x.a === f.a) === i);
  // Each typed word must start some word of the answer, so "age" does not match "page".
  const found = words.length
    ? answers.filter((f) => {
        const text = `${f.page.h1} ${f.q} ${f.a}`.toLowerCase().split(/\W+/);
        return words.every((w) => text.some((t) => t.startsWith(w)));
      })
    : [];
  const share = `https://wa.me/?text=${encodeURIComponent(`${page.h1}\n${notices.map((n) => `${n.post}: last date ${day(n.closes)}`).join("\n")}\n${SITE_URL}${jkssbPath(page)}`)}`;

  const hero = (
    <div className="hero-wash">
      <div className="container mx-auto max-w-4xl px-4 pb-4 pt-5 sm:px-5">
        {!hub && <Link to={jkssbPath(JKSSB_PAGES[0])} className="text-sm text-muted-foreground hover:text-primary">&larr; All JKSSB 2027 form dates</Link>}
        <h1 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">{page.h1}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">{page.intro}</p>
        <nav aria-label="On this page" className="mt-3 flex flex-wrap gap-2">
          <a href="#dates" className={chip}>Last dates</a>
          <a href="#age" className={chip}>Age check</a>
          {video && <a href="#video" className={chip}>Video</a>}
          <a href="#questions" className={chip}>Questions</a>
        </nav>
      </div>
    </div>
  );

  return (
    <PdfToolLayout key={page.slug} slug={jkssbPath(page).slice(1)} title={page.h1} metaTitle={page.title} metaDescription={page.description} tagline={page.intro} faqs={page.faqs} hero={hero}>
      <h2 id="dates" className="scroll-mt-20 font-display font-bold text-lg">Last date to apply</h2>
      <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
        {notices.map((n) => (
          <li key={n.advt}>
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-start justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="block font-semibold">{n.post}</span>
                  <span className="mt-1 block text-sm text-primary">{status(n)}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-bold">{day(n.closes)}</span>
                  <span className="mt-1 block text-sm text-muted-foreground underline group-open:hidden">Details</span>
                  <span className="mt-1 hidden text-sm text-muted-foreground underline group-open:block">Hide</span>
                </span>
              </summary>
              <div className="px-4 pb-4 text-sm">
                <p>Forms open {day(n.opens)}. {n.posts.toLocaleString("en-IN")} posts.</p>
                <p className="mt-1">{n.study}</p>
                <a href={n.pdf} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center text-primary underline">Official notice {n.advt} of 2026 (PDF)</a>
              </div>
            </details>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        Checked against jkssb.nic.in on {day(CHECKED)}. Dates can move, so look there before the last day. PDFly is not connected to JKSSB.
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <a href={share} target="_blank" rel="noopener noreferrer" className={`${chip} justify-center`}>Send these dates on WhatsApp</a>
        <Link to="/exam/jkssb-photo-signature-size" className={`${chip} justify-center`}>Make your signature 10 to 20 KB</Link>
      </div>

      <AgeCheck page={page} />

      {video && (
        <section id="video" className="mt-8 scroll-mt-20">
          <h2 className="font-display font-bold text-lg">Watch only the part you need</h2>
          <p className="mt-1 text-sm text-muted-foreground">Constable Executive, in Hindi, by {VIDEO.channel} on YouTube (not by PDFly). If it differs from the notice, the notice is right.</p>
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
            {VIDEO.parts.map((p) => (
              <li key={p.at}>
                <a href={`https://www.youtube.com/watch?v=${VIDEO.id}&t=${p.at}s`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-between gap-3 px-4 py-2 text-sm hover:text-primary">
                  <span>{p.label}</span>
                  <span className="tabular-nums text-muted-foreground">{Math.floor(p.at / 60)}:{String(p.at % 60).padStart(2, "0")} &rarr;</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {hub && (
        <nav aria-label="JKSSB pages" className="mt-8">
          <h2 className="font-display font-bold text-lg">Full details by post</h2>
          <ul className="mt-3 grid gap-2">
            {JKSSB_PAGES.slice(1).map((p) => <li key={p.slug}><Link to={jkssbPath(p)} className={`${chip} w-full py-2`}>{p.h1}</Link></li>)}
          </ul>
        </nav>
      )}

      <section id="questions" className="mt-8 scroll-mt-20">
        <label className="block font-display font-bold text-lg" htmlFor="jk-search">Your question</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {QUICK.map(([label, word]) => (
            <button key={word} type="button" aria-pressed={q === word} onClick={() => setQ(q === word ? "" : word)} className={`${chip} aria-pressed:border-primary aria-pressed:bg-primary/10`}>{label}</button>
          ))}
        </div>
        <Input id="jk-search" type="search" className="mt-2 h-11" placeholder="Or type: domicile, typing, twice…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div role="status">
          {words.length > 0 && !found.length && <p className="mt-3 text-sm">No answer here for that. Open the official notice above.</p>}
          {found.slice(0, 5).map((f) => (
            <div key={f.a} className="mt-3 rounded-xl border border-border bg-card p-4 text-sm">
              <p className="font-medium">{f.q}</p>
              <p className="mt-1 text-muted-foreground">{f.a}</p>
              {f.page !== page && <Link to={jkssbPath(f.page)} className="mt-1 inline-block text-primary underline">{f.page.h1}</Link>}
            </div>
          ))}
        </div>
      </section>
    </PdfToolLayout>
  );
};

export default Jkssb;
