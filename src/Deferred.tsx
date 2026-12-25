import { Component, type ReactNode } from "react";

// A failed optional chunk must not take down the rest of the portfolio.
export class LoadBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
export function PageLoading() {
  return <div role="status" className="grid min-h-[50vh] place-items-center p-8 font-mono text-sm text-white/70">Loading page…</div>;
}
export function PageError() {
  return <div role="alert" className="grid min-h-[50vh] content-center justify-items-center gap-4 p-8 text-center"><p>Could not load this page. Refresh to try again.</p><a className="text-acid underline" href="/">Back to portfolio</a><button type="button" className="rounded-full border border-white/20 px-4 py-2" onClick={() => location.reload()}>Reload</button></div>;
}
