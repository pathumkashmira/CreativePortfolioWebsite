import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import type { ComponentProps } from "react";
import { useReducedMotion } from "./Motion";
const Hero3D = lazy(() => import("./Hero3D"));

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
export function DeferredHero(props: ComponentProps<typeof Hero3D>) {
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [labActive, setLabActive] = useState(() => document.documentElement.dataset.labActive === "true");
  useEffect(() => {
    const sync = () => setLabActive(document.documentElement.dataset.labActive === "true");
    window.addEventListener("pk-lab-activity", sync); sync();
    return () => window.removeEventListener("pk-lab-activity", sync);
  }, []);
  useEffect(() => {
    if (reduced || (props.ambient && labActive)) { setReady(false); return; }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let timeout: number | undefined;
    let idle: number | undefined;
    const cancel = () => { if (timeout !== undefined) window.clearTimeout(timeout); if (idle !== undefined) window.cancelIdleCallback?.(idle); };
    const schedule = () => {
      cancel();
      if (motion.matches || connection?.saveData) { setReady(false); return; }
      // Paint the text and CTAs before downloading/initializing WebGL.
      timeout = window.setTimeout(() => {
        if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(() => setReady(true), { timeout: 1200 });
        else setReady(true);
      }, 200);
    };
    schedule(); motion.addEventListener("change", schedule);
    return () => { cancel(); motion.removeEventListener("change", schedule); };
  }, [reduced, props.ambient, labActive]);
  return <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${props.ambient ? "" : "bg-[radial-gradient(ellipse_at_70%_40%,rgba(140,160,110,.08),transparent_65%)]"}`}>
    {!reduced && !(props.ambient && labActive) && ready && <LoadBoundary fallback={null}><Suspense fallback={null}><Hero3D {...props} /></Suspense></LoadBoundary>}
  </div>;
}
