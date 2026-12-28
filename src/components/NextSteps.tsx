import { useNavigate } from "react-router-dom";
import { stashFiles } from "@/lib/handoff";

const ACTIONS = [
  { href: "/compress-pdf", label: "Compress it" },
  { href: "/sign-pdf", label: "Sign it" },
  { href: "/organize-pdf", label: "Reorder or delete pages" },
  { href: "/redact-pdf", label: "Black out details" },
  { href: "/pdf-to-markdown", label: "Get the text for AI" },
  { href: "/pdf-safety-check", label: "Check for hidden text" },
  { href: "/merge-pdf", label: "Merge with another" },
];

/** Offers to carry the file just made straight into another tool, without downloading and picking it again. */
export const NextSteps = ({ file, from }: { file: File; from: string }) => {
  const navigate = useNavigate();
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-sm font-semibold mb-2">Do something else with this file</p>
      <div className="flex flex-wrap gap-2">
        {ACTIONS.filter((a) => a.href !== from).map((a) => (
          <button
            key={a.href}
            type="button"
            className="min-h-11 rounded-lg border border-border px-3 text-sm hover:border-primary/40 hover:bg-primary/5"
            onClick={() => {
              stashFiles([file]);
              navigate(a.href);
            }}
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
};
