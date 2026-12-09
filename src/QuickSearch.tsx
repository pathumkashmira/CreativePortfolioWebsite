import {labPageEntries} from "./labExperiments";
import {getLabModels} from "./LabModels";
import { isAcademicWork } from "./workClassification";
import { publicPages, commercialPath, kindLabels } from "./commercialConfig";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api, projectHref, useContent, type Work } from "./content";
import { visibleNavigation } from "./navConfig";
import { publicHref } from "./publicNavigation";
import { coverImageProps } from "./coverImages";

type ArticleSummary = { slug: string; title: string; excerpt?: string; category?: string; tags?: string[] };
type Result = { id: string; title: string; detail: string; keywords?: string; href?: string; work?: Work; service?: string; showreel?: boolean };
export function searchResults(items: Result[], query: string) {
  const text = query.trim().toLowerCase();
  const terms = text.split(/\s+/).filter(Boolean);
  if (!terms.length) return items.slice(0, 8);
  return items.filter(item => terms.every(term => `${item.title} ${item.detail} ${item.keywords ?? ""}`.toLowerCase().includes(term)))
    .map((item, i) => ({ item, i, rank: item.title.toLowerCase() === text ? 0 : item.title.toLowerCase().startsWith(text) ? 1 : item.title.toLowerCase().includes(text) ? 2 : 3 }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i).slice(0, 30).map(x => x.item);
}
export default function QuickSearch({ open, onClose, available, showreel, onShowreel, onProject, onService, home = true }: {
  home?: boolean; open: boolean; onClose: () => void; available: string[]; showreel: boolean; onShowreel: () => void; onProject: (work: Work) => void; onService: (service: string) => void;
}) {
  const c = useContent();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const availableKey = available.join("|");
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const blogEnabled = availableKey.split('|').includes('blog');
  useEffect(() => {
    if (!open || !blogEnabled) return;
    let cancelled = false;
    setArticles([]);
    api<{ posts: ArticleSummary[] }>('/posts').then(r => {
      if (!cancelled) setArticles(Array.isArray(r.posts) ? r.posts.filter(p => p && typeof p.title === 'string' && typeof p.slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)) : []);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [open, blogEnabled]);
  const entries = useMemo<Result[]>(() => {
    const result: Result[] = [{ id: "home", title: "Home", detail: "Page", href: home ? "#top" : "/" }, { id: "contact", title: c.navigation.cta || "Contact", detail: "Page · Start a project", keywords: "hire inquiry contact email", href: publicHref("#contact", home) }];
    const links = visibleNavigation(c.navigation, availableKey.split("|"));
    const directory = links.find(l => l.target === 'experiences');
    if (directory) result.push({ id:'nav-experiences',title:directory.label,detail:'Page · Feature directory',href:directory.href });
    for(const p of publicPages(c.commercial)) result.push({id:commercialPath(p),title:p.title,detail:kindLabels[p.kind],keywords:p.description,href:commercialPath(p)});
    if(availableKey.split("|").includes("product-studio")) result.push({id:"product-studio",title:"Product experience studio",detail:"Interactive GLB models",href:"/product-studio"});
    if (availableKey.split("|").includes("playground")) for (const m of labPageEntries(getLabModels(c),c.labMedia)) result.push({id:`lab-${m.path}`,title:m.name,detail:`Creative Lab · ${m.category || m.kind}`,keywords:[m.description,m.tools,m.notes].join(" "),href:m.path});
    if (showreel) result.push({ id: "play-reel", title: "Watch showreel", detail: "Video", keywords: "film motion cinema", showreel: true });
    for (const link of links) if(link.target !== "product-studio" && link.target !== "experiences") result.push({ id: `nav-${link.target}`, title: link.label, detail: `Section · ${link.group}`, href: publicHref(link.href, home) });
    for (const [i, w] of c.works.entries()) if (w.visible && !isAcademicWork(w)) result.push({ id: `work-${i}`, title: w.title, detail: `Project · ${[c.categories.find(cat => cat.id === w.category)?.name, w.year].filter(Boolean).join(" · ")}`, keywords: [w.description, w.tags, w.renderer, w.subtitle].filter(Boolean).join(" "), work: w });
    if (c.sections.some(s => s.id === "about" && s.show)) for (const [i, w] of c.works.entries()) if (w.visible && isAcademicWork(w)) result.push({ id: `education-${i}`, title: w.title, detail: `Education · ${w.year}`, keywords: [w.subtitle,w.description,w.tags].filter(Boolean).join(" "), href: "/about#education" });
    for (const [i, service] of [...new Set([...c.services.map(s => s.name), ...c.capabilities.map(s => s.title)].map(s => s.trim()).filter(s => s && s.length <= 120))].entries()) result.push({ id: `service-${i}`, title: service, detail: "Service · Start an inquiry", keywords: "quote booking project budget", service });
    if (blogEnabled) for (const article of articles) result.push({id:`article-${article.slug}`,title:article.title,detail:`Article · ${article.category || 'Journal'}`,keywords:[article.excerpt,...(Array.isArray(article.tags)?article.tags:[])].filter(Boolean).join(' '),href:`/blog/${encodeURIComponent(article.slug)}`});
    return result;
  }, [c, availableKey, showreel, home, blogEnabled, articles]);
  const results = searchResults(entries, query);
  const active = Math.min(selected, Math.max(0, results.length - 1));
  useEffect(() => {
    const node = dialog.current;
    if (!open || !node) return;
    setQuery(""); setSelected(0);
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    node.showModal(); document.body.style.overflow = "hidden"; input.current?.focus();
    return () => { if (node.open) node.close(); document.body.style.overflow = overflow; previous?.focus({ preventScroll: true }); };
  }, [open]);
  useEffect(() => { if (open && results.length) document.getElementById(`quick-search-result-${active}`)?.scrollIntoView({ block: "nearest" }); }, [active, open, query]);
  const choose = (result: Result) => {
    // Close the native modal before opening another modal or navigating.
    dialog.current?.close(); onClose();
    requestAnimationFrame(() => {
      if (result.showreel) { onShowreel(); return; }
      if (result.work) {
        if (result.work.caseStudyEnabled !== false) window.location.assign(projectHref(result.work));
        else onProject(result.work);
        return;
      }
      if (result.service) { onService(result.service); return; }
      if (result.href?.startsWith("#")) {
        if (location.hash !== result.href) location.hash = result.href;
        else document.getElementById(result.href.slice(1))?.scrollIntoView();
      } else if (result.href) window.location.assign(result.href);
    });
  };
  if (!open) return null;
  return createPortal(<dialog ref={dialog} aria-label="Quick portfolio search" className="quick-search fixed inset-0 m-auto max-h-[85dvh] w-[min(94vw,640px)] max-w-none overflow-hidden rounded-2xl border border-white/20 bg-panel text-white shadow-2xl backdrop:bg-black/75" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) { const r=e.currentTarget.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) onClose(); } }}>
    <div className="flex items-center gap-3 border-b border-white/10 p-3 sm:p-4">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5 shrink-0 text-acid"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
      <input ref={input} type="search" aria-label="Find projects, sections and services" aria-controls="quick-search-results" aria-describedby="quick-search-help" className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-white/45" placeholder="Find projects, pages, services…" value={query} onChange={e => {setQuery(e.target.value);setSelected(0);}} onKeyDown={e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (results.length) setSelected((active + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length); }
        else if (e.key === "Enter" && results[active]) { e.preventDefault(); choose(results[active]); }
      }}/>
      <button aria-label="Close search" type="button" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/15 text-xl hover:text-acid focus-visible:outline-2 focus-visible:outline-acid" onClick={onClose}>×</button>
    </div>
    <div className="max-h-[min(55dvh,420px)] overflow-y-auto overscroll-contain p-2" id="quick-search-results">
      <p className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-white/50" role="status">{query.trim() ? `${results.length}${results.length === 30 ? "+" : ""} results shown` : "Quick links"}</p>
      {results.map((r, i) => <button key={r.id} id={`quick-search-result-${i}`} type="button" onClick={() => choose(r)} onFocus={() => setSelected(i)} className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-acid ${i === active ? "bg-acid/10 text-acid" : "text-white hover:bg-white/5"}`}>
        {r.work?.image ? <img alt="" loading="lazy" className="h-10 w-12 shrink-0 rounded-md object-cover" {...coverImageProps(r.work.image, "48px")} /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 font-mono text-xs" aria-hidden="true">{r.showreel ? "▶" : r.service ? "✳" : "↗"}</span>}
        <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold">{r.title}</span><span className="block break-words text-xs text-white/55">{r.detail}</span></span><span aria-hidden="true" className="shrink-0 text-xs opacity-70">↵</span>
      </button>)}
      {!results.length && <p className="p-8 text-center text-sm text-white/60">No matching results. Try a different project, category or service.</p>}
    </div>
    <div className="flex flex-wrap justify-between gap-2 border-t border-white/10 px-4 py-3 font-mono text-[10px] text-white/55"><span id="quick-search-help">↑ ↓ Navigate · Enter Open</span><span>Esc Close</span></div>
  </dialog>, document.body);
}
