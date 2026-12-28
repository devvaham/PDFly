import { useCallback, useEffect, useRef, useState } from "react";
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
import { CATEGORIES, matches, toolsIn } from "@/lib/categories";
import { ToolCard, ToolIcon } from "@/components/ToolCard";
import { stashFiles } from "@/lib/handoff";
import { recentTools } from "@/lib/recent";
import { Check, Search, Send, Star, UploadCloud, X } from "lucide-react";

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

const GUIDES = [
  { href: "/exam/upsc-photo-signature-size", label: "Exam photo and signature sizes" },
  { href: "/photo/us-visa-photo-size", label: "US visa photo" },
  { href: "/photo/india-e-visa-photo-size", label: "India e-Visa photo" },
  { href: "/photo/uk-passport-photo-size", label: "UK passport photo" },
  { href: "/photo/canada-passport-photo-size", label: "Canada passport photo" },
  { href: "/tax/income-tax-attachment-size", label: "Income tax portal limits (India)" },
  { href: "/tax/tax-return-pdf-attachments", label: "IRS e-file PDFs (US)" },
];

const JOBS = [
  { href: "/compress-pdf-to-200kb", label: "PDF under 200 KB" },
  { href: "/compress-image-to-20kb", label: "Photo under 20 KB" },
  { href: "/protect-pdf", label: "Add a password" },
  { href: "/bank-statement-to-excel", label: "Bank statement to Excel" },
  { href: "/images-to-pdf", label: "Photos to PDF" },
  { href: "/redact-pdf", label: "Hide Aadhaar or PAN" },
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

  const take = useCallback((list: FileList | null) => {
    const picked = Array.from(list ?? []);
    const pdfs = picked.filter((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    // One kind at a time: PDFs win over photos in a mixed drop.
    const next = pdfs.length ? pdfs : picked.filter((f) => f.type.startsWith("image/") || /\.(heic|heif|tiff?)$/i.test(f.name));
    if (next.length) setFiles(next);
  }, []);

  // A file dropped anywhere on the page, or pasted, counts too.
  useEffect(() => {
    const drag = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault(); };
    const drop = (e: DragEvent) => { if (e.dataTransfer?.files.length) { e.preventDefault(); setOver(false); take(e.dataTransfer.files); } };
    const paste = (e: ClipboardEvent) => { if (e.clipboardData?.files.length) take(e.clipboardData.files); };
    window.addEventListener("dragover", drag);
    window.addEventListener("drop", drop);
    window.addEventListener("paste", paste);
    return () => { window.removeEventListener("dragover", drag); window.removeEventListener("drop", drop); window.removeEventListener("paste", paste); };
  }, [take]);
  const isPdf = files[0] && (files[0].type === "application/pdf" || /\.pdf$/i.test(files[0].name));
  const actions = (isPdf ? PDF_ACTIONS : IMAGE_ACTIONS).filter((a) => files.length === 1 || a.many);

  return (
    <div
      onDragOver={() => setOver(true)}
      onDragLeave={() => setOver(false)}
      className={`drop-surface p-4 shadow-[var(--shadow-medium)] md:p-6 ${over ? "border-primary bg-accent" : ""}`}
    >
      <input ref={input} type="file" multiple accept="application/pdf,image/*,.heic,.heif" className="hidden" onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      {files.length === 0 ? (
        <button type="button" onClick={() => input.current?.click()} className="w-full rounded-xl py-4 text-center md:py-6">
          <UploadCloud className="mx-auto mb-3 h-10 w-10 text-primary" aria-hidden="true" />
          <span className="inline-flex min-h-12 items-center rounded-lg bg-primary px-8 text-base font-bold text-primary-foreground">Choose a file</span>
          <span className="mt-3 block text-sm text-muted-foreground">or drop or paste a PDF or photo</span>
        </button>
      ) : (
        <div className="text-left">
          <div className="mb-4 flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-sm font-bold">
              {files.length === 1 ? files[0].name : `${files.length} files`}
            </p>
            <Button variant="ghost" size="sm" className="h-11 w-11 p-0" onClick={() => setFiles([])} aria-label="Choose a different file">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <p className="mb-2 text-sm text-muted-foreground">What do you want to do?</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {actions.map((a) => {
              const tool = TOOLS.find((t) => t.href === a.href);
              return (
                <button
                  key={a.href}
                  type="button"
                  className="card-link flex min-h-14 items-center gap-3 p-2 text-left text-sm font-semibold"
                  onClick={() => { stashFiles(files); navigate(a.href); }}
                >
                  {tool && <ToolIcon tool={tool} />}
                  {a.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/** Every tool, searchable and filtered by kind. */
const ToolBrowser = () => {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const words = query.trim().toLowerCase();
  const shown = CATEGORIES.filter((c) => words || cat === "all" || c.id === cat)
    .map((c) => ({ ...c, tools: toolsIn(c).filter((t) => matches(t, words)) }))
    .filter((c) => c.tools.length);

  return (
    <section id="tools" className="container mx-auto max-w-6xl px-4 pb-6 pt-8 sm:px-5" aria-label="All tools">
      <div className="relative mx-auto max-w-xl">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a tool, like password" aria-label="Find a tool" className="h-12 bg-card pl-10 text-base" />
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2" role="group" aria-label="Kind of tool">
        {[{ id: "all", short: "All" }, ...CATEGORIES].map((c) => {
          const on = !words && cat === c.id;
          return (
            <button key={c.id} type="button" aria-pressed={on} onClick={() => { setCat(c.id); setQuery(""); }} className={`chip ${on ? "border-foreground bg-foreground text-background hover:border-foreground" : ""}`}>
              {c.short}
            </button>
          );
        })}
      </div>

      {shown.map((c) => (
        <div key={c.id} className="mt-8">
          <h2 className="mb-3 text-lg font-extrabold">{c.title}</h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
            {c.tools.map((t) => (
              <li key={t.href}><ToolCard tool={t} /></li>
            ))}
          </ul>
        </div>
      ))}
      {!shown.length && <p className="mt-8 text-center text-muted-foreground" role="status">No tool matches that. Try another word.</p>}
    </section>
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
        title="PDFly: Free PDF Tools. Files Never Leave Your Browser."
        description="Merge, compress, redact and convert PDFs free, in your browser. Turn bank statements into Excel, check files for hidden text, and size photos for forms."
        canonical={SITE_URL}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <Header />

      <main className="flex-1">
        <section className="hero-wash">
          <div className="container mx-auto max-w-3xl px-4 pb-4 pt-8 text-center sm:px-5 md:pt-14">
            <h1 className="text-[32px] font-extrabold leading-[1.1] tracking-tight sm:text-[44px] md:text-[54px]">
              Drop a file. <span className="text-primary">It stays with you.</span>
            </h1>
            <p className="mb-6 mt-3 text-muted-foreground md:text-lg">
              Free PDF tools that run on your own phone or computer.
            </p>
            <HomeDrop />
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="w-full text-sm text-muted-foreground sm:w-auto">Common jobs:</span>
              {JOBS.map((j) => (
                <Link key={j.href} to={j.href} className="chip">{j.label}</Link>
              ))}
            </div>
            <ul className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-medium">
              {["No upload", "No account", "No watermark", "Open source"].map((x) => (
                <li key={x} className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-primary" aria-hidden="true" />{x}</li>
              ))}
            </ul>
            {recent.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
                <span className="self-center text-muted-foreground">Used recently:</span>
                {recent.map((t) => (
                  <Link key={t.href} to={t.href} className="chip">{t.label}</Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <ToolBrowser />

        <section className="container mx-auto max-w-6xl px-4 py-6 sm:px-5">
          <h2 className="mb-3 text-lg font-extrabold">Sizes and limits for forms</h2>
          <ul className="flex flex-wrap gap-2">
            {GUIDES.map((x) => (
              <li key={x.href}><Link to={x.href} className="chip">{x.label}</Link></li>
            ))}
          </ul>
        </section>

        <section className="container mx-auto max-w-3xl px-4 py-10 sm:px-5">
          <h2 className="mb-4 text-2xl font-extrabold">Questions people ask</h2>
          <div className="space-y-2">
            {FAQS.map((f) => (
              <details key={f.q} className="rounded-xl border border-border bg-card p-4">
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Building something? PDFly also has a free <Link to="/docs" className="text-primary underline">REST API</Link>, and the code is on{" "}
            <a href="https://github.com/devvaham/PDFly" className="text-primary underline" target="_blank" rel="noopener noreferrer">GitHub</a>.
          </p>
        </section>

        <section className="border-t border-border bg-muted/40 py-12" id="feedback">
          <div className="container mx-auto max-w-2xl px-4 sm:px-5">
            <h2 className="text-center text-2xl font-extrabold">Tell us what you think</h2>
            <p className="mb-6 mt-1 text-center text-muted-foreground">A bug, an idea or a complaint. We read them all.</p>
            <Card className="p-5 md:p-6">
              <form onSubmit={submitFeedback} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input aria-label="Your name" placeholder="Your name (optional)" maxLength={100} value={feedbackName} onChange={(e) => setFeedbackName(e.target.value)} className="h-11" />
                  <Input type="email" aria-label="Your email" placeholder="Your email (optional)" maxLength={200} value={feedbackEmail} onChange={(e) => setFeedbackEmail(e.target.value)} className="h-11" />
                </div>
                <div className="flex items-center" role="group" aria-label="Rating">
                  <span className="mr-2 text-sm font-medium text-muted-foreground">Rating</span>
                  {[1, 2, 3, 4, 5].map((r) => (
                    <button key={r} type="button" onClick={() => setFeedbackRating(r)} aria-label={`${r} out of 5`} aria-pressed={feedbackRating === r} className="flex h-11 w-9 items-center justify-center rounded-md">
                      <Star className={`h-6 w-6 ${r <= feedbackRating ? "fill-amber-400 text-amber-500" : "text-muted-foreground/50"}`} aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <Textarea aria-label="Your message" placeholder="What happened, or what would you like?" maxLength={5000} value={feedbackMsg} onChange={(e) => setFeedbackMsg(e.target.value)} rows={4} required className="resize-none" />
                <Button type="submit" className="btn-press h-12 w-full text-base" disabled={sending}>
                  <Send className="mr-2 h-4 w-4" /> {sending ? "Sending..." : "Send feedback"}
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
