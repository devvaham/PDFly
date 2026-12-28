import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { categoryOf } from "@/lib/categories";
import { TOOLS } from "@/lib/toolsList";
import { ToolIcon } from "@/components/ToolCard";

/** The top of every tool page: where you are, what the tool does, what it promises. */
export const PageHero = ({ slug, title, tagline, wide }: { slug: string; title: string; tagline: string; wide?: boolean }) => {
  // Preset pages (compress-pdf-to-200kb, resize-signature-to-10kb) belong to their tool; guide pages to none.
  const own = /image-to-|signature-to-/.test(slug) ? "resize-image" : slug;
  const tool = TOOLS.find((t) => t.slug === own) ?? TOOLS.find((t) => own.startsWith(`${t.slug}-`));
  return (
    <div className="hero-wash">
      <div className={`container mx-auto px-4 pb-6 pt-6 sm:px-5 md:pt-10 ${wide ? "max-w-6xl" : "max-w-4xl"}`}>
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
          <Link to="/create" className="hover:text-primary">All tools</Link>
          {tool && <><span aria-hidden="true"> / </span>{categoryOf(tool.slug).title}</>}
        </nav>
        <div className="flex items-start gap-3 sm:gap-4">
          {tool && <ToolIcon tool={tool} className="h-12 w-12 sm:h-14 sm:w-14 sm:[&>svg]:h-7 sm:[&>svg]:w-7" />}
          <div className="min-w-0">
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground sm:text-lg">{tagline}</p>
          </div>
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-medium sm:text-sm">
          {["Runs on your device", "Free, no signup", "No watermark"].map((x) => (
            <li key={x} className="inline-flex items-center gap-1"><Check className="h-4 w-4 text-primary" aria-hidden="true" />{x}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
