import { useLayoutEffect, useRef } from "react";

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
      // Reserve room for the static extrusion edge.
      const ratio = Math.min(1, Math.max(1, el.clientWidth - 12) / width);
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
  return <h1 ref={ref} className="hero-fit-name relative font-extrabold leading-[0.95] tracking-[-0.03em]">
    <span className="hero-name-copy block">
      <span className="hero-name-row block pb-2"><span className="hero-name-line">{first}</span></span>
      <span className="hero-name-row block pb-2 text-acid"><span className="hero-name-line">{last}</span></span>
    </span>
  </h1>;
}
