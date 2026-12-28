import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { pdfTemplates, type PDFTemplate } from "@/types/pdf";
import { Shuffle, Check } from "lucide-react";

interface TemplateSelectorProps {
  selectedTemplate: string;
  onTemplateChange: (templateId: string) => void;
}

const FONTS = { helvetica: "Helvetica, Arial, sans-serif", times: "'Times New Roman', Times, serif", courier: "'Courier New', Courier, monospace" };

/** A small drawing of the page the generator makes for this look. */
const MiniPage = ({ t }: { t: PDFTemplate }) => {
  const { primary, secondary, accent, background, text } = t.colors;
  const centred = t.header === "centered" || t.header === "frame";
  const band = t.header === "band";
  const rule = t.header === "underline" ? "2px solid" : t.header === "rule" ? "1px solid" : t.header === "double" ? "3px double" : undefined;
  return (
    <span aria-hidden="true" className="relative block aspect-[210/260] w-full overflow-hidden rounded-md border border-border text-left" style={{ background, fontFamily: FONTS[t.font] }}>
      {t.header === "sidebar" && <span className="absolute inset-y-0 left-0 w-[7%]" style={{ background: primary }} />}
      {t.header === "frame" && <span className="absolute inset-[5%] border" style={{ borderColor: secondary }} />}
      {t.header === "edges" && <span className="absolute inset-x-0 top-0 h-[5%]" style={{ background: primary }} />}
      {t.header === "edges" && <span className="absolute inset-x-0 bottom-0 h-[3%]" style={{ background: primary }} />}
      {t.header === "dots" && <span className="absolute -right-3 -top-3 h-10 w-10 rounded-full" style={{ background: accent }} />}
      {t.header === "dots" && <span className="absolute right-6 -top-2 h-5 w-5 rounded-full" style={{ background: secondary }} />}
      {t.header === "stripes" && (
        <span className="absolute left-[10%] top-[5%] flex gap-0.5">
          {[primary, secondary, accent].map((c) => <span key={c} className="h-1.5 w-3" style={{ background: c }} />)}
        </span>
      )}
      <span className={`block ${band ? "px-[10%] pb-[7%] pt-[14%]" : "px-[11%] pt-[15%]"} ${centred ? "text-center" : ""}`} style={band ? { background: primary } : undefined}>
        <span
          className={`inline-block font-bold leading-none ${t.header === "box" ? "border-2 px-1 py-0.5" : ""} ${t.header === "bar" ? "border-l-[3px] pl-1" : ""}`}
          style={{ color: band ? "#fff" : primary, borderColor: t.header === "bar" ? primary : secondary, fontSize: t.titleSize * 0.65 }}
        >
          Title
        </span>
        {rule && <span className="mt-1 block" style={{ borderBottom: rule, borderColor: secondary }} />}
        {centred && <span className="mx-auto mt-1 block h-0.5 w-6" style={{ background: secondary }} />}
      </span>
      <span className="block space-y-[5px] px-[11%] pt-[9%]">
        {[100, 92, 97, 60, 0, 95, 88, 70].map((w, i) => (
          <span key={i} className="block h-[2px] rounded" style={{ width: `${w}%`, background: text, opacity: 0.55 }} />
        ))}
      </span>
    </span>
  );
};

export const TemplateSelector = ({
  selectedTemplate,
  onTemplateChange,
}: TemplateSelectorProps) => {
  const handleRandom = () => {
    const others = pdfTemplates.filter((t) => t.id !== selectedTemplate);
    onTemplateChange(others[Math.floor(Math.random() * others.length)].id);
  };

  return (
    <Card className="mb-6 p-4 md:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-extrabold">Pick a look</h2>
        <Button onClick={handleRandom} variant="outline" className="h-11 gap-2">
          <Shuffle className="h-4 w-4" />
          Random
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 md:gap-3">
        {pdfTemplates.map((template) => {
          const on = selectedTemplate === template.id;
          return (
            <button
              key={template.id}
              type="button"
              aria-pressed={on}
              title={template.description}
              onClick={() => onTemplateChange(template.id)}
              className={`relative rounded-lg border-2 p-1.5 transition-colors ${on ? "border-primary bg-accent" : "border-transparent hover:border-primary/40"}`}
            >
              {on && (
                <span className="absolute -right-1.5 -top-1.5 z-10 rounded-full bg-primary p-1 text-primary-foreground">
                  <Check className="h-3 w-3" />
                </span>
              )}
              <MiniPage t={template} />
              <span className="mt-1.5 block text-xs font-bold">{template.name}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
};
