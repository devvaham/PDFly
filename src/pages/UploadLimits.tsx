import { useState } from "react";
import { Link } from "react-router-dom";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { Input } from "@/components/ui/input";
import { EXAM_PAGES, LIMITS_HUB, pagePath, REGIONS } from "@/lib/examPages";

/** Index of every upload-limit page, grouped by region, with a filter box. */
const UploadLimits = () => {
  const [q, setQ] = useState("");
  const found = EXAM_PAGES.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <PdfToolLayout slug="upload-limits" title={LIMITS_HUB.title} metaTitle={LIMITS_HUB.metaTitle} metaDescription={LIMITS_HUB.description} tagline={LIMITS_HUB.intro}>
      <p className="mb-6 text-sm"><Link to="/exam/jkssb-2027" className="text-primary font-medium underline">JKSSB 2027 form dates: police and Junior Assistant</Link></p>
      <label className="block text-sm font-medium" htmlFor="limit-search">Find your form or portal</label>
      <Input id="limit-search" type="search" className="mt-1 h-11" placeholder="Kerala, visa, SARS, 5 MB…" value={q} onChange={(e) => setQ(e.target.value)} />
      {!found.length && <p role="status" className="mt-4 text-sm">No page for that yet. Use the resize or compress tool with the number on your form.</p>}
      {REGIONS.map((region) => {
        const list = found.filter((p) => p.region === region);
        return list.length ? (
          <section key={region} className="mt-8">
            <h2 className="font-display font-bold text-lg">{region}</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {list.map((p) => (
                <li key={p.slug}>
                  <Link to={pagePath(p)} className="flex min-h-11 items-center rounded-lg border border-border bg-card px-4 py-2 text-sm hover:border-primary/40">{p.name}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </PdfToolLayout>
  );
};

export default UploadLimits;
