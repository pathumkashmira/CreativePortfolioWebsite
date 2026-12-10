import { useEffect, useRef, useState } from "react";
import type { ShowreelSettings } from "./content";

import {showreelSource} from "./videoSource";
export {showreelSource} from "./videoSource";
import {InlineVideo} from "./InlineVideo";

export function ShowreelTrigger({ onPlay }: { onPlay: () => void }) {
  return <button className="inline-flex items-center gap-3 rounded-full border border-white/30 px-7 py-4 font-mono text-xs uppercase tracking-widest text-white transition hover:border-acid hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid focus-visible:outline-offset-4" onClick={onPlay} type="button"><span aria-hidden="true">▶</span> Watch showreel</button>;
}

export function ShowreelSection({ reel, onPlay }: { reel: ShowreelSettings; onPlay: () => void }) {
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
      <div onPointerDown={onPlay}><InlineVideo src={reel.video} poster={reel.poster} title={reel.title+" "+reel.accent} captions={reel.captions} loop={false}/></div>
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
