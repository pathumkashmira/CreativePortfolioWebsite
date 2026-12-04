import { optimizedCover } from "./coverImages";
import { useReducedMotion } from "./Motion";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Convert a YouTube / Vimeo link to an embeddable URL, or null for direct files */
export function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&rel=0`;
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1`;
  return null;
}
export const isDirectVideo = (url?: string) => !!url && !embedUrl(url);

/** Muted looping video that only plays while on screen */
export function AutoVideo({ src, poster, className = "", refCb }: { src: string; poster?: string; className?: string; refCb?: (el: HTMLVideoElement | null) => void }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    let inView = false;
    let alive = true;
    // No network source until a decorative video is actually visible.
    const sync = () => {
      if (!alive || reduced || !inView || document.hidden) { v.pause(); return; }
      if (v.getAttribute("src") !== src) v.setAttribute("src", src);
      void v.play().catch(() => {});
    };
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([e]) => {
      inView = e.isIntersecting && e.intersectionRatio >= 0.1;
      sync();
    }, { threshold: 0.1 }) : null;
    if (!reduced) {
      if (io) io.observe(v);
      else { inView = true; sync(); }
      document.addEventListener("visibilitychange", sync);
    } else v.pause();
    return () => {
      alive = false;
      io?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      v.pause();
      if (v.hasAttribute("src")) { v.removeAttribute("src"); v.load(); }
    };
  }, [src, reduced]);
  return (
    <video
      className={className}
      loop
      muted
      playsInline
      poster={optimizedCover(poster)}
      preload="none"
      ref={(el) => { ref.current = el; refCb?.(el); }}
    />
  );
}

/** Full-bleed video background for a card, with a soft tint */
export function VideoBg({ src }: { src: string }) {
  return (
    <>
      <AutoVideo className="absolute inset-0 h-full w-full scale-105 object-cover saturate-125" src={src} />
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,var(--video-dim, 0.25))" }} />
    </>
  );
}

/** Wraps card text in a frosted-glass panel when a video background is present */
export function Glass({ on, children, className = "" }: { on: boolean; children: ReactNode; className?: string }) {
  return <div className={`relative ${on ? `glass rounded-2xl p-6 md:p-8 ${className}` : className}`}>{children}</div>;
}

export function Lightbox({ src, poster, title, onClose }: { src: string; poster?: string; title: string; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [onClose]);
  const embed = embedUrl(src);
  return createPortal(
    <div aria-label={title} aria-modal="true" className="fixed inset-0 z-[95] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md md:p-10" onClick={onClose} role="dialog">
      <button aria-label="Close video" className="absolute right-5 top-5 flex h-12 w-12 items-center justify-center rounded-full border border-white/30 text-xl text-white transition hover:bg-acid hover:text-black" onClick={onClose} type="button">✕</button>
      <div className="w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
        <div className="aspect-video overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
          {embed ? (
            <iframe allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="h-full w-full" src={embed} title={title} />
          ) : (
            <video autoPlay className="h-full w-full" controls playsInline poster={poster} src={src} />
          )}
        </div>
        <p className="mt-4 text-center text-sm text-white/70">{title}</p>
      </div>
    </div>,
    document.body,
  );
}
