import { useState } from "react";
import { Loader2, LockOpen } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { downloadBlob } from "@/lib/pdfTools/render";

const UnlockPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { unlockPdf } = await import("@/lib/pdfTools/qpdf");
      const blob = await unlockPdf(files[0], password);
      downloadBlob(blob, files[0].name.replace(/\.pdf$/i, "") + "_unlocked.pdf");
    } catch (err) {
      toast({
        title: (err as { wrongPassword?: boolean }).wrongPassword ? "That password did not open the file" : "Could not open this PDF",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PdfToolLayout
      slug="unlock-pdf"
      title="Remove a PDF Password"
      metaTitle="Unlock PDF Free: Remove a Password You Know | PDFly"
      metaDescription="Make a copy of your locked PDF that opens without a password. You type the password once, and neither it nor the file leaves your device."
      tagline="Type the password once and get a copy that opens without it. Only for files you have the right to open."
      howToSteps={["Choose your locked PDF.", "Type its password.", "Download the copy that opens without one."]}
      faqs={[
        { q: "Can it open a PDF if I forgot the password?", a: "No. You need the password. PDFly does not guess or break passwords." },
        { q: "Will the text still be selectable?", a: "Yes. Only the password is removed. Pages, text and links stay as they were." },
        { q: "What is the password of my e-Aadhaar or bank statement?", a: "The office or bank that sent it tells you the format, usually in the same email or on the download page." },
        { q: "Is my password sent anywhere?", a: "No. The file is opened inside your browser." },
      ]}
    >
      <PdfDropzone multiple={false} files={files} onFiles={setFiles} hint="Choose the locked PDF." />
      {files.length > 0 && (
        <form onSubmit={unlock} className="mt-4 flex flex-col sm:flex-row gap-2">
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="PDF password" aria-label="PDF password" autoComplete="off" />
          <Button type="submit" disabled={!password || busy}>
            {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LockOpen className="w-4 h-4 mr-2" />}
            {busy ? "Unlocking…" : "Unlock and download"}
          </Button>
        </form>
      )}
    </PdfToolLayout>
  );
};

export default UnlockPdf;
