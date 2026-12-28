import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { CapabilityNotice } from "@/components/CapabilityNotice";
import { useProcessingPlan } from "@/hooks/useProcessingPlan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { saveFile } from "@/lib/utils";
import type { Corner, NumberFormat } from "@/lib/pdfTools/stamp";

const PAGES = {
  numbers: {
    slug: "add-page-numbers-to-pdf",
    title: "Add Page Numbers to PDF",
    metaTitle: "Add Page Numbers to PDF Free — No Upload | PDFly",
    metaDescription: "Add page numbers to a PDF in your browser: choose the position, style and starting number, and skip the cover. Free, no signup, not uploaded.",
    tagline: "Number every page, where you want it, starting from the number you want.",
    faqs: [
      { q: "Can I leave the cover page without a number?", a: "Yes. Tick 'Skip the first page' and numbering starts on the second page." },
      { q: "Can numbering start from a number other than 1?", a: "Yes. Set 'Start at', for example when this file continues another one." },
      { q: "Are my files uploaded?", a: "No. The numbers are added by your browser on your own device." },
    ],
  },
  watermark: {
    slug: "watermark-pdf",
    title: "Watermark PDF",
    metaTitle: "Watermark PDF Free — Add Text to Every Page | PDFly",
    metaDescription: "Add a text watermark such as CONFIDENTIAL or COPY to every page of a PDF, in your browser. Free, no signup, and your file is not uploaded.",
    tagline: "Put a text mark across every page before you share a document.",
    faqs: [
      { q: "What should I write when sharing an ID copy?", a: "Say who it is for and why, for example 'Only for SIM verification'. It makes reuse of your copy harder." },
      { q: "Can the watermark be removed?", a: "Someone with PDF editing software may remove it. It discourages reuse; it is not encryption or a lock." },
      { q: "Are my files uploaded?", a: "No. The watermark is added by your browser on your own device." },
    ],
  },
};

const select = "min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm";

const StampPdf = ({ mode }: { mode: keyof typeof PAGES }) => {
  const page = PAGES[mode];
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<NumberFormat>("n");
  const [corner, setCorner] = useState<Corner>("bottom-center");
  const [start, setStart] = useState("1");
  const [skipFirst, setSkipFirst] = useState(false);
  const [text, setText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(0.2);
  const [color, setColor] = useState<"grey" | "red" | "blue">("grey");
  const [diagonal, setDiagonal] = useState(true);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const { plan, cloudConsent, setCloudConsent, blocked } = useProcessingPlan(files);

  const download = async () => {
    setBusy(true);
    try {
      const lib = await import("@/lib/pdfTools/stamp");
      const bytes = await files[0].arrayBuffer();
      const out = mode === "numbers"
        ? await lib.addPageNumbers(bytes, { format, corner, start: Math.max(1, Math.floor(Number(start)) || 1), skipFirst, size: 12 })
        : await lib.addWatermark(bytes, { text, opacity, color, diagonal });
      saveFile(out, files[0].name.replace(/\.pdf$/i, "") + (mode === "numbers" ? "_numbered.pdf" : "_watermarked.pdf"));
      toast({ title: "Done", description: "Your new PDF has been saved." });
    } catch (e) {
      toast({ title: "Could not do that", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PdfToolLayout key={mode} {...page}>
      <PdfDropzone multiple={false} files={files} onFiles={setFiles} hint="Choose one PDF." />

      {files.length > 0 && (
        <div className="mt-6 space-y-5">
          {mode === "numbers" ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-sm font-medium">Style
                <select className={select} value={format} onChange={(e) => setFormat(e.target.value as NumberFormat)}>
                  <option value="n">1, 2, 3</option>
                  <option value="n-of">1 / 10</option>
                  <option value="page-n-of">Page 1 of 10</option>
                </select>
              </label>
              <label className="text-sm font-medium">Position
                <select className={select} value={corner} onChange={(e) => setCorner(e.target.value as Corner)}>
                  <option value="bottom-center">Bottom centre</option>
                  <option value="bottom-right">Bottom right</option>
                  <option value="bottom-left">Bottom left</option>
                  <option value="top-center">Top centre</option>
                  <option value="top-right">Top right</option>
                  <option value="top-left">Top left</option>
                </select>
              </label>
              <label className="text-sm font-medium">Start at
                <Input type="number" min={1} value={start} onChange={(e) => setStart(e.target.value)} className="min-h-11" />
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-3">
                <input type="checkbox" className="h-5 w-5" checked={skipFirst} onChange={(e) => setSkipFirst(e.target.checked)} />
                Skip the first page (cover)
              </label>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-sm font-medium sm:col-span-3">Watermark text
                <Input value={text} maxLength={60} onChange={(e) => setText(e.target.value)} className="min-h-11" />
              </label>
              <label className="text-sm font-medium">Direction
                <select className={select} value={diagonal ? "d" : "h"} onChange={(e) => setDiagonal(e.target.value === "d")}>
                  <option value="d">Diagonal</option>
                  <option value="h">Straight</option>
                </select>
              </label>
              <label className="text-sm font-medium">Colour
                <select className={select} value={color} onChange={(e) => setColor(e.target.value as "grey" | "red" | "blue")}>
                  <option value="grey">Grey</option>
                  <option value="red">Red</option>
                  <option value="blue">Blue</option>
                </select>
              </label>
              <label className="text-sm font-medium">Strength
                <select className={select} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))}>
                  <option value={0.2}>Light</option>
                  <option value={0.35}>Medium</option>
                  <option value={0.55}>Strong</option>
                </select>
              </label>
            </div>
          )}

          <CapabilityNotice plan={plan} cloudConsent={cloudConsent} onCloudConsentChange={setCloudConsent} cloudAvailable={false} />

          <Button size="lg" className="w-full" onClick={download} disabled={busy || blocked}>
            {busy ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <FileDown className="mr-2 h-5 w-5" />}
            {blocked ? "File too large for this device" : mode === "numbers" ? "Add page numbers" : "Add watermark"}
          </Button>
        </div>
      )}
    </PdfToolLayout>
  );
};

export default StampPdf;
