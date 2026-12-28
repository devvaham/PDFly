/**
 * Admin console.
 *
 * Reachable only by the account named in ADMIN_EMAIL. The gate here decides
 * whether to *render*; every endpoint it calls re-derives admin status from the
 * Firebase-verified ID token, so forcing this open in devtools yields empty
 * panels and 403s rather than data.
 */

import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { admin, type FeedbackEntry } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { Loader2, Trash2, Star, RefreshCw } from "lucide-react";

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";

export default function Admin() {
  const { isAdmin, loading } = useIsAdmin();
  const navigate = useNavigate();

  const [feedback, setFeedback] = useState<FeedbackEntry[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      setFeedback((await admin.feedback()).feedback);
    } catch {
      toast({ title: "Couldn't load feedback", variant: "destructive" });
    }
    setBusy(false);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!isAdmin) {
      navigate("/", { replace: true });
      return;
    }
    void load();
  }, [isAdmin, loading, navigate, load]);

  if (loading || isAdmin === null) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!isAdmin) return null;

  const removeFeedback = async (id: string) => {
    await admin.deleteFeedback(id);
    setFeedback((prev) => prev?.filter((f) => f.id !== id) ?? null);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Helmet>
        <title>Admin | PDFly</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <Header />

      <main className="container mx-auto max-w-5xl flex-1 px-5 py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Admin</h1>
            <p className="text-sm text-muted-foreground">Feedback inbox. Blog posts are files in content/blog.</p>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={busy} className="h-11">
            <RefreshCw className={`mr-2 h-4 w-4 ${busy ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>

        <Tabs defaultValue="feedback">
          <TabsList>
            <TabsTrigger value="feedback">
              Feedback {feedback ? `(${feedback.length})` : ""}
            </TabsTrigger>
          </TabsList>

          {/* ------------------------------------------------------ feedback */}
          <TabsContent value="feedback" className="mt-5 space-y-3">
            {feedback?.length === 0 && (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No feedback yet.
              </p>
            )}
            {feedback?.map((f) => (
              <Card key={f.id} className="p-4">
                <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-medium text-foreground">{f.name || "Anonymous"}</span>
                  {f.email && (
                    <a href={`mailto:${f.email}`} className="text-primary hover:underline">
                      {f.email}
                    </a>
                  )}
                  {f.rating != null && (
                    <span className="inline-flex items-center gap-0.5 text-amber-500">
                      {f.rating}
                      <Star className="h-3 w-3 fill-current" />
                    </span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">{fmt(f.createdAt)}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm text-foreground">{f.message}</p>
                <div className="mt-3 flex items-center gap-3">
                  {f.path && (
                    <span className="font-mono text-xs text-muted-foreground">{f.path}</span>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto h-9 text-muted-foreground hover:text-destructive"
                    onClick={() => removeFeedback(f.id)}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </Card>
            ))}
          </TabsContent>

        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
