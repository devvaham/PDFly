import { useRef, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { NextSteps } from "@/components/NextSteps";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DrawPad } from "@/components/DrawPad";
import { useToast } from "@/hooks/use-toast";
import { downloadBlob, openPdf, renderPage } from "@/lib/pdfTools/render";
import { readSignaturePhoto } from "@/lib/imageTools/signature";

type Page = { canvas: HTMLCanvasElement; rotate: number; toPdf: (x: number, y: number) => number[]; width: number; height: number };
type Placed = { id: number; page: number; left: number; top: number; wide: number };

/** Sign on paper, photograph it, and lift the ink off the page. */
const Upload = ({ onChange }: { onChange: (signature: HTMLCanvasElement | null) => void }) => {
  const [file, setFile] = useState<Blob | null>(null);
  const [removePaper, setRemovePaper] = useState(true);
  const [preview, setPreview] = useState<HTMLCanvasElement | null>(null);
  const [error, setError] = useState("");
  const run = useRef(0);

  const read = async (picked: Blob, remove: boolean) => {
    const mine = ++run.current;
    setError("");
    setPreview(null);
    onChange(null);
    try {
      const signature = await readSignaturePhoto(picked, remove);
      if (mine !== run.current) return;
      signature.className = "max-h-40 max-w-full mx-auto";
      signature.setAttribute("aria-label", "Your signature");
      setPreview(signature);
      onChange(signature);
    } catch (e) {
      if (mine === run.current) setError((e as Error).message.startsWith("No signature") ? (e as Error).message : "Could not open this image. Try a JPG or PNG.");
    }
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm">
        <span className="sr-only">Choose a photo of your signature</span>
        <input
          type="file"
          accept="image/*"
          className="w-full text-sm file:mr-3 file:h-11 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:text-primary-foreground"
          onChange={async (e) => {
            let picked: Blob | undefined = e.target.files?.[0];
            if (!picked) return;
            const { isHeic, convertHeicToJpeg } = await import("@/lib/imageConverter");
            if (isHeic(picked.type, (picked as File).name)) picked = await convertHeicToJpeg(picked as File).catch(() => picked!);
            setFile(picked);
            void read(picked, removePaper);
          }}
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={removePaper}
          onChange={(e) => {
            setRemovePaper(e.target.checked);
            if (file) void read(file, e.target.checked);
          }}
        />
        Remove the white paper behind it
      </label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {/* A canvas, not an <img>: a data URL in the page could end up in a session recording. */}
      {preview && (
        <div
          className="rounded-xl border border-border bg-white p-3"
          ref={(el) => el && el.firstChild !== preview && el.replaceChildren(preview)}
        />
      )}
    </div>
  );
};

const SignPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [sig, setSig] = useState<HTMLCanvasElement | null>(null);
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

  const sign = (signature: HTMLCanvasElement | null) => {
    setSig(signature);
    setMade(null);
  };

  /** How tall the signature is as a share of the page, for a width given as a share of the page. */
  const tallOn = (page: Page, wide: number) => (sig ? (wide * page.width * sig.height) / sig.width / page.height : 0);

  const place = (e: React.MouseEvent<HTMLDivElement>, index: number) => {
    if (!sig) {
      toast({ title: "Add your signature first" });
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const wide = size / 100;
    const left = Math.min(1 - wide, Math.max(0, (e.clientX - r.left) / r.width - wide / 2));
    const top = Math.max(0, Math.min(1 - tallOn(pages[index], wide), (e.clientY - r.top) / r.height - tallOn(pages[index], wide) / 2));
    setPlaced((all) => [...all, { id: nextId.current++, page: index, left, top, wide }]);
    setMade(null);
  };

  const save = async () => {
    setBusy(true);
    try {
      const { signPdf } = await import("@/lib/pdfTools/sign");
      // Worked out now, from the signature as it is, so the file always matches what is on screen.
      const places = placed.map((s) => {
        const page = pages[s.page];
        const [x, y] = page.toPdf(s.left * page.width, (s.top + tallOn(page, s.wide)) * page.height);
        return { page: s.page, x, y, width: s.wide * page.width, rotate: page.rotate };
      });
      const blob = await signPdf(files[0], sig!.toDataURL("image/png"), places);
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
      metaTitle="Sign PDF Free: Draw or Upload Your Signature | PDFly"
      metaDescription="Draw your signature or upload a photo of it, tap the page where it goes and download. Free, no account, and your document stays on your device."
      tagline="Draw your signature or upload a photo of it, tap where it goes, download. Your document is not sent anywhere."
      howToSteps={["Choose a PDF.", "Draw your signature in the box, or upload a photo of it signed on white paper.", "Tap each place on the page where it should appear, then download."]}
      faqs={[
        { q: "Is this a digital signature?", a: "No. It places a picture of your signature on the page. That is enough for many forms and letters. If you are asked for a certificate-based or Aadhaar e-sign, use that service instead." },
        { q: "Can I sign on my phone?", a: "Yes. Draw with your finger or take a photo of your signature, then tap the page." },
        { q: "Can I upload a photo of my signature?", a: "Yes. Sign on white paper with a dark pen, photograph it and upload it. PDFly removes the paper and keeps the ink. If the result looks wrong, turn that option off." },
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
          <Tabs defaultValue="draw" onValueChange={() => sign(null)}>
            <TabsList className="grid grid-cols-2 w-full max-w-xs">
              <TabsTrigger value="draw">Draw it</TabsTrigger>
              <TabsTrigger value="upload">Upload a photo</TabsTrigger>
            </TabsList>
            <TabsContent value="draw"><DrawPad ink="Blue" onChange={sign} /></TabsContent>
            <TabsContent value="upload"><Upload onChange={sign} /></TabsContent>
          </Tabs>
          <label className="flex items-center gap-3 text-sm">
            Signature width
            <input type="range" min={15} max={60} value={size} onChange={(e) => setSize(Number(e.target.value))} className="flex-1" />
          </label>
          <p className="text-sm text-muted-foreground">Tap a page to put your signature there.</p>
          {pages.map((p, i) => (
            <div key={i} className="relative rounded-lg overflow-hidden border border-border bg-white">
              <div ref={(el) => el && el.firstChild !== p.canvas && el.replaceChildren(p.canvas)} />
              <div className="absolute inset-0 cursor-pointer" onClick={(e) => place(e, i)}>
                {sig && placed.filter((s) => s.page === i).map((s) => (
                  <div key={s.id} className="absolute ring-1 ring-primary" style={{ left: `${s.left * 100}%`, top: `${s.top * 100}%`, width: `${s.wide * 100}%` }}>
                    <canvas
                      width={sig.width}
                      height={sig.height}
                      aria-label="Your signature"
                      className="block w-full"
                      ref={(el) => {
                        const g = el?.getContext("2d");
                        if (!g) return;
                        g.clearRect(0, 0, sig.width, sig.height);
                        g.drawImage(sig, 0, 0);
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
          <Button onClick={save} disabled={busy || !sig || !placed.length} size="lg" className="w-full">
            <Download className="w-5 h-5 mr-2" />
            {!sig ? "Draw or upload your signature" : !placed.length ? "Tap a page to place it" : "Download signed PDF"}
          </Button>
          {made && <NextSteps file={made} from="/sign-pdf" />}
        </div>
      )}
    </PdfToolLayout>
  );
};

export default SignPdf;
