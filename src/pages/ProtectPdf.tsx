import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { downloadBlob } from "@/lib/pdfTools/render";

const ProtectPdf = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const { toast } = useToast();
  const mismatch = again !== "" && again !== password;

  const protect = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setDone(false);
    try {
      const { protectPdf } = await import("@/lib/pdfTools/qpdf");
      const blob = await protectPdf(files[0], password);
      downloadBlob(blob, files[0].name.replace(/\.pdf$/i, "") + "_protected.pdf");
      setDone(true);
    } catch (err) {
      const locked = (err as { wrongPassword?: boolean }).wrongPassword;
      toast({
        title: locked ? "This PDF already has a password" : "Could not protect this PDF",
        description: locked ? "Remove the old one with Unlock PDF first." : (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PdfToolLayout
      slug="protect-pdf"
      title="Password Protect a PDF"
      metaTitle="Password Protect PDF Free: AES-256, No Upload | PDFly"
      metaDescription="Put a password on a PDF and share it. AES-256 encryption runs in your browser, so the file and the password are never uploaded. Free, no account."
      tagline="Put a password on a PDF, then send it. Everything happens on your device."
      howToSteps={[
        "Choose your PDF.",
        "Type a password twice.",
        "Download the locked copy, or share it from the box that appears.",
      ]}
      faqs={[
        {
          q: "How do I put a password on a PDF for free?",
          a: "Choose the file here, type a password twice and press Protect. You get a new PDF that asks for that password before it opens.",
        },
        {
          q: "How strong is the protection?",
          a: "The file is encrypted with AES-256. The weak point is usually the password itself, so use a long one that is hard to guess.",
        },
        {
          q: "What if I forget the password?",
          a: "PDFly cannot recover it, because it never sees it. Keep your original file somewhere safe.",
        },
        {
          q: "How should I send the password?",
          a: "Send it separately from the file, for example by phone call or in a different app.",
        },
        { q: "Is my file or password uploaded?", a: "No. Both stay in your browser." },
      ]}
    >
      <PdfDropzone multiple={false} files={files} onFiles={(f) => { setFiles(f); setDone(false); }} hint="Choose the PDF to protect." />
      {files.length > 0 && (
        <form onSubmit={protect} className="mt-4 space-y-3">
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" aria-label="New password" autoComplete="new-password" />
          <Input type="password" value={again} onChange={(e) => setAgain(e.target.value)} placeholder="Type it again" aria-label="Type the password again" autoComplete="new-password" />
          {mismatch && <p role="alert" className="text-sm text-destructive">The two passwords do not match.</p>}
          {password !== "" && password.length < 8 && (
            <p className="text-sm text-muted-foreground">Short passwords are easy to guess. Eight letters or more is better.</p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={!password || password !== again || busy}>
            {busy ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Lock className="w-5 h-5 mr-2" />}
            {busy ? "Protecting…" : "Protect and download"}
          </Button>
          {done && (
            <p role="status" className="text-sm text-center">
              Saved. Test it once by opening it. Forgot something? <Link to="/unlock-pdf" className="underline">Unlock PDF</Link> removes a password you know.
            </p>
          )}
        </form>
      )}
    </PdfToolLayout>
  );
};

export default ProtectPdf;
