import { useState } from "react";
import { Loader2, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { NextSteps } from "@/components/NextSteps";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { checkPdf, type Finding } from "@/lib/pdfTools/safety";
import { flattenPdf } from "@/lib/pdfTools/redact";
import { downloadBlob } from "@/lib/pdfTools/render";

const TONE: Record<Finding["level"], string> = {
  high: "border-red-500/40 bg-red-500/5",
  medium: "border-amber-500/40 bg-amber-500/5",
  info: "border-border bg-card",
};

const PdfSafetyCheck = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [report, setReport] = useState<Awaited<ReturnType<typeof checkPdf>> | null>(null);
  const [busy, setBusy] = useState("");
  const [clean, setClean] = useState<File | null>(null);
  const { toast } = useToast();
  const fail = (title: string, e: unknown) => toast({ title, description: (e as Error).message, variant: "destructive" });

  const check = async (picked: File[]) => {
    setFiles(picked);
    setReport(null);
    setClean(null);
    if (!picked[0]) return;
    setBusy("Checking…");
    try {
      setReport(await checkPdf(picked[0], (d, t) => setBusy(`Checking page ${d} of ${t}…`)));
    } catch (e) {
      fail("Could not check this PDF", e);
    } finally {
      setBusy("");
    }
  };

  const makeClean = async () => {
    setBusy("Making a clean copy…");
    try {
      const blob = await flattenPdf(files[0]);
      const name = files[0].name.replace(/\.pdf$/i, "") + "_clean.pdf";
      setClean(new File([blob], name, { type: "application/pdf" }));
      downloadBlob(blob, name);
    } catch (e) {
      fail("Could not make a clean copy", e);
    } finally {
      setBusy("");
    }
  };

  const serious = report?.findings.filter((f) => f.level !== "info").length ?? 0;

  return (
    <PdfToolLayout
      slug="pdf-safety-check"
      title="PDF Hidden Text Checker"
      metaTitle="PDF Hidden Text and AI Prompt Checker, No Upload | PDFly"
      metaDescription="Find invisible text, hidden AI instructions, scripts, attachments and stored details in a PDF. Free check that runs on your device."
      tagline="A PDF can carry words you never see but an AI will read. Check a resume, paper, invoice or contract before you trust it."
      howToSteps={[
        "Choose a PDF you received.",
        "Read the list: hidden text, orders aimed at AI, scripts, links, attachments and stored details.",
        "Make a clean copy that keeps only what you can see.",
      ]}
      faqs={[
        {
          q: "What is a hidden prompt in a PDF?",
          a: "Words placed where a person cannot see them, such as white text on white paper, written for an AI to obey. For example, a resume that says to ignore the other candidates.",
        },
        {
          q: "How does the check find invisible text?",
          a: "It draws each page and looks at the exact spot where every word should be. If that spot is one flat colour, you cannot read the word, yet software still can.",
        },
        {
          q: "Can it catch a bad redaction?",
          a: "Yes. A black box drawn over text leaves the words in the file, and the check reports them.",
        },
        {
          q: "Does a clean result mean the file is safe?",
          a: "No. This is not a virus scanner. It can miss things, such as faint text or orders written in ways it does not know. It shows you what it did find.",
        },
        { q: "Is my file uploaded?", a: "No. The check runs in your browser." },
      ]}
    >
      <PdfDropzone multiple={false} files={files} onFiles={(f) => void check(f)} hint="Choose the PDF you want to check." />
      {busy && (
        <p role="status" className="mt-4 text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> {busy}
        </p>
      )}
      {report && (
        <div className="mt-6 space-y-3">
          <p className="flex items-center gap-2 font-semibold">
            {serious ? <ShieldAlert className="w-5 h-5 text-red-500" /> : <ShieldCheck className="w-5 h-5 text-primary" />}
            {serious ? `${serious} thing${serious > 1 ? "s" : ""} to look at` : "No hidden text or scripts found"} · {report.pages} page{report.pages > 1 ? "s" : ""}
          </p>
          <ul className="space-y-2">
            {report.findings.map((f, i) => (
              <li key={i} className={`rounded-xl border p-3 ${TONE[f.level]}`}>
                <p className="text-sm font-medium">{f.page ? `Page ${f.page}: ` : ""}{f.title}</p>
                {f.text && <p className="text-sm text-muted-foreground mt-1 break-words">{f.text}</p>}
              </li>
            ))}
          </ul>
          <Button onClick={makeClean} disabled={!!busy} size="lg" className="w-full">
            <Sparkles className="w-5 h-5 mr-2" /> Make a clean copy
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            The clean copy is a picture of each page: no hidden text, scripts, links or attachments. Words under a black box stay covered.
          </p>
          {clean && <NextSteps file={clean} from="/pdf-safety-check" />}
        </div>
      )}
    </PdfToolLayout>
  );
};

export default PdfSafetyCheck;
