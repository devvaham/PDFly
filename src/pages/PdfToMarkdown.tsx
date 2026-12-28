import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Download, Loader2 } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { pdfToMarkdown } from "@/lib/pdfTools/toMarkdown";
import { downloadBlob } from "@/lib/pdfTools/render";
import { findInjections, findPii, maskPii } from "@/lib/pdfTools/pii";
import { estimateTokens } from "@/lib/pdfTools/textLayout";

const PdfToMarkdown = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<Awaited<ReturnType<typeof pdfToMarkdown>> | null>(null);
  const [hide, setHide] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const convert = async (picked: File[]) => {
    setFiles(picked);
    setResult(null);
    if (!picked[0]) return;
    setBusy(true);
    try {
      setResult(await pdfToMarkdown(picked[0]));
    } catch (e) {
      toast({ title: "Could not read this PDF", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const text = useMemo(() => (result ? (hide ? maskPii(result.markdown) : result.markdown) : ""), [result, hide]);
  const private_ = useMemo(() => (result ? findPii(result.markdown).length : 0), [result]);

  const orders = useMemo(() => (result ? findInjections(result.markdown).length : 0), [result]);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    toast({ title: "Copied" });
  };

  return (
    <PdfToolLayout
      slug="pdf-to-markdown"
      title="PDF to Markdown for AI"
      metaTitle="PDF to Markdown for ChatGPT and Claude, No Upload | PDFly"
      metaDescription="Get clean Markdown text from a PDF to paste into ChatGPT, Claude or Gemini. Hide personal details first. Free, and the PDF never leaves your device."
      tagline="Paste clean text into ChatGPT or Claude instead of the whole PDF. Your file stays with you, and you choose what the AI sees."
      howToSteps={[
        "Choose a PDF. The text appears in a few seconds.",
        "Tick Hide personal details if the file has any.",
        "Copy the text, or download it as a .md file.",
      ]}
      faqs={[
        {
          q: "Why convert a PDF before giving it to an AI?",
          a: "You can read exactly what you are about to send, remove what it does not need, and paste only the part you want. Plain text is also usually much smaller than the PDF.",
        },
        {
          q: "Does it work on scanned PDFs?",
          a: "Not yet. A scan is a picture of a page with no text inside it. The tool tells you which pages are like that.",
        },
        {
          q: "Will tables come out right?",
          a: "Simple text and headings come out well. Complex tables and multi-column layouts may need fixing by hand. For bank statements, use the bank statement to Excel tool.",
        },
        { q: "Is my file uploaded?", a: "No. The text is read by your browser. Nothing is sent to PDFly or to any AI." },
      ]}
    >
      <PdfDropzone multiple={false} files={files} onFiles={(f) => void convert(f)} hint="Choose one PDF." />
      {busy && (
        <p role="status" className="mt-4 text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Reading…
        </p>
      )}
      {result && (
        <div className="mt-6 space-y-3">
          <p className="text-sm">
            {result.pages} page{result.pages > 1 ? "s" : ""}, about {estimateTokens(text).toLocaleString()} AI tokens.
            {result.scanned.length > 0 && ` No text on page ${result.scanned.join(", ")} (scan or photo).`}
          </p>
          {orders > 0 && (
            <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/5 p-3 text-sm">
              This text has words that read as orders to an AI. Run the <Link to="/pdf-safety-check" className="underline">hidden text check</Link> before you paste it.
            </p>
          )}
          <label className="flex items-center gap-2 text-sm min-h-11">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
            Hide personal details {private_ > 0 ? `(${private_} found: phone, email, Aadhaar, PAN or card)` : "(none found)"}
          </label>
          <textarea readOnly value={text} aria-label="Markdown from your PDF" className="w-full h-96 rounded-xl border border-border bg-card p-3 text-sm font-mono" />
          <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={copy} disabled={!text} size="lg" className="flex-1">
              <Copy className="w-4 h-4 mr-2" /> Copy text
            </Button>
            <Button onClick={() => downloadBlob(new Blob([text], { type: "text/markdown" }), files[0].name.replace(/\.pdf$/i, "") + ".md")} disabled={!text} size="lg" variant="outline" className="flex-1">
              <Download className="w-4 h-4 mr-2" /> Download .md
            </Button>
          </div>
        </div>
      )}
    </PdfToolLayout>
  );
};

export default PdfToMarkdown;
