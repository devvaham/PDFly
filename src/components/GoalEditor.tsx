import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { drawGoal, goalBox, loadGoalFont, metresFor, type GoalDesign, type GoalFont, type GoalPlace, PAPER } from "@/lib/goalArt";

const IDEAS = [
  ["WAKE UP AT 6", "⏰"], ["READ 20 PAGES", "📚"], ["GYM TODAY", "🏋️"], ["DRINK WATER", "💧"],
  ["STUDY 2 HOURS", "🎯"], ["NO PHONE IN BED", "🌙"], ["SAVE MONEY", "💰"], ["MEDITATE", "🧘"],
];
const SYMBOLS = ["🎯", "📚", "🏋️", "💧", "⏰", "🌙", "💰", "🧘", "❤️", "🔥", "⭐", "✅"];
const COLOURS = [["#FFD400", "Yellow"], ["#FFFFFF", "White"], ["#111111", "Black"], ["#C1121F", "Red"], ["#14213D", "Navy"], ["#0B6E4F", "Green"]];
const FONTS: [GoalFont, string][] = [["bold", "Tall"], ["serif", "Classic"], ["hand", "Handwritten"]];

interface Props {
  value: GoalDesign;
  onChange: (goal: GoalDesign) => void;
  place: Exclude<GoalPlace, "poster">;
  onPlace: (place: Exclude<GoalPlace, "poster">) => void;
  paper: keyof typeof PAPER;
  onError: (message: string) => void;
}

const chip = (on: boolean) =>
  `inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm ${on ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-primary/40"}`;

export function GoalEditor({ value, onChange, place, onPlace, paper, onError }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [capMm, setCapMm] = useState(0);
  const set = (part: Partial<GoalDesign>) => onChange({ ...value, ...part });
  const on = !!value.text.trim();

  useEffect(() => {
    let stale = false;
    if (on) {
      loadGoalFont().then(() => {
        if (!stale && canvas.current) setCapMm(drawGoal(canvas.current, value, goalBox(paper, place)));
      });
    }
    return () => { stale = true; };
  }, [on, value, place, paper]);

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      // Small copy: a phone photo at full size is far more than the print needs.
      set({ picture: await createImageBitmap(file, { imageOrientation: "from-image", resizeWidth: 900, resizeQuality: "high" }) });
    } catch {
      onError(`This browser cannot open ${file.name}. Use a JPG, PNG or WebP picture.`);
    }
  };

  const metres = metresFor(capMm);

  return (
    <fieldset className="space-y-4 rounded-xl border-2 border-primary/30 bg-card p-4">
      <legend className="sr-only">Your goal at the top</legend>
      <div>
        <h2 className="text-lg font-display font-bold">Put your goal on your 2027 calendar</h2>
        <p className="text-sm text-muted-foreground">It prints very large at the top, so you can read it from your bed.</p>
      </div>
      <textarea
        aria-label="Your goal"
        rows={2}
        maxLength={40}
        value={value.text}
        onChange={(e) => set({ text: e.target.value })}
        placeholder="READ 20 PAGES"
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-lg font-bold"
      />
      <div className="flex flex-wrap gap-2">
        {IDEAS.map(([text, symbol]) => (
          <button key={text} type="button" className={chip(value.text === text)} onClick={() => set({ text, symbol, picture: undefined })}>
            {symbol} {text[0] + text.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {on && (
        <>
          <div>
            <canvas ref={canvas} role="img" aria-label={`Preview: ${value.text}`} className="mx-auto h-auto max-h-64 max-w-full rounded-lg border border-border" />
            <p role="status" className="mt-2 text-center text-sm font-medium">
              {capMm === 0
                ? ""
                : capMm >= 28
                ? `Letters ${Math.round(capMm / 10)} cm tall: easy to read from 3 metres.`
                : `Letters ${(capMm / 10).toFixed(1)} cm tall: comfortable from about ${metres.toFixed(1)} m. For bigger letters use fewer words or the full-page poster.`}
            </p>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Symbol</p>
            <div className="flex flex-wrap items-center gap-2">
              {SYMBOLS.map((s) => (
                <button key={s} type="button" aria-label={`Symbol ${s}`} aria-pressed={!value.picture && value.symbol === s} className={`${chip(!value.picture && value.symbol === s)} min-w-11 justify-center text-xl`} onClick={() => set({ symbol: s, picture: undefined })}>
                  {s}
                </button>
              ))}
              <input
                aria-label="Type any emoji or letter"
                placeholder="Any emoji"
                value={SYMBOLS.includes(value.symbol) ? "" : value.symbol}
                maxLength={8}
                onChange={(e) => set({ symbol: e.target.value, picture: undefined })}
                className="min-h-11 w-28 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <label className={`${chip(!!value.picture)} cursor-pointer focus-within:ring-2`}>
                <ImagePlus className="h-4 w-4" /> Your picture
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              {(value.picture || value.symbol) && (
                <button type="button" className={chip(false)} onClick={() => set({ symbol: "", picture: undefined })}>
                  <X className="h-4 w-4" /> No symbol
                </button>
              )}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Colour</p>
            <div className="flex flex-wrap items-center gap-2">
              {COLOURS.map(([hex, name]) => (
                <button key={hex} type="button" aria-pressed={value.background === hex} className={chip(value.background === hex)} onClick={() => set({ background: hex })}>
                  <span className="h-5 w-5 rounded-full border border-border" style={{ background: hex }} /> {name}
                </button>
              ))}
              <label className={`${chip(false)} cursor-pointer`}>
                <input type="color" value={value.background} onChange={(e) => set({ background: e.target.value.toUpperCase() })} className="h-6 w-8 cursor-pointer" />
                Any colour
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FONTS.map(([id, name]) => (
              <button key={id} type="button" aria-pressed={value.font === id} className={chip(value.font === id)} onClick={() => set({ font: id })}>
                {name}
              </button>
            ))}
            <label className="inline-flex min-h-11 items-center gap-2 px-2 text-sm">
              <input type="checkbox" checked={value.capitals} onChange={(e) => set({ capitals: e.target.checked })} />
              Capital letters
            </label>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Where it goes</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant={place === "banner" ? "default" : "outline"} aria-pressed={place === "banner"} onClick={() => onPlace("banner")}>
                Big, across the top
              </Button>
              <Button type="button" variant={place === "corner" ? "default" : "outline"} aria-pressed={place === "corner"} onClick={() => onPlace("corner")}>
                Top right corner
              </Button>
            </div>
          </div>
        </>
      )}
    </fieldset>
  );
}
