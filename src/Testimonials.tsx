import { useState } from "react";
import type { Testimonial } from "./content";

export function visibleTestimonials(entries: Testimonial[]) {
  return entries.filter((entry) => entry.visible && entry.name.trim() && entry.quote.trim());
}
export function reviewSource(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function reviewRating(value: string): number | null {
  if (!/^[1-5]$/.test(value)) return null;
  return Number(value);
}

function Avatar({ name, photo }: { name: string; photo: string }) {
  const [failed, setFailed] = useState(false);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-acid/30 bg-acid/10 font-semibold text-acid">
    {photo.trim() && !failed ? <img alt="" className="h-full w-full object-cover" src={photo.trim()} loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <span aria-hidden="true">{initials}</span>}
  </div>;
}

export function TestimonialGrid({ entries }: { entries: Testimonial[] }) {
  const visible = visibleTestimonials(entries);
  if (!visible.length) return null;
  return <div className={"mt-10 grid gap-4 md:mt-14 "+(visible.length===1?"max-w-4xl":visible.length===2?"sm:grid-cols-2":"sm:grid-cols-2 xl:grid-cols-3")}>
    {visible.map((entry, index) => {
      const source = reviewSource(entry.sourceUrl);
      const rating = reviewRating(entry.rating);
      const context = [entry.role, entry.country].filter((value) => value.trim()).join(" · ");
      return <figure key={`${entry.name}-${index}`} className="relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/10 bg-panel/80 p-6 transition-colors hover:border-acid/50 md:p-8">
        <div className="flex items-center justify-between gap-3">
          <span aria-hidden="true" className="text-5xl font-semibold leading-none text-acid">“</span>
          {rating !== null && <span className="flex items-center gap-2 text-sm" aria-label={`${rating} out of 5 stars`}><span aria-hidden="true" className="tracking-wider text-acid">{"★".repeat(rating)}<span className="text-white/25">{"★".repeat(5-rating)}</span></span><span aria-hidden="true" className="font-mono text-xs text-white/65">{rating}/5</span></span>}
        </div>
        {entry.project.trim() && <p className="mt-3 break-words font-mono text-[10px] uppercase tracking-widest text-acid">{entry.project}</p>}
        <blockquote className="mt-4 flex-1 whitespace-pre-line break-words text-base leading-relaxed text-white/85 md:text-lg">{entry.quote}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3 border-t border-white/10 pt-5">
          <Avatar key={`${entry.name}-${entry.photo}`} name={entry.name} photo={entry.photo} />
          <div className="min-w-0"><p className="break-words font-semibold">{entry.name}</p>{context && <p className="mt-1 break-words text-xs text-white/55">{context}</p>}</div>
        </figcaption>
        {(source || entry.sourceLabel.trim()) && <div className="mt-5 text-xs text-white/55">{source ? <a className="inline-flex min-h-11 items-center gap-2 underline-offset-4 transition hover:text-acid hover:underline focus-visible:outline-2 focus-visible:outline-acid" href={source} target="_blank" rel="noopener noreferrer">{entry.sourceLabel.trim() ? `${entry.sourceLabel.trim()} — view source` : "View original review"} <span aria-hidden="true">↗</span></a> : <span>{entry.sourceLabel}</span>}</div>}
      </figure>;
    })}
  </div>;
}
