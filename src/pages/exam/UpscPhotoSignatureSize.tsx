import { PdfToolLayout } from "@/components/PdfToolLayout";
import { FitToSpec } from "@/pages/exam/ExamGuidePage";
import { AlertTriangle, ImageIcon, PenTool, FileWarning } from "lucide-react";

const UpscPhotoSignatureSize = () => {
  return (
    <PdfToolLayout
      slug="exam/upsc-photo-signature-size"
      title="UPSC Photo & Signature Size Requirements"
      metaTitle="UPSC Photo & Triple Signature Size (20-100KB) | PDFly"
      metaDescription="UPSC upload rules: photo JPG 20-200KB, signature signed three times one below the other in a single 20-100KB JPG (350-500px). Free resizer in your browser."
      tagline="Sign three times, one below the other, in one image. Photo and signature must both sit inside a KB range, not just under a limit."
      howToSteps={[
        "On plain white paper, sign three times with a black pen, one below the other. Scan or photograph all three as one image, cropped close.",
        "Use the signature box on this page to get a 500 x 500 px JPG between 20KB and 100KB, named signature.jpg.",
        "Use the photo box for a colour photo with a plain white background, 20KB to 200KB, named photo.jpg.",
        "Check both previews, then upload them on the UPSC portal. The portal also asks for a live photo that must match.",
      ]}
      faqs={[
        {
          q: "What size does my UPSC photo need to be?",
          a: "20KB to 200KB, JPG format, and the filename must literally be \"photo\" (e.g. photo.jpg) — the portal rejects any other filename, format, or size, including files smaller than 20KB.",
        },
        {
          q: "What size does my UPSC signature need to be?",
          a: "20KB to 100KB, JPG format, 350-500 pixels, filename \"signature\". UPSC's instruction sheet asks for three signatures, one below the other, in that single image.",
        },
        {
          q: "Can UPSC reject a file for being too small?",
          a: "Yes — this is the part most guides skip. UPSC's ranges are a floor as well as a ceiling. A photo under 20KB or a signature under 20KB fails upload just like an oversized one does. If you've over-compressed a file to \"be safe,\" that can be exactly what trips the rejection.",
        },
        {
          q: "What size do UPSC certificates need to be?",
          a: "PDF format, 50KB to 300KB.",
        },
        {
          q: "My file is too small — can PDFly increase its size?",
          a: "The two boxes on this page do: if a picture comes out under 20KB, blank data is added to the file until it reaches 20KB. The picture itself does not change.",
        },
        {
          q: "Why does the filename matter?",
          a: "UPSC's portal validates the filename itself, not just the file's content — it must be exactly \"photo\" or \"signature\" (with the correct extension). The boxes on this page save the files as photo.jpg and signature.jpg.",
        },
      ]}
    >
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 flex gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-semibold text-foreground">These ranges are a floor as well as a ceiling.</p>
          <p className="text-muted-foreground mt-1">
            UPSC rejects files that are too small, not only files that are too large. A photo
            compressed down to 8KB "to be extra safe" fails the same way a 500KB photo does.
          </p>
        </div>
      </div>

      <div className="mt-6 grid sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-border bg-card">
          <ImageIcon className="w-5 h-5 text-primary mb-2" />
          <p className="font-semibold">Photo</p>
          <p className="text-sm text-muted-foreground mt-1">JPG · 20KB–200KB</p>
          <p className="text-xs text-muted-foreground mt-1">Filename must be exactly "photo"</p>
        </div>
        <div className="p-5 rounded-2xl border border-border bg-card">
          <PenTool className="w-5 h-5 text-primary mb-2" />
          <p className="font-semibold">Signature</p>
          <p className="text-sm text-muted-foreground mt-1">3 signatures in one JPG · 20KB–100KB · 350–500px</p>
          <p className="text-xs text-muted-foreground mt-1">Filename must be exactly "signature"</p>
        </div>
        <div className="p-5 rounded-2xl border border-border bg-card">
          <FileWarning className="w-5 h-5 text-primary mb-2" />
          <p className="font-semibold">Certificates</p>
          <p className="text-sm text-muted-foreground mt-1">PDF · 50KB–300KB</p>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-display font-bold mb-3">Why UPSC uploads get rejected</h2>
        <ul className="text-sm text-muted-foreground space-y-2 list-disc pl-5">
          <li>File is outside the KB range — on either end. Phone photos usually land well over 200KB; a signature scanned at high DPI often lands over 100KB too.</li>
          <li>Only one signature in the image instead of three, one below the other.</li>
          <li>Signature isn't 350-500px in dimension — even if the file size is within range, the portal checks pixel dimensions separately.</li>
          <li>Filename isn't exactly "photo" or "signature" — the portal checks the filename string itself, not just size and format.</li>
          <li>Format isn't JPG — PNG, HEIC (common on iPhone), or WebP need converting first.</li>
        </ul>
      </div>

      <div className="mt-8 grid sm:grid-cols-2 gap-4">
        <FitToSpec item="Photo" rule="JPG, 20 KB to 200 KB" image={{ minKB: 20, maxKB: 200 }} />
        <FitToSpec
          item="Signature"
          rule="Three signatures in one image, 20 KB to 100 KB"
          image={{ minKB: 20, maxKB: 100, width: 500, height: 500, pad: true }}
        />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        The signature picture is kept whole and placed on a white 500 x 500 px square. Rules from{" "}
        <a
          href="https://upsconline.nic.in/caf/assets/PDF/instruction-photo-signature-upload-upsc.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline"
        >
          UPSC's photo and signature instructions (PDF)
        </a>
        , checked 29 December 2026. PDFly is not connected to UPSC, so follow your notice if it differs.
      </p>
    </PdfToolLayout>
  );
};

export default UpscPhotoSignatureSize;
