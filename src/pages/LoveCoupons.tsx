import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Check, Copy, FileDown, Loader2, Plus, Send, Trash2, Undo2, X } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { TOOL_FAQS } from "@/lib/toolCopy";
import { useToast } from "@/hooks/use-toast";
import { saveFile } from "@/lib/utils";
import { COUPON_SETS, COUPON_THEMES, type CouponTheme, type Paper } from "@/lib/printables";
import { decodeGift, encodeGift, MAX_COUPONS, MAX_TEXT, PETALS, SKIES, type Gift } from "@/lib/loveGarden/gift";
import type { Garden } from "@/lib/loveGarden/scene";

type Coupon = { id: number; text: string; petal: number; open: boolean };

const SKY: Record<CouponTheme, string> = {
  Rose: "linear-gradient(180deg,#FFBDD6 0%,#FFDCE8 50%,#FFF4EC 100%)",
  Marigold: "linear-gradient(180deg,#FFBE7A 0%,#FFDDAE 50%,#FFF6E4 100%)",
  Mint: "linear-gradient(180deg,#9BDDE8 0%,#CDF2EA 50%,#F6FFF6 100%)",
  Lavender: "linear-gradient(180deg,#BCA8FF 0%,#E2D3FF 50%,#FFF0FA 100%)",
  Midnight: "radial-gradient(1.5px 1.5px at 12% 28%,#fff 99%,transparent),radial-gradient(1px 1px at 33% 18%,#fff 99%,transparent),radial-gradient(1.5px 1.5px at 58% 34%,#fff 99%,transparent),radial-gradient(2px 2px at 88% 36%,#fff 99%,transparent),radial-gradient(1px 1px at 72% 20%,#fff 99%,transparent),linear-gradient(180deg,#121a40 0%,#2f3a73 60%,#6a5a9c 100%)",
};

const CUTE: CSSProperties = { fontFamily: "'Baloo 2', ui-rounded, system-ui, sans-serif" };
const SAVE_KEY = "pdfly-love-garden";
const PRAISE = ["Ooh, this one!", "So sweet 💛", "A new bloom!", "Keep going!"];

const HOW_TO = [
  "Tap a bud and Pip walks over to open it. You can also tap the grass or use the arrow keys.",
  "Change any coupon in the list. Add, remove and reorder them the way you like.",
  "Send the garden as a link, or download the coupons as a PDF and print them.",
];

const pill = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-bold shadow-md transition hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-50";
const round = "inline-flex h-10 w-10 items-center justify-center rounded-full transition active:scale-90 disabled:opacity-25";

/** A gift link is read once; index.html has already moved it out of the address bar. */
const readGiftCode = (): string | null =>
  (window.history.state?.loveGift as string | undefined) ?? (window.location.hash.startsWith("#gift=") ? window.location.hash.slice(6) : null);

/** What this visitor was making last time, so a reload never loses work. */
const readSaved = (): Gift | null => {
  try {
    return decodeGift(localStorage.getItem(SAVE_KEY) ?? "");
  } catch {
    return null;
  }
};

const usedKey = (code: string) => {
  let h = 5381;
  for (let i = 0; i < code.length; i++) h = (h * 33 + code.charCodeAt(i)) >>> 0;
  return `pdfly-love-used-${h}`;
};

const toCoupons = (list: { text: string; petal: number }[], firstId: number): Coupon[] => list.map((c, i) => ({ ...c, id: firstId + i, open: false }));
const readySet = (texts: string[]) => texts.map((text, i) => ({ text, petal: i % PETALS.length }));

function Flower({ petal, open, size = 40 }: { petal: number; open: boolean; size?: number }) {
  const hex = PETALS[petal].hex;
  return (
    <svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true">
      {open ? (
        <>
          {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={0} cy={-11} r={8} fill={hex} transform={`rotate(${a})`} />)}
          <circle r={9} fill="#FFD54A" />
          <circle cx={-3} cy={-1} r={1.6} fill="#3A2430" />
          <circle cx={3} cy={-1} r={1.6} fill="#3A2430" />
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

const LoveCoupons = () => {
  const { toast } = useToast();
  const [code] = useState(readGiftCode);
  const [gift] = useState<Gift | null>(() => (code ? decodeGift(code) : null));
  const [start] = useState(() => gift ?? readSaved());
  const [coupons, setCoupons] = useState<Coupon[]>(() => toCoupons(start?.coupons ?? readySet(COUPON_SETS["Valentine week"]), 0));
  const [title, setTitle] = useState(start?.title ?? "");
  const [to, setTo] = useState(start?.to ?? "");
  const [from, setFrom] = useState(start?.from ?? "");
  const [theme, setTheme] = useState<CouponTheme>(start?.theme ?? "Rose");
  const [paper, setPaper] = useState<Paper>(() => (navigator.language === "en-US" ? "Letter" : "A4"));
  const [selected, setSelected] = useState<number | null>(null);
  const [undo, setUndo] = useState<{ list: Coupon[]; what: string } | null>(null);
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

  const stage = useRef<HTMLElement>(null);
  const heading = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLElement>(null);
  const garden = useRef<Garden | null>(null);
  const nextId = useRef(1000);
  const partied = useRef(false);
  const praised = useRef(0);
  const focusId = useRef<number | null>(null);

  // Every call into the 3D garden goes through here: if drawing fails, the page drops to the flat version instead of blanking.
  const withGarden = (draw: (g: Garden) => void) => {
    try {
      if (garden.current) draw(garden.current);
    } catch (e) {
      console.error(e);
      setGarden3d("off");
    }
  };

  const openFlower = (id: number) => {
    if (coupons.some((c) => c.id === id && !c.open)) withGarden((g) => g.say(PRAISE[praised.current++ % PRAISE.length]));
    setCoupons((all) => all.map((c) => (c.id === id ? { ...c, open: true } : c)));
    setSelected(id);
  };
  const arrive = useRef(openFlower);
  arrive.current = openFlower;

  useEffect(() => {
    if (code && !gift) toast({ title: "That gift link is incomplete", description: "Ask for it again. You can still make your own garden here.", variant: "destructive" });
    // A second gift link pasted into the same tab only changes the #part, so load it properly.
    const reload = () => {
      if (window.location.hash.startsWith("#gift=")) window.location.reload();
    };
    window.addEventListener("hashchange", reload);
    return () => window.removeEventListener("hashchange", reload);
  }, [code, gift, toast]);

  useEffect(() => {
    let made: Garden | null = null;
    let gone = false;
    let hello = 0;
    import("@/lib/loveGarden/scene")
      .then(({ createGarden }) => {
        if (gone || !canvas.current) return;
        made = createGarden(canvas.current, {
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onArrive: (id) => arrive.current(id),
          onMove: () => setMoved(true),
          onBroken: (broken) => setGarden3d(broken ? "off" : "ready"),
        });
        garden.current = made;
        setGarden3d("ready");
        hello = window.setTimeout(() => made?.say(gift?.to ? `Hi ${gift.to}! 🌸` : "Hi! I'm Pip 🌸"), 1500);
      })
      .catch((e) => {
        console.error(e);
        setGarden3d("off");
      });
    return () => {
      gone = true;
      window.clearTimeout(hello);
      made?.dispose();
      garden.current = null;
    };
  }, [gift]);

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
  useEffect(() => {
    const box = heading.current;
    if (!box) return;
    const tell = () => withGarden((g) => g.setTop(box.offsetHeight));
    const watch = new ResizeObserver(tell);
    watch.observe(box);
    tell();
    return () => watch.disconnect();
  }, [garden3d]);

  useEffect(() => {
    if (gift) return;
    try {
      localStorage.setItem(SAVE_KEY, encodeGift({ to, from, theme, title, coupons: coupons.map(({ text, petal }) => ({ text, petal })) }));
    } catch {
      // Private mode or storage full: the work just lasts until the page closes.
    }
  }, [gift, to, from, theme, title, coupons]);

  // A new row should be ready to type in.
  useEffect(() => {
    if (focusId.current === null) return;
    document.getElementById(`coupon-${focusId.current}`)?.focus();
    focusId.current = null;
  }, [coupons]);

  const opened = coupons.filter((c) => c.open).length;
  const allOpen = coupons.length > 0 && opened === coupons.length;
  useEffect(() => {
    if (!allOpen) partied.current = false;
    else if (!partied.current && selected === null) {
      partied.current = true;
      withGarden((g) => {
        g.party();
        g.say("All bloomed! 🌈");
      });
    }
  }, [allOpen, selected]);

  const current = coupons.find((c) => c.id === selected);
  const number = current ? coupons.indexOf(current) + 1 : 0;
  const colors = COUPON_THEMES[theme];
  const night = theme === "Midnight";
  const written = coupons.filter((c) => c.text.trim());

  const change = (id: number, patch: Partial<Coupon>) => setCoupons((all) => all.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const replace = (next: Coupon[], what: string) => {
    setUndo({ list: coupons, what });
    setSelected(null);
    setCoupons(next);
  };
  const move = (index: number, by: number) =>
    setCoupons((all) => {
      const next = [...all];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  const add = () => {
    const id = nextId.current++;
    focusId.current = id;
    setUndo(null);
    setCoupons((all) => [...all, { id, text: "", petal: all.length % PETALS.length, open: true }]);
  };

  const visit = (id: number) => {
    setSelected(null);
    stage.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    if (garden3d === "ready" && garden.current) withGarden((g) => g.goTo(id));
    else openFlower(id);
  };

  const nextFlower = () => {
    if (!current) return;
    const rest = [...coupons.slice(number), ...coupons.slice(0, number - 1)];
    const next = rest.find((c) => !c.open) ?? rest[0];
    if (next) visit(next.id);
    else setSelected(null);
  };

  const giftLink = () =>
    `${window.location.origin}/love-coupon-maker#gift=${encodeGift({ to, from, theme, title, coupons: written.map(({ text, petal }) => ({ text: text.trim(), petal })) })}`;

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
      const bytes = await couponBook({ coupons: written.map((c) => c.text), colors: written.map((c) => PETALS[c.petal].hex), title, to, from, theme, paper });
      saveFile(bytes, "love-coupons.pdf");
    } catch (e) {
      toast({ title: "Could not make the PDF", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const card: CSSProperties = { background: colors.card, color: colors.ink };
  const field: CSSProperties = { background: colors.soft, color: colors.ink };

  const hero = (
    <>
      <Helmet>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&display=swap" />
      </Helmet>
      <style>{`@keyframes love-fall{to{transform:translate(40px,105vh) rotate(360deg)}}@media (prefers-reduced-motion:reduce){.love-petal{display:none}}`}</style>
      <section ref={stage} data-clarity-mask="true" className={`relative w-full scroll-mt-16 overflow-hidden ${garden3d === "off" ? "pb-10" : "h-[calc(100svh-4.5rem)] max-h-[880px] min-h-[540px]"}`} style={{ background: SKY[theme] }}>
        {Array.from({ length: 12 }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="love-petal pointer-events-none absolute -top-8 rounded-[60%_0_60%_0]"
            style={{ left: `${(i * 83) % 100}%`, width: 10 + (i % 3) * 4, height: 10 + (i % 3) * 4, background: PETALS[i % 2 ? 0 : 5].hex, opacity: 0.45, animation: `love-fall ${9 + (i % 5) * 2}s linear ${-i * 1.7}s infinite` }}
          />
        ))}
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label="A small 3D garden with Pip. Use the arrow keys or WASD to walk to a flower bud. The coupon list below does the same."
          className={`absolute inset-0 h-full w-full cursor-pointer touch-pan-y select-none outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white ${garden3d === "off" ? "hidden" : ""}`}
          onKeyDown={(e) => e.key === "Escape" && setSelected(null)}
        />

        <div ref={heading} className="pointer-events-none relative px-4 pt-4 text-center sm:pt-6">
          <h1 className="mx-auto max-w-3xl break-words text-[2.5rem] font-extrabold leading-[0.98] sm:text-6xl" style={{ ...CUTE, color: night ? "#fff" : "#6B1D42", textShadow: night ? "0 4px 0 rgba(0,0,0,.35)" : "0 4px 0 #fff, 0 10px 24px rgba(107,29,66,.18)" }}>
            {gift ? `${gift.title || "A love garden"} for ${gift.to || "you"}` : "Love Coupon Maker"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm font-bold sm:text-lg" style={{ ...CUTE, color: night ? "#E9E4FF" : "#6B1D42", textShadow: night ? "0 1px 8px #121a40" : "0 0 8px #fff, 0 0 4px #fff" }}>
            {gift
              ? `${gift.from || "Someone"} hid ${gift.coupons.length} coupon${gift.coupons.length === 1 ? "" : "s"} in these flowers. Go find them!`
              : "Grow a little garden of promises and give it to someone you love."}
          </p>
        </div>

        {garden3d !== "ready" && (
          <div className="relative flex flex-col items-center gap-3 px-6 pt-8 text-center text-sm font-bold" style={{ color: night ? "#fff" : "#6B1D42" }} role="status">
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4].map((i) => <Flower key={i} petal={i} open size={i === 2 ? 64 : 46} />)}
            </div>
            {garden3d === "loading" ? (
              <p className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Planting your garden…</p>
            ) : (
              <p>The 3D garden can't run on this device. Your flowers and coupons all work below.</p>
            )}
          </div>
        )}

        {!current && garden3d !== "off" && (
          <div className="pointer-events-none absolute inset-x-3 bottom-9 flex flex-col items-center gap-2">
            {!moved && garden3d === "ready" && (
              <span className="rounded-full bg-[#47172A]/85 px-4 py-2 text-center text-xs font-bold text-white">Tap a bud to send Pip there. Tap Pip to say hi.</span>
            )}
            <div className="flex w-full max-w-xl items-center justify-between gap-2">
              <div className="whitespace-nowrap rounded-full bg-white/90 px-4 py-2 text-sm font-extrabold text-[#47172A] shadow-md" style={CUTE} role="status">
                {allOpen ? "All in bloom 🌈" : `🌷 ${opened} / ${coupons.length} open`}
              </div>
              <div className="pointer-events-auto flex gap-2">
                {!allOpen && (
                  <button type="button" className={`${pill} whitespace-nowrap bg-white/90 !px-4 text-sm text-[#47172A]`} style={CUTE} onClick={() => setCoupons((all) => all.map((c) => ({ ...c, open: true })))}>
                    Open all
                  </button>
                )}
                <button type="button" className={`${pill} whitespace-nowrap !px-4 text-sm text-white`} style={{ ...CUTE, background: "#D6336C" }} onClick={() => list.current?.scrollIntoView({ behavior: "smooth" })}>
                  {gift ? "Coupons" : "Edit coupons"} <ArrowDown className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {current && (
          /* Without 3D there is no garden to float over, so the card sits in the flow. */
          <div ref={panel} className={garden3d === "off" ? "relative mx-auto mt-4 max-w-[26rem] px-3" : "absolute inset-x-2 bottom-6 animate-in slide-in-from-bottom-6 sm:inset-x-auto sm:left-1/2 sm:w-[26rem] sm:-translate-x-1/2"}>
            <div className="relative rounded-[2rem] border-4 border-dashed p-4 shadow-2xl" style={{ ...card, borderColor: colors.accent }}>
              <button type="button" aria-label="Close coupon" className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-full" onClick={() => setSelected(null)}>
                <X className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2 text-sm font-extrabold" style={{ ...CUTE, color: colors.accent }}>
                <Flower petal={current.petal} open size={34} /> Coupon {number} of {coupons.length}
              </div>
              {gift ? (
                <p className="my-3 break-words text-2xl font-extrabold leading-snug" style={CUTE}>{current.text}</p>
              ) : (
                <>
                  <textarea
                    key={current.id}
                    rows={2}
                    maxLength={MAX_TEXT}
                    value={current.text}
                    aria-label={`Promise on coupon ${number}`}
                    placeholder="Write your promise"
                    className="mt-2 w-full resize-none rounded-2xl px-3 py-2 text-base font-bold outline-none focus:ring-2"
                    style={field}
                    onChange={(e) => change(current.id, { text: e.target.value.replace(/\n/g, " ") })}
                  />
                  <div className="flex items-center justify-between" role="group" aria-label="Flower colour">
                    {PETALS.map((p, i) => (
                      <button key={p.name} type="button" aria-label={p.name} aria-pressed={current.petal === i} onClick={() => change(current.id, { petal: i })} className="inline-flex h-11 w-11 items-center justify-center">
                        <span className="h-7 w-7 rounded-full transition-transform" style={{ background: p.hex, boxShadow: current.petal === i ? `0 0 0 3px ${colors.card}, 0 0 0 5px ${p.hex}` : "none", transform: current.petal === i ? "scale(1.05)" : "scale(.85)" }} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div className="mt-2 flex items-center gap-2">
                {gift && (
                  <button type="button" className={`${pill} flex-1 border-2 text-sm`} style={{ borderColor: colors.accent, color: colors.accent }} onClick={() => toggleUsed(coupons.indexOf(current), current.text)}>
                    {used.includes(coupons.indexOf(current)) ? <><Check className="h-4 w-4" /> Used (undo)</> : <><Send className="h-4 w-4" /> Use this coupon</>}
                  </button>
                )}
                <button type="button" className={`${pill} flex-1`} style={{ ...CUTE, background: colors.accent, color: colors.card }} onClick={allOpen ? () => setSelected(null) : nextFlower}>
                  {allOpen ? "Done" : "Next flower"}
                </button>
              </div>
            </div>
          </div>
        )}

        <svg aria-hidden="true" viewBox="0 0 1440 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 -bottom-px h-7 w-full">
          <path d="M0 40 Q120 0 240 30 T480 30 T720 30 T960 30 T1200 30 T1440 25 V60 H0 Z" fill={colors.paper} />
        </svg>
      </section>
    </>
  );

  return (
    <PdfToolLayout
      slug="love-coupon-maker"
      title="Love Coupon Maker"
      metaTitle="Love Coupon Maker: Printable Valentine Coupon Book PDF | PDFly"
      metaDescription="Make love coupons in a little 3D garden: open each flower, write a promise, then send it as a playable gift or print the PDF. Free."
      tagline="Grow a little garden of promises and give it to someone you love."
      faqs={TOOL_FAQS["love-coupon-maker"]}
      howToSteps={HOW_TO}
      hero={hero}
    >
      <div className="-mx-2 rounded-[2.5rem] px-3 py-6 sm:mx-0 sm:px-8" style={{ background: colors.paper, color: colors.ink }} data-clarity-mask="true">
        <div className="mx-auto max-w-2xl space-y-8">
          <section ref={list} aria-labelledby="your-coupons" className="scroll-mt-24">
            <h2 id="your-coupons" className="text-center text-3xl font-extrabold" style={CUTE}>{gift ? "Your coupons" : "Write your coupons"}</h2>
            {!gift && (
              <>
                <p className="mt-1 text-center text-sm opacity-75">Tap any line to change it. Every line is one flower.</p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
                  <span className="opacity-75">Start from:</span>
                  {Object.entries(COUPON_SETS).map(([name, texts]) => (
                    <button key={name} type="button" className="min-h-11 rounded-full px-4 font-bold shadow-sm" style={card} onClick={() => replace(toCoupons(readySet(texts), (nextId.current += 100)), `Loaded “${name}”.`)}>
                      {name}
                    </button>
                  ))}
                  <button type="button" className="min-h-11 rounded-full px-4 font-bold shadow-sm" style={card} onClick={() => replace(toCoupons([{ text: "", petal: 0 }], (nextId.current += 100)), "Started a blank list.")}>
                    Blank
                  </button>
                </div>
              </>
            )}

            <ol className="mt-4 space-y-2">
              {coupons.map((c, i) => (
                <li key={c.id} className="flex items-center gap-2 rounded-3xl p-2 shadow-sm" style={card}>
                  <button
                    type="button"
                    onClick={() => visit(c.id)}
                    aria-label={`Show coupon ${i + 1} in the garden`}
                    className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-2xl text-xs font-extrabold transition active:scale-90"
                    style={field}
                  >
                    <Flower petal={c.petal} open={c.open} />
                    {i + 1}
                  </button>
                  {gift ? (
                    <p className={`min-w-0 flex-1 break-words font-bold ${c.open ? "" : "opacity-60"}`}>{c.open ? c.text : "Still a bud. Tap the flower to open it."}</p>
                  ) : (
                    <textarea
                      id={`coupon-${c.id}`}
                      rows={2}
                      maxLength={MAX_TEXT}
                      value={c.text}
                      aria-label={`Coupon ${i + 1}`}
                      placeholder="Write your promise"
                      className="min-w-0 flex-1 resize-none rounded-2xl px-3 py-2 text-[15px] font-bold leading-snug outline-none [field-sizing:content] focus:ring-2"
                      style={field}
                      onChange={(e) => change(c.id, { text: e.target.value.replace(/\n/g, " ") })}
                    />
                  )}
                  {gift ? (
                    used.includes(i) && <span className="shrink-0 rounded-full border-2 px-2 py-1 text-xs font-extrabold" style={{ borderColor: colors.accent, color: colors.accent }}>Used</span>
                  ) : (
                    <div className="flex shrink-0 items-center">
                      <div className="flex flex-col">
                        <button type="button" className={`${round} !h-8 !w-8`} disabled={i === 0} aria-label={`Move coupon ${i + 1} up`} onClick={() => move(i, -1)}>
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button type="button" className={`${round} !h-8 !w-8`} disabled={i === coupons.length - 1} aria-label={`Move coupon ${i + 1} down`} onClick={() => move(i, 1)}>
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </div>
                      <button type="button" className={round} aria-label={`Remove coupon ${i + 1}`} onClick={() => replace(coupons.filter((x) => x.id !== c.id), "Coupon removed.")}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ol>

            {undo && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl px-4 py-2 text-sm font-bold" style={field} role="status">
                {undo.what}
                <button type="button" className="inline-flex min-h-11 items-center gap-1 underline" onClick={() => { setCoupons(undo.list); setUndo(null); }}>
                  <Undo2 className="h-4 w-4" /> Undo
                </button>
              </div>
            )}

            {!gift && coupons.length < MAX_COUPONS && (
              <button type="button" onClick={add} className="mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-3xl border-4 border-dashed text-lg font-extrabold transition active:scale-[.98]" style={{ ...CUTE, borderColor: colors.accent, color: colors.accent }}>
                <Plus className="h-5 w-5" /> Add a coupon
              </button>
            )}
          </section>

          {!gift && (
            <section aria-labelledby="make-it-yours" className="rounded-[2rem] p-4 shadow-sm sm:p-6" style={card}>
              <h2 id="make-it-yours" className="text-center text-3xl font-extrabold" style={CUTE}>Make it yours</h2>
              <label className="mt-3 block text-sm font-bold">
                Title on the gift and PDF
                <input value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} placeholder="Love Coupons" className="mt-1 min-h-12 w-full rounded-2xl px-4 text-base outline-none focus:ring-2" style={field} />
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="text-sm font-bold">
                  For
                  <input value={to} maxLength={30} onChange={(e) => setTo(e.target.value)} placeholder="Their name" className="mt-1 min-h-12 w-full rounded-2xl px-4 text-base outline-none focus:ring-2" style={field} />
                </label>
                <label className="text-sm font-bold">
                  From
                  <input value={from} maxLength={30} onChange={(e) => setFrom(e.target.value)} placeholder="Your name" className="mt-1 min-h-12 w-full rounded-2xl px-4 text-base outline-none focus:ring-2" style={field} />
                </label>
              </div>
              <p className="mt-4 text-sm font-bold">Pick a garden</p>
              <div className="mt-2 grid grid-cols-5 gap-1" role="group" aria-label="Garden colours">
                {SKIES.map((name) => (
                  <button key={name} type="button" aria-pressed={theme === name} onClick={() => setTheme(name)} className="flex flex-col items-center gap-1 text-[11px] font-bold">
                    <span className="h-12 w-12 rounded-full border-4 transition-transform" style={{ background: SKY[name], borderColor: theme === name ? COUPON_THEMES[name].accent : "rgba(0,0,0,.08)", transform: theme === name ? "scale(1.12)" : "none" }} />
                    {name}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section aria-labelledby="give-it" className="rounded-[2rem] p-4 text-center shadow-sm sm:p-6" style={card}>
            <h2 id="give-it" className="text-3xl font-extrabold" style={CUTE}>{gift ? "Keep or pass it on" : "Give it"}</h2>
            <p className="mt-1 text-sm opacity-75">The link carries your names, coupons, flower colours and garden. Nothing is uploaded.</p>
            <button type="button" disabled={!written.length} className={`${pill} mt-4 !min-h-14 w-full text-lg text-white`} style={{ ...CUTE, background: "#157F3F" }} onClick={() => whatsapp(`I made you a little garden 🌷 Open the flowers: ${giftLink()}`)}>
              <Send className="h-5 w-5" /> Send on WhatsApp
            </button>
            <button type="button" disabled={!written.length} className={`${pill} mt-3 w-full border-2`} style={{ ...CUTE, borderColor: colors.accent, color: colors.accent }} onClick={copyGift}>
              <Copy className="h-5 w-5" /> Copy gift link
            </button>
            <div className="mt-3 flex gap-2">
              <button type="button" className={`${pill} !min-h-14 flex-1`} style={{ ...CUTE, background: colors.accent, color: colors.card }} onClick={download} disabled={busy || !written.length}>
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileDown className="h-5 w-5" />}
                Download PDF ({written.length})
              </button>
              <select aria-label="Paper size" className="min-h-14 rounded-full px-3 text-sm font-bold" style={field} value={paper} onChange={(e) => setPaper(e.target.value as Paper)}>
                <option>A4</option>
                <option>Letter</option>
              </select>
            </div>
            {gift && (
              <a href="/love-coupon-maker" className="mt-4 inline-flex min-h-11 items-center font-bold underline">Make your own garden</a>
            )}
          </section>

          <section aria-labelledby="how-to-play">
            <h2 id="how-to-play" className="text-center text-3xl font-extrabold" style={CUTE}>How to play</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-3">
              {HOW_TO.map((step, i) => (
                <li key={step} className="rounded-[2rem] p-4 text-center text-sm font-semibold shadow-sm" style={card}>
                  <span className="mb-1 flex justify-center"><Flower petal={i * 2} open={i > 0} size={52} /></span>
                  {step}
                </li>
              ))}
            </ol>
          </section>

          <p className="text-center text-sm">
            Want a photo gift too? <Link to="/2027-photo-calendar" className="font-bold underline">2027 photo calendar</Link>
          </p>
        </div>
      </div>
    </PdfToolLayout>
  );
};

export default LoveCoupons;
