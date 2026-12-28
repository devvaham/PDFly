import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PETALS, SKIES } from "@/lib/loveGarden/gift";
import type { Garden } from "@/lib/loveGarden/scene";

export const SKY: Record<(typeof SKIES)[number], string> = {
  Rose: "linear-gradient(180deg,#FFBDD6 0%,#FFDCE8 50%,#FFF4EC 100%)",
  Marigold: "linear-gradient(180deg,#FFBE7A 0%,#FFDDAE 50%,#FFF6E4 100%)",
  Mint: "linear-gradient(180deg,#9BDDE8 0%,#CDF2EA 50%,#F6FFF6 100%)",
  Lavender: "linear-gradient(180deg,#BCA8FF 0%,#E2D3FF 50%,#FFF0FA 100%)",
  Midnight: "radial-gradient(1.5px 1.5px at 12% 28%,#fff 99%,transparent),radial-gradient(1px 1px at 33% 18%,#fff 99%,transparent),radial-gradient(1.5px 1.5px at 58% 34%,#fff 99%,transparent),radial-gradient(2px 2px at 88% 36%,#fff 99%,transparent),radial-gradient(1px 1px at 72% 20%,#fff 99%,transparent),linear-gradient(180deg,#121a40 0%,#2f3a73 60%,#6a5a9c 100%)",
};
export const CUTE: CSSProperties = { fontFamily: "'Baloo 2', ui-rounded, system-ui, sans-serif" };
export const PINK = "#D6336C";
export const INK = "#47172A";
export const pill = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-bold shadow-md transition hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-50";

const ring = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n);

/** The four flowers, drawn flat. `kind` follows KINDS in gift.ts. */
export function Flower({ petal, kind = 0, open = true, size = 40 }: { petal: number; kind?: number; open?: boolean; size?: number }) {
  const hex = PETALS[petal % PETALS.length].hex;
  return (
    <svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true">
      {!open ? (
        <>
          <path d="M 0 -17 C 14 -8 14 9 0 12 C -14 9 -14 -8 0 -17 Z" fill={hex} />
          <path d="M 0 17 C -14 15 -13 2 -11 -3 C -5 8 5 8 11 -3 C 13 2 14 15 0 17 Z" fill="#63B56A" />
        </>
      ) : kind === 1 ? (
        <>
          <path d="M -15 -12 L -6 -3 L 0 -17 L 6 -3 L 15 -12 C 18 10 9 17 0 17 C -9 17 -18 10 -15 -12 Z" fill={hex} />
          <path d="M 0 -17 C 9 -6 9 10 0 17 C -9 10 -9 -6 0 -17 Z" fill="#fff" opacity={0.25} />
        </>
      ) : (
        <>
          {kind === 0 && ring(5).map((a) => <circle key={a} cx={0} cy={-10} r={9} fill={hex} transform={`rotate(${a})`} />)}
          {kind === 2 && ring(12).map((a) => <ellipse key={a} cx={0} cy={-13} rx={4} ry={7} fill={hex} transform={`rotate(${a})`} />)}
          {kind === 3 && ring(9).map((a) => <ellipse key={a} cx={0} cy={-12} rx={4.6} ry={8} fill={hex} transform={`rotate(${a})`} />)}
          {kind === 0 && <circle r={11.5} fill={hex} stroke="#fff" strokeOpacity={0.55} strokeWidth={1.6} />}
          <circle r={8.5} fill={kind === 2 ? "#B9773A" : "#FFD54A"} />
          <circle cx={-3} cy={-1} r={1.5} fill="#3A2430" />
          <circle cx={3} cy={-1} r={1.5} fill="#3A2430" />
          <path d="M -3 2.6 Q 0 5.6 3 2.6" fill="none" stroke="#3A2430" strokeWidth={1.3} strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** The 3D world on a canvas. `state` is "off" where WebGL can't run, so callers can show a flat version. */
export function useGarden(on: { onArrive?: (id: number, asked: boolean) => void; onCatch?: (what: "heart" | "gold" | "drop") => void; onMove?: () => void; onPet?: () => void } = {}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const garden = useRef<Garden | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "off">("loading");
  const handlers = useRef(on);
  handlers.current = on;

  // Every call into the 3D world goes through here: if drawing fails, the page goes flat instead of blank.
  const draw = (run: (g: Garden) => void) => {
    try {
      if (garden.current) run(garden.current);
    } catch (e) {
      console.error(e);
      setState("off");
    }
  };

  useEffect(() => {
    let made: Garden | null = null;
    let gone = false;
    import("@/lib/loveGarden/scene")
      .then(({ createGarden }) => {
        if (gone || !canvas.current) return;
        made = createGarden(canvas.current, {
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onArrive: (id, asked) => handlers.current.onArrive?.(id, asked),
          onCatch: (what) => handlers.current.onCatch?.(what),
          onMove: () => handlers.current.onMove?.(),
          onPet: () => handlers.current.onPet?.(),
          onBroken: (broken) => setState(broken ? "off" : "ready"),
        });
        garden.current = made;
        setState("ready");
      })
      .catch((e) => {
        console.error(e);
        setState("off");
      });
    return () => {
      gone = true;
      made?.dispose();
      garden.current = null;
    };
  }, []);

  return { canvas, draw, state };
}
