import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { DrawAsFile } from "@/components/DrawPad";
import NotFound from "@/pages/NotFound";
import { EXAM_PAGES, pagePath, type UploadSpec } from "@/lib/examPages";
import { SITE_URL } from "@/lib/config";
import { padJpeg } from "@/lib/imageTools/padJpeg";

/** One upload box of the form: pick a file, get it back inside the limits. */
export const FitToSpec = ({ item, rule, image }: UploadSpec & { image: NonNullable<UploadSpec["image"]> }) => {
  const [out, setOut] = useState<{ url: string; kb: number; width: number; height: number; over: boolean } | null>(null);
  const [error, setError] = useState("");
  const name = item.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");

  const fit = async (file: File, drawn = false) => {
    setError("");
    setOut(null);
    try {
      const { resizeToTarget } = await import("@/lib/imageTools/resizeToTarget");
      const r = await resizeToTarget(file, {
        // 1000, not 1024: the portal may count either way.
        targetBytes: image.maxKB * 1000,
        exactWidth: image.width,
        exactHeight: image.height,
        pad: image.pad || drawn,
      });
      const bytes = padJpeg(new Uint8Array(await r.blob.arrayBuffer()), (image.minKB ?? 0) * 1024);
      setOut({
        url: URL.createObjectURL(new Blob([bytes as BlobPart], { type: "image/jpeg" })),
        kb: bytes.length / 1024,
        width: r.width,
        height: r.height,
        over: bytes.length > image.maxKB * 1000,
      });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="p-5 rounded-2xl border border-border bg-card">
      <p className="font-semibold">{item}</p>
      <p className="text-sm text-muted-foreground mt-1">{rule}</p>
      <label className="block mt-3 text-sm">
        <span className="sr-only">Choose your {item} image</span>
        <input
          type="file"
          accept="image/*"
          className="w-full text-sm file:mr-3 file:h-11 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:text-primary-foreground"
          onChange={(e) => e.target.files?.[0] && void fit(e.target.files[0])}
        />
      </label>
      {/signature/i.test(item) && <DrawAsFile tall={image.pad} onFile={(f) => void fit(f, true)} />}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {out && (
        <div className="mt-3 flex items-center gap-3 text-sm">
          <img src={out.url} alt={`Your resized ${item}`} className="h-20 w-auto max-w-[50%] object-contain bg-white rounded border border-border" />
          <div>
            <p>{out.width} x {out.height} px, {out.kb.toFixed(1)} KB</p>
            {out.over && <p className="text-destructive">Still over {image.maxKB} KB. Try a plainer, cropped original.</p>}
            <a href={out.url} download={`${name}.jpg`} className="text-primary font-medium underline">Download</a>
          </div>
        </div>
      )}
    </div>
  );
};

/** One document box: a PDF comes back under the limit, compressed on the device. */
const FitPdf = ({ item, rule, pdf }: UploadSpec & { pdf: NonNullable<UploadSpec["pdf"]> }) => {
  const [out, setOut] = useState<{ url?: string; text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const fit = async (file: File) => {
    setOut(null);
    // 1 KB = 1000 bytes here, so the result fits however the portal counts.
    const target = pdf.maxKB * 1000;
    const size = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1000)} KB`);
    if (file.size <= target) {
      setOut({ ok: true, text: `Already fits: ${size(file.size)}. Upload your original file.` });
      return;
    }
    setBusy(true);
    try {
      const { compressPdf } = await import("@/lib/pdfTools/compress");
      const r = await compressPdf(file, { targetBytes: target, qualityFloor: "small" });
      setOut({
        ok: r.targetMet,
        url: URL.createObjectURL(r.blob),
        text: r.targetMet
          ? `${size(file.size)} is now ${size(r.outputBytes)}.${r.rasterized ? " Pages are now pictures, so read them once before you upload." : ""}`
          : `Smallest readable result is ${size(r.outputBytes)}, still over the limit. Split the file or scan fewer pages.`,
      });
    } catch {
      setOut({ ok: false, text: "Could not open this PDF. If it has a password, unlock it first." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl border border-border bg-card">
      <p className="font-semibold">{item}</p>
      <p className="text-sm text-muted-foreground mt-1">{rule}</p>
      <label className="block mt-3 text-sm">
        <span className="sr-only">Choose your {item} PDF</span>
        <input
          type="file"
          accept="application/pdf"
          disabled={busy}
          className="w-full text-sm file:mr-3 file:h-11 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:text-primary-foreground"
          onChange={(e) => e.target.files?.[0] && void fit(e.target.files[0])}
        />
      </label>
      <div role="status" className="mt-3 text-sm">
        {busy && <p>Compressing on your device…</p>}
        {out && <p className={out.ok ? "" : "text-destructive"}>{out.text}</p>}
        {out?.url && (
          <a href={out.url} download="compressed.pdf" className="text-primary font-medium underline">Download</a>
        )}
      </div>
    </div>
  );
};

/** For offices that reject edited photos: says whether the file fits, and changes nothing. */
const CheckSpec = ({ item, rule, check }: UploadSpec & { check: NonNullable<UploadSpec["check"]> }) => {
  const [results, setResults] = useState<{ ok: boolean; text: string }[]>([]);
  const [error, setError] = useState("");

  const run = async (file: File) => {
    setError("");
    setResults([]);
    try {
      const img = await createImageBitmap(file);
      const kb = file.size / 1024;
      const big = (check.maxWidth && img.width > check.maxWidth) || (check.maxHeight && img.height > check.maxHeight);
      setResults([
        { ok: (check.types ?? ["image/jpeg"]).includes(file.type), text: `File type: ${file.type || "unknown"}` },
        { ok: img.width >= check.minWidth && img.height >= check.minHeight && !big, text: `Size: ${img.width} x ${img.height} pixels` },
        { ok: kb >= check.minKB && kb <= check.maxKB, text: `File: ${kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb.toFixed(0)} KB`}` },
      ]);
    } catch {
      setError("Your browser could not open this image.");
    }
  };

  return (
    <div className="p-5 rounded-2xl border border-border bg-card">
      <p className="font-semibold">{item}</p>
      <p className="text-sm text-muted-foreground mt-1">{rule}</p>
      <label className="block mt-3 text-sm">
        <span className="sr-only">Choose your photo</span>
        <input type="file" accept="image/*" className="w-full text-sm file:mr-3 file:h-11 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:text-primary-foreground" onChange={(e) => e.target.files?.[0] && void run(e.target.files[0])} />
      </label>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <ul className="mt-3 space-y-1 text-sm" role="status">
        {results.map((r) => (
          <li key={r.text} className={r.ok ? "" : "text-destructive font-medium"}>{r.ok ? "Pass" : "Fail"}: {r.text}</li>
        ))}
      </ul>
    </div>
  );
};

const ExamGuidePage = () => {
  const { slug } = useParams();
  const page = EXAM_PAGES.find((p) => p.slug === slug);
  if (!page) return <NotFound />;
  const closed = page.closes && Date.now() > Date.parse(`${page.closes}T23:59:59+05:30`);

  return (
    <PdfToolLayout
      key={page.slug}
      slug={pagePath(page).slice(1)}
      title={page.name}
      metaTitle={page.title}
      metaDescription={page.description}
      tagline={page.intro}
    >
      {closed && (
        <p className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          The last date for this application has passed. Check the official site for the next notice.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {page.specs.map((s) =>
          s.pdf ? (
            <FitPdf key={s.item} {...s} pdf={s.pdf} />
          ) : s.check ? (
            <CheckSpec key={s.item} {...s} check={s.check} />
          ) : s.image ? (
            <FitToSpec key={s.item} {...s} image={s.image} />
          ) : (
            <div key={s.item} className="p-5 rounded-2xl border border-border bg-card">
              <p className="font-semibold">{s.item}</p>
              <p className="text-sm text-muted-foreground mt-1">{s.rule}</p>
            </div>
          ),
        )}
      </div>
      {page.specs.some((s) => s.image) && (
        <p className="mt-3 text-xs text-muted-foreground">
          Images are cropped from the centre to the required shape, so check the preview. A file below the minimum size
          is padded with blank data; the picture does not change.
        </p>
      )}

      {page.links && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {page.links.map((l) => (
            <li key={l.href}>
              <Link to={l.href} className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:border-primary/40">{l.label}</Link>
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-8 list-disc pl-5 space-y-2 text-sm text-muted-foreground">
        {page.notes.map((n) => <li key={n}>{n}</li>)}
      </ul>

      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${page.name}\n${SITE_URL}${pagePath(page)}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:border-primary/40"
      >
        Send this page on WhatsApp
      </a>

      <nav aria-label="More upload limits" className="mt-8 flex flex-wrap gap-2">
        {EXAM_PAGES.filter((p) => p.region === page.region && p.slug !== page.slug)
          .slice(0, 4)
          .map((p) => (
            <Link key={p.slug} to={pagePath(p)} className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm hover:border-primary/40">{p.name}</Link>
          ))}
        <Link to="/upload-limits" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:border-primary/40">All upload limits</Link>
      </nav>

      <div className="mt-8 rounded-2xl border border-border bg-card p-5 text-sm">
        <h2 className="font-display font-bold mb-2">Official source, checked {page.checked}</h2>
        <ul className="space-y-1">
          {page.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{s.label}</a>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-muted-foreground">
          PDFly is not connected to any government or company named here. If the official page says something different, follow it.
        </p>
      </div>
    </PdfToolLayout>
  );
};

export default ExamGuidePage;
