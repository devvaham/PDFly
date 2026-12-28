import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, FileDown, Loader2, Plus, Send, Trash2, X } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TOOL_FAQS } from "@/lib/toolCopy";
import { useToast } from "@/hooks/use-toast";
import { saveFile } from "@/lib/utils";
import { COUPON_SETS, COUPON_THEMES, type CouponTheme, type Paper } from "@/lib/printables";
import { decodeGift, encodeGift, MAX_COUPONS, MAX_TEXT, PETALS, SKIES, type Gift } from "@/lib/loveGarden/gift";
import type { Garden } from "@/lib/loveGarden/scene";

type Coupon = { id: number; text: string; petal: number; open: boolean };
type SetName = keyof typeof COUPON_SETS;

const SKY: Record<CouponTheme, string> = {
  Rose: "linear-gradient(180deg,#FFC9DC 0%,#FFE4EA 55%,#FFF4EC 100%)",
  Marigold: "linear-gradient(180deg,#FFC98A 0%,#FFE1B5 55%,#FFF6E4 100%)",
  Mint: "linear-gradient(180deg,#A9E4E6 0%,#D5F5EA 55%,#F6FFF6 100%)",
  Lavender: "linear-gradient(180deg,#C7B5FF 0%,#E7DAFF 55%,#FFF0FA 100%)",
  Midnight: "radial-gradient(1.5px 1.5px at 12% 18%,#fff 99%,transparent),radial-gradient(1px 1px at 33% 8%,#fff 99%,transparent),radial-gradient(1.5px 1.5px at 58% 22%,#fff 99%,transparent),radial-gradient(1px 1px at 72% 10%,#fff 99%,transparent),radial-gradient(2px 2px at 88% 26%,#fff 99%,transparent),radial-gradient(1px 1px at 46% 30%,#fff 99%,transparent),linear-gradient(180deg,#121a40 0%,#2f3a73 60%,#6a5a9c 100%)",
};

const fromSet = (name: SetName, firstId: number): Coupon[] =>
  COUPON_SETS[name].map((text, i) => ({ id: firstId + i, text, petal: i % PETALS.length, open: false }));

/** A gift link is read once; index.html has already moved it out of the address bar. */
const readGiftCode = (): string | null =>
  (window.history.state?.loveGift as string | undefined) ?? (window.location.hash.startsWith("#gift=") ? window.location.hash.slice(6) : null);

const usedKey = (code: string) => {
  let h = 5381;
  for (let i = 0; i < code.length; i++) h = (h * 33 + code.charCodeAt(i)) >>> 0;
  return `pdfly-love-used-${h}`;
};

function Flower({ petal, open, size = 40 }: { petal: number; open: boolean; size?: number }) {
  const hex = PETALS[petal].hex;
  return (
    <svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true">
      {open ? (
        <>
          {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={0} cy={-11} r={8} fill={hex} transform={`rotate(${a})`} />)}
          <circle r={9} fill="#FFD54A" />
          <circle cx={-3} cy={-1} r={1.5} fill="#3A2430" />
          <circle cx={3} cy={-1} r={1.5} fill="#3A2430" />
          <path d="M -3 3 Q 0 6 3 3" fill="none" stroke="#3A2430" strokeWidth={1.4} strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M 0 -17 C 14 -8 14 9 0 12 C -14 9 -14 -8 0 -17 Z" fill={hex} />
          <path d="M 0 17 C -14 15 -13 2 -11 -3 C -5 8 5 8 11 -3 C 13 2 14 15 0 17 Z" fill="#63B56A" />
        </>
      )}
    </svg>
  );
}

const HOW_TO = [
  "Walk Pip to a bud: tap it, tap the ground, or use the arrow keys.",
  "The flower opens. Write your promise on it and pick its colour.",
  "Send the garden as a link, or download the coupons as a PDF and print them.",
];

const chip = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";
const select = "min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm";

const LoveCoupons = () => {
  const { toast } = useToast();
  const [code] = useState(readGiftCode);
  const [gift] = useState<Gift | null>(() => (code ? decodeGift(code) : null));
  const [coupons, setCoupons] = useState<Coupon[]>(() =>
    gift ? gift.coupons.map((c, id) => ({ ...c, id, open: false })) : fromSet("Valentine week", 0),
  );
  const [to, setTo] = useState(gift?.to ?? "");
  const [from, setFrom] = useState(gift?.from ?? "");
  const [theme, setTheme] = useState<CouponTheme>(gift?.theme ?? "Rose");
  const [set, setSet] = useState<SetName>("Valentine week");
  const [paper, setPaper] = useState<Paper>(() => (navigator.language === "en-US" ? "Letter" : "A4"));
  const [selected, setSelected] = useState<number | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [moved, setMoved] = useState(false);
  const [garden3d, setGarden3d] = useState<"loading" | "ready" | "off">("loading");
  const [used, setUsed] = useState<number[]>(() => {
    try {
      return code ? (JSON.parse(localStorage.getItem(usedKey(code)) ?? "[]") as number[]) : [];
    } catch {
      return [];
    }
  });

  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const garden = useRef<Garden | null>(null);
  const nextId = useRef(1000);
  const partied = useRef(false);

  const openFlower = (id: number) => {
    setCoupons((list) => list.map((c) => (c.id === id ? { ...c, open: true } : c)));
    setSelected(id);
  };
  const arrive = useRef(openFlower);
  arrive.current = openFlower;

  useEffect(() => {
    if (code && !gift) toast({ title: "That gift link is incomplete", description: "Ask for it again. You can still make your own garden here.", variant: "destructive" });
    // A second gift link pasted into the same tab only changes the #part, so load it properly.
    const reload = () => window.location.hash.startsWith("#gift=") && window.location.reload();
    window.addEventListener("hashchange", reload);
    return () => window.removeEventListener("hashchange", reload);
  }, [code, gift, toast]);

  useEffect(() => {
    let made: Garden | null = null;
    let gone = false;
    import("@/lib/loveGarden/scene")
      .then(({ createGarden }) => {
        if (gone || !canvas.current) return;
        made = createGarden(canvas.current, {
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onArrive: (id) => arrive.current(id),
          onMove: () => setMoved(true),
        });
        garden.current = made;
        setGarden3d("ready");
      })
      .catch(() => setGarden3d("off"));
    return () => {
      gone = true;
      made?.dispose();
      garden.current = null;
    };
  }, []);

  // Every call into the 3D garden goes through here: if drawing fails, the page drops to the flat version instead of blanking.
  const withGarden = (draw: (g: Garden) => void) => {
    try {
      if (garden.current) draw(garden.current);
    } catch {
      setGarden3d("off");
    }
  };
  useEffect(() => {
    withGarden((g) => g.setFlowers(coupons.map((c) => ({ id: c.id, color: PETALS[c.petal].hex, open: c.open }))));
  }, [coupons, garden3d]);
  useEffect(() => {
    withGarden((g) => g.setTheme(theme));
  }, [theme, garden3d]);
  useEffect(() => {
    withGarden((g) => g.setNames(to, from));
  }, [to, from, garden3d]);
  useEffect(() => {
    withGarden((g) => g.setCover(selected === null ? 0 : (panel.current?.offsetHeight ?? 0)));
  }, [selected, garden3d]);

  const opened = coupons.filter((c) => c.open).length;
  const allOpen = coupons.length > 0 && opened === coupons.length;
  useEffect(() => {
    if (!allOpen) partied.current = false;
    else if (!partied.current && selected === null) {
      partied.current = true;
      garden.current?.party();
    }
  }, [allOpen, selected]);

  const current = coupons.find((c) => c.id === selected);
  const number = current ? coupons.indexOf(current) + 1 : 0;
  const colors = COUPON_THEMES[theme];
  const written = coupons.filter((c) => c.text.trim());

  const change = (id: number, patch: Partial<Coupon>) => setCoupons((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const visit = (id: number) => {
    setSelected(null);
    stage.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    if (garden.current) garden.current.goTo(id);
    else openFlower(id);
  };

  const nextFlower = () => {
    if (!current) return;
    const rest = [...coupons.slice(number), ...coupons.slice(0, number - 1)];
    const next = rest.find((c) => !c.open) ?? rest[0];
    if (next) visit(next.id);
    else setSelected(null);
  };

  const addFlower = () => {
    const id = nextId.current++;
    setCoupons((list) => [...list, { id, text: "", petal: list.length % PETALS.length, open: true }]);
    setSelected(id);
    stage.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const giftLink = () =>
    `${window.location.origin}/love-coupon-maker#gift=${encodeGift({ to, from, theme, coupons: written.map(({ text, petal }) => ({ text: text.trim(), petal })) })}`;

  // window.open, not a link: a href would put the gift (names and coupons) into click analytics.
  const whatsapp = (text: string) => window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");

  const copyGift = async () => {
    const link = giftLink();
    try {
      await navigator.clipboard.writeText(link);
      toast({ title: "Gift link copied", description: "Paste it in your chat with them." });
    } catch {
      toast({ title: "Copy this link", description: link });
    }
  };

  const toggleUsed = (index: number, text: string) => {
    const next = used.includes(index) ? used.filter((i) => i !== index) : [...used, index];
    setUsed(next);
    try {
      if (code) localStorage.setItem(usedKey(code), JSON.stringify(next));
    } catch {
      // Private mode: the stamp just lasts until the page closes.
    }
    if (next.includes(index)) whatsapp(`I'm using this love coupon: “${text}” 💝`);
  };

  const download = async () => {
    setBusy(true);
    try {
      const { couponBook } = await import("@/lib/printables");
      const bytes = await couponBook({ coupons: written.map((c) => c.text), colors: written.map((c) => PETALS[c.petal].hex), to, from, theme, paper });
      saveFile(bytes, "love-coupons.pdf");
    } catch (e) {
      toast({ title: "Could not make the PDF", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const listText = draft ?? coupons.map((c) => c.text).join("\n");
  const editList = (value: string) => {
    setDraft(value);
    setSelected(null);
    const lines = value.split("\n").filter((l) => l.trim()).slice(0, MAX_COUPONS);
    setCoupons((list) => lines.map((text, i) => ({ id: list[i]?.id ?? nextId.current++, petal: list[i]?.petal ?? i % PETALS.length, open: list[i]?.open ?? false, text: text.slice(0, MAX_TEXT) })));
  };

  return (
    <PdfToolLayout
      slug="love-coupon-maker"
      title={gift ? `A love garden for ${gift.to || "you"}` : "Love Coupon Maker"}
      metaTitle="Love Coupon Maker: Printable Valentine Coupon Book PDF | PDFly"
      metaDescription="Make love coupons in a little 3D garden: open each flower, write a promise, then send it as a playable gift or print the PDF. Free."
      tagline={
        gift
          ? `${gift.from || "Someone"} planted ${gift.coupons.length} coupon${gift.coupons.length === 1 ? "" : "s"} for you. Walk Pip to each bud to find them.`
          : "Each flower in this little garden holds one love coupon for someone you care about."
      }
      faqs={TOOL_FAQS["love-coupon-maker"]}
      howToSteps={HOW_TO}
    >
      <div className="space-y-5" data-clarity-mask="true">
        <div ref={stage} className="relative overflow-hidden rounded-[2rem] border border-black/5 shadow-xl" style={{ background: SKY[theme] }}>
          <canvas
            ref={canvas}
            tabIndex={0}
            aria-label="A small 3D garden. Use the arrow keys or WASD to walk Pip to a flower bud. The flower buttons below the garden do the same."
            className={`block w-full touch-pan-y select-none outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white ${garden3d === "off" ? "h-36" : "h-[460px] cursor-pointer sm:h-[560px]"}`}
            onKeyDown={(e) => e.key === "Escape" && setSelected(null)}
          />
          {garden3d !== "ready" && (
            <p className={`absolute inset-x-0 top-0 flex items-center justify-center gap-2 px-6 text-center text-sm font-medium ${garden3d === "off" ? "h-36 pt-12" : "h-full"}`} style={{ color: theme === "Midnight" ? "#fff" : "#47172A" }}>
              {garden3d === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Planting your garden…
                </>
              ) : (
                "This browser can't draw the 3D garden. The flowers below still work."
              )}
            </p>
          )}

          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <div className="rounded-2xl bg-white/85 px-3 py-2 text-xs font-bold text-[#47172A] shadow-sm backdrop-blur" role="status">
              {allOpen ? "Every flower is open 🌸" : `${opened} of ${coupons.length} flowers open`}
              <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-[#47172A]/10">
                <div className="h-full rounded-full bg-gradient-to-r from-[#FF8FB1] to-[#F0405F] transition-all duration-500" style={{ width: `${coupons.length ? (opened / coupons.length) * 100 : 0}%` }} />
              </div>
            </div>
            {!allOpen && (
              <button
                type="button"
                className="pointer-events-auto min-h-11 rounded-full bg-white/85 px-4 text-xs font-bold text-[#47172A] shadow-sm backdrop-blur"
                onClick={() => setCoupons((list) => list.map((c) => ({ ...c, open: true })))}
              >
                Open all
              </button>
            )}
          </div>

          {!moved && garden3d === "ready" && selected === null && (
            <p className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
              <span className="rounded-full bg-[#47172A]/85 px-4 py-2 text-center text-xs font-semibold text-white">Tap a bud to send Pip there, or tap the grass to walk</span>
            </p>
          )}

          {current && (
            /* Without 3D the stage is short, so the card sits under it instead of on top. */
            <div ref={panel} className={garden3d === "off" ? "mx-auto max-w-[26rem] p-2" : "absolute inset-x-2 bottom-2 animate-in slide-in-from-bottom-6 sm:inset-x-auto sm:left-1/2 sm:w-[26rem] sm:-translate-x-1/2"}>
              <div className="relative rounded-3xl border-2 border-dashed p-4 shadow-2xl" style={{ background: colors.card, borderColor: colors.accent, color: colors.ink }}>
                <button type="button" aria-label="Close coupon" className="absolute right-2 top-2 inline-flex h-10 w-10 items-center justify-center rounded-full" onClick={() => setSelected(null)}>
                  <X className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: colors.accent }}>
                  <Flower petal={current.petal} open size={30} /> Coupon {number} of {coupons.length}
                </div>
                {gift ? (
                  <p className="my-3 break-words font-display text-xl font-bold leading-snug">{current.text}</p>
                ) : (
                  <>
                    <Textarea
                      key={current.id}
                      rows={2}
                      maxLength={MAX_TEXT}
                      value={current.text}
                      aria-label={`Promise on coupon ${number}`}
                      placeholder="Write your promise"
                      className="mt-2 resize-none border-0 text-base font-semibold"
                      style={{ background: colors.soft, color: colors.ink }}
                      onChange={(e) => {
                        setDraft(null);
                        change(current.id, { text: e.target.value.replace(/\n/g, " ") });
                      }}
                    />
                    <div className="mt-1 flex items-center justify-between" role="group" aria-label="Flower colour">
                      {PETALS.map((p, i) => (
                        <button key={p.name} type="button" aria-label={p.name} aria-pressed={current.petal === i} onClick={() => change(current.id, { petal: i })} className="inline-flex h-11 w-11 items-center justify-center">
                          <span className="h-7 w-7 rounded-full transition-transform" style={{ background: p.hex, boxShadow: current.petal === i ? `0 0 0 3px ${colors.card}, 0 0 0 5px ${p.hex}` : "none", transform: current.petal === i ? "scale(1.05)" : "scale(.85)" }} />
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <div className="mt-2 flex items-center gap-2">
                  {gift ? (
                    <button type="button" className={`${chip} flex-1 border-2`} style={{ borderColor: colors.accent, color: colors.accent }} onClick={() => toggleUsed(current.id, current.text)}>
                      {used.includes(current.id) ? <><Check className="h-4 w-4" /> Used (tap to undo)</> : <><Send className="h-4 w-4" /> Use this coupon</>}
                    </button>
                  ) : (
                    <button
                      type="button"
                      aria-label="Remove this coupon"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full opacity-60 hover:opacity-100"
                      onClick={() => {
                        setDraft(null);
                        setCoupons((list) => list.filter((c) => c.id !== current.id));
                        setSelected(null);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button type="button" className={`${chip} flex-1`} style={{ background: colors.accent, color: colors.card }} onClick={allOpen ? () => setSelected(null) : nextFlower}>
                    {allOpen ? "Done" : "Next flower"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <ul className="flex snap-x gap-2 overflow-x-auto pb-2" aria-label="Your flowers">
          {coupons.map((c, i) => (
            <li key={c.id} className="snap-start">
              <button
                type="button"
                onClick={() => visit(c.id)}
                aria-label={c.open ? `Coupon ${i + 1}: ${c.text || "empty"}${used.includes(c.id) ? ", used" : ""}` : `Coupon ${i + 1}, still a bud. Open it`}
                className={`relative flex h-20 w-16 flex-col items-center justify-center rounded-2xl border bg-card text-xs font-semibold transition hover:-translate-y-0.5 ${selected === c.id ? "border-primary ring-2 ring-primary/30" : "border-border"}`}
              >
                <Flower petal={c.petal} open={c.open} />
                {used.includes(c.id) ? <Check className="h-4 w-4 text-primary" /> : i + 1}
              </button>
            </li>
          ))}
          {!gift && coupons.length < MAX_COUPONS && (
            <li>
              <button type="button" onClick={addFlower} className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-primary/50 text-xs font-semibold text-primary">
                <Plus className="h-5 w-5" /> Add yours
              </button>
            </li>
          )}
        </ul>

        {!gift && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">For<Input value={to} maxLength={30} onChange={(e) => setTo(e.target.value)} placeholder="Their name" className="min-h-11" /></label>
            <label className="text-sm font-medium">From<Input value={from} maxLength={30} onChange={(e) => setFrom(e.target.value)} placeholder="Your name" className="min-h-11" /></label>
            <label className="text-sm font-medium">Start with
              <select
                className={select}
                value={set}
                onChange={(e) => {
                  const next = e.target.value as SetName;
                  setSet(next);
                  setDraft(null);
                  setSelected(null);
                  setCoupons(fromSet(next, (nextId.current += 100)));
                }}
              >
                {Object.keys(COUPON_SETS).map((k) => <option key={k}>{k}</option>)}
              </select>
            </label>
            <div className="text-sm font-medium">Garden and PDF colours
              <div className="flex flex-wrap" role="group" aria-label="Garden colours">
                {SKIES.map((name) => (
                  <button key={name} type="button" aria-label={name} aria-pressed={theme === name} title={name} onClick={() => setTheme(name)} className="inline-flex h-11 w-11 items-center justify-center">
                    <span className={`h-8 w-8 rounded-full border border-black/10 ${theme === name ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`} style={{ background: `linear-gradient(135deg, ${COUPON_THEMES[name].sky} 45%, ${COUPON_THEMES[name].accent} 100%)` }} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {!gift && (
          <details className="rounded-xl border border-border bg-card p-3 text-sm">
            <summary className="min-h-8 cursor-pointer font-medium">Edit all coupons as one list</summary>
            <Textarea rows={9} value={listText} onChange={(e) => editList(e.target.value)} onBlur={() => setDraft(null)} aria-label="Coupons, one on each line" className="mt-2" />
          </details>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {gift ? (
            <a href="/love-coupon-maker" className={`${chip} h-14 bg-primary text-base text-primary-foreground`}>Make your own garden</a>
          ) : (
            <div className="flex gap-2">
              <button type="button" disabled={!written.length} className={`${chip} h-14 flex-1 bg-primary text-base text-primary-foreground`} onClick={() => whatsapp(`I made you a little garden 🌷 Open the flowers: ${giftLink()}`)}>
                <Send className="h-5 w-5" /> Send as a gift
              </button>
              <button type="button" disabled={!written.length} aria-label="Copy gift link" className={`${chip} h-14 w-14 border border-border px-0`} onClick={copyGift}>
                <Copy className="h-5 w-5" />
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <button type="button" className={`${chip} h-14 flex-1 border-2 border-primary text-base text-primary`} onClick={download} disabled={busy || !written.length}>
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileDown className="h-5 w-5" />}
              Download PDF ({written.length})
            </button>
            <select aria-label="Paper size" className="min-h-14 rounded-full border border-border bg-card px-3 text-sm" value={paper} onChange={(e) => setPaper(e.target.value as Paper)}>
              <option>A4</option>
              <option>Letter</option>
            </select>
          </div>
        </div>

        <section aria-labelledby="how-to-play">
          <h2 id="how-to-play" className="mb-3 text-xl font-bold font-display">How to play</h2>
          <ol className="grid gap-3 sm:grid-cols-3">
            {HOW_TO.map((step, i) => (
              <li key={step} className="rounded-2xl border border-border bg-card p-4 text-sm">
                <span className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </section>

        <p className="text-center text-sm text-muted-foreground">
          Want a photo gift too? <Link to="/2027-photo-calendar" className="underline">2027 photo calendar</Link>
        </p>
      </div>
    </PdfToolLayout>
  );
};

export default LoveCoupons;
