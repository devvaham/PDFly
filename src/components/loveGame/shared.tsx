import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flowerSvg } from "@/lib/loveGarden/flowerSvg";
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

/** The four flowers, drawn flat. `kind` follows KINDS in gift.ts. */
export function Flower({ petal, kind = 0, open = true, size = 40 }: { petal: number; kind?: number; open?: boolean; size?: number }) {
  // Markup is built only from our own colours and numbers, never from anything typed.
  return <svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true" dangerouslySetInnerHTML={{ __html: flowerSvg(PETALS[petal % PETALS.length].hex, kind, open) }} />;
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
