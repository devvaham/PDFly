import { useRef, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { NextSteps } from "@/components/NextSteps";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { downloadBlob, openPdf, renderPage } from "@/lib/pdfTools/render";
import type { Placement } from "@/lib/pdfTools/sign";

type Page = { canvas: HTMLCanvasElement; rotate: number; toPdf: (x: number, y: number) => number[]; width: number; height: number };
type Placed = Placement & { id: number; left: number; top: number; wide: number };

/** A box to draw a signature in with a finger or mouse. Gives back a PNG with a clear background. */
const Pad = ({ onChange }: { onChange: (png: string) => void }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const down = useRef(false);
  const point = (e: React.PointerEvent) => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height] as const;
  };
  return (
    <div>
      <canvas
        ref={ref}
        width={600}
        height={200}
        aria-label="Draw your signature here"
        className="w-full rounded-xl border-2 border-dashed border-border bg-white touch-none cursor-crosshair"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          down.current = true;
          const g = ref.current!.getContext("2d")!;
          g.lineWidth = 4;
          g.lineCap = g.lineJoin = "round";
          g.strokeStyle = "#0b1f66";
          g.beginPath();
          g.moveTo(...point(e));
        }}
        onPointerMove={(e) => {
          if (!down.current) return;
          const g = ref.current!.getContext("2d")!;
          g.lineTo(...point(e));
          g.stroke();
        }}
        onPointerUp={() => {
          down.current = false;
          onChange(ref.current!.toDataURL("image/png"));
        }}
      />
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          ref.current!.getContext("2d")!.clearRect(0, 0, 600, 200);
          onChange("");
        }}
      >
        Clear
      </Button>
    </div>
  );
};

const SignPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [png, setPng] = useState("");
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [size, setSize] = useState(30);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<File | null>(null);
  const run = useRef(0);
  const nextId = useRef(0);
  const { toast } = useToast();

  const open = async (picked: File[]) => {
    const mine = ++run.current;
    setFiles(picked);
    setPages([]);
    setPlaced([]);
    setMade(null);
    if (!picked[0]) return;
    setBusy(true);
    try {
      const doc = await openPdf(picked[0]);
      for (let n = 1; n <= doc.numPages && mine === run.current; n++) {
        const page = await doc.getPage(n);
        const view = page.getViewport({ scale: 1 });
        const { canvas } = await renderPage(page, 1.3);
        canvas.className = "block w-full h-auto";
        if (mine === run.current) {
          setPages((p) => [...p, { canvas, rotate: view.rotation, width: view.width, height: view.height, toPdf: (x, y) => view.convertToPdfPoint(x, y) as number[] }]);
        }
      }
      await doc.loadingTask.destroy();
    } catch (e) {
      toast({ title: "Could not open this PDF", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const place = (e: React.MouseEvent<HTMLDivElement>, index: number) => {
    if (!png) {
      toast({ title: "Draw your signature first" });
      return;
    }
    const page = pages[index];
    const r = e.currentTarget.getBoundingClientRect();
    const wide = size / 100;
    const tall = (wide * page.width) / 3 / page.height; // the pad is 3 wide to 1 high
    const left = Math.min(1 - wide, Math.max(0, (e.clientX - r.left) / r.width - wide / 2));
    const top = Math.min(1 - tall, Math.max(0, (e.clientY - r.top) / r.height - tall / 2));
    const [x, y] = page.toPdf(left * page.width, (top + tall) * page.height);
    setPlaced((all) => [...all, { id: nextId.current++, page: index, x, y, width: wide * page.width, rotate: page.rotate, left, top, wide }]);
    setMade(null);
  };

  const save = async () => {
    setBusy(true);
    try {
      const { signPdf } = await import("@/lib/pdfTools/sign");
      const blob = await signPdf(files[0], png, placed);
      const name = files[0].name.replace(/\.pdf$/i, "") + "_signed.pdf";
      setMade(new File([blob], name, { type: "application/pdf" }));
      downloadBlob(blob, name);
    } catch (e) {
      toast({ title: "Could not sign this PDF", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PdfToolLayout
      slug="sign-pdf"
      title="Sign PDF"
      metaTitle="Sign PDF Free: Draw and Place Your Signature | PDFly"
      metaDescription="Draw your signature, tap the page where it goes and download. Free, no account, and your document stays on your device."
      tagline="Draw your signature, tap where it goes, download. Your document is not sent anywhere."
      howToSteps={["Choose a PDF.", "Draw your signature in the box.", "Tap each place on the page where it should appear, then download."]}
      faqs={[
        { q: "Is this a digital signature?", a: "No. It places a picture of your signature on the page. That is enough for many forms and letters. If you are asked for a certificate-based or Aadhaar e-sign, use that service instead." },
        { q: "Can I sign on my phone?", a: "Yes. Draw with your finger, then tap the page." },
        { q: "Is my signature saved?", a: "No. It stays in this tab and is gone when you close it." },
        { q: "Is my file uploaded?", a: "No. The signature is added inside your browser." },
      ]}
    >
      <PdfDropzone multiple={false} files={files} onFiles={(f) => void open(f)} hint="Choose the PDF to sign." />
      {busy && (
        <p role="status" className="mt-4 text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Working…
        </p>
      )}
      {pages.length > 0 && (
        <div className="mt-6 space-y-4">
          <Pad onChange={(p) => { setPng(p); setMade(null); }} />
          <label className="flex items-center gap-3 text-sm">
            Signature width
            <input type="range" min={15} max={60} value={size} onChange={(e) => setSize(Number(e.target.value))} className="flex-1" />
          </label>
          <p className="text-sm text-muted-foreground">Tap a page to put your signature there.</p>
          {pages.map((p, i) => (
            <div key={i} className="relative rounded-lg overflow-hidden border border-border bg-white">
              <div ref={(el) => el && el.firstChild !== p.canvas && el.replaceChildren(p.canvas)} />
              <div className="absolute inset-0 cursor-pointer" onClick={(e) => place(e, i)}>
                {placed.filter((s) => s.page === i).map((s) => (
                  <div key={s.id} className="absolute ring-1 ring-primary" style={{ left: `${s.left * 100}%`, top: `${s.top * 100}%`, width: `${s.wide * 100}%` }}>
                    {/* A canvas, not an <img>: a data URL in the page could end up in a session recording. */}
                    <canvas
                      width={600}
                      height={200}
                      aria-label="Your signature"
                      className="block w-full"
                      ref={(el) => {
                        if (!el || !png) return;
                        const img = new Image();
                        img.onload = () => {
                          const g = el.getContext("2d")!;
                          g.clearRect(0, 0, 600, 200);
                          g.drawImage(img, 0, 0);
                        };
                        img.src = png;
                      }}
                    />
                    <button
                      type="button"
                      aria-label="Remove this signature"
                      className="absolute -top-3 -right-3 grid place-items-center w-6 h-6 rounded-full bg-red-600 text-white"
                      onClick={(e) => { e.stopPropagation(); setPlaced((all) => all.filter((x) => x.id !== s.id)); setMade(null); }}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <Button onClick={save} disabled={busy || !png || !placed.length} size="lg" className="w-full">
            <Download className="w-5 h-5 mr-2" />
            {!png ? "Draw your signature" : !placed.length ? "Tap a page to place it" : "Download signed PDF"}
          </Button>
          {made && <NextSteps file={made} from="/sign-pdf" />}
        </div>
      )}
    </PdfToolLayout>
  );
};

export default SignPdf;
