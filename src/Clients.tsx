import { useState } from "react";
import type { Collaboration } from "./content";

export function visibleCollaborations(entries: Collaboration[]): Collaboration[] {
  return entries.filter((entry) => entry.visible && entry.name.trim().length > 0);
}

export function collaborationWebsite(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function CollaborationLogo({ entry }: { entry: Collaboration }) {
  const [failed, setFailed] = useState(false);
  const plate = entry.logoBackground === "light" ? "bg-white" : entry.logoBackground === "dark" ? "bg-black" : "bg-white/[0.025]";
  const initials = entry.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return (
    <div className={`flex h-24 items-center justify-center rounded-xl border border-white/10 px-5 py-4 ${plate}`}>
      {entry.logo.trim() && !failed ? (
        <img alt="" className="h-full w-full object-contain" decoding="async" loading="lazy" onError={() => setFailed(true)} src={entry.logo.trim()} />
      ) : (
        <span aria-hidden="true" className={`text-2xl font-semibold tracking-tight ${entry.logoBackground === "light" ? "text-black" : "text-acid"}`}>{initials}</span>
      )}
    </div>
  );
}

export function CollaborationGrid({ entries }: { entries: Collaboration[] }) {
  const visible = visibleCollaborations(entries);
  if (!visible.length) return null;
  return (
    <div className="mt-10 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:mt-14 md:gap-4">
      {visible.map((entry, index) => {
        const href = collaborationWebsite(entry.website);
        return (
          <article key={`${entry.name}-${index}`} className="group flex min-w-0 flex-col rounded-2xl border border-white/10 bg-panel/80 p-4 transition-colors hover:border-acid/50 md:p-5">
            <CollaborationLogo entry={entry} key={entry.logo} />
            <h3 className="mt-5 break-words text-lg font-semibold leading-tight">{entry.name}</h3>
            {entry.relationship.trim() && <p className="mt-2 break-words font-mono text-[10px] uppercase tracking-widest text-acid">{entry.relationship}</p>}
            {entry.description.trim() && <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-white/65">{entry.description}</p>}
            {href && <div className="mt-auto pt-5"><a aria-label={`Visit ${entry.name} website`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-medium transition hover:border-acid hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acid" href={href} target="_blank" rel="noopener noreferrer">Visit website <span aria-hidden="true">↗</span></a></div>}
          </article>
        );
      })}
    </div>
  );
}
