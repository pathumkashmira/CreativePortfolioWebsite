import { useEffect, useMemo, useState } from "react";
import { useContent, type Section } from "./content";
import { Reveal } from "./Fx";
import { Scramble, SplitTitle } from "./Text";
import { AutoVideo, embedUrl, isDirectVideo } from "./Video";

export default function Films({ n, s }: { n: string; s: Section }) {
  const { films, filmKinds } = useContent();
  const list = useMemo(() => films.filter((f) => f.visible && f.video).sort((a, b) => Number(b.featured) - Number(a.featured)), [films]);
  const kinds = useMemo(() => ["All", ...filmKinds.filter((k) => list.some((f) => f.kind === k)), ...[...new Set(list.map((f) => f.kind))].filter((k) => !filmKinds.includes(k))], [list, filmKinds]);
  const [kind, setKind] = useState("All");
  const shown = useMemo(() => (kind === "All" ? list : list.filter((f) => f.kind === kind)), [list, kind]);
  const [sel, setSel] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => { setSel(0); setPlaying(false); }, [kind]);
  useEffect(() => { setPlaying(false); }, [sel]);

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
  const cur = shown[Math.min(sel, shown.length - 1)] ?? shown[0];
  if (!cur) return null;
  const embed = embedUrl(cur.video);
  const tools = cur.tools.split(",").map((t) => t.trim()).filter(Boolean);

  return (
    <section className="relative overflow-hidden bg-black py-28 md:py-40" id="films" aria-labelledby="films-title">
      {/* ambient glow from the current poster */}
      {cur.poster && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-24 h-[70%] scale-110 bg-cover bg-center opacity-25 blur-3xl transition-all duration-1000" key={cur.poster} style={{ backgroundImage: `url(${cur.poster})` }} />}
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

        {/* the screen */}
        <div className="mt-12 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
          <div>
            <div className="relative aspect-video overflow-hidden rounded-3xl border border-white/15 bg-black shadow-[0_40px_120px_-30px_rgba(0,0,0,.9)]">
              {playing ? (
                embed ? <iframe allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="h-full w-full" src={embed} title={cur.title} /> : <video autoPlay className="h-full w-full bg-black object-contain" controls playsInline poster={cur.poster} src={cur.video} />
              ) : (
                <button aria-label={`Play ${cur.title}`} className="group absolute inset-0 block h-full w-full" data-hover onClick={() => setPlaying(true)} type="button">
                  {isDirectVideo(cur.video) ? <AutoVideo className="h-full w-full object-cover" poster={cur.poster} src={cur.video} /> : cur.poster ? <img alt={cur.title} className="h-full w-full object-cover" src={cur.poster} /> : <div className="h-full w-full bg-panel" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/30" />
                  <span className="glass absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-3xl transition duration-300 group-hover:scale-110 group-hover:bg-acid group-hover:text-black">▶</span>
                  <span className="absolute bottom-5 left-5 font-mono text-[11px] uppercase tracking-widest text-white/80">Press to play with sound</span>
                  {cur.duration && <span className="glass absolute bottom-5 right-5 rounded-full px-3 py-1 font-mono text-[11px]">{cur.duration}</span>}
                </button>
              )}
              {/* letterbox corners */}
              <span aria-hidden="true" className="pointer-events-none absolute left-4 top-4 h-6 w-6 border-l-2 border-t-2 border-white/60" />
              <span aria-hidden="true" className="pointer-events-none absolute right-4 top-4 h-6 w-6 border-r-2 border-t-2 border-white/60" />
            </div>

            <div className="mt-6 flex flex-wrap items-start justify-between gap-6" key={cur.title}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs uppercase tracking-widest text-acid">{cur.kind}</span>
                  {cur.ai && <span className="hl-badge">AI generated</span>}
                  <span className="font-mono text-xs text-white/45">{cur.year}{cur.client ? ` · ${cur.client}` : ""}</span>
                </div>
                <h3 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">{cur.title}</h3>
                {cur.description && <p className="mt-4 max-w-2xl text-white/65">{cur.description}</p>}
                {tools.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{tools.map((t) => <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/70" key={t}>{t}</span>)}</div>}
              </div>
            </div>
          </div>

          {/* playlist */}
          <div className="grid max-h-[620px] content-start gap-3 overflow-y-auto pr-1" role="list" aria-label="Playlist">
            {shown.map((f, i) => (
              <button aria-label={`Select ${f.title}`} className={`group relative flex gap-4 rounded-2xl border p-3 text-left transition ${i === sel ? "border-acid bg-acid/10" : "border-white/10 bg-white/[0.03] hover:border-white/40"}`} data-hover key={f.title + i} onClick={() => { setSel(i); }} role="listitem" type="button">
                <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-xl bg-panel">
                  {f.poster ? <img alt="" className="h-full w-full object-cover" loading="lazy" src={f.poster} /> : null}
                  {isDirectVideo(f.video) && <span className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"><AutoVideo className="h-full w-full object-cover" poster={f.poster} src={f.video} /></span>}
                  {f.duration && <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1.5 font-mono text-[10px]">{f.duration}</span>}
                  {i === sel && <span className="absolute inset-0 flex items-center justify-center bg-black/40 font-mono text-[10px] uppercase tracking-widest text-acid">Now showing</span>}
                </div>
                <div className="min-w-0 py-1">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-acid">{f.kind}{f.ai ? " · AI" : ""}</p>
                  <p className="mt-1 line-clamp-2 font-semibold leading-snug">{f.title}</p>
                  <p className="mt-1 font-mono text-[11px] text-white/45">{f.year}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
