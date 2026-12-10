import { useMemo, useState } from "react";
import { useContent, type Section } from "./content";
import { Reveal } from "./Fx";
import { Scramble, SplitTitle } from "./Text";
import { InlineVideo } from "./InlineVideo";

export default function Films({ n, s }: { n: string; s: Section }) {
  const { films, filmKinds } = useContent();
  const list = useMemo(() => films.filter((f) => f.visible && f.video).sort((a, b) => Number(b.featured) - Number(a.featured)), [films]);
  const kinds = useMemo(() => ["All", ...filmKinds.filter((k) => list.some((f) => f.kind === k)), ...[...new Set(list.map((f) => f.kind))].filter((k) => !filmKinds.includes(k))], [list, filmKinds]);
  const [kind, setKind] = useState("All");
  const shown = useMemo(() => (kind === "All" ? list : list.filter((f) => f.kind === kind)), [list, kind]);
  if (!list.length) {
    return (
      <section className="relative overflow-hidden bg-black py-28 md:py-40" id="films" aria-labelledby="films-title">
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <Reveal>
            <p className="mb-5 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-acid"><span>{n}</span><span className="h-px w-10 bg-acid/60" /><Scramble text={s.label} /></p>
            <SplitTitle accent={s.accent} className="max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl" id="films-title" title={s.title} />
            {s.intro && <p className="mt-6 max-w-2xl text-white/60">{s.intro}</p>}
          </Reveal>
          <div className="relative mt-12 flex aspect-video max-h-[560px] w-full items-center justify-center overflow-hidden rounded-3xl border border-white/15 bg-panel">
            <div aria-hidden="true" className="soon-shimmer absolute inset-0" />
            <span aria-hidden="true" className="pointer-events-none absolute left-4 top-4 h-6 w-6 border-l-2 border-t-2 border-white/50" />
            <span aria-hidden="true" className="pointer-events-none absolute right-4 top-4 h-6 w-6 border-r-2 border-t-2 border-white/50" />
            <div className="relative text-center">
              <span className="glass mx-auto flex h-20 w-20 items-center justify-center rounded-full text-2xl">▶</span>
              <p className="mt-6 font-mono text-xs uppercase tracking-[0.3em] text-acid">Reel in production</p>
              <p className="mx-auto mt-3 max-w-md px-6 text-white/55">AI product promotions, advertisements and films are being prepared. They will play here.</p>
            </div>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="relative overflow-hidden bg-black py-28 md:py-40" id="films" aria-labelledby="films-title">
      <div className="relative mx-auto max-w-[1500px] px-5 md:px-10">
        <Reveal>
          <p className="mb-5 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-acid"><span>{n}</span><span className="h-px w-10 bg-acid/60" /><Scramble text={s.label} /></p>
          <SplitTitle accent={s.accent} className="max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl" id="films-title" title={s.title} />
          {s.intro && <p className="mt-6 max-w-2xl text-white/60">{s.intro}</p>}
        </Reveal>

        {kinds.length > 2 && (
          <div className="mt-10 flex flex-wrap gap-2" role="tablist" aria-label="Film type">
            {kinds.map((k) => (
              <button aria-selected={kind === k} className={`rounded-full border px-5 py-2.5 text-sm font-medium transition ${kind === k ? "border-acid bg-acid text-black" : "border-white/20 text-white/80 hover:border-acid hover:text-acid"}`} key={k} onClick={() => setKind(k)} role="tab" type="button">{k}</button>
            ))}
          </div>
        )}

        <div className="mt-10 columns-1 gap-4 sm:columns-2 xl:columns-3">
          {shown.map((f,i)=><article key={f.title+i} className="group mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-white/10 bg-panel/80 hover:border-acid/50">
            <InlineVideo src={f.video} poster={f.poster} title={f.title}/>
            <div className="p-4"><p className="font-mono text-[10px] uppercase tracking-wider text-acid">{[f.kind,f.year,f.duration,f.ai?"AI generated":""].filter(Boolean).join(" · ")}</p><h3 className="mt-2 break-words text-lg font-semibold">{f.title}</h3>{(f.description||f.tools||f.client)&&<details className="mt-3 border-t border-white/10 pt-3"><summary className="cursor-pointer text-xs font-medium text-acid">Film details</summary>{f.description&&<p className="mt-3 whitespace-pre-line break-words text-sm text-white/70">{f.description}</p>}{f.client&&<p className="mt-2 text-xs text-white/65">Client: {f.client}</p>}{f.tools&&<p className="mt-2 text-xs text-white/65">Tools: {f.tools}</p>}</details>}</div>
          </article>)}
        </div>
      </div>
    </section>
  );
}
