import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Lock, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addMade, type Made } from "@/lib/madeFiles";
import { stashFiles } from "@/lib/handoff";

const NONE: Made = { at: 0, files: [] };

/**
 * After any tool saves a file, offers to send that file from the device's share sheet.
 * Every tool saves through a download link, so watching those links covers all of them.
 * The file stays in the browser; nothing is uploaded or stored.
 */
export const ShareFile = () => {
  const [made, setMade] = useState(NONE);
  const [help, setHelp] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => setMade(NONE), [pathname]);

  useEffect(() => {
    const keep = async (a: HTMLAnchorElement) => {
      if (!a.download || !a.href.startsWith("blob:")) return;
      const [name, at] = [a.download, Date.now()];
      try {
        const blob = await (await fetch(a.href)).blob(); // fetch starts before the page revokes the URL
        setHelp(false);
        setMade((m) => addMade(m, new File([blob], name, { type: blob.type }), at));
      } catch {
        // The download itself has already happened; only the share offer is skipped.
      }
    };
    // Links made in code never reach the document, links on the page never call click().
    HTMLAnchorElement.prototype.click = function () {
      void keep(this);
      HTMLElement.prototype.click.call(this);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[download]");
      if (a) void keep(a as HTMLAnchorElement);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      delete (HTMLAnchorElement.prototype as { click?: unknown }).click;
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  if (!made.files.length) return null;

  const share = async () => {
    const data = { files: made.files };
    if (!navigator.canShare?.(data)) return setHelp(true);
    try {
      await navigator.share(data);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setHelp(true);
    }
  };

  const many = made.files.length > 1;
  return (
    <aside
      aria-label="Share your file"
      className="fixed inset-x-3 bottom-3 z-40 rounded-xl border border-primary/30 bg-card p-3 shadow-xl sm:right-auto sm:w-96"
    >
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-medium" data-clarity-mask="true">
          {many ? `${made.files.length} files saved` : `Saved: ${made.files[0].name}`}
        </p>
        <button type="button" className="-m-2 p-2" onClick={() => setMade(NONE)} aria-label="Close">
          <X className="h-4 w-4" />
        </button>
      </div>
      <Button className="mt-2 min-h-11 w-full" onClick={share}>
        <Share2 className="mr-2 h-4 w-4" /> Share {many ? "files" : "file"} on WhatsApp
      </Button>
      {!many && /\.pdf$/i.test(made.files[0].name) && !["/protect-pdf", "/unlock-pdf"].includes(pathname) && (
        <Button
          variant="outline"
          className="mt-2 min-h-11 w-full"
          onClick={() => {
            stashFiles(made.files);
            navigate("/protect-pdf");
          }}
        >
          <Lock className="mr-2 h-4 w-4" /> Add a password first
        </Button>
      )}
      <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
        {help
          ? `This browser can't send the file for you. Open WhatsApp and attach ${many ? "them" : "it"} from your Downloads folder.`
          : "Sent straight from your device. We don't upload or keep it."}
      </p>
    </aside>
  );
};
