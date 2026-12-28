import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { CATEGORIES, toolsIn } from "@/lib/categories";
import { ToolCard } from "@/components/ToolCard";
import { ArrowRight } from "lucide-react";

const Create = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead />
      <Header />

      <main className="container mx-auto px-4 sm:px-5 py-10 md:py-16 max-w-6xl flex-1">
        <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">All PDF tools</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground md:text-lg">
          Every tool here runs in your browser. It is free, adds no watermark and needs no account.
        </p>

        {CATEGORIES.map((c) => (
          <section key={c.id} className="mt-10">
            <h2 className="mb-3 text-lg font-extrabold">{c.title}</h2>
            <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
              {toolsIn(c).map((t) => (
                <li key={t.href}><ToolCard tool={t} /></li>
              ))}
            </ul>
          </section>
        ))}

        <div className="mt-12 rounded-2xl border border-border bg-muted/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">Building something?</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Every tool is also a REST endpoint. Free API keys, generous limits.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Link
              to="/docs"
              className="inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full border border-border hover:border-primary/40 transition-colors"
            >
              API docs
            </Link>
            <Link
              to="/api-playground"
              className="inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Try it live <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Create;
