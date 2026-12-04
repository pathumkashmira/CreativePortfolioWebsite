import { useEffect, useRef, useState } from "react";
import type { ShowreelSettings } from "./content";

/** Only allow ordinary HTTP(S) media URLs and same-site absolute paths. */
export function showreelSource(raw: string): { src: string; embed: boolean } | null {
  const value = raw.trim();
  if (/^\/(?![\/\\])/.test(value)) return { src: value, embed: false };
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"].includes(host)) {
      const id = host === "youtu.be" ? url.pathname.split("/")[1] : url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1];
      return id && /^[\w-]{11}$/.test(id) ? { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`, embed: true } : null;
    }
    if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
      const match = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);
      if (!match) return null;
      const hash = match[2] || url.searchParams.get("h");
      return { src: `https://player.vimeo.com/video/${match[1]}?autoplay=1${hash && /^[a-zA-Z0-9]+$/.test(hash) ? `&h=${hash}` : ""}`, embed: true };
    }
    return { src: url.href, embed: false };
  } catch { return null; }
}

export function ShowreelTrigger({ onPlay }: { onPlay: () => void }) {
  return <button className="inline-flex items-center gap-3 rounded-full border border-white/30 px-7 py-4 font-mono text-xs uppercase tracking-widest text-white transition hover:border-acid hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid focus-visible:outline-offset-4" onClick={onPlay} type="button"><span aria-hidden="true">▶</span> Watch showreel</button>;
}

export function ShowreelSection({ reel, onPlay }: { reel: ShowreelSettings; onPlay: () => void }) {
  const [posterFailed, setPosterFailed] = useState(false);
  useEffect(() => setPosterFailed(false), [reel.poster]);
  return (
    <section className="mx-auto max-w-[1500px] px-5 py-20 md:px-10 md:py-32" id="showreel">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-acid">Motion portfolio / Showreel</p>
          <h2 className="text-4xl font-semibold leading-tight tracking-tight md:text-6xl">{reel.title} <span className="text-acid">{reel.accent}</span></h2>
        </div>
        {reel.duration && <span className="rounded-full border border-white/15 px-4 py-2 font-mono text-xs text-white/65">{reel.duration}</span>}
      </div>
      {reel.description && <p className="mb-8 max-w-2xl text-base leading-relaxed text-white/65 md:text-lg">{reel.description}</p>}
      <button aria-label={`Play showreel: ${reel.title} ${reel.accent}`} className="group relative block aspect-video max-h-[72vh] min-h-48 w-full overflow-hidden rounded-3xl border border-white/15 bg-panel text-left transition hover:border-acid/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-acid" onClick={onPlay} type="button">
        {reel.poster && !posterFailed && <img alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 motion-safe:group-hover:scale-105" decoding="async" loading="lazy" onError={() => setPosterFailed(true)} src={reel.poster} />}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20" />
        <div className="absolute inset-0 grid place-items-center">
          <span className="grid h-16 w-16 place-items-center rounded-full border border-acid bg-acid text-2xl text-black shadow-xl transition motion-safe:group-hover:scale-110 md:h-24 md:w-24 md:text-3xl" aria-hidden="true">▶</span>
        </div>
        <span className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-white/80 md:bottom-7 md:left-8 md:right-8 md:text-xs"><span>Selected motion work</span><span>Play film ↗</span></span>
      </button>
    </section>
  );
}

export function ShowreelPlayer({ reel, onClose }: { reel: ShowreelSettings; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const source = showreelSource(reel.video);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      if (el.open) el.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog ref={dialog} aria-label="Cinematic showreel" className="fixed inset-0 m-auto max-h-[95dvh] w-[min(94vw,1200px)] max-w-none overflow-y-auto rounded-2xl border border-white/15 bg-[#0b0b0f] p-3 text-white backdrop:bg-black/90 md:p-5 [&_*]:!cursor-auto [&_button]:!cursor-pointer" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="mb-3 flex items-center justify-between gap-4">
        <p className="font-mono text-xs uppercase tracking-widest text-acid">Cinematic showreel</p>
        <button autoFocus aria-label="Close showreel" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 text-xl hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid" onClick={onClose} type="button">×</button>
      </div>
      <div className="aspect-video overflow-hidden rounded-lg bg-black">
        {source && !failed ? source.embed ? (
          <iframe allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen className="h-full w-full" referrerPolicy="strict-origin-when-cross-origin" src={source.src} title="Cinematic showreel" />
        ) : (
          <video autoPlay className="h-full w-full" controls onError={() => setFailed(true)} playsInline poster={reel.poster || undefined} preload="metadata" src={source.src}>
            {reel.captions && <track default kind="captions" label="English" src={reel.captions} srcLang="en" />}
          </video>
        ) : <div className="grid h-full place-items-center p-5 text-center text-sm text-white/70">The showreel could not be played. Please check the video source.</div>}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/75">{reel.title} {reel.accent}</p>
        {source && <a className="text-xs text-white/65 underline underline-offset-4 hover:text-acid" href={reel.video.trim()} rel="noopener noreferrer" target="_blank">Open original video ↗</a>}
      </div>
    </dialog>
  );
}
