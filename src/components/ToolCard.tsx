import { Link } from "react-router-dom";
import { categoryOf } from "@/lib/categories";
import type { ToolEntry } from "@/lib/toolsList";
import { cn } from "@/lib/utils";

export const ToolIcon = ({ tool, className }: { tool: ToolEntry; className?: string }) => (
  <span className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", categoryOf(tool.slug).tile, className)}>
    <tool.icon className="h-5 w-5" aria-hidden="true" />
  </span>
);

export const ToolCard = ({ tool }: { tool: ToolEntry }) => (
  <Link to={tool.href} className="card-link flex h-full flex-col gap-2.5 p-3.5 sm:flex-row sm:gap-3 sm:p-4">
    <ToolIcon tool={tool} />
    <span className="min-w-0">
      <span className="block text-sm font-bold leading-snug">{tool.label}</span>
      <span className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{tool.desc}</span>
    </span>
  </Link>
);
