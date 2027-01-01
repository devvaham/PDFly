import { LogIn, LogOut, Menu, KeyRound, Search, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Link, useNavigate } from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CATEGORIES, toolsIn } from "@/lib/categories";

// Only signed-in visitors need it, and it pulls in the auth SDK.
const ProfileMenu = lazy(() => import("@/components/ProfileMenu").then((m) => ({ default: m.ProfileMenu })));

const ToolSearch = lazy(() => import("@/components/ToolSearch"));

// Blog was reachable only by typing /blog. It is the content surface the whole
// SEO strategy depends on, and nothing on the site linked to it from the top
// level. `/docs` is public and stays public: API documentation behind a login
// cannot be indexed, and a developer evaluating the API will not sign up first.
const NAV = [
  { to: "/docs", label: "API" },
  { to: "/blog", label: "Blog" },
  { to: "/api-playground", label: "Playground" },
  { to: "/pricing", label: "Pricing" },
];

export const Brand = () => (
  <Link to="/" className="flex items-center gap-2 rounded-md">
    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
      <FileText className="h-5 w-5" aria-hidden="true" />
    </span>
    <span className="flex flex-col leading-none">
      <span className="text-lg font-extrabold tracking-tight">PDFly</span>
      <span className="mt-0.5 text-[10px] text-muted-foreground">by 3idhMinds</span>
    </span>
  </Link>
);

export const Header = () => {
  const { user, loading: authLoading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchUsed, setSearchUsed] = useState(false);
  const navigate = useNavigate();

  const openSearch = () => { setSearchUsed(true); setSearchOpen(true); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = async () => {
    const { signOut } = await import("@/lib/firebase/auth");
    await signOut();
    navigate("/");
  };
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
      <div className="container mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-5">
        <Brand />

        <button
          type="button"
          onClick={openSearch}
          className="ml-auto flex h-11 items-center gap-2 rounded-lg border border-input bg-card px-3 text-sm text-muted-foreground hover:border-primary/50 md:ml-6 md:w-64"
          aria-label="Search tools"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Search tools</span>
          <kbd className="ml-auto hidden rounded border border-border px-1.5 font-mono text-[11px] md:inline">Ctrl K</kbd>
        </button>

        <nav className="ml-auto hidden items-center gap-0.5 lg:flex" aria-label="Main">
          <Link to="/create" className="nav-link">All tools</Link>
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="nav-link">{n.label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 md:ml-auto lg:ml-2">
          <ThemeToggle />
          {/* While Firebase restores the session we render a neutral placeholder of the
              same size, so "Sign in" never flashes before the avatar. */}
          <div className="hidden md:block">
            {authLoading ? (
              <div className="h-9 w-9 animate-pulse rounded-full bg-muted" aria-hidden="true" />
            ) : user ? (
              <Suspense fallback={<div className="h-9 w-9 rounded-full bg-muted" aria-hidden="true" />}>
                <ProfileMenu user={user} />
              </Suspense>
            ) : (
              <Button size="sm" asChild>
                <Link to="/auth"><LogIn className="mr-1.5 h-4 w-4" /> Sign in</Link>
              </Button>
            )}
          </div>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" className="h-11 w-11 p-0 lg:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-sm">
              <SheetTitle className="border-b border-border px-5 py-4">Menu</SheetTitle>
              <nav className="flex-1 overflow-y-auto px-5 py-4" aria-label="All pages">
                <div className="mb-4 grid grid-cols-2 gap-2">
                  <Link to="/create" onClick={closeMenu} className="chip justify-center">All tools</Link>
                  {NAV.map((n) => (
                    <Link key={n.to} to={n.to} onClick={closeMenu} className="chip justify-center">{n.label}</Link>
                  ))}
                </div>
                {CATEGORIES.map((c) => (
                  <div key={c.id} className="mb-4">
                    <p className="mb-1 text-xs font-bold text-muted-foreground">{c.title}</p>
                    {toolsIn(c).map((t) => (
                      <Link key={t.href} to={t.href} onClick={closeMenu} className="flex min-h-11 items-center gap-3 rounded-lg px-1 text-sm font-medium hover:bg-muted">
                        <t.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                        {t.label}
                      </Link>
                    ))}
                  </div>
                ))}
              </nav>
              <div className="border-t border-border p-4">
                {user ? (
                  // The API dashboard has no other way in on a phone.
                  <div className="flex flex-col gap-2">
                    <Button className="h-12 w-full" asChild onClick={closeMenu}>
                      <Link to="/settings"><KeyRound className="mr-2 h-4 w-4" /> API dashboard</Link>
                    </Button>
                    <Button variant="ghost" className="h-11 w-full" onClick={() => { handleLogout(); closeMenu(); }}>
                      <LogOut className="mr-2 h-4 w-4" /> Sign out
                    </Button>
                  </div>
                ) : (
                  <Button className="h-12 w-full" asChild onClick={closeMenu}>
                    <Link to="/auth"><LogIn className="mr-2 h-4 w-4" /> Sign in</Link>
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      {searchUsed && (
        <Suspense fallback={null}>
          <ToolSearch open={searchOpen} onOpenChange={setSearchOpen} />
        </Suspense>
      )}
    </header>
  );
};
