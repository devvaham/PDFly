import { useCallback, useEffect, useRef, useState } from "react";
import { Upload, ImagePlus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { takeFiles } from "@/lib/handoff";
import { ACCEPT_STRING, SUPPORTED_EXTENSIONS } from "@/lib/imageConverter";
import { motion, AnimatePresence } from "framer-motion";

interface ImageUploadZoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  imageCount: number;
}

export const ImageUploadZone = ({ onFilesSelected, disabled, imageCount }: ImageUploadZoneProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragError, setDragError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback((fileList: FileList | null) => {
    if (!fileList) return;
    const files = Array.from(fileList);
    const valid = files.filter((f) => {
      const ext = "." + f.name.split(".").pop()?.toLowerCase();
      return f.type.startsWith("image/") || SUPPORTED_EXTENSIONS.includes(ext);
    });
    if (valid.length < files.length) {
      setDragError(`${files.length - valid.length} unsupported file(s) skipped`);
      setTimeout(() => setDragError(""), 3000);
    }
    if (valid.length > 0) onFilesSelected(valid);
  }, [onFilesSelected]);

  // Photos dropped on the home page arrive here.
  useEffect(() => {
    const waiting = takeFiles("image");
    if (waiting.length) onFilesSelected(waiting);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!disabled) handleFiles(e.dataTransfer.files);
  }, [disabled, handleFiles]);

  return (
    <div className="space-y-3">
      <div
        className={`drop-surface cursor-pointer px-5 py-8 text-center md:py-12 ${isDragging ? "border-primary bg-accent" : ""} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT_STRING}
          className="hidden"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleFiles(e.target.files)}
          disabled={disabled}
        />
        {imageCount > 0 ? (
          <ImagePlus className="mx-auto mb-3 h-10 w-10 text-primary" aria-hidden="true" />
        ) : (
          <Upload className="mx-auto mb-3 h-10 w-10 text-primary" aria-hidden="true" />
        )}
        <Button type="button" disabled={disabled} className="h-12 px-8 text-base">
          {imageCount > 0 ? "Add more photos" : "Choose photos"}
        </Button>
        <p className="mt-3 text-sm font-medium">or drop them here</p>
        <p className="mt-1 text-sm text-muted-foreground">JPG, PNG, WebP, HEIC, TIFF and more, up to 500 MB together.</p>
      </div>

      <AnimatePresence>
        {dragError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 px-4 py-2 rounded-lg"
          >
            <AlertCircle className="w-4 h-4" />
            {dragError}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
