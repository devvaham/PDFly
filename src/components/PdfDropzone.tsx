import { useCallback, useEffect, useRef, useState } from "react";
import { UploadCloud, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";
import { takeFiles } from "@/lib/handoff";

interface Props {
  multiple?: boolean;
  files: File[];
  onFiles: (files: File[]) => void;
  accept?: string;
  hint?: string;
}

export const PdfDropzone = ({ multiple = true, files, onFiles, accept = "application/pdf", hint }: Props) => {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // A file dropped on the home page arrives here.
  useEffect(() => {
    if (accept !== "application/pdf") return;
    const waiting = takeFiles("pdf");
    if (waiting.length) onFiles(multiple ? waiting : waiting.slice(0, 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const add = useCallback(
    (list: FileList | null) => {
      if (!list) return;
      const incoming = Array.from(list).filter((f) =>
        accept === "application/pdf" ? f.type === "application/pdf" || /\.pdf$/i.test(f.name) : true,
      );
      onFiles(multiple ? [...files, ...incoming] : incoming.slice(0, 1));
    },
    [files, multiple, onFiles, accept],
  );

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`drop-surface cursor-pointer px-5 py-8 text-center md:py-12 ${dragging ? "border-primary bg-accent" : ""}`}
      >
        <UploadCloud className="mx-auto mb-3 h-10 w-10 text-primary" aria-hidden="true" />
        {/* A real button, so the keyboard can open the file picker too. */}
        <Button type="button" className="h-12 px-8 text-base">
          {accept.startsWith("image/") ? "Choose photos" : multiple ? "Choose PDF files" : "Choose a PDF"}
        </Button>
        <p className="mt-3 text-sm font-medium">or drop {accept.startsWith("image/") || multiple ? "them" : "it"} here</p>
        <p className="mt-1 text-sm text-muted-foreground">{hint || "Your file stays on your device."}</p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => add(e.target.files)}
        />
      </div>

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((f, i) => (
            <li key={i} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card">
              <FileText className="w-4 h-4 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{f.name}</p>
                <p className="text-xs text-muted-foreground">{formatBytes(f.size)}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-11 w-11 sm:h-9 sm:w-9 p-0 shrink-0"
                onClick={(e) => { e.stopPropagation(); onFiles(files.filter((_, idx) => idx !== i)); }}
                aria-label="Remove"
              >
                <X className="w-4 h-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
