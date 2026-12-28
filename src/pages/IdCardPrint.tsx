import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileDown, Loader2 } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { saveFile } from "@/lib/utils";
import { toJpeg } from "@/lib/toJpeg";
import type { Paper } from "@/lib/printables";

const FAQS = [
  { q: "Will the card print at real size?", a: "Each side is placed in an 85.6 × 54 mm box, the size of Aadhaar, PAN, voter and licence cards. Print at 100% or 'Actual size', not 'Fit to page', and crop your photo to the card's edges first." },
  { q: "Is my ID uploaded?", a: "No. The PDF is made by your browser on your own device." },
  { q: "Should I mark the copy?", a: "If you are handing it to someone, you can add the purpose with the Watermark PDF tool after downloading." },
];

const select = "min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm";

const Preview = ({ file, side }: { file?: File; side: string }) => {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) return setUrl("");
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return (
    <div className="flex aspect-[856/540] items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-white text-sm text-neutral-500">
      {url ? <img src={url} alt={`${side} of the card`} className="max-h-full max-w-full" /> : side}
    </div>
  );
};

const IdCardPrint = () => {
  const [front, setFront] = useState<File[]>([]);
  const [back, setBack] = useState<File[]>([]);
  const [copies, setCopies] = useState(1);
  const [paper, setPaper] = useState<Paper>("A4");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const download = async () => {
    setBusy(true);
    try {
      const { cardSheet } = await import("@/lib/printables");
      saveFile(
        await cardSheet({ front: await toJpeg(front[0]), back: back[0] && (await toJpeg(back[0])), paper, copies }),
        "id-card-front-back.pdf",
      );
    } catch (e) {
      toast({ title: "Could not make the PDF", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PdfToolLayout
      slug="id-card-front-back-print"
      title="Print ID Card Front and Back on One Page"
      metaTitle="Aadhaar / PAN Card Front and Back on One A4 Page — PDF | PDFly"
      metaDescription="Put the front and back of an Aadhaar, PAN, voter or licence card on one A4 page at real size and download a PDF. Free, and your ID is not uploaded."
      tagline="Add two photos, get one page to print. Real card size, with a line to cut along."
      faqs={FAQS}
    >
      <div className="grid gap-4 sm:grid-cols-2" data-clarity-mask="true">
        <div className="space-y-2">
          <PdfDropzone multiple={false} files={front} onFiles={setFront} accept="image/*" hint="Front of the card" />
          <Preview file={front[0]} side="Front" />
        </div>
        <div className="space-y-2">
          <PdfDropzone multiple={false} files={back} onFiles={setBack} accept="image/*" hint="Back of the card (optional)" />
          <Preview file={back[0]} side="Back" />
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">Copies on the page
          <select className={select} value={copies} onChange={(e) => setCopies(Number(e.target.value))}>
            {[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Paper
          <select className={select} value={paper} onChange={(e) => setPaper(e.target.value as Paper)}>
            <option>A4</option>
            <option>Letter</option>
          </select>
        </label>
      </div>

      <Button size="lg" className="mt-5 w-full" onClick={download} disabled={busy || !front[0]}>
        {busy ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <FileDown className="mr-2 h-5 w-5" />}
        Download print-ready PDF
      </Button>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Need to mark it "only for …"? <Link to="/watermark-pdf" className="underline">Watermark PDF</Link>
      </p>
    </PdfToolLayout>
  );
};

export default IdCardPrint;
