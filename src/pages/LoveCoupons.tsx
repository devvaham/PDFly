import { useState } from "react";
import { Link } from "react-router-dom";
import { FileDown, Loader2 } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { saveFile } from "@/lib/utils";
import { COUPON_SETS, COUPON_THEMES, type CouponTheme, type Paper } from "@/lib/printables";

const FAQS = [
  { q: "When is Valentine week in 2027?", a: "It runs from Rose Day on 7 February to Valentine's Day on Sunday, 14 February 2027." },
  { q: "Can I write my own coupons?", a: "Yes. Edit the list: one line makes one coupon, and four coupons fit on a page." },
  { q: "How do I give them?", a: "Print the PDF, cut along the dashed lines and staple them into a small book, or send the PDF on WhatsApp." },
  { q: "Are names or coupons sent anywhere?", a: "The PDF is made by your browser on your own device." },
];

const select = "min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm";

const LoveCoupons = () => {
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [set, setSet] = useState<keyof typeof COUPON_SETS>("Valentine week");
  const [list, setList] = useState(COUPON_SETS["Valentine week"].join("\n"));
  const [theme, setTheme] = useState<CouponTheme>("Rose");
  const [paper, setPaper] = useState<Paper>(() => (navigator.language === "en-US" ? "Letter" : "A4"));
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const count = list.split("\n").filter((l) => l.trim()).length;
  const colors = COUPON_THEMES[theme];

  const download = async () => {
    setBusy(true);
    try {
      const { couponBook } = await import("@/lib/printables");
      saveFile(await couponBook({ coupons: list.split("\n").slice(0, 40), to, from, theme, paper }), "love-coupons.pdf");
    } catch (e) {
      toast({ title: "Could not make the PDF", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PdfToolLayout
      slug="love-coupon-maker"
      title="Love Coupon Maker"
      metaTitle="Love Coupon Maker — Printable Valentine Coupon Book PDF | PDFly"
      metaDescription="Make a printable love coupon book for Valentine week 2027 or any day: edit the coupons, add names and download the PDF. Free, no signup."
      tagline="A gift you can make in two minutes: your own coupons, ready to cut out or send."
      faqs={FAQS}
    >
      <div className="space-y-4" data-clarity-mask="true">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">For<Input value={to} maxLength={30} onChange={(e) => setTo(e.target.value)} placeholder="Their name" className="min-h-11" /></label>
          <label className="text-sm font-medium">From<Input value={from} maxLength={30} onChange={(e) => setFrom(e.target.value)} placeholder="Your name" className="min-h-11" /></label>
          <label className="text-sm font-medium">Start with
            <select
              className={select}
              value={set}
              onChange={(e) => {
                const next = e.target.value as keyof typeof COUPON_SETS;
                setSet(next);
                setList(COUPON_SETS[next].join("\n"));
              }}
            >
              {Object.keys(COUPON_SETS).map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Paper
            <select className={select} value={paper} onChange={(e) => setPaper(e.target.value as Paper)}>
              <option>A4</option>
              <option>Letter</option>
            </select>
          </label>
        </div>

        <label className="block text-sm font-medium">Coupons, one on each line
          <Textarea rows={9} value={list} onChange={(e) => setList(e.target.value)} />
        </label>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Colour">
          {(Object.keys(COUPON_THEMES) as CouponTheme[]).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={theme === name}
              onClick={() => setTheme(name)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm ${theme === name ? "border-primary bg-primary/5" : "border-border"}`}
            >
              <span className="h-4 w-4 rounded-full" style={{ background: COUPON_THEMES[name].accent }} />
              {name}
            </button>
          ))}
        </div>

        <div className="flex overflow-hidden rounded-xl border-2 border-dashed" style={{ borderColor: colors.accent, background: colors.paper, color: colors.ink }} aria-label="Preview of the first coupon">
          <div className="flex w-20 items-center justify-center text-3xl" style={{ background: colors.accent, color: colors.paper }} aria-hidden="true">♥</div>
          <div className="min-w-0 flex-1 p-4">
            <p className="font-bold break-words">{list.split("\n").find((l) => l.trim()) ?? "Your first coupon"}</p>
            <p className="mt-2 text-xs" style={{ color: colors.accent }}>{[to && `For ${to}`, from && `From ${from}`].filter(Boolean).join("   ")}</p>
          </div>
        </div>

        <Button size="lg" className="w-full" onClick={download} disabled={busy || !count}>
          {busy ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <FileDown className="mr-2 h-5 w-5" />}
          Download coupon book ({Math.min(count, 40)})
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Want a photo gift too? <Link to="/2027-photo-calendar" className="underline">2027 photo calendar</Link>
        </p>
      </div>
    </PdfToolLayout>
  );
};

export default LoveCoupons;
