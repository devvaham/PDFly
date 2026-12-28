import { useRef, useState } from "react";
import { PenTool } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cropToInk } from "@/lib/imageTools/signature";

const INKS = { Black: "#111111", Blue: "#0b1f66" };

/**
 * A box to sign in with a finger or mouse. Gives back the signature cropped to the ink,
 * on a clear background, or null when the box is empty.
 */
export const DrawPad = ({ tall, ink: start = "Black", onChange }: { tall?: boolean; ink?: keyof typeof INKS; onChange: (signature: HTMLCanvasElement | null) => void }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const down = useRef(false);
  const [ink, setInk] = useState<keyof typeof INKS>(start);
  const height = tall ? 900 : 300;
  const point = (e: React.PointerEvent) => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height] as const;
  };
  const stop = () => {
    if (!down.current) return;
    down.current = false;
    onChange(cropToInk(ref.current!));
  };
  const recolor = (next: keyof typeof INKS) => {
    setInk(next);
    const g = ref.current!.getContext("2d")!;
    g.globalCompositeOperation = "source-in";
    g.fillStyle = INKS[next];
    g.fillRect(0, 0, 900, height);
    g.globalCompositeOperation = "source-over";
    onChange(cropToInk(ref.current!));
  };

  return (
    <div>
      <canvas
        ref={ref}
        width={900}
        height={height}
        aria-label={tall ? "Draw your three signatures here, one below the other" : "Draw your signature here"}
        className="w-full rounded-xl border-2 border-dashed border-border bg-white touch-none cursor-crosshair"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          down.current = true;
          const g = ref.current!.getContext("2d", { willReadFrequently: true })!;
          g.lineWidth = 6;
          g.lineCap = g.lineJoin = "round";
          g.strokeStyle = INKS[ink];
          const [x, y] = point(e);
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 0.1, y); // a tap leaves a dot
          g.stroke();
        }}
        onPointerMove={(e) => {
          if (!down.current) return;
          const g = ref.current!.getContext("2d")!;
          g.lineTo(...point(e));
          g.stroke();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
      />
      <div className="mt-2 flex items-center gap-2">
        {(Object.keys(INKS) as (keyof typeof INKS)[]).map((name) => (
          <Button key={name} type="button" size="sm" variant={ink === name ? "default" : "outline"} aria-pressed={ink === name} onClick={() => recolor(name)}>
            {name} ink
          </Button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => {
            ref.current!.getContext("2d")!.clearRect(0, 0, 900, height);
            onChange(null);
          }}
        >
          Clear
        </Button>
      </div>
    </div>
  );
};

/** For upload boxes: draw the signature instead of picking a file, and hand it on as one. */
export const DrawAsFile = ({ tall, onFile }: { tall?: boolean; onFile: (file: File) => void }) => {
  const [open, setOpen] = useState(false);
  const [drawn, setDrawn] = useState<HTMLCanvasElement | null>(null);

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setOpen(true)}>
        <PenTool className="w-4 h-4 mr-2" /> Or draw it here
      </Button>
    );
  }
  return (
    <div className="mt-3 space-y-2">
      {tall && <p className="text-sm">Sign three times, one below the other.</p>}
      <DrawPad tall={tall} onChange={setDrawn} />
      <Button type="button" className="w-full" disabled={!drawn} onClick={() => drawn?.toBlob((b) => b && onFile(new File([b], "signature.png", { type: "image/png" })))}>
        Use this drawing
      </Button>
      <p className="text-xs text-muted-foreground">
        Some notices ask for a signature written on white paper. If yours does, sign on paper and upload a photo of it.
      </p>
    </div>
  );
};
