import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { useContent } from "./content";

type Choice = "auto" | "reduced" | "full";
type Connection = EventTarget & { saveData?: boolean };
const KEY = "pk_motion_preference_v1";
const MotionContext = createContext(false);
export const useReducedMotion = () => useContext(MotionContext);
const connection = () => (navigator as Navigator & { connection?: Connection }).connection;
const readChoice = (): Choice => {
  try { const v = localStorage.getItem(KEY); return v === "reduced" || v === "full" ? v : "auto"; } catch { return "auto"; }
};
const systemReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!connection()?.saveData;
export function MotionProvider({ children, enabled, displayOptions }: { children: ReactNode; enabled: boolean; displayOptions?: ReactNode }) {
  const { theme } = useContent();
  const [choice, setChoice] = useState<Choice>(readChoice);
  const [system, setSystem] = useState(systemReduced);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const net = connection();
    const sync = () => setSystem(systemReduced());
    media.addEventListener("change", sync); net?.addEventListener?.("change", sync); sync();
    const storage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) setChoice(readChoice()); };
    window.addEventListener("storage", storage);
    return () => { media.removeEventListener("change", sync); net?.removeEventListener?.("change", sync); window.removeEventListener("storage", storage); };
  }, []);
  const reduced = enabled && (system || choice === "reduced" || (choice === "auto" && theme.motionDefault === "reduced"));
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (enabled) root.dataset.siteMotion = reduced ? "reduced" : "full";
    else delete root.dataset.siteMotion;
    return () => { delete root.dataset.siteMotion; };
  }, [enabled, reduced]);
  const change = (v: Choice) => { setChoice(v); try { localStorage.setItem(KEY, v); } catch { /* preference remains for this page */ } };
  return <MotionContext.Provider value={reduced}>
    {children}
    {enabled && <details className="motion-control fixed left-4 z-40 w-max max-w-[calc(100vw-5rem)] rounded-2xl border border-white/20 bg-ink/95 shadow-lg backdrop-blur-md sm:left-5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-2 text-xs font-medium text-white marker:content-none [&::-webkit-details-marker]:hidden"><span aria-hidden="true" className="text-acid">◉</span> Display <span aria-hidden="true" className="text-white/50">⌃</span></summary>
      <div className="grid gap-3 border-t border-white/10 p-3">{displayOptions}<div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 text-[11px] font-medium text-white/80" htmlFor="site-motion-choice"><span aria-hidden="true" className="text-acid">{reduced ? "Ⅱ" : "▶"}</span> Motion</label>
      <select id="site-motion-choice" className="max-w-28 rounded-lg bg-ink py-1 pl-1 pr-2 text-[11px] text-white focus-visible:outline-2 focus-visible:outline-acid" value={choice} onChange={e => change(e.target.value as Choice)}>
        <option value="auto">Auto</option><option value="full">Full</option><option value="reduced">Reduced</option>
      </select>
      <span className="sr-only" role="status">{system ? "Reduced motion is active because of your device settings." : reduced ? "Reduced motion is active." : "Full motion is active."}</span>
      {system && <span className="hidden text-[10px] text-white/60 sm:inline" aria-hidden="true">Device limit</span>}
    </div></div></details>}
  </MotionContext.Provider>;
}
