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

// One decorative video at a time, with the most visible candidate winning.
// Explicit playback in a lightbox/showreel is not managed by this scheduler.
const previews = new Map<HTMLVideoElement, { src: string; ratio: number }>();
function syncPreviews() {
  const active = document.hidden ? undefined : [...previews].filter(([, v]) => v.ratio >= .35).sort((a,b) => b[1].ratio - a[1].ratio)[0];
  for (const [video, item] of previews) {
    if (active?.[0] !== video) { video.pause(); if (item.ratio === 0 && video.hasAttribute("src")) { video.removeAttribute("src"); video.load(); } continue; }
    if (video.getAttribute("src") !== item.src) video.setAttribute("src", item.src);
    void video.play().catch(() => {});
  }
}
/** Muted looping video that only plays while on screen */
export function AutoVideo({ src, poster, className = "", refCb }: { src: string; poster?: string; className?: string; refCb?: (el: HTMLVideoElement | null) => void }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (reduced) { v.pause(); return; }
    previews.set(v, { src, ratio: 0 });
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entry]) => {
      const item = previews.get(v);
      if (item) item.ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
      syncPreviews();
    }, { threshold: [0, .35, .6, .85, 1] }) : null;
    if (io) io.observe(v);
    else { previews.get(v)!.ratio = 1; syncPreviews(); }
    const visibility = () => syncPreviews();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      io?.disconnect(); document.removeEventListener("visibilitychange", visibility);
      previews.delete(v); v.pause();
      if (v.hasAttribute("src")) { v.removeAttribute("src"); v.load(); }
      syncPreviews();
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
