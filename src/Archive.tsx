import { isAcademicWork } from "./workClassification";
import { coverImageProps, optimizedCover } from "./coverImages";
import { trackEvent } from "./analytics";
import { useReducedMotion } from "./Motion";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { projectHref, useContent, type Category, type Section, type Work } from "./content";
import { Reveal, useInView } from "./Fx";
import { Scramble, SplitTitle } from "./Text";
import { AutoVideo, embedUrl, isDirectVideo } from "./Video";

type Media = { type: "video" | "image"; src: string };
type Open = (i: number) => void;

const mediaOf = (w: Work): Media[] => {
  const m: Media[] = [];
  if (w.video) m.push({ type: "video", src: w.video });
  if (w.image) m.push({ type: "image", src: w.image });
  (w.gallery ?? []).filter(Boolean).forEach((g) => m.push({ type: "image", src: g }));
  return m;
};

function Badge({ text, className = "" }: { text?: string; className?: string }) {
  if (!text) return null;
  return <span className={`hl-badge ${className}`}>★ {text}</span>;
}

/* ================= detail viewer ================= */
export function Detail({ items, index, onIndex, onClose, catName }: { items: Work[]; index: number; onIndex: (i: number) => void; onClose: () => void; catName: (id: string) => string }) {
  const w = items[index];
  const lastTracked = useRef<Work | null>(null);
  useEffect(() => { if (lastTracked.current !== w) { lastTracked.current = w; trackEvent("project", w.slug || ""); } }, [w]);
  const media = useMemo(() => mediaOf(w), [w]);
  const [m, setM] = useState(0);
  useEffect(() => setM(0), [index]);
  const go = useCallback((d: number) => onIndex((index + d + items.length) % items.length), [index, items.length, onIndex]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      if (el.open) el.close();
      document.body.style.overflow = overflow;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  const cur = media[Math.min(m, Math.max(0, media.length - 1))];
  const embed = cur?.type === "video" ? embedUrl(cur.src) : null;
  const tags = (w.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  const meta = [w.year, w.location].filter(Boolean).join(" · ");

  return createPortal(
    <dialog ref={dialog} aria-label={w.title} className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto bg-black/90 text-white backdrop:bg-black/90 backdrop-blur-md project-detail-dialog" onClick={onClose} onCancel={e => { e.preventDefault(); onClose(); }} onKeyDown={e => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (e.target instanceof Element && e.target.closest("video,iframe,input,select,textarea,[contenteditable]"))) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); }
    }}>
      <div className="mx-auto flex min-h-full max-w-7xl items-center px-4 py-16 md:px-10">
        <div className={`grid w-full gap-6 ${media.length ? "lg:grid-cols-[1.6fr_1fr]" : "mx-auto max-w-2xl"}`} onClick={(e) => e.stopPropagation()}>
          {cur && (
            <div>
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-black">
                {cur.type === "image" ? (
                  <img alt={w.title} className="max-h-[70vh] w-full object-contain" src={cur.src} />
                ) : embed ? (
                  <iframe allow="autoplay; fullscreen" allowFullScreen className="aspect-video w-full" src={embed} title={w.title} />
                ) : (
                  <video autoPlay className="max-h-[70vh] w-full" controls playsInline poster={optimizedCover(w.image)} src={cur.src} />
                )}
              </div>
              {media.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {media.map((x, i) => (
                    <button aria-label={`Show media ${i + 1}`} className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${i === m ? "border-acid" : "border-transparent opacity-60 hover:opacity-100"}`} key={i} onClick={() => setM(i)} type="button">
                      {x.type === "video" ? (w.image ? <img alt="" className="h-full w-full object-cover" loading="lazy" {...coverImageProps(w.image, "96px")} /> : <span className="flex h-full items-center justify-center bg-panel text-xs">Video</span>) : <img alt="" className="h-full w-full object-cover" loading="lazy" {...coverImageProps(x.src, "96px")} />}
                      {x.type === "video" && <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-sm">▶</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className={`flex flex-col rounded-2xl border bg-panel p-6 md:p-8 ${w.highlight ? "hl" : "border-white/10"}`}>
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-mono text-xs uppercase tracking-widest text-acid">{catName(w.category)}</p>
              <Badge text={w.highlight} />
            </div>
            <h3 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">{w.title}</h3>
            {w.subtitle && <p className="mt-2 text-white/60">{w.subtitle}</p>}
            {meta && <p className="mt-2 font-mono text-xs uppercase tracking-widest text-white/50">{meta}</p>}
            {w.description && <p className="mt-6 whitespace-pre-line text-white/70">{w.description}</p>}
            {(w.polygons || w.renderer) && (
              <div className="mt-6 flex flex-wrap gap-2">
                {w.polygons && <span className="rounded-full bg-acid px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-black">{w.polygons}</span>}
                {w.renderer && <span className="rounded-full border border-white/25 px-3 py-1 font-mono text-[11px] uppercase tracking-widest">{w.renderer}</span>}
              </div>
            )}
            {tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {tags.map((t) => <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/70" key={t}>#{t}</span>)}
              </div>
            )}
            {w.link && (
              <a className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-acid px-5 py-3 font-mono text-xs font-medium uppercase tracking-widest text-black transition hover:bg-white" href={w.link} rel="noopener noreferrer" target="_blank">
                {w.linkLabel || "Open link"} ↗
              </a>
            )}
            {w.caseStudyEnabled !== false && (
              <a className="mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-acid/70 px-5 py-3 font-mono text-xs font-medium uppercase tracking-widest text-acid transition hover:bg-acid hover:text-black" href={projectHref(w)}>View full case study ↗</a>
            )}
            <div className="mt-auto flex items-center justify-between gap-3 pt-8">
              <span className="font-mono text-xs text-white/40">{index + 1} / {items.length}</span>
              <div className="flex gap-2">
                <button aria-label="Previous work" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 transition hover:bg-acid hover:text-black" onClick={() => go(-1)} type="button">←</button>
                <button aria-label="Next work" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 transition hover:bg-acid hover:text-black" onClick={() => go(1)} type="button">→</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <button autoFocus aria-label="Close project details" className="fixed right-5 top-5 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/50 text-xl transition hover:bg-acid hover:text-black" onClick={e => { e.stopPropagation(); onClose(); }} type="button">✕</button>
    </dialog>,
    document.body,
  );
}

/* ================= layout: spotlight index ================= */
function Spotlight({ items, onOpen }: { items: Work[]; onOpen: Open }) {
  const reduced = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const pos = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (reduced || window.matchMedia("(pointer: coarse)").matches) return;
    const mv = (e: PointerEvent) => { target.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener("pointermove", mv);
    let raf = 0;
    const loop = () => {
      pos.current.x += (target.current.x - pos.current.x) * 0.12;
      pos.current.y += (target.current.y - pos.current.y) * 0.12;
      const dx = target.current.x - pos.current.x;
      if (box.current) box.current.style.transform = `translate(${pos.current.x + 28}px,${pos.current.y - 130}px) rotate(${Math.max(-8, Math.min(8, dx * 0.06))}deg)`;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { window.removeEventListener("pointermove", mv); cancelAnimationFrame(raf); };
  }, [reduced]);
  if (reduced) return <Bento items={items} onOpen={onOpen} />;
  const cur = hover !== null ? items[hover] : null;
  return (
    <div className="spot-list border-t border-white/15" onPointerLeave={() => setHover(null)}>
      {items.map((w, i) => (
        <button className={`spot-row group relative grid w-full grid-cols-[2.2rem_1fr_auto] items-center gap-4 border-b border-white/15 py-6 text-left md:grid-cols-[4rem_1.6fr_1fr_auto] md:py-8 ${w.highlight ? "hl-row" : ""}`} key={w.title + i} onClick={() => onOpen(i)} onPointerEnter={() => setHover(i)} type="button">
          <span className="font-mono text-xs text-white/40">{String(i + 1).padStart(2, "0")}</span>
          <span className="min-w-0">
            <span className="spot-title block text-3xl font-semibold leading-none tracking-tight transition-all duration-500 md:text-6xl">{w.title}</span>
            {w.image && <img alt="" className="mt-4 h-28 w-44 rounded-lg object-cover md:hidden" loading="lazy" {...coverImageProps(w.image, "176px")} />}
          </span>
          <span className="hidden md:block">
            <span className="block text-sm text-white/60">{w.subtitle || w.renderer || w.location}</span>
            <span className="mt-1 block font-mono text-[11px] uppercase tracking-widest text-white/40">{w.polygons}</span>
          </span>
          <span className="flex flex-col items-end gap-2">
            <span className="font-mono text-sm text-acid">{w.year}</span>
            <Badge text={w.highlight} />
          </span>
        </button>
      ))}
      <div aria-hidden="true" className={`pointer-events-none fixed left-0 top-0 z-40 hidden h-[200px] w-[300px] overflow-hidden rounded-xl border border-white/20 shadow-2xl transition-opacity duration-300 md:block ${cur?.image ? "opacity-100" : "opacity-0"}`} ref={box}>
        {cur?.image && (isDirectVideo(cur.video) ? <AutoVideo className="h-full w-full object-cover" poster={cur.image} src={cur.video!} /> : <img alt="" className="h-full w-full object-cover" key={cur.image} {...coverImageProps(cur.image, "300px")} />)}
      </div>
    </div>
  );
}

/* ================= layout: polaroid pinboard ================= */
const TILT = [-4, 3, -2, 5, -3, 2, -5, 4];
function Polaroid({ items, onOpen }: { items: Work[]; onOpen: Open }) {
  return (
    <div className="grid gap-x-8 gap-y-14 pt-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((w, i) => <PolaroidCard i={i} key={w.title + i} onOpen={onOpen} w={w} />)}
    </div>
  );
}
function PolaroidCard({ w, i, onOpen }: { w: Work; i: number; onOpen: Open }) {
  const [ref, seen] = useInView<HTMLButtonElement>();
  return (
    <button
      aria-label={`Open ${w.title}`}
      className={`polaroid group relative mx-auto block w-full max-w-[300px] bg-[#f4efe4] p-3 pb-5 text-left text-black ${seen ? "in" : ""} ${w.highlight ? "hl" : ""}`}
      data-hover
      onClick={() => onOpen(i)}
      ref={ref}
      style={{ ["--r" as string]: `${TILT[i % TILT.length]}deg`, marginTop: i % 2 ? "1.5rem" : 0, transitionDelay: `${(i % 4) * 90}ms` }}
      type="button"
    >
      <span aria-hidden="true" className="tape" />
      <div className="relative aspect-[4/5] overflow-hidden bg-neutral-300">
        {w.image && <img alt={`${w.title}${w.location ? `, ${w.location}` : ""}`} className="h-full w-full object-cover grayscale-[25%] transition duration-500 group-hover:grayscale-0" loading="lazy" {...coverImageProps(w.image)} />}
        {isDirectVideo(w.video) && <AutoVideo className="absolute inset-0 h-full w-full object-cover" poster={w.image} src={w.video!} />}
        <Badge className="absolute left-2 top-2" text={w.highlight} />
      </div>
      <p className="font-hand mt-3 text-2xl leading-none">{w.title}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-black/50">{[w.year, w.location].filter(Boolean).join(" · ")}</p>
    </button>
  );
}

/* ================= layout: film strip ================= */
function FilmStrip({ items, onOpen }: { items: Work[]; onOpen: Open }) {
  const reduced = useReducedMotion();
  if (reduced) return <Bento items={items} onOpen={onOpen} />;
  const reps = Math.max(2, Math.ceil(10 / Math.max(items.length, 1)));
  const run = Array.from({ length: reps }, () => items.map((w, i) => ({ w, i }))).flat();
  const row = (list: typeof run, rev: boolean) => (
    <div className="film overflow-hidden">
      <div className={`marquee film-track ${rev ? "rev" : ""}`} style={{ animationDuration: `${Math.max(30, list.length * 6)}s` }}>
        {[...list, ...list].map(({ w, i }, k) => (
          <button aria-label={`Open ${w.title}`} className={`film-frame group relative mx-2 w-[260px] shrink-0 text-left md:w-[340px] ${w.highlight ? "hl-frame" : ""}`} data-hover key={k} onClick={() => onOpen(i)} tabIndex={k >= list.length ? -1 : 0} type="button">
            <div className="relative aspect-[3/2] overflow-hidden bg-neutral-900">
              {w.image && <img alt={w.title} className="h-full w-full object-cover sepia-[.35] transition duration-500 group-hover:sepia-0" loading="lazy" {...coverImageProps(w.image)} />}
              {isDirectVideo(w.video) && <AutoVideo className="absolute inset-0 h-full w-full object-cover" poster={w.image} src={w.video!} />}
              <Badge className="absolute left-2 top-2" text={w.highlight} />
            </div>
            <div className="flex items-baseline justify-between gap-3 pt-2">
              <span className="truncate text-sm font-semibold">{w.title}</span>
              <span className="font-mono text-[10px] text-white/50">{w.year}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <div className="grid gap-3 py-4">
      {row(run, false)}
      {items.length >= 4 && row([...run].reverse(), true)}
    </div>
  );
}

/* ================= layout: bento ================= */
const SPANS = ["md:col-span-2 md:row-span-2", "", "", "md:col-span-2", "", "md:row-span-2", "", "md:col-span-2", "", ""];
function Bento({ items, onOpen }: { items: Work[]; onOpen: Open }) {
  return (
    <div className="grid auto-rows-[240px] grid-cols-1 gap-3 min-[480px]:auto-rows-[190px] min-[480px]:grid-cols-2 md:auto-rows-[230px] md:grid-cols-4 [grid-auto-flow:dense]">
      {items.map((w, i) => (
        <button aria-label={`Open ${w.title}`} className={`pop group relative overflow-hidden rounded-2xl border bg-panel text-left ${items.length > 2 ? SPANS[i % SPANS.length] : "md:col-span-2 md:row-span-2"} ${w.highlight ? "hl" : "border-white/10"}`} data-hover key={w.title + i} onClick={() => onOpen(i)} style={{ animationDelay: `${Math.min(i, 10) * 70}ms` }} type="button">
          {w.image ? <img alt={w.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" loading="lazy" {...coverImageProps(w.image)} /> : <div className="absolute inset-0 bg-gradient-to-br from-panel to-ink" />}
          {isDirectVideo(w.video) && <AutoVideo className="absolute inset-0 h-full w-full object-cover" poster={w.image} src={w.video!} />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
          <Badge className="absolute left-3 top-3" text={w.highlight} />
          {w.video && <span className="glass absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-xs">▶</span>}
          <div className="absolute inset-x-0 bottom-0 p-4">
            <h4 className="text-lg font-semibold leading-tight">{w.title}</h4>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-white/80 transition duration-300 md:group-hover:text-acid">{[w.year, w.location].filter(Boolean).join(" · ")}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

/* A consistent, accessible alternative to each category's editorial layout. */
function UniformGrid({ items, onOpen }: { items: Work[]; onOpen: Open }) {
  return <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {items.map((w, i) => <button aria-label={`Open ${w.title}`} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-ink/80 text-left hover:border-acid/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-acid" key={`${w.slug || w.title}-${i}`} onClick={() => onOpen(i)} type="button">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-panel">
        {w.image ? <img alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" {...coverImageProps(w.image, "(min-width:1280px) 25vw, (min-width:1024px) 33vw, (min-width:480px) 50vw, 100vw")} /> : <div className="grid h-full place-items-center font-mono text-xs text-white/45">Project / {String(i + 1).padStart(2, "0")}</div>}
        <Badge text={w.highlight} className="absolute left-3 top-3" />
        {w.video && <span className="absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1 text-xs">▶ Video</span>}
      </div>
      <div className="flex w-full flex-1 flex-col gap-2 p-4"><p className="font-mono text-[10px] uppercase tracking-widest text-acid">{[w.year, w.renderer].filter(Boolean).join(" · ")}</p><h4 className="break-words text-xl font-semibold leading-tight">{w.title}</h4>{w.subtitle && <p className="line-clamp-2 text-sm text-white/60">{w.subtitle}</p>}<span className="mt-auto flex items-center justify-between border-t border-white/10 pt-3 text-xs text-white/75">View project <span aria-hidden="true" className="text-acid">↗</span></span></div>
    </button>)}
  </div>;
}

/* ================= layout: academic stacking cards ================= */
function Academic({ items, onOpen }: { items: Work[]; onOpen: Open }) {
  const tints = ["#c6ff3d", "#3df0ff", "#ff3d9a"];
  return (
    <div className="relative pb-6 pt-4">
      {items.map((w, i) => {
        const tint = tints[i % tints.length];
        const tags = (w.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
        return (
          <article className={`acad-card relative mb-6 overflow-hidden rounded-3xl border bg-panel p-6 md:p-10 ${w.highlight ? "hl" : "border-white/15"}`} key={w.title + i} style={{ top: `calc(5.5rem + ${i * 16}px)`, ["--tint" as string]: tint }}>
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-25 blur-3xl" style={{ background: tint }} />
            <div className="relative grid gap-6 md:grid-cols-[minmax(0,11rem)_1fr_auto] md:items-start md:gap-10">
              <p className="outline font-mono text-3xl font-medium leading-tight md:text-4xl" style={{ WebkitTextStrokeColor: tint }}>{w.year}</p>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h4 className="text-2xl font-semibold leading-tight tracking-tight md:text-4xl">{w.title}</h4>
                  <Badge text={w.highlight} />
                </div>
                {w.subtitle && <p className="mt-2 font-mono text-xs uppercase tracking-widest" style={{ color: tint }}>{w.subtitle}</p>}
                {w.description && <p className="mt-5 max-w-2xl text-white/65">{w.description}</p>}
                {tags.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{tags.map((t) => <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/70" key={t}>{t}</span>)}</div>}
              </div>
              <div className="flex gap-2 md:flex-col">
                <button className="rounded-full border border-white/25 px-5 py-2.5 font-mono text-[11px] uppercase tracking-widest transition hover:bg-acid hover:text-black" onClick={() => onOpen(i)} type="button">Details</button>
                {w.link && <a className="rounded-full bg-acid px-5 py-2.5 text-center font-mono text-[11px] font-medium uppercase tracking-widest text-black transition hover:bg-white" href={w.link} rel="noopener noreferrer" target="_blank">{w.linkLabel || "Open"} ↗</a>}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

const LAYOUT: Record<string, (p: { items: Work[]; onOpen: Open }) => ReactNode> = { spotlight: Spotlight, polaroid: Polaroid, filmstrip: FilmStrip, bento: Bento, academic: Academic };

/* ================= section ================= */
export default function Archive({ n, s }: { n: string; s: Section }) {
  const { works, categories } = useContent();
  const visible = useMemo(() => works.filter((w) => w.visible && !isAcademicWork(w)), [works]);
  const cats = useMemo(() => categories.filter(c => !isAcademicWork({ category: c.id })), [categories]);
  const highlights = useMemo(() => visible.filter((w) => w.highlight), [visible]);
  const [active, setActive] = useState("all");
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("all");
  const [sort, setSort] = useState("curated");
  const [view, setView] = useState<"curated" | "grid">("curated");
  const years = [...new Set(visible.map(w=>w.year).filter(Boolean))].sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));
  const filtered = useMemo(()=>{
    const tokens=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list=visible.filter(w=>{
      const hay=[w.title,w.description,w.tags,w.renderer,w.year,w.subtitle,w.location,categories.find(c=>c.id===w.category)?.name].filter(Boolean).join(" ").toLowerCase();
      return (year==="all"||w.year===year)&&tokens.every(t=>hay.includes(t));
    });
    if(sort==="newest")list.sort((a,b)=>b.year.localeCompare(a.year,undefined,{numeric:true}));
    if(sort==="title")list.sort((a,b)=>a.title.localeCompare(b.title));
    return list;
  },[visible,query,year,sort,categories]);
  const filtering=!!query.trim()||year!=="all";
  const [open, setOpen] = useState<{ items: Work[]; i: number } | null>(null);
  const catName = useCallback((id: string) => categories.find((c) => c.id === id)?.name ?? "Other", [categories]);

  useEffect(() => {
    if (active !== "all" && active !== "highlights" && !cats.some((c) => c.id === active)) setActive("all");
  }, [cats, active]);

  const chapters: { cat: Pick<Category, "id" | "name" | "description" | "layout">; items: Work[] }[] =
    active === "highlights"
      ? [{ cat: { id: "highlights", name: "Highlights", description: "Standout creative projects from every portfolio category.", layout: "bento" }, items: filtered.filter(w=>w.highlight) }]
      : (active === "all" ? cats : cats.filter((c) => c.id === active)).map((c) => ({ cat: c, items: filtered.filter((w) => w.category === c.id) }));

  const chips = [{ id: "all", name: "All projects", n: filtered.length }, ...(highlights.length ? [{ id: "highlights", name: "★ Highlights", n: filtered.filter(w=>w.highlight).length }] : []), ...cats.map((c) => ({ id: c.id, name: c.name, n: filtered.filter((w) => w.category === c.id).length }))];

  return (
    <section className="border-t border-white/10 bg-panel py-28 md:py-40" id="archive" aria-labelledby="archive-title">
      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <Reveal>
          <p className="mb-5 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-acid"><span>{n}</span><span className="h-px w-10 bg-acid/60" /><Scramble text={s.label} /></p>
          <SplitTitle accent={s.accent} className="max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl" id="archive-title" title={s.title} />
          {s.intro && <p className="mt-6 max-w-2xl text-white/60">{s.intro}</p>}
        </Reveal>

        <div className="mt-10 grid gap-3 rounded-2xl border border-white/10 bg-ink/80 p-4 sm:grid-cols-[1fr_auto_auto]">
          <input aria-label="Search projects" type="search" placeholder="Search projects, tools, tags…" value={query} onChange={e=>setQuery(e.target.value)} className="min-w-0 rounded-xl border border-white/20 bg-white/5 px-4 py-3 outline-none focus:border-acid" />
          <select aria-label="Filter by year" className="rounded-xl border border-white/20 bg-ink px-3 py-3" value={year} onChange={e=>setYear(e.target.value)}><option value="all">All years</option>{years.map(y=><option key={y}>{y}</option>)}</select>
          <select aria-label="Sort projects" className="rounded-xl border border-white/20 bg-ink px-3 py-3" value={sort} onChange={e=>setSort(e.target.value)}><option value="curated">Curated order</option><option value="newest">Newest first</option><option value="title">Title A–Z</option></select>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/60 sm:col-span-3"><span aria-live="polite">{chapters.reduce((n,c)=>n+c.items.length,0)} matching projects</span><button type="button" className="text-acid underline" onClick={()=>{setQuery("");setYear("all");setSort("curated");setActive("all");}}>Reset filters</button></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[10px] uppercase tracking-widest text-white/55">Browse your way</p>
          <div className="inline-flex rounded-full border border-white/15 bg-ink/80 p-1" role="group" aria-label="Project display mode">
            {([ ["curated", "Curated"], ["grid", "Grid"] ] as const).map(([id,label]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={`min-h-10 rounded-full px-4 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-acid ${view === id ? "bg-acid text-black" : "text-white/70 hover:text-acid"}`}>{label}</button>)}
          </div>
        </div>
        {chips.length > 1 && (
          <div className="sticky top-16 z-30 -mx-5 mt-10 overflow-x-auto bg-panel/85 px-5 py-4 backdrop-blur md:-mx-10 md:px-10" role="tablist" aria-label="Filter works">
            <div className="flex w-max gap-2">
              {chips.map((c) => (
                <button aria-selected={active === c.id} className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-medium transition ${active === c.id ? "border-acid bg-acid text-black" : "border-white/20 text-white/80 hover:border-acid hover:text-acid"}`} key={c.id} onClick={() => setActive(c.id)} role="tab" type="button">
                  {c.name}<span className={`font-mono text-[11px] ${active === c.id ? "text-black/60" : "text-white/40"}`}>{c.n === 0 && !filtering ? "soon" : c.n}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-12 grid gap-24 md:gap-32" key={active}>
          {filtering && !chapters.some(c=>c.items.length) && <p className="rounded-2xl border border-white/10 p-8 text-center text-white/65">No projects match your filters. Try another search or reset filters.</p>}
          {chapters.filter(ch=>!filtering||ch.items.length>0).map(({ cat, items }, ci) => {
            const L = view === "grid" ? UniformGrid : LAYOUT[cat.layout] ?? Bento;
            const empty = items.length === 0;
            return (
              <div key={cat.id}>
                <Reveal className="mb-8 md:mb-12">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-5">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-widest text-acid">Chapter {String(ci + 1).padStart(2, "0")} · {items.length} {items.length === 1 ? "piece" : "pieces"}</p>
                      <h3 className="mt-2 text-4xl font-semibold tracking-tight md:text-6xl"><Scramble hover text={cat.name} /></h3>
                    </div>
                    <p className="max-w-md text-sm text-white/55">{cat.description}</p>
                  </div>
                </Reveal>
                {empty ? (
                  <div className="relative overflow-hidden rounded-3xl border border-dashed border-white/20 p-10 text-center md:p-16">
                    <div aria-hidden="true" className="soon-shimmer absolute inset-0" />
                    <p className="relative font-mono text-xs uppercase tracking-[0.3em] text-acid">Coming soon</p>
                    <p className="relative mx-auto mt-3 max-w-md text-white/55">New pieces for {cat.name} are on the way. Check back shortly.</p>
                  </div>
                ) : (
                  <L items={items} onOpen={(i) => setOpen({ items, i })} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {open && open.items[open.i] && <Detail catName={catName} index={open.i} items={open.items} onClose={() => setOpen(null)} onIndex={(i) => setOpen({ items: open.items, i })} />}
    </section>
  );
}
