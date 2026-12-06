import { useReducedMotion } from "./Motion";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";

export function useInView<T extends HTMLElement>(once = true) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          if (once) io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);
  return [ref, seen] as const;
}

export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div
      className={`reveal ${seen ? "in" : ""} ${className}`}
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export function CountUp({ to, suffix = "", decimals = 0 }: { to: number; suffix?: string; decimals?: number }) {
  const reduced = useReducedMotion();
  const [ref, seen] = useInView<HTMLSpanElement>();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (reduced || !seen) return;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min((now - start) / 1600, 1);
      setV(to * (1 - Math.pow(1 - p, 4)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, to, reduced]);
  return (
    <span ref={ref}>
      {decimals ? (reduced ? to : v).toFixed(decimals) : Math.round(reduced ? to : v).toLocaleString()}
      {suffix}
    </span>
  );
}

export function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (reduced && ref.current) ref.current.style.transform = ""; }, [reduced]);
  const move = (e: React.PointerEvent) => {
    if (reduced) return;
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 14}deg) scale(1.02)`;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const leave = () => {
    ref.current!.style.transform = "";
  };
  return (
    <div
      className={`tilt ${className}`}
      onPointerLeave={leave}
      onPointerMove={move}
      ref={ref}
    >
      {children}
      <div className="tilt-glare" />
    </div>
  );
}

/** Letters that rise in one by one and glitch on hover */
export function Kinetic({ text, className = "", style }: { text: string; className?: string; style?: CSSProperties }) {
  return (
    <span aria-label={text} className={className} style={style}>
      {text.split("").map((c, i) => (
        <span
          aria-hidden="true"
          className="kchar"
          key={i}
          style={{ animationDelay: `${300 + i * 55}ms` }}
        >
          {c === " " ? "\u00A0" : c}
        </span>
      ))}
    </span>
  );
}

/** A decorative halo, never a replacement for the native cursor. */
export function Cursor() {
  const reduced = useReducedMotion();
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ring.current;
    if (reduced || !el) return;
    const media = window.matchMedia("(any-pointer: fine)");
    let x = 0, y = 0, rx = 0, ry = 0, raf = 0, active = false;
    const hide = () => {
      active = false;
      delete el.dataset.active;
      el.classList.remove("big");
      cancelAnimationFrame(raf); raf = 0;
    };
    const draw = () => {
      raf = 0;
      if (!active) return;
      rx += (x - rx) * 0.22; ry += (y - ry) * 0.22;
      el.style.transform = `translate(${rx}px,${ry}px)`;
      if (Math.abs(x - rx) + Math.abs(y - ry) > 0.25) raf = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!media.matches || e.pointerType !== "mouse" || document.hidden || document.fullscreenElement || !target || target.closest("input,textarea,select,iframe,video,canvas,[contenteditable],dialog,[role='dialog']") || document.querySelector("dialog[open]")) { hide(); return; }
      x = e.clientX; y = e.clientY;
      if (!active) { rx = x; ry = y; el.style.transform = `translate(${x}px,${y}px)`; }
      active = true; el.dataset.active = "true";
      el.classList.toggle("big", !!target.closest("a,button,[data-hover]"));
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const out = (e: PointerEvent) => { if (!e.relatedTarget) hide(); };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerout", out);
    window.addEventListener("pointercancel", hide);
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", hide);
    document.addEventListener("fullscreenchange", hide);
    media.addEventListener("change", hide);
    return () => {
      hide();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerout", out);
      window.removeEventListener("pointercancel", hide);
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", hide);
      document.removeEventListener("fullscreenchange", hide);
      media.removeEventListener("change", hide);
    };
  }, [reduced]);
  return reduced ? null : <div className="cursor-ring" ref={ring} aria-hidden="true" />;
}

export function ScrollBar() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${window.scrollY / max})`;
    };
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return <div className="scroll-bar" ref={bar} />;
}
