import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Copy, Download, Link2, Loader2, Play, Send, Share2, Trash2, Undo2 } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import Game from "@/components/loveGame/Game";
import { CUTE, Flower, INK, PINK, SKY, pill, useGarden } from "@/components/loveGame/shared";
import { TOOL_FAQS } from "@/lib/toolCopy";
import { useToast } from "@/hooks/use-toast";
import { decodeGift, encodeGift, KINDS, MAX_LETTER, MAX_NOTES, MAX_TEXT, PETALS, SKIES, type Gift, type Note } from "@/lib/loveGarden/gift";
import { levelOf } from "@/lib/loveGarden/game";
import { offlineGame, offlineName } from "@/lib/loveGarden/offline";
import { makeShortCode, openShortCode } from "@/lib/loveGarden/shortLink";

type Row = Note & { id: number };
type Draft = { to: string; from: string; theme: Gift["theme"]; letter: string; days: number; notes: Note[] };

const SAVE_KEY = "pdfly-love-game";
const SETS: Record<string, string[]> = {
  "Sweet things": ["You make chai taste better", "I still smile at your first message", "Your laugh is my favourite sound", "You are my safe place", "I save your voice notes", "Home is wherever you are"],
  "Miss you": [
    "I typed your name, deleted it, and typed it again. That was my afternoon.",
    "My phone buzzed and my heart got there before my hand did.",
    "I saved you the last bite. I know you're not here. I still saved it.",
    "I read our old chats at 2 am and smiled at the ceiling like a fool.",
    "Don't hang up, even when we have nothing to say. I like knowing you're there.",
    "I looked at your photo until the screen went dark. Then I woke it up again.",
    "Everyone here is nice. None of them is you.",
    "Come back soon. I have a very long hug saved, and it's getting heavy.",
  ],
  "I'm sorry": ["I was wrong, and I know it", "I miss talking to you", "You did not deserve that tone", "I will listen first next time", "One hug, whenever you are ready", "I still choose you"],
  "Birthday": ["Happy birthday, favourite human", "Today you pick the food", "You grew kinder this year", "I am proud of you", "One wish, I will try to make it true", "Cake first, plans later"],
  "Love coupons": ["One free hug, no questions asked", "Breakfast in bed", "You pick the movie", "A long walk, phones away", "One argument where you win", "Dinner, cooked by me"],
};
const toNotes = (texts: string[]): Note[] => texts.map((text, i) => ({ text, petal: i % PETALS.length, kind: i % KINDS.length }));
const SAMPLE: Gift = { to: "", from: "Pip", theme: "Rose", until: 0, letter: "Now make one for someone you love. It takes two minutes.", notes: toNotes(SETS["Sweet things"]) };
const EXPIRY = [{ days: 1, label: "1 day" }, { days: 7, label: "7 days" }, { days: 30, label: "30 days" }];
const LEVEL_NOTE = ["Level 1: hidden inside flowers", "Level 2: opens as they catch hearts", "Level 3: behind matching cards"];

const HOW_TO = [
  "Add both names and write your secret messages. Each message is one flower.",
  "Play it yourself once, then send the link on WhatsApp.",
  "They find the flowers, catch hearts, match pairs and read your letter at the end.",
];

const CARD: CSSProperties = { background: "#fff", color: INK };
const FIELD: CSSProperties = { background: "#FFEFF3", color: INK };
const input = "mt-1 min-h-12 w-full rounded-2xl px-4 text-base outline-none focus:ring-2";
const icon = "inline-flex h-11 w-9 items-center justify-center rounded-full active:scale-90 disabled:opacity-25";

/** A gift link is read once; index.html has already moved it out of the address bar. */
const readGiftCode = (): string | null =>
  (window.history.state?.loveGift as string | undefined) ?? (window.location.hash.startsWith("#gift=") ? window.location.hash.slice(6) : null);

/** The code of a short link, /g#code. */
const readShort = (): string | null =>
  (window.history.state?.loveShort as string | undefined) ?? (window.location.pathname === "/g" ? window.location.hash.slice(1) || null : null);

const SHORT_TROUBLE = {
  gone: ["This game has closed 🥀", "The time it was set to stay open is over. Ask for a fresh link."],
  broken: ["This link is not complete", "A part of it went missing. Ask for the link again and open it from the message."],
  offline: ["Could not fetch your game", "Check your internet and try again."],
} as const;

/** What this visitor was making last time, so a reload never loses work. */
const readDraft = (): Draft => {
  const fresh: Draft = { to: "", from: "", theme: "Rose", letter: "", days: 30, notes: toNotes(SETS["Sweet things"]) };
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as Draft;
    if (!Array.isArray(d?.notes)) return fresh;
    const notes = d.notes.slice(0, MAX_NOTES).map((n) => ({ text: String(n.text ?? "").slice(0, MAX_TEXT), petal: PETALS[n.petal] ? n.petal : 0, kind: KINDS[n.kind] ? n.kind : 0 }));
    return { to: String(d.to ?? ""), from: String(d.from ?? ""), theme: SKIES.includes(d.theme) ? d.theme : "Rose", letter: String(d.letter ?? ""), days: EXPIRY.some((e) => e.days === d.days) ? d.days : 30, notes };
  } catch {
    return fresh;
  }
};

/** The garden at the top, planted with the messages as they are written. */
function HeroGarden({ notes, theme, to, from }: { notes: Row[]; theme: Gift["theme"]; to: string; from: string }) {
  const { canvas, draw, state } = useGarden({ onArrive: () => draw((g) => g.say("Your secret is safe here 🤫")) });
  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    draw((g) => g.setFlowers(notes.map((n) => ({ id: n.id, color: PETALS[n.petal].hex, kind: n.kind, open: true }))));
  }, [notes, state]);
  useEffect(() => {
    draw((g) => g.setTheme(theme));
  }, [theme, state]);
  useEffect(() => {
    draw((g) => g.setNames(to, from));
  }, [to, from, state]);
  useEffect(() => {
    const box = heading.current;
    if (!box) return;
    const tell = () => draw((g) => g.setTop(box.offsetHeight));
    const watch = new ResizeObserver(tell);
    watch.observe(box);
    tell();
    return () => watch.disconnect();
  }, [state]);
  const night = theme === "Midnight";
  return (
    <>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="A small 3D garden with Pip. Tap the grass or use the arrow keys to walk around."
        className={`absolute inset-0 h-full w-full cursor-pointer touch-pan-y select-none outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white ${state === "off" ? "hidden" : ""}`}
      />
      <div ref={heading} className="pointer-events-none relative px-4 pt-4 text-center sm:pt-6">
        <h1 className="mx-auto max-w-4xl text-[2.4rem] font-extrabold leading-[0.98] sm:text-6xl" style={{ ...CUTE, color: night ? "#fff" : "#6B1D42", textShadow: night ? "0 4px 0 rgba(0,0,0,.35)" : "0 4px 0 #fff, 0 10px 24px rgba(107,29,66,.18)" }}>
          Make them a little love game
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm font-bold sm:text-lg" style={{ ...CUTE, color: night ? "#E9E4FF" : "#6B1D42", textShadow: night ? "0 1px 8px #121a40" : "0 0 8px #fff, 0 0 4px #fff" }}>
          Hide secret messages in flowers. Send one link. They play to find them.
        </p>
      </div>
      {state === "off" && (
        <div className="relative flex justify-center gap-1 pt-10" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <Flower key={i} petal={i} kind={i} size={64} />)}
        </div>
      )}
    </>
  );
}

const LoveCoupons = () => {
  const { toast } = useToast();
  const [code] = useState(readGiftCode);
  const [gift, setGift] = useState<Gift | null>(() => (code ? decodeGift(code) : null));
  const [draft] = useState(readDraft);
  const [rows, setRows] = useState<Row[]>(() => draft.notes.map((n, i) => ({ ...n, id: i })));
  const [to, setTo] = useState(draft.to);
  const [from, setFrom] = useState(draft.from);
  const [theme, setTheme] = useState(draft.theme);
  const [letter, setLetter] = useState(draft.letter);
  const [days, setDays] = useState(draft.days);
  const [preview, setPreview] = useState<Gift | null>(null);
  const [short] = useState(readShort);
  const [fetching, setFetching] = useState<"busy" | keyof typeof SHORT_TROUBLE | "done" | null>(short ? "busy" : null);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState<{ url: string; long: boolean } | null>(null);
  const [making, setMaking] = useState(false);
  const [picking, setPicking] = useState<number | null>(null);
  const [undo, setUndo] = useState<{ rows: Row[]; what: string } | null>(null);
  const build = useRef<HTMLElement>(null);
  const nextId = useRef(1000);
  const focusId = useRef<number | null>(null);

  useEffect(() => {
    if (code && !decodeGift(code)) toast({ title: "That game link is incomplete", description: "Ask for it again. You can still make your own game here.", variant: "destructive" });
    // A second game link pasted into the same tab only changes the #part, so load it properly.
    const reload = () => {
      if (window.location.hash.startsWith("#gift=") || (window.location.pathname === "/g" && window.location.hash)) {
        window.history.replaceState(null, "", window.location.href);
        window.location.reload();
      }
    };
    window.addEventListener("hashchange", reload);
    return () => window.removeEventListener("hashchange", reload);
  }, [code, toast]);

  useEffect(() => {
    if (!short) return;
    let gone = false;
    setFetching("busy");
    void openShortCode(short).then((found) => {
      if (gone) return;
      if (typeof found === "string") return setFetching(found);
      const game = decodeGift(found.code);
      setGift(game);
      setFetching(game ? "done" : "broken");
    });
    return () => {
      gone = true;
    };
  }, [short, attempt]);

  // Anything changed means the link made earlier is out of date.
  useEffect(() => setReady(null), [to, from, theme, letter, days, rows]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ to, from, theme, letter, days, notes: rows.map(({ text, petal, kind }) => ({ text, petal, kind })) } satisfies Draft));
    } catch {
      // Private mode or storage full: the work just lasts until the page closes.
    }
  }, [to, from, theme, letter, days, rows]);

  // A new row should be ready to type in.
  useEffect(() => {
    if (focusId.current === null) return;
    document.getElementById(`note-${focusId.current}`)?.focus();
    focusId.current = null;
  }, [rows]);

  const written = rows.filter((r) => r.text.trim());
  const makeGift = (): Gift => ({
    to: to.trim(),
    from: from.trim(),
    theme,
    letter: letter.trim(),
    until: days ? Date.now() + days * 86_400_000 : 0,
    notes: written.map(({ text, petal, kind }) => ({ text: text.trim(), petal, kind })),
  });
  const change = (id: number, patch: Partial<Note>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const replace = (next: Row[], what: string) => {
    setUndo({ rows, what });
    setRows(next);
  };
  const move = (i: number, by: number) =>
    setRows((all) => {
      const next = [...all];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });
  const add = (kind: number) => {
    const id = nextId.current++;
    focusId.current = id;
    setUndo(null);
    setRows((all) => [...all, { id, text: "", petal: [0, 3, 2, 4][kind], kind }]);
  };
  const load = (name: string) => {
    nextId.current += 100;
    replace(toNotes(SETS[name]).map((n, i) => ({ ...n, id: nextId.current + i })), `Loaded “${name}”.`);
  };

  // Made once, then shared as often as they like. If the short link service fails, the long link does the same job.
  const createLink = async () => {
    setMaking(true);
    const code = encodeGift(makeGift());
    try {
      setReady({ url: `${window.location.origin}/g#${await makeShortCode(code, days)}`, long: false });
    } catch {
      setReady({ url: `${window.location.origin}/love-coupon-maker#gift=${code}`, long: true });
    } finally {
      setMaking(false);
    }
  };
  // The same game as one file, for people who would rather send a file than a link.
  const download = () => {
    const url = URL.createObjectURL(new Blob([offlineGame(makeGift(), SKY[theme])], { type: "text/html" }));
    Object.assign(document.createElement("a"), { href: url, download: offlineName(to) }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    toast({ title: "Game file saved", description: "Look in your Downloads." });
  };
  const message = "I made you a little game 💌 Play it here:";
  // window.open, not a link: an href would put the game's address into click analytics.
  const whatsapp = (url: string) => window.open(`https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`, "_blank", "noopener,noreferrer");
  const share = (url: string) => void navigator.share({ text: message, url }).catch(() => {});
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Game link copied", description: "Paste it in your chat with them." });
    } catch {
      toast({ title: "Copy this link", description: url });
    }
  };
  const leaveGame = () => {
    const { pathname } = window.location;
    window.history.replaceState({ ...window.history.state, loveGift: undefined, loveShort: undefined }, "", pathname === "/g" ? "/love-coupon-maker" : pathname);
    setGift(null);
    setFetching(null);
  };
  const night = theme === "Midnight";
  const playing = preview ?? gift;

  const hero = (
    <>
      <Helmet>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&display=swap" />
      </Helmet>
      <section data-clarity-mask="true" className="relative h-[calc(100svh-4.5rem)] max-h-[760px] min-h-[540px] w-full overflow-hidden" style={{ background: SKY[theme] }}>
        {!playing && !short && <HeroGarden notes={rows} theme={theme} to={to} from={from} />}
        <div className="pointer-events-none absolute inset-x-3 bottom-10 flex flex-wrap items-center justify-center gap-2">
          <button type="button" className={`${pill} pointer-events-auto !min-h-14 text-lg text-white`} style={{ ...CUTE, background: PINK }} onClick={() => build.current?.scrollIntoView({ behavior: "smooth" })}>
            Make your game <ArrowDown className="h-5 w-5" />
          </button>
          <button type="button" className={`${pill} pointer-events-auto !min-h-14 bg-white/95 text-lg`} style={{ ...CUTE, color: INK }} onClick={() => setPreview(SAMPLE)}>
            <Play className="h-5 w-5" /> Play a sample
          </button>
        </div>
        <svg aria-hidden="true" viewBox="0 0 1440 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 -bottom-px h-7 w-full">
          <path d="M0 40 Q120 0 240 30 T480 30 T720 30 T960 30 T1200 30 T1440 25 V60 H0 Z" fill="#FFF3F0" />
        </svg>
      </section>
    </>
  );

  return (
    <PdfToolLayout
      slug="love-coupon-maker"
      title="Love Game Maker"
      metaTitle="Love Game Maker: Send a Secret Message Game by Link | PDFly"
      metaDescription="Make a love game with your own secret messages, roses and a letter. Your partner plays it from a link: find flowers, catch hearts, match pairs. Free."
      tagline="Hide secret messages in flowers, send one link, and let them play to find them."
      faqs={TOOL_FAQS["love-coupon-maker"]}
      howToSteps={HOW_TO}
      hero={hero}
    >
      {playing && <Game gift={playing} preview={!!preview} onClose={preview ? () => setPreview(null) : leaveGame} />}
      {!playing && fetching && fetching !== "done" && (
        <div role="dialog" aria-modal="true" aria-live="polite" className="fixed inset-0 z-[60] flex items-center justify-center px-4" style={{ background: SKY.Rose }}>
          <div className="w-full max-w-md rounded-[2rem] border-4 border-dashed bg-[#FFFDF9] p-5 text-center shadow-2xl" style={{ ...CUTE, borderColor: PINK, color: INK }}>
            <div className="flex justify-center"><Flower petal={0} size={72} open={fetching !== "busy"} /></div>
            {fetching === "busy" ? (
              <p className="mt-2 flex items-center justify-center gap-2 text-xl font-extrabold"><Loader2 className="h-5 w-5 animate-spin" /> Opening your game…</p>
            ) : (
              <>
                <h2 className="mt-2 text-2xl font-extrabold">{SHORT_TROUBLE[fetching][0]}</h2>
                <p className="mt-1 font-bold">{SHORT_TROUBLE[fetching][1]}</p>
                {fetching === "offline" && <button type="button" className={`${pill} mt-3 w-full text-white`} style={{ background: PINK }} onClick={() => setAttempt((n) => n + 1)}>Try again</button>}
                <button type="button" className="mt-2 min-h-11 font-bold underline" onClick={leaveGame}>Make your own game</button>
              </>
            )}
          </div>
        </div>
      )}

      <div className="-mx-2 rounded-[2.5rem] px-3 py-6 sm:mx-0 sm:px-8" style={{ background: "#FFF3F0", color: INK }} data-clarity-mask="true">
        <div className="mx-auto max-w-2xl space-y-6">
          <section ref={build} aria-labelledby="who" className="scroll-mt-24 rounded-[2rem] p-4 shadow-sm sm:p-6" style={CARD}>
            <h2 id="who" className="text-center text-3xl font-extrabold" style={CUTE}>1. Who is it for?</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="text-sm font-bold">
                Their name
                <input value={to} maxLength={30} onChange={(e) => setTo(e.target.value)} placeholder="Riya" className={input} style={FIELD} />
              </label>
              <label className="text-sm font-bold">
                Your name
                <input value={from} maxLength={30} onChange={(e) => setFrom(e.target.value)} placeholder="Aman" className={input} style={FIELD} />
              </label>
            </div>
          </section>

          <section aria-labelledby="secrets">
            <h2 id="secrets" className="text-center text-3xl font-extrabold" style={CUTE}>2. Hide your secrets</h2>
            <p className="mt-1 text-center text-sm opacity-75">One flower, one message. Tap a flower to change it.</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="opacity-75">Start from:</span>
              {Object.keys(SETS).map((name) => (
                <button key={name} type="button" className="min-h-11 rounded-full px-4 font-bold shadow-sm" style={CARD} onClick={() => load(name)}>{name}</button>
              ))}
              <button type="button" className="min-h-11 rounded-full px-4 font-bold shadow-sm" style={CARD} onClick={() => replace([{ id: nextId.current++, text: "", petal: 0, kind: 0 }], "Started a blank list.")}>Blank</button>
            </div>

            <ol className="mt-4 space-y-2">
              {rows.map((r, i) => {
                const level = levelOf(i, rows.length);
                return (
                  <li key={r.id}>
                    {(i === 0 || levelOf(i - 1, rows.length) !== level) && <p className="mb-1 mt-3 px-2 text-sm font-extrabold" style={{ ...CUTE, color: PINK }}>{LEVEL_NOTE[level]}</p>}
                    <div className="rounded-3xl p-2 shadow-sm" style={CARD}>
                      <div className="flex items-center gap-1">
                        <button type="button" className="flex h-14 w-12 shrink-0 items-center justify-center rounded-2xl active:scale-90" style={FIELD} aria-label={`Change flower ${i + 1}`} aria-expanded={picking === r.id} onClick={() => setPicking(picking === r.id ? null : r.id)}>
                          <Flower petal={r.petal} kind={r.kind} />
                        </button>
                        <textarea
                          id={`note-${r.id}`}
                          rows={2}
                          maxLength={MAX_TEXT}
                          value={r.text}
                          aria-label={`Secret message ${i + 1}`}
                          placeholder="Write a secret"
                          className="min-w-0 flex-1 resize-none rounded-2xl px-3 py-2 text-[15px] font-bold leading-snug outline-none [field-sizing:content] focus:ring-2"
                          style={FIELD}
                          onChange={(e) => change(r.id, { text: e.target.value })}
                        />
                        <div className="flex shrink-0 flex-col">
                          <button type="button" className={`${icon} !h-8`} disabled={i === 0} aria-label={`Move message ${i + 1} up`} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></button>
                          <button type="button" className={`${icon} !h-8`} disabled={i === rows.length - 1} aria-label={`Move message ${i + 1} down`} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></button>
                        </div>
                        <button type="button" className={icon} aria-label={`Remove message ${i + 1}`} onClick={() => replace(rows.filter((x) => x.id !== r.id), "Flower removed.")}><Trash2 className="h-4 w-4" /></button>
                      </div>
                      {picking === r.id && (
                        <div className="mt-2 space-y-1">
                          <div className="flex justify-center gap-1" role="group" aria-label="Flower type">
                            {KINDS.map((name, k) => (
                              <button key={name} type="button" aria-pressed={r.kind === k} onClick={() => change(r.id, { kind: k })} className="flex flex-col items-center rounded-2xl px-2 py-1 text-xs font-bold" style={r.kind === k ? FIELD : undefined}>
                                <Flower petal={r.petal} kind={k} size={34} /> {name}
                              </button>
                            ))}
                          </div>
                          <div className="flex justify-center" role="group" aria-label="Flower colour">
                            {PETALS.map((p, c) => (
                              <button key={p.name} type="button" aria-label={p.name} aria-pressed={r.petal === c} onClick={() => change(r.id, { petal: c })} className="inline-flex h-11 w-11 items-center justify-center">
                                <span className="h-7 w-7 rounded-full" style={{ background: p.hex, boxShadow: r.petal === c ? `0 0 0 3px #fff, 0 0 0 5px ${p.hex}` : "none" }} />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>

            {undo && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl px-4 py-2 text-sm font-bold" style={FIELD} role="status">
                {undo.what}
                <button type="button" className="inline-flex min-h-11 items-center gap-1 underline" onClick={() => { setRows(undo.rows); setUndo(null); }}><Undo2 className="h-4 w-4" /> Undo</button>
              </div>
            )}

            {rows.length < MAX_NOTES && (
              <div className="mt-3 rounded-3xl border-4 border-dashed p-3 text-center" style={{ borderColor: PINK }}>
                <p className="font-extrabold" style={{ ...CUTE, color: PINK }}>Add a flower ({rows.length} in the garden)</p>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {KINDS.map((name, k) => (
                    <button key={name} type="button" onClick={() => add(k)} className="flex flex-col items-center rounded-2xl py-2 text-xs font-bold shadow-sm active:scale-95" style={CARD}>
                      <Flower petal={[0, 3, 2, 4][k]} kind={k} size={40} /> {name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section aria-labelledby="finish" className="rounded-[2rem] p-4 shadow-sm sm:p-6" style={CARD}>
            <h2 id="finish" className="text-center text-3xl font-extrabold" style={CUTE}>3. The ending and the look</h2>
            <label className="mt-3 block text-sm font-bold">
              Letter they read after the last level
              <textarea rows={4} maxLength={MAX_LETTER} value={letter} onChange={(e) => setLetter(e.target.value)} placeholder="Write what you never say out loud" className={`${input} py-3`} style={FIELD} />
            </label>
            <p className="mt-4 text-sm font-bold">Pick a garden</p>
            <div className="mt-2 grid grid-cols-5 gap-1" role="group" aria-label="Garden colours">
              {SKIES.map((name) => (
                <button key={name} type="button" aria-pressed={theme === name} onClick={() => setTheme(name)} className="flex flex-col items-center gap-1 text-[11px] font-bold">
                  <span className="h-12 w-12 rounded-full border-4 transition-transform" style={{ background: SKY[name], borderColor: theme === name ? PINK : "rgba(0,0,0,.08)", transform: theme === name ? "scale(1.12)" : "none" }} />
                  {name}
                </button>
              ))}
            </div>
            <p className="mt-4 text-sm font-bold">The link stays open for</p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="How long the link works">
              {EXPIRY.map((e) => (
                <button key={e.days} type="button" aria-pressed={days === e.days} onClick={() => setDays(e.days)} className="min-h-11 rounded-full text-sm font-bold" style={days === e.days ? { background: PINK, color: "#fff" } : FIELD}>{e.label}</button>
              ))}
            </div>
          </section>

          <section aria-labelledby="send" className="rounded-[2rem] p-4 text-center shadow-sm sm:p-6" style={{ ...CARD, background: night ? "#EDE9FF" : "#fff" }}>
            <h2 id="send" className="text-3xl font-extrabold" style={CUTE}>4. Send it</h2>
            <p className="mt-1 text-sm opacity-75">Your game is locked in your browser before it is saved, and deleted after the time you picked. Anyone with the link can open it.</p>
            <button type="button" disabled={!written.length} className={`${pill} mt-3 w-full border-2`} style={{ ...CUTE, borderColor: PINK, color: PINK }} onClick={() => setPreview(makeGift())}>
              <Play className="h-5 w-5" /> Play it yourself first
            </button>
            {!ready ? (
              <button type="button" disabled={!written.length || making} className={`${pill} mt-3 !min-h-14 w-full text-lg text-white`} style={{ ...CUTE, background: PINK }} onClick={createLink}>
                {making ? <Loader2 className="h-5 w-5 animate-spin" /> : <Link2 className="h-5 w-5" />} {making ? "Making your link…" : "Create my game link"}
              </button>
            ) : (
              <div className="mt-3" role="status">
                <input readOnly value={ready.url} aria-label="Your game link" onFocus={(e) => e.target.select()} className="min-h-12 w-full rounded-2xl px-3 text-center text-sm font-bold" style={FIELD} />
                {ready.long && <p className="mt-1 text-xs font-bold" style={{ color: PINK }}>The short link service is busy, so this is the long one. It works the same.</p>}
                <button type="button" className={`${pill} mt-3 !min-h-14 w-full text-lg text-white`} style={{ ...CUTE, background: "#157F3F" }} onClick={() => whatsapp(ready.url)}>
                  <Send className="h-5 w-5" /> Send on WhatsApp
                </button>
                <div className="mt-3 flex gap-2">
                  <button type="button" className={`${pill} flex-1 border-2`} style={{ ...CUTE, borderColor: INK, color: INK }} onClick={() => copy(ready.url)}>
                    <Copy className="h-5 w-5" /> Copy link
                  </button>
                  {"share" in navigator && (
                    <button type="button" className={`${pill} flex-1 border-2`} style={{ ...CUTE, borderColor: INK, color: INK }} onClick={() => share(ready.url)}>
                      <Share2 className="h-5 w-5" /> Share
                    </button>
                  )}
                </div>
              </div>
            )}
            <button type="button" disabled={!written.length} className={`${pill} mt-3 w-full border-2`} style={{ ...CUTE, borderColor: INK, color: INK }} onClick={download}>
              <Download className="h-5 w-5" /> Download as a game file
            </button>
            <p className="mt-1 text-xs opacity-75">The file opens in Chrome on Android or a computer, even offline, and does not expire. iPhones don't run game files, so send them the link.</p>
            {!written.length && <p className="mt-2 text-sm font-bold" style={{ color: PINK }}>Write at least one secret message first.</p>}
          </section>

          <section aria-labelledby="how-to-play">
            <h2 id="how-to-play" className="text-center text-3xl font-extrabold" style={CUTE}>How it works</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-3">
              {HOW_TO.map((step, i) => (
                <li key={step} className="rounded-[2rem] p-4 text-center text-sm font-semibold shadow-sm" style={CARD}>
                  <span className="mb-1 flex justify-center"><Flower petal={i * 2} kind={i} open={i > 0} size={52} /></span>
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
