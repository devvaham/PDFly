import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, X } from "lucide-react";
import { PETALS, type Gift } from "@/lib/loveGarden/gift";
import { deck, heartGoal, revealOnMatch, split, unlockedBy } from "@/lib/loveGarden/game";
import { CUTE, Flower, INK, PINK, SKY, pill, useGarden } from "./shared";
import { chime, music, setMuted as muteSound } from "./sound";

type Phase = "intro" | "find" | "catch" | "match" | "end";

const LEVELS = [
  { phase: "find", name: "Find", title: "Find the hidden flowers", how: "Tap a bud and Pip will walk there. Each one is hiding a secret." },
  { phase: "catch", name: "Catch", title: "Catch the falling hearts", how: "Tap or drag to move Pip under a heart. Gold counts three. Rain takes one away." },
  { phase: "match", name: "Match", title: "Match the flower pairs", how: "Turn two cards. Every pair you match opens more secrets." },
] as const;

interface Props {
  gift: Gift;
  /** True when the maker is trying their own game before sending it. */
  preview?: boolean;
  onClose: () => void;
}

export default function Game({ gift, preview, onClose }: Props) {
  const { to, from, notes, theme } = gift;
  const total = notes.length;
  const [a, b, c] = split(total);
  const [phase, setPhase] = useState<Phase>("intro");
  const [ready, setReady] = useState(false);
  const [found, setFound] = useState<number[]>([]);
  const [queue, setQueue] = useState<number[]>([]);
  const [hearts, setHearts] = useState(0);
  const [cards, setCards] = useState(() => deck(c));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [slips, setSlips] = useState(0);
  const [muted, setMuted] = useState(false);
  const [showSecrets, setShowSecrets] = useState(false);
  const hud = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  // Checked once on opening, so a game never shuts in the middle of being played.
  const [closed] = useState(() => !preview && gift.until > 0 && Date.now() > gift.until);

  const sound = chime;
  const goal = heartGoal(b);
  const inPlay = (i: number) => i < a || (i < a + b ? phase !== "intro" && phase !== "find" : found.includes(i));

  const reveal = (ids: number[]) => {
    const fresh = ids.filter((i) => !found.includes(i));
    if (!fresh.length) return;
    setFound((all) => [...all, ...fresh]);
    setQueue((q) => [...q, ...fresh]);
    setScore((s) => s + 100 * fresh.length);
    sound("open");
  };

  const { canvas, draw, state } = useGarden({
    onPet: () => sound("squeak"),
    onArrive: (id, asked) => {
      if (queue.length) return;
      // Read it again only when they tapped it, not each time Pip strolls past.
      if (found.includes(id)) asked && setQueue([id]);
      else if (phase === "find" && ready && id < a) reveal([id]);
    },
    onCatch: (what) => {
      if (phase !== "catch" || !ready) return;
      if (what === "drop") {
        draw((g) => g.sad());
        setSlips((s) => s + 1);
        setHearts((h) => Math.max(0, h - 1));
        sound("bad");
      } else catchHeart(what === "gold" ? 3 : 1);
    },
  });

  const catchHeart = (worth: number) => {
    setHearts((h) => Math.min(goal, h + worth));
    setScore((s) => s + 10 * worth);
    navigator.vibrate?.(20);
    sound(worth > 1 ? "gold" : "heart");
  };

  // Notes in level 2 open as the hearts add up.
  useEffect(() => {
    if (phase !== "catch" || queue.length) return;
    const due = unlockedBy(hearts, b);
    const next = Array.from({ length: due }, (_, i) => a + i).find((i) => !found.includes(i));
    if (next !== undefined) reveal([next]);
  }, [phase, hearts, queue.length]);

  // Move to the next level once this one is done and its last message has been read.
  useEffect(() => {
    if (queue.length || !ready) return;
    const has = (start: number, n: number) => Array.from({ length: n }, (_, i) => start + i).every((i) => found.includes(i));
    let next: Phase | null = null;
    if (phase === "find" && has(0, a)) next = "catch";
    else if (phase === "catch" && hearts >= goal && has(a, b)) next = "match";
    else if (phase === "match" && matched.length === cards.length / 2 && has(a + b, c)) next = "end";
    if (!next) return;
    setPhase(next);
    setReady(next === "end");
    sound(next === "end" ? "win" : "level");
    draw((g) => g.dance());
  }, [phase, ready, queue.length, found, hearts, matched]);

  useEffect(() => {
    draw((g) => g.setFlowers(notes.map((n, i) => ({ id: i, color: PETALS[n.petal].hex, kind: n.kind, open: found.includes(i), hidden: !inPlay(i) }))));
  }, [found, phase, state]);
  useEffect(() => {
    draw((g) => {
      g.setTheme(theme);
      g.setNames(to, from);
    });
  }, [state]);
  useEffect(() => {
    draw((g) => g.setTapOnly(phase !== "find" || !ready));
  }, [phase, ready, state]);
  useEffect(() => {
    draw((g) => g.setRain(phase === "catch" && ready && !queue.length));
  }, [phase, ready, queue.length, state]);
  useEffect(() => {
    if (phase !== "end") return;
    draw((g) => {
      g.party();
      g.fireworks();
    });
  }, [phase, state]);

  useEffect(() => {
    const tell = () =>
      draw((g) => {
        g.setTop(hud.current?.offsetHeight ?? 0);
        g.setCover(sheet.current?.offsetHeight ?? 0);
      });
    const watch = new ResizeObserver(tell);
    if (hud.current) watch.observe(hud.current);
    if (sheet.current) watch.observe(sheet.current);
    tell();
    return () => watch.disconnect();
  }, [state]);

  // Background music runs from the first tap to the letter, and picks up pace while hearts fall.
  useEffect(() => {
    if (phase !== "intro") music({ night: theme === "Midnight", lively: phase === "catch" && ready });
  }, [phase, ready]);
  useEffect(() => muteSound(muted), [muted]);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && preview && onClose();
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", key);
      window.clearTimeout(timer.current);
      music(null);
      muteSound(false);
    };
  }, []);

  const flip = (at: number) => {
    if (queue.length || flipped.length === 2 || flipped.includes(at) || matched.includes(cards[at])) return;
    const next = [...flipped, at];
    setFlipped(next);
    sound("flip");
    if (next.length < 2) return;
    const same = cards[next[0]] === cards[next[1]];
    if (!same) {
      setSlips((s) => s + 1);
      window.setTimeout(() => sound("miss"), 250);
    }
    timer.current = window.setTimeout(() => {
      setFlipped([]);
      if (!same) return;
      setMatched((m) => [...m, cards[at]]);
      setScore((s) => s + 50);
      sound("match");
      const opened = revealOnMatch(matched.length, cards.length / 2, c).map((i) => a + b + i);
      if (opened.length) reveal(opened);
    }, same ? 450 : 900);
  };

  const replay = () => {
    setPhase("intro");
    setReady(false);
    setFound([]);
    setQueue([]);
    setHearts(0);
    setCards(deck(c));
    setFlipped([]);
    setMatched([]);
    setScore(0);
    setSlips(0);
    setShowSecrets(false);
  };

  const stars = slips <= 3 ? 3 : slips <= 8 ? 2 : 1;
  const level = LEVELS.findIndex((l) => l.phase === phase);
  const night = theme === "Midnight";
  const note = queue.length ? notes[queue[0]] : null;
  const card = "pointer-events-auto mx-auto w-full max-w-md rounded-[2rem] border-4 border-dashed bg-[#FFFDF9] p-4 text-center shadow-2xl animate-in slide-in-from-bottom-6";
  const cardStyle = { ...CUTE, borderColor: PINK, color: INK };
  const goText = phase === "find" ? `${found.filter((i) => i < a).length} / ${a} flowers` : phase === "catch" ? `${hearts} / ${goal} hearts` : `${matched.length} / ${cards.length / 2} pairs`;
  const big = `${pill} mt-3 w-full text-lg text-white`;

  return (
    <div role="dialog" aria-modal="true" aria-label={`A game for ${to || "you"}`} data-clarity-mask="true" className="fixed inset-0 z-[60] overflow-hidden" style={{ background: SKY[theme] }}>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="The garden. Use the arrow keys or WASD to move Pip."
        className={`absolute inset-0 h-full w-full cursor-pointer touch-none select-none outline-none ${state === "off" ? "hidden" : ""}`}
      />

      <div ref={hud} className="pointer-events-none relative px-3 pt-3">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          {preview && (
            <button type="button" aria-label="Back to editing" onClick={onClose} className="pointer-events-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#47172A] shadow-md">
              <X className="h-5 w-5" />
            </button>
          )}
          <ol className="flex flex-1 items-center justify-center gap-1 text-xs font-extrabold" style={CUTE} aria-label="Levels">
            {LEVELS.map((l, i) => (
              <li key={l.phase} aria-current={l.phase === phase ? "step" : undefined} className="rounded-full px-3 py-1.5 shadow" style={{ background: l.phase === phase ? PINK : "rgba(255,255,255,.9)", color: l.phase === phase ? "#fff" : INK }}>
                {phase === "end" || (level > i && phase !== "intro") ? "✓" : i + 1} {l.name}
              </li>
            ))}
            <li className="rounded-full px-3 py-1.5 shadow" style={{ background: phase === "end" ? PINK : "rgba(255,255,255,.9)" }}>💌</li>
          </ol>
          <button type="button" aria-label={muted ? "Turn sound on" : "Turn sound off"} onClick={() => setMuted((m) => !m)} className="pointer-events-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#47172A] shadow-md">
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
        {level >= 0 && ready && (
          <div className="mx-auto mt-2 flex max-w-xs justify-between rounded-full bg-white/90 px-4 py-1.5 text-sm font-extrabold text-[#47172A] shadow" style={CUTE} role="status">
            <span>{goText}</span>
            {phase === "find" && state === "ready" && (
              <button type="button" className="pointer-events-auto underline" style={{ color: PINK }} onClick={() => draw((g) => g.goTo(Array.from({ length: a }, (_, i) => i).find((i) => !found.includes(i)) ?? 0))}>
                Show me one
              </button>
            )}
            <span>⭐ {score}</span>
          </div>
        )}
        {state === "loading" && <p className="mt-6 text-center text-sm font-bold" style={{ color: night ? "#fff" : INK }}>Planting the garden…</p>}
      </div>

      <div ref={sheet} className="pointer-events-none absolute inset-x-0 bottom-0 max-h-[78%] overflow-y-auto px-3 pb-4">
        {closed ? (
          <div className={card} style={cardStyle}>
            <h2 className="text-2xl font-extrabold">This game has closed 🥀</h2>
            <p className="mt-1 font-bold">{from || "The sender"} set it to stay open for a while, and that time is over. Ask them for a fresh link.</p>
            <button type="button" className={big} style={{ background: PINK }} onClick={onClose}>Make your own game</button>
          </div>
        ) : note ? (
          <div className={card} style={cardStyle} role="alert">
            <div className="flex justify-center"><Flower petal={note.petal} kind={note.kind} size={64} /></div>
            <p className="text-sm font-extrabold" style={{ color: PINK }}>Secret {found.indexOf(queue[0]) + 1} of {total}</p>
            <p className="my-2 whitespace-pre-wrap break-words text-2xl font-extrabold leading-snug">{note.text}</p>
            <button type="button" className={big} style={{ background: PINK }} autoFocus onClick={() => { setQueue((q) => q.slice(1)); canvas.current?.focus({ preventScroll: true }); }}>Keep playing</button>
          </div>
        ) : phase === "intro" ? (
          <div className={card} style={cardStyle}>
            <h2 className="break-words text-3xl font-extrabold leading-tight [text-wrap:balance]">{to || "Hey you"}, {from || "someone"} made you a game 💌</h2>
            <p className="mt-1 font-bold">3 short levels, {total} secret message{total === 1 ? "" : "s"}, and a letter at the end.</p>
            <button type="button" className={`${big} !min-h-14 !text-xl`} style={{ background: PINK }} onClick={() => { sound("open"); setPhase("find"); }}>Start playing</button>
          </div>
        ) : level >= 0 && !ready ? (
          <div className={card} style={cardStyle}>
            <p className="text-sm font-extrabold" style={{ color: PINK }}>{level ? `Level ${level} clear! ⭐ ` : ""}Level {level + 1} of 3</p>
            <h2 className="text-2xl font-extrabold">{LEVELS[level].title}</h2>
            <p className="mt-1 font-bold">{LEVELS[level].how}</p>
            <button type="button" className={big} style={{ background: PINK }} autoFocus onClick={() => { setReady(true); canvas.current?.focus({ preventScroll: true }); }}>Go!</button>
          </div>
        ) : phase === "match" ? (
          <div className="pointer-events-auto mx-auto grid max-w-md gap-2 rounded-[2rem] bg-white/70 p-3 shadow-2xl" style={{ gridTemplateColumns: `repeat(${cards.length === 6 ? 3 : cards.length === 10 ? 5 : 4}, minmax(0, 1fr))` }}>
            {cards.map((pair, i) => {
              const up = flipped.includes(i) || matched.includes(pair);
              return (
                <button key={i} type="button" aria-label={up ? `${PETALS[pair].name} flower` : `Hidden card ${i + 1}`} onClick={() => flip(i)} className="flex h-[4.5rem] items-center justify-center rounded-2xl border-4 border-white text-3xl shadow transition active:scale-90 sm:h-24" style={{ background: up ? "#FFFDF9" : PINK, opacity: matched.includes(pair) ? 0.55 : 1 }}>
                  {up ? <Flower petal={pair} kind={pair % 4} size={52} /> : "💗"}
                </button>
              );
            })}
          </div>
        ) : phase === "end" ? (
          <div className={card} style={cardStyle}>
            <p className="text-3xl" aria-label={`${stars} of 3 stars`}>{"⭐".repeat(stars)}</p>
            <h2 className="text-2xl font-extrabold">{to ? `Dear ${to},` : "Dear you,"}</h2>
            <p className="my-2 whitespace-pre-wrap break-words text-lg font-bold leading-snug">{gift.letter || "I made this just for you. Every flower is something I wanted you to hear."}</p>
            <p className="text-right font-extrabold" style={{ color: PINK }}>With love, {from || "me"}</p>
            <div className="mt-2 flex flex-wrap justify-center" aria-label={`Your bouquet of ${total} flowers`}>
              {notes.map((n, i) => <Flower key={i} petal={n.petal} kind={n.kind} size={28} />)}
            </div>
            <button type="button" className="mt-2 min-h-11 font-bold underline" aria-expanded={showSecrets} onClick={() => setShowSecrets((s) => !s)}>
              {showSecrets ? "Hide the secrets" : `Read all ${total} secrets again`}
            </button>
            {showSecrets && (
              <ul className="space-y-1 text-left">
                {notes.map((n, i) => (
                  <li key={i} className="flex items-center gap-2 font-bold"><Flower petal={n.petal} kind={n.kind} size={24} /> <span className="min-w-0 break-words">{n.text}</span></li>
                ))}
              </ul>
            )}
            {preview ? (
              <button type="button" className={big} style={{ background: PINK }} onClick={onClose}>Back to editing</button>
            ) : (
              <button type="button" className={big} style={{ background: "#157F3F" }} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`I finished your game with ${"⭐".repeat(stars)} and found all ${total} secrets 💝`)}`, "_blank", "noopener,noreferrer")}>
                Reply on WhatsApp
              </button>
            )}
            <div className="mt-2 flex justify-center gap-4 font-bold underline">
              <button type="button" className="min-h-11" onClick={replay}>Play again</button>
              {!preview && <button type="button" className="min-h-11" onClick={onClose}>Make your own</button>}
            </div>
          </div>
        ) : state === "off" ? (
          <FlatLevel phase={phase} flowers={notes.slice(0, a)} found={found} onFlower={(i) => (found.includes(i) ? setQueue([i]) : reveal([i]))} onHeart={() => catchHeart(1)} />
        ) : null}
      </div>
    </div>
  );
}

/** Levels 1 and 2 without 3D: tap the buds, tap the hearts. */
function FlatLevel({ phase, flowers, found, onFlower, onHeart }: { phase: Phase; flowers: Gift["notes"]; found: number[]; onFlower: (i: number) => void; onHeart: () => void }) {
  const [spot, setSpot] = useState(4);
  useEffect(() => {
    if (phase !== "catch") return;
    const hop = window.setInterval(() => setSpot((s) => (s + 1 + Math.floor(Math.random() * 8)) % 9), 1100);
    return () => window.clearInterval(hop);
  }, [phase]);
  return (
    <div className={`pointer-events-auto mx-auto mb-10 max-w-sm rounded-[2rem] bg-white/80 p-3 ${phase === "catch" ? "grid grid-cols-3 gap-2" : "flex flex-wrap justify-center gap-2"}`}>
      {phase === "catch"
        ? Array.from({ length: 9 }, (_, i) => (
            <button key={i} type="button" aria-label={i === spot ? "Catch the heart" : "Empty"} className="h-20 rounded-2xl bg-white text-4xl" onClick={() => { if (i === spot) { onHeart(); setSpot((i + 4) % 9); } }}>
              {i === spot ? "💗" : ""}
            </button>
          ))
        : flowers.map((f, i) => (
            <button key={i} type="button" aria-label={`Flower ${i + 1}`} className="rounded-2xl bg-white p-2" onClick={() => onFlower(i)}>
              <Flower petal={f.petal} kind={f.kind} open={found.includes(i)} size={64} />
            </button>
          ))}
    </div>
  );
}
