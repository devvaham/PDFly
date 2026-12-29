import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Wand2 } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { DrawAsFile } from "@/components/DrawPad";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { convertHeicToJpeg, isHeic } from "@/lib/imageConverter";
import { contain, coverCrop, joinLayout, type Layout } from "@/lib/imageTools/joinLayout";
import { padJpeg } from "@/lib/imageTools/padJpeg";
import { readSignaturePhoto } from "@/lib/imageTools/signature";
import { TOOL_FAQS } from "@/lib/toolCopy";
import { formatBytes, saveFile } from "@/lib/utils";

const SIZES: Record<Layout, [number, number]> = { below: [300, 400], beside: [500, 300] };
const MAX_KB = [20, 50, 100, 200];
const clampPx = (n: number) => Math.min(2000, Math.max(100, Math.round(n) || 100));

const decodable = async (file: File) => (isHeic(file.type, file.name) ? await convertHeicToJpeg(file) : file);

const Slot = ({ label, file, onFile }: { label: string; file: File | null; onFile: (f: File) => void }) => (
  <label className="drop-surface block cursor-pointer px-4 py-6 text-center focus-within:ring-2 focus-within:ring-ring">
    <span className="block font-semibold">{label}</span>
    <span className="mt-1 block truncate text-sm text-muted-foreground">{file ? file.name : "JPG, PNG, WebP or HEIC"}</span>
    <input
      type="file"
      accept="image/*,.heic,.heif"
      className="sr-only"
      onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) onFile(f);
      }}
    />
  </label>
);

interface Made {
  url: string;
  bytes: Uint8Array;
  width: number;
  height: number;
  overKB: boolean;
}

const MergePhotoSignature = () => {
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [sigFile, setSigFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [sig, setSig] = useState<HTMLCanvasElement | null>(null);
  const [clean, setClean] = useState(true);
  const [layout, setLayout] = useState<Layout>("below");
  const [[width, height], setSize] = useState<[number, number]>(SIZES.below);
  const [share, setShare] = useState(0.25);
  const [at, setAt] = useState(0.2);
  const [border, setBorder] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [maxKB, setMaxKB] = useState(50);
  const [minKB, setMinKB] = useState(0);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<Made | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();
  const fail = (title: string, e: unknown) => toast({ title, description: (e as Error).message, variant: "destructive" });

  useEffect(() => {
    let current = true;
    setPhoto(null);
    if (photoFile) {
      decodable(photoFile)
        .then((blob) => createImageBitmap(blob))
        .then((b) => current && setPhoto(b))
        .catch((e) => current && fail("Could not open that photo", e));
    }
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoFile]);

  useEffect(() => {
    let current = true;
    setSig(null);
    if (sigFile) {
      decodable(sigFile)
        .then((blob) => readSignaturePhoto(blob, clean))
        .then((c) => current && setSig(c))
        .catch((e) => current && fail("Could not read that signature", e));
    }
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sigFile, clean]);

  // The preview is the real picture at its real size; the KB step only re-encodes it.
  useEffect(() => {
    setMade(null);
    const canvas = preview.current;
    if (!canvas || !photo || !sig) return;
    canvas.width = width;
    canvas.height = height;
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, width, height);
    g.imageSmoothingQuality = "high";
    const lines = [name.trim(), date.trim()].filter(Boolean);
    const boxes = joinLayout(width, height, layout, share, lines.length);
    const crop = coverCrop(photo.width, photo.height, boxes.photo, at);
    g.drawImage(photo, crop.x, crop.y, crop.w, crop.h, boxes.photo.x, boxes.photo.y, boxes.photo.w, boxes.photo.h);
    const spot = contain(sig.width, sig.height, boxes.sig);
    g.drawImage(sig, spot.x, spot.y, spot.w, spot.h);
    g.fillStyle = "#000";
    g.font = `600 ${Math.round(boxes.lineH * 0.75)}px Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    lines.forEach((line, i) => g.fillText(line, boxes.text.x + boxes.text.w / 2, boxes.text.y + boxes.lineH * (i + 0.5), boxes.text.w));
    if (border) {
      g.strokeStyle = "#000";
      g.lineWidth = 1;
      for (const b of [boxes.photo, boxes.sig]) g.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    }
  }, [photo, sig, width, height, layout, share, at, border, name, date]);

  useEffect(() => setMade(null), [maxKB, minKB]);
  useEffect(() => () => { if (made) URL.revokeObjectURL(made.url); }, [made]);

  const make = async () => {
    if (!preview.current) return;
    if (minKB >= maxKB) {
      toast({ title: "Check the KB limits", description: "The minimum has to be smaller than the maximum.", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const png = await new Promise<Blob>((ok, no) => preview.current!.toBlob((b) => (b ? ok(b) : no(new Error("Could not draw the picture"))), "image/png"));
      const { resizeToTarget } = await import("@/lib/imageTools/resizeToTarget");
      // Forms count a KB as 1000 or 1024 bytes, so stay under the smaller maximum and over the larger minimum.
      const out = await resizeToTarget(new File([png], "joined.png", { type: "image/png" }), { targetBytes: maxKB * 1000, exactWidth: width, exactHeight: height });
      const bytes = padJpeg(new Uint8Array(await out.blob.arrayBuffer()), minKB * 1024);
      setMade({ url: URL.createObjectURL(new Blob([bytes as BlobPart], { type: "image/jpeg" })), bytes, width, height, overKB: out.hitFloor });
    } catch (e) {
      fail("Could not make the image", e);
    } finally {
      setBusy(false);
    }
  };

  const downloadPdf = async () => {
    if (!made) return;
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.create();
      const image = await doc.embedJpg(made.bytes);
      doc.addPage([made.width, made.height]).drawImage(image, { x: 0, y: 0, width: made.width, height: made.height });
      saveFile(await doc.save(), "photo-signature.pdf");
    } catch (e) {
      fail("Could not make the PDF", e);
    }
  };

  const ready = photo && sig;

  return (
    <PdfToolLayout
      slug="merge-photo-and-signature"
      title="Join Photo and Signature in One Image"
      metaTitle="Merge Photo and Signature in One Image, Set KB | PDFly"
      metaDescription="Put your photo and signature in one JPG at the pixel size and KB range your form asks for. Cleans the shadow off a signature photo. Nothing is uploaded."
      tagline="Add your photo and signature, set the size your form asks for, and download one JPG or PDF."
      faqs={TOOL_FAQS["merge-photo-and-signature"]}
    >
      <div data-clarity-mask="true">
        <div className="grid gap-4 sm:grid-cols-2">
          <Slot label="1. Choose your photo" file={photoFile} onFile={setPhotoFile} />
          <div>
            <Slot label="2. Choose your signature" file={sigFile} onFile={setSigFile} />
            <DrawAsFile onFile={setSigFile} />
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} />
              Clean the paper behind the signature
            </label>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Where the signature goes">
              {(["below", "beside"] as Layout[]).map((l) => (
                <Button key={l} type="button" size="sm" variant={layout === l ? "default" : "outline"} aria-pressed={layout === l} onClick={() => { setLayout(l); setSize(SIZES[l]); }}>
                  Signature {l}
                </Button>
              ))}
            </div>
            <div className="flex gap-3">
              {(["Width (px)", "Height (px)"] as const).map((label, i) => (
                <div key={`${label}-${layout}`}>
                  <Label htmlFor={`join-px-${i}`} className="text-xs text-muted-foreground">{label}</Label>
                  <Input
                    id={`join-px-${i}`}
                    type="number"
                    className="w-28"
                    defaultValue={i ? height : width}
                    onBlur={(e) => {
                      const value = clampPx(Number(e.target.value));
                      e.target.value = String(value);
                      setSize(([w, h]) => (i ? [w, value] : [value, h]));
                    }}
                  />
                </div>
              ))}
            </div>
            <label className="block text-sm">
              Space for the signature: {Math.round(share * 100)}%
              <input type="range" min={15} max={45} value={share * 100} onChange={(e) => setShare(Number(e.target.value) / 100)} className="w-full" />
            </label>
            <label className="block text-sm">
              Move the photo up or down
              <input type="range" min={0} max={100} value={at * 100} onChange={(e) => setAt(Number(e.target.value) / 100)} className="w-full" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="join-name" className="text-xs text-muted-foreground">Name under photo (optional)</Label>
                <Input id="join-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
              </div>
              <div>
                <Label htmlFor="join-date" className="text-xs text-muted-foreground">Date under photo (optional)</Label>
                <Input id="join-date" value={date} onChange={(e) => setDate(e.target.value)} maxLength={20} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={border} onChange={(e) => setBorder(e.target.checked)} />
              Thin border
            </label>
            <div className="flex flex-wrap items-end gap-2">
              {MAX_KB.map((kb) => (
                <Button key={kb} type="button" size="sm" variant={maxKB === kb ? "default" : "outline"} aria-pressed={maxKB === kb} onClick={() => setMaxKB(kb)}>
                  {kb}KB
                </Button>
              ))}
              <div>
                <Label htmlFor="join-max" className="text-xs text-muted-foreground">Maximum KB</Label>
                <Input id="join-max" type="number" min={5} className="w-24" value={maxKB} onChange={(e) => setMaxKB(Math.max(1, Number(e.target.value) || 1))} />
              </div>
              <div>
                <Label htmlFor="join-min" className="text-xs text-muted-foreground">Minimum KB</Label>
                <Input id="join-min" type="number" min={0} className="w-24" value={minKB || ""} placeholder="none" onChange={(e) => setMinKB(Math.max(0, Number(e.target.value) || 0))} />
              </div>
            </div>
          </div>

          <div>
            <canvas ref={preview} aria-label="Preview of the joined image" className={`mx-auto h-auto max-h-[28rem] max-w-full rounded-lg border border-border bg-white ${ready ? "" : "hidden"}`} />
            {!ready && (
              <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                Your joined image shows here once both pictures are added.
              </p>
            )}
            <Button onClick={make} disabled={!ready || busy} size="lg" className="mt-4 w-full">
              {busy ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Wand2 className="mr-2 h-5 w-5" />}
              Make image
            </Button>
            {made && (
              <div className="mt-4 rounded-xl border border-primary/30 bg-primary/5 p-4 text-center" role="status">
                <p className="font-semibold">{made.width} × {made.height}px, {formatBytes(made.bytes.length)}</p>
                {made.overKB && <p className="mt-1 text-sm">This is over {maxKB}KB. Make the width and height smaller and try again.</p>}
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <Button asChild>
                    <a href={made.url} download="photo-signature.jpg"><Download className="mr-2 h-4 w-4" /> Download JPG</a>
                  </Button>
                  <Button type="button" variant="outline" onClick={downloadPdf}>Download PDF</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </PdfToolLayout>
  );
};

export default MergePhotoSignature;
