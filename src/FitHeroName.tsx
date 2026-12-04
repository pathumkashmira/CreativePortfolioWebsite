import { useLayoutEffect, useRef } from "react";
import { Kinetic } from "./Fx";

/** Fit both name lines to the actual available width, including custom fonts. */
export default function FitHeroName({ first, last, font }: { first: string; last: string; font: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false, frame = 0, lastWidth = -1;
    const fit = () => {
      frame = 0;
      if (cancelled || !el.clientWidth) return;
      el.style.removeProperty("font-size");
      const base = parseFloat(getComputedStyle(el).fontSize);
      const lines = Array.from(el.querySelectorAll<HTMLElement>(".hero-name-line"));
      const width = Math.max(1, ...lines.map(line => line.offsetWidth));
      const ratio = Math.min(1, (el.clientWidth - 3) / width);
      if (ratio < 1) el.style.fontSize = `${Math.max(1, base * ratio)}px`;
      lastWidth = el.clientWidth;
    };
    const schedule = () => { if (!frame && !cancelled) frame = requestAnimationFrame(fit); };
    fit(); schedule();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { if (el.clientWidth !== lastWidth) schedule(); }) : null;
    ro?.observe(el);
    window.addEventListener("resize", schedule);
    document.fonts?.ready.then(schedule);
    document.fonts?.addEventListener("loadingdone", schedule);
    return () => { cancelled = true; cancelAnimationFrame(frame); ro?.disconnect(); window.removeEventListener("resize", schedule); document.fonts?.removeEventListener("loadingdone", schedule); };
  }, [first, last, font]);
  return <h1 ref={ref} className="hero-fit-name font-extrabold leading-[0.95] tracking-[-0.03em]" style={{ textShadow: "0 4px 40px rgba(0,0,0,.65)" }}>
    <span className="block overflow-hidden pb-2"><Kinetic className="hero-name-line" text={first} /></span>
    <span className="block overflow-hidden pb-2 text-acid"><Kinetic className="hero-name-line" text={last} /></span>
  </h1>;
}
