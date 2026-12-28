import { Link } from "react-router-dom";
import { Github, Mail } from "lucide-react";
import { CATEGORIES, toolsIn } from "@/lib/categories";
import { Brand } from "@/components/Header";
import { EXAM_PAGES, pagePath } from "@/lib/examPages";
import { ApiStatusBadge } from "@/components/ApiStatusBadge";

export const Footer = () => {
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="container mx-auto max-w-7xl px-4 py-10 sm:px-5">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Brand />
          <p className="max-w-xs text-sm text-muted-foreground">Free PDF tools that open your files on your own device.</p>
        </div>

        {/* Every tool, on every page: this is the site's internal linking surface. */}
        <nav className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4" aria-label="All tools">
          {CATEGORIES.map((c) => (
            <div key={c.id}>
              <h3 className="mb-2 text-sm font-extrabold">{c.title}</h3>
              <ul className="text-sm">
                {toolsIn(c).map((t) => (
                  <li key={t.href}>
                    <Link to={t.href} className="inline-block py-1.5 text-muted-foreground transition-colors hover:text-foreground">{t.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div>
          <nav className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 border-t border-border pt-8 md:grid-cols-3" aria-label="Guides and company">
            <div>
              <h3 className="mb-2 text-sm font-extrabold">Guides</h3>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/blog" className="text-muted-foreground hover:text-foreground transition-colors">Blog</Link></li>
                <li><Link to="/exam/ssc-signature-size" className="text-muted-foreground hover:text-foreground transition-colors">SSC signature size</Link></li>
                <li><Link to="/exam/upsc-photo-signature-size" className="text-muted-foreground hover:text-foreground transition-colors">UPSC photo &amp; signature</Link></li>
                {EXAM_PAGES.map((e) => (
                  <li key={e.slug}><Link to={pagePath(e)} className="text-muted-foreground hover:text-foreground transition-colors">{e.dir ? e.name.split(":")[0] : `${e.name.split(":")[0]} upload size`}</Link></li>
                ))}
                <li><Link to="/id-photo-crop" className="text-muted-foreground hover:text-foreground transition-colors">Aadhaar / PAN photo crop</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-extrabold">Developers</h3>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/docs" className="text-muted-foreground hover:text-foreground transition-colors">API documentation</Link></li>
                <li><Link to="/api-playground" className="text-muted-foreground hover:text-foreground transition-colors">API playground</Link></li>
                <li><Link to="/status" className="text-muted-foreground hover:text-foreground transition-colors">System status</Link></li>
                <li><Link to="/pricing" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-extrabold">Company</h3>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/create" className="text-muted-foreground hover:text-foreground transition-colors">All tools</Link></li>
                <li><Link to="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">Privacy policy</Link></li>
                <li><Link to="/terms" className="text-muted-foreground hover:text-foreground transition-colors">Terms of service</Link></li>
                <li>
                  <a href="https://github.com/devvaham/PDFly" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
                    <Github className="w-3.5 h-3.5" /> GitHub
                  </a>
                </li>
                <li>
                  <a href="mailto:support@3idhmind.in" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
                    <Mail className="w-3.5 h-3.5" /> support@3idhmind.in
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-8 pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-[11px] text-muted-foreground">
            &copy; {new Date().getFullYear()} PDFly by 3idhMinds. All rights reserved.
          </p>
          {/* Real probe, on every page. See components/ApiStatusBadge.tsx. */}
          <ApiStatusBadge className="self-start sm:self-auto" />
        </div>
      </div>
    </footer>
  );
};
