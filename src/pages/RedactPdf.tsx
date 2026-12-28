import { useRef, useState } from "react";
import { EyeOff, Loader2, Search, X } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { NextSteps } from "@/components/NextSteps";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { downloadBlob, openPdf, renderPage } from "@/lib/pdfTools/render";
import { findOnPages, flattenPdf, type Box } from "@/lib/pdfTools/redact";
import { PII_LABEL, type PiiKind } from "@/lib/pdfTools/pii";

type Mark = Box & { id: string; page: number };
const KINDS = Object.keys(PII_LABEL) as PiiKind[];

const RedactPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<HTMLCanvasElement[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [kinds, setKinds] = useState<Set<PiiKind>>(new Set(KINDS));
  const [word, setWord] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [draft, setDraft] = useState<Mark | null>(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [made, setMade] = useState<File | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const run = useRef(0);
  const { toast } = useToast();
  const fail = (title: string, e: unknown) => toast({ title, description: (e as Error).message, variant: "destructive" });

  const open = async (picked: File[]) => {
    const mine = ++run.current;
    setFiles(picked);
    setPages([]);
    setMarks([]);
    setNote("");
    setMade(null);
    if (!picked[0]) return;
    setBusy("Drawing pages…");
    try {
      const doc = await openPdf(picked[0]);
      for (let n = 1; n <= doc.numPages && mine === run.current; n++) {
        const { canvas } = await renderPage(await doc.getPage(n), 1.3);
        canvas.className = "block w-full h-auto";
        if (mine === run.current) setPages((p) => [...p, canvas]);
      }
      await doc.loadingTask.destroy();
    } catch (e) {
      fail("Could not open this PDF", e);
    } finally {
      setBusy("");
    }
  };

  const find = async () => {
    setBusy("Looking…");
    try {
      const { hits, scanned } = await findOnPages(files[0], kinds, word);
      const found = hits.map((h, i) => ({ ...h.box, page: h.page - 1, id: `auto-${i}` }));
      setMarks((m) => [...m.filter((x) => !x.id.startsWith("auto-")), ...found]);
      setMade(null);
      setNote(
        (found.length ? `Marked ${found.length} place${found.length > 1 ? "s" : ""}. Check every page before you download.` : "Nothing found.") +
          (scanned.length ? ` Page ${scanned.join(", ")} has no readable text (a scan or photo), so draw boxes there by hand.` : ""),
      );
    } catch (e) {
      fail("Search failed", e);
    } finally {
      setBusy("");
    }
  };

  const save = async () => {
    setBusy("Redacting…");
    try {
      const boxes = pages.map((_, i) => marks.filter((m) => m.page === i));
      const blob = await flattenPdf(files[0], boxes, (d, t) => setBusy(`Redacting page ${d} of ${t}…`));
      const name = files[0].name.replace(/\.pdf$/i, "") + "_redacted.pdf";
      setMade(new File([blob], name, { type: "application/pdf" }));
      downloadBlob(blob, name);
    } catch (e) {
      fail("Redaction failed", e);
    } finally {
      setBusy("");
    }
  };

  const at = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };

  return (
    <PdfToolLayout
      slug="redact-pdf"
      title="Redact PDF"
      metaTitle="Redact PDF Free: Remove Text for Good, No Upload | PDFly"
      metaDescription="Black out Aadhaar, PAN, phone numbers, emails and card numbers in a PDF. The hidden text is removed for good, and the file never leaves your device."
      tagline="Black out private details so they are really gone. Useful before you send a file to anyone, or paste it into an AI chat."
      howToSteps={[
        "Choose a PDF.",
        "Press Find to mark emails, phone numbers, Aadhaar, PAN and card numbers. Add any word of your own.",
        "Draw a box over anything else, then download the redacted copy.",
      ]}
      faqs={[
        {
          q: "Why is a black rectangle not enough?",
          a: "A rectangle drawn in an editor sits on top of the text. Anyone can copy the words from under it. PDFly redraws each page as a picture with the box inside it, so there is no text left underneath.",
        },
        {
          q: "Can I still select text in the redacted file?",
          a: "No. Every page becomes a picture. That is what makes the removal safe. It also removes links, attachments and the file's stored details.",
        },
        {
          q: "Does it find everything automatically?",
          a: "No tool can promise that. It finds common patterns in text PDFs. Names and addresses have no fixed shape, so type them in the word box or draw over them. Read every page before you send it.",
        },
        { q: "Is my file uploaded?", a: "No. Searching and redacting both happen in your browser." },
      ]}
    >
      <PdfDropzone multiple={false} files={files} onFiles={(f) => void open(f)} hint="Choose one PDF to redact." />

      {busy && (
        <p role="status" className="mt-4 text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> {busy}
        </p>
      )}

      {pages.length > 0 && (
        <div className="mt-6 space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {KINDS.map((k) => (
                <label key={k} className="flex items-center gap-2 text-sm min-h-9">
                  <input
                    type="checkbox"
                    checked={kinds.has(k)}
                    onChange={() => setKinds((s) => { const n = new Set(s); if (!n.delete(k)) n.add(k); return n; })}
                  />
                  {PII_LABEL[k]}
                </label>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input value={word} onChange={(e) => setWord(e.target.value)} placeholder="Also find this word or name" aria-label="Word to find" />
              <Button onClick={find} disabled={!!busy} variant="secondary">
                <Search className="w-4 h-4 mr-2" /> Find
              </Button>
              <Button onClick={() => setDrawing((d) => !d)} variant={drawing ? "default" : "outline"} aria-pressed={drawing}>
                {drawing ? "Stop drawing" : "Draw a box"}
              </Button>
            </div>
            {note && <p role="status" className="text-sm">{note}</p>}
          </div>

          {pages.map((canvas, i) => (
            <div key={i} className="relative rounded-lg overflow-hidden border border-border bg-white">
              <div ref={(el) => el && el.firstChild !== canvas && el.replaceChildren(canvas)} />
              <div
                className={`absolute inset-0 ${drawing ? "cursor-crosshair touch-none" : ""}`}
                onPointerDown={(e) => {
                  if (!drawing) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  start.current = at(e);
                }}
                onPointerMove={(e) => {
                  const s = start.current;
                  if (!s) return;
                  const p = at(e);
                  setDraft({ id: `hand-${Date.now()}`, page: i, x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
                }}
                onPointerUp={() => {
                  if (draft && draft.w > 0.005 && draft.h > 0.003) {
                    setMarks((m) => [...m, draft]);
                    setMade(null);
                  }
                  start.current = null;
                  setDraft(null);
                }}
              >
                {[...marks, ...(draft ? [draft] : [])]
                  .filter((m) => m.page === i)
                  .map((m) => (
                    <div key={m.id} className="absolute bg-black/80 ring-1 ring-red-500" style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%`, width: `${m.w * 100}%`, height: `${m.h * 100}%` }}>
                      <button
                        type="button"
                        aria-label="Remove this box"
                        className="absolute -top-3 -right-3 grid place-items-center w-6 h-6 rounded-full bg-red-600 text-white"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => { setMarks((all) => all.filter((x) => x.id !== m.id)); setMade(null); }}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          ))}

          <Button onClick={save} disabled={!!busy || !marks.length} size="lg" className="w-full">
            <EyeOff className="w-5 h-5 mr-2" />
            {marks.length ? `Redact ${marks.length} place${marks.length > 1 ? "s" : ""} and download` : "Mark something to redact"}
          </Button>
          {made && <NextSteps file={made} from="/redact-pdf" />}
        </div>
      )}
    </PdfToolLayout>
  );
};

export default RedactPdf;
