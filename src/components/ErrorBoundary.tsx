import { Component, type ReactNode } from "react";

/** Without this, one error anywhere leaves a blank white screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
        <p className="text-xl font-semibold">Something broke on this page.</p>
        <p className="max-w-sm text-sm text-muted-foreground">Reloading usually fixes it. Your files stay on your device.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="min-h-11 rounded-full bg-primary px-6 font-semibold text-primary-foreground" onClick={() => window.location.reload()}>
            Reload
          </button>
          <a href="/" className="inline-flex min-h-11 items-center rounded-full border border-border px-6 font-semibold">
            Go to home
          </a>
        </div>
      </div>
    );
  }
}
