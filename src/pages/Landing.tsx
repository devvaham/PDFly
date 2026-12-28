import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { fs, getDb } from "@/lib/firebase/firestore";
import { SITE_URL } from "@/lib/config";
import { TOOLS } from "@/lib/toolsList";
import { stashFiles } from "@/lib/handoff";
import { recentTools } from "@/lib/recent";
import { Send, Star, UploadCloud, X } from "lucide-react";

/** What can be done with what was dropped. `many` actions accept several files. */
const PDF_ACTIONS = [
  { href: "/organize-pdf", label: "Reorder, rotate or delete pages" },
  { href: "/sign-pdf", label: "Sign it" },
  { href: "/protect-pdf", label: "Add a password" },
  { href: "/unlock-pdf", label: "Remove its password" },
  { href: "/merge-pdf", label: "Merge into one PDF", many: true },
  { href: "/compress-pdf", label: "Make it smaller" },
  { href: "/redact-pdf", label: "Black out private details" },
  { href: "/pdf-safety-check", label: "Check for hidden text" },
  { href: "/pdf-to-markdown", label: "Get the text for ChatGPT or Claude" },
  { href: "/bank-statement-to-excel", label: "Bank statement to Excel" },
  { href: "/split-pdf", label: "Split into parts" },
  { href: "/pdf-to-images", label: "Turn pages into images" },
];
const IMAGE_ACTIONS = [
  { href: "/images-to-pdf", label: "Make a PDF from these photos", many: true },
  { href: "/resize-image", label: "Resize to a set KB" },
  { href: "/id-photo-crop", label: "Crop for Aadhaar, PAN or Voter ID" },
];

const GROUPS: { title: string; slugs: string[] }[] = [
  { title: "Working with AI and private files", slugs: ["pdf-safety-check", "redact-pdf", "pdf-to-markdown", "bank-statement-to-excel"] },
  { title: "Pages", slugs: ["organize-pdf", "sign-pdf", "protect-pdf", "unlock-pdf", "add-page-numbers-to-pdf", "watermark-pdf", "merge-pdf", "split-pdf", "rotate-pdf", "delete-pdf-pages", "reorder-pdf-pages"] },
  { title: "Size and format", slugs: ["compress-pdf", "resize-image", "id-photo-crop", "images-to-pdf", "pdf-to-images", "app"] },
  { title: "Print and celebrate", slugs: ["2027-calendar", "2027-photo-calendar", "id-card-front-back-print", "love-coupon-maker"] },
];
const grouped = new Set(GROUPS.flatMap((g) => g.slugs));
// A tool added without a group still shows up.
const rest = TOOLS.filter((t) => !grouped.has(t.slug));
if (rest.length) GROUPS.push({ title: "More", slugs: rest.map((t) => t.slug) });

const GUIDES = [
  { href: "/exam/upsc-photo-signature-size", label: "Exam photo and signature sizes" },
  { href: "/photo/us-visa-photo-size", label: "US visa photo" },
  { href: "/photo/india-e-visa-photo-size", label: "India e-Visa photo" },
  { href: "/photo/uk-passport-photo-size", label: "UK passport photo" },
  { href: "/photo/canada-passport-photo-size", label: "Canada passport photo" },
  { href: "/tax/income-tax-attachment-size", label: "Income tax portal limits (India)" },
  { href: "/tax/tax-return-pdf-attachments", label: "IRS e-file PDFs (US)" },
];

const FAQS = [
  { q: "Is PDFly really free?", a: "Yes. The web tools are free, with no account and no watermark." },
  { q: "Are my files uploaded?", a: "The web tools open your file inside your browser. If a file is too big for your device, a few tools offer to do the job on our server, and they ask you first." },
  { q: "How can I check that?", a: "Open your browser's developer tools, watch the Network tab and use a tool. You can also read the code on GitHub." },
  { q: "Can I use PDFly on my phone?", a: "Yes. It works in the browser on Android and iPhone, with nothing to install." },
];

const HomeDrop = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const take = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    const pdfs = picked.filter((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    // One kind at a time: PDFs win over photos in a mixed drop.
    const next = pdfs.length ? pdfs : picked.filter((f) => f.type.startsWith("image/") || /\.(heic|heif|tiff?)$/i.test(f.name));
    if (next.length) setFiles(next);
  };
  const isPdf = files[0] && (files[0].type === "application/pdf" || /\.pdf$/i.test(files[0].name));
  const actions = (isPdf ? PDF_ACTIONS : IMAGE_ACTIONS).filter((a) => files.length === 1 || a.many);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
      className={`rounded-3xl border-2 border-dashed p-5 md:p-8 bg-card transition-colors ${over ? "border-primary bg-primary/5" : "border-primary/40"}`}
    >
      <input ref={input} type="file" multiple accept="application/pdf,image/*,.heic,.heif" className="hidden" onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      {files.length === 0 ? (
        <button type="button" onClick={() => input.current?.click()} className="w-full py-6 text-center">
          <UploadCloud className="w-12 h-12 mx-auto mb-3 text-primary" />
          <span className="block text-lg font-semibold">Drop a PDF or photo here</span>
          <span className="block text-sm text-muted-foreground mt-1">or tap to choose. It stays on your device.</span>
        </button>
      ) : (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <p className="flex-1 min-w-0 truncate text-sm font-semibold">
              {files.length === 1 ? files[0].name : `${files.length} files`}
            </p>
            <Button variant="ghost" size="sm" className="h-11 w-11 p-0" onClick={() => setFiles([])} aria-label="Choose a different file">
              <X className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mb-2">What do you want to do?</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {actions.map((a) => (
              <Button key={a.href} variant="outline" className="h-12 justify-start whitespace-normal text-left" onClick={() => { stashFiles(files); navigate(a.href); }}>
                {a.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const Landing = () => {
  const { toast } = useToast();
  const [feedbackName, setFeedbackName] = useState("");
  const [feedbackEmail, setFeedbackEmail] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [sending, setSending] = useState(false);

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMsg.trim()) {
      toast({ title: "Message required", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      const [{ addDoc, collection, serverTimestamp }, db] = await Promise.all([fs(), getDb()]);
      await addDoc(collection(db, "feedback"), {
        name: feedbackName.trim(),
        email: feedbackEmail.trim(),
        message: feedbackMsg.trim(),
        rating: feedbackRating || null,
        path: window.location.pathname,
        createdAt: serverTimestamp(),
      });
      toast({ title: "Thank you!", description: "Your feedback has been submitted." });
      setFeedbackName(""); setFeedbackEmail(""); setFeedbackMsg(""); setFeedbackRating(0);
    } catch {
      toast({
        title: "Couldn't send that",
        description: "Please try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const recent = recentTools()
    .map((href) => TOOLS.find((t) => t.href === href))
    .filter((t) => t !== undefined);
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead
        title="PDFly — Free PDF Tools. Files Never Leave Your Browser."
        description="Merge, compress, redact and convert PDFs free, in your browser. Turn bank statements into Excel, check files for hidden text, and size photos for forms."
        canonical={SITE_URL}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <Header />

      <main className="flex-1">
        <section className="container mx-auto px-5 max-w-3xl pt-10 md:pt-16 pb-10 text-center">
          <h1 className="font-display font-bold tracking-tight text-[32px] sm:text-[42px] md:text-[52px] leading-[1.08]">
            Drop a file.{" "}
            <span className="font-serif-display italic text-primary font-normal">It stays with you.</span>
          </h1>
          <p className="text-muted-foreground mt-3 mb-7 md:text-lg">
            Free PDF tools that run on your own device. No upload, no account, no watermark.
          </p>
          <HomeDrop />
          {recent.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
              <span className="self-center text-muted-foreground">Used recently:</span>
              {recent.map((t) => (
                <Link key={t.href} to={t.href} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 hover:border-primary/40">
                  {t.label}
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="container mx-auto px-5 max-w-6xl pb-10" aria-label="All tools">
          {GROUPS.map((g) => (
            <div key={g.title} className="mt-8">
              <h2 className="font-display text-xl font-bold mb-3">{g.title}</h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.slugs.map((slug) => TOOLS.find((t) => t.slug === slug)).filter((t) => t !== undefined).map((t) => (
                  <li key={t.href}>
                    <Link to={t.href} className="flex h-full gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary/40 hover:bg-primary/5 transition-colors">
                      <t.icon className="w-5 h-5 mt-0.5 shrink-0 text-primary" />
                      <span>
                        <span className="block font-semibold text-sm">{t.label}</span>
                        <span className="block text-xs text-muted-foreground mt-1">{t.desc}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="mt-8">
            <h2 className="font-display text-xl font-bold mb-3">Sizes and limits for forms</h2>
            <ul className="flex flex-wrap gap-2">
              {GUIDES.map((x) => (
                <li key={x.href}>
                  <Link to={x.href} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm hover:border-primary/40">{x.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="container mx-auto px-5 max-w-3xl py-10">
          <h2 className="font-display text-2xl font-bold mb-4">Questions people ask</h2>
          <div className="space-y-2">
            {FAQS.map((f) => (
              <details key={f.q} className="rounded-xl border border-border bg-card p-4">
                <summary className="font-medium cursor-pointer">{f.q}</summary>
                <p className="text-sm text-muted-foreground mt-2">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Building something? PDFly also has a free <Link to="/docs" className="text-primary underline">REST API</Link>, and the code is on{" "}
            <a href="https://github.com/devvaham/PDFly" className="text-primary underline" target="_blank" rel="noopener noreferrer">GitHub</a>.
          </p>
        </section>

      {/* FEEDBACK ───────────────────────────────────────── */}
      <section className="py-24 border-t border-border bg-muted/30" id="feedback">
        <div className="container mx-auto px-5 max-w-2xl">
          <div className="text-center mb-10">
            <h2 className="font-display text-3xl md:text-4xl font-bold mb-3 tracking-tight">
              Tell us what you think.
            </h2>
            <p className="text-muted-foreground">Good, bad, ugly — every word helps.</p>
          </div>
          <Card className="p-7 rounded-2xl border border-border bg-card shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
            <form onSubmit={submitFeedback} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <Input placeholder="Your name (optional)" value={feedbackName} onChange={(e) => setFeedbackName(e.target.value)} className="h-11 rounded-full px-5" />
                <Input type="email" placeholder="Your email (optional)" value={feedbackEmail} onChange={(e) => setFeedbackEmail(e.target.value)} className="h-11 rounded-full px-5" />
              </div>
              <div className="flex items-center gap-2.5 pl-1">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Rating:</span>
                {[1, 2, 3, 4, 5].map((r) => (
                  <button key={r} type="button" onClick={() => setFeedbackRating(r)} className="transition-transform duration-150 hover:scale-110 active:scale-95">
                    <Star className={`w-5 h-5 ${r <= feedbackRating ? "fill-primary text-primary" : "text-muted-foreground/30"}`} />
                  </button>
                ))}
              </div>
              <Textarea placeholder="Bugs, ideas, praise, criticism — anything." value={feedbackMsg} onChange={(e) => setFeedbackMsg(e.target.value)} rows={4} required className="rounded-2xl resize-none" />
              <Button type="submit" className="w-full h-12 rounded-full text-base bg-primary hover:bg-primary/90 btn-press" disabled={sending}>
                <Send className="w-4 h-4 mr-2" /> {sending ? "Sending..." : "Submit Feedback"}
              </Button>
            </form>
          </Card>
        </div>
      </section>

      </main>
      <Footer />
    </div>
  );
};

export default Landing;
