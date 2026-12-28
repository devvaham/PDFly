import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, FileDown, Loader2, RotateCw, Trash2 } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { CapabilityNotice } from "@/components/CapabilityNotice";
import { useProcessingPlan } from "@/hooks/useProcessingPlan";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { saveFile } from "@/lib/utils";
import type { PagePick } from "@/lib/pdfTools/stamp";

const FAQS = [
  { q: "How do I organize the pages of a PDF?", a: "Add the PDF, then drag a page onto another to move it, or use the arrow buttons on a phone. Turn or remove any page, then download." },
  { q: "Is my original file changed?", a: "No. You download a new PDF; the file on your device stays as it was. Bookmarks and form fields may not carry over to the new file." },
  { q: "Are my files uploaded?", a: "No. The page previews and the new PDF are made by your browser on your device." },
];

const OrganizePdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<PagePick[]>([]);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [dragged, setDragged] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const { plan, cloudConsent, setCloudConsent, blocked } = useProcessingPlan(files);

  useEffect(() => {
    setPages([]);
    setThumbs({});
    const file = files[0];
    if (!file) return;
    let stopped = false;
    const urls: string[] = [];
    (async () => {
      try {
        const { getPdfPageCount } = await import("@/lib/pdfTools/toImages");
        const count = await getPdfPageCount(file);
        if (stopped) return;
        setPages(Array.from({ length: count }, (_, i) => ({ page: i + 1, turn: 0 })));
        const { renderThumbs } = await import("@/lib/pdfTools/thumbs");
        await renderThumbs(file, (page, url) => { urls.push(url); setThumbs((t) => ({ ...t, [page]: url })); }, () => stopped);
      } catch {
        if (!stopped) toast({ title: "Could not open this PDF", description: "It may be damaged or password protected.", variant: "destructive" });
      }
    })();
    return () => {
      stopped = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [files, toast]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= pages.length || from === to) return;
    const next = [...pages];
    next.splice(to, 0, ...next.splice(from, 1));
    setPages(next);
  };

  const download = async () => {
    setBusy(true);
    try {
      const { organizePages } = await import("@/lib/pdfTools/stamp");
      saveFile(await organizePages(await files[0].arrayBuffer(), pages), files[0].name.replace(/\.pdf$/i, "") + "_organized.pdf");
      toast({ title: "Done", description: `Saved a new PDF with ${pages.length} pages.` });
    } catch (e) {
      toast({ title: "Could not build the PDF", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const icon = "inline-flex h-11 flex-1 items-center justify-center rounded-md hover:bg-muted disabled:opacity-30";

  return (
    <PdfToolLayout
      slug="organize-pdf"
      title="Organize PDF Pages"
      metaTitle="Organize PDF Pages Free — Reorder, Rotate, Delete | PDFly"
      metaDescription="Organize a PDF with page previews: drag to reorder, rotate or delete pages and download. Free, no signup, and your file is not uploaded."
      tagline="Drag your pages into order, fix the sideways ones and drop the ones you don't need."
      faqs={FAQS}
    >
      <PdfDropzone multiple={false} files={files} onFiles={setFiles} hint="Choose one PDF to organize." />

      {files.length > 0 && (
        <div className="mt-6 space-y-4">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {pages.length ? `${pages.length} pages. Drag to move, or use the arrows.` : "Opening your PDF…"}
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4" data-clarity-mask="true">
            {pages.map((p, i) => (
              <li
                key={p.page}
                draggable
                onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(i)); setDragged(i); }}
                onDragEnd={() => setDragged(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); if (dragged !== null) move(dragged, i); }}
                className={`cursor-grab rounded-xl border bg-card p-2 ${dragged === i ? "border-primary opacity-50" : "border-border"}`}
              >
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted/40">
                  {thumbs[p.page] ? (
                    <img
                      src={thumbs[p.page]}
                      alt={`Page ${p.page}`}
                      draggable={false}
                      className="max-h-full max-w-full border border-border bg-white transition-transform"
                      style={{ transform: `rotate(${p.turn}deg)` }}
                    />
                  ) : (
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  )}
                </div>
                <p className="mt-1 text-center text-xs text-muted-foreground">Page {p.page}</p>
                <div className="flex">
                  <button type="button" className={icon} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move page ${p.page} earlier`}><ArrowLeft className="h-4 w-4" /></button>
                  <button type="button" className={icon} onClick={() => setPages(pages.map((x, j) => (j === i ? { ...x, turn: (x.turn + 90) % 360 } : x)))} aria-label={`Rotate page ${p.page}`}><RotateCw className="h-4 w-4" /></button>
                  <button type="button" className={icon} disabled={pages.length === 1} onClick={() => setPages(pages.filter((_, j) => j !== i))} aria-label={`Delete page ${p.page}`}><Trash2 className="h-4 w-4" /></button>
                  <button type="button" className={icon} disabled={i === pages.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move page ${p.page} later`}><ArrowRight className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>

          <CapabilityNotice plan={plan} cloudConsent={cloudConsent} onCloudConsentChange={setCloudConsent} cloudAvailable={false} />

          <Button size="lg" className="w-full" onClick={download} disabled={busy || blocked || !pages.length}>
            {busy ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <FileDown className="mr-2 h-5 w-5" />}
            {blocked ? "File too large for this device" : "Download organized PDF"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Joining several files first? <Link to="/merge-pdf" className="underline">Merge PDF</Link>
          </p>
        </div>
      )}
    </PdfToolLayout>
  );
};

export default OrganizePdf;
