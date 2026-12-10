import { isAcademicWork } from "./workClassification";
import ScrollThemeControl from "./ScrollThemeControl";
import { getLabModels } from "./LabModels";
import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {LoadBoundary} from './Deferred';
import {useContent,projectHref,type Work,type Content} from './content';
import {normalizeCreative,collectionProjects,publicUrl} from './creativeConfig';
import {coverImageProps} from './coverImages';
import {robotsPolicy,setCanonical} from './seoPolicy';
import {useReducedMotion} from './Motion';
const Playground=lazy(()=>import('./Playground'));
const button='rounded-full border border-white/25 px-4 py-2.5 text-sm font-medium hover:border-acid hover:text-acid disabled:opacity-40';
const primary='rounded-full bg-acid px-4 py-2.5 text-sm font-semibold text-black';
export function useCreativeMeta(title:string,lang='en') {useEffect(()=>{const old=document.title,oldLang=document.documentElement.lang;document.title=`${title} · pethum.dev`;document.documentElement.lang=lang;const meta=document.querySelector<HTMLMetaElement>('meta[name="robots"]');const previous=meta?.content;if(meta)meta.content=robotsPolicy(true);setCanonical('');return()=>{document.title=old;document.documentElement.lang=oldLang;if(meta)meta.content=previous??robotsPolicy();};},[title,lang]);}
export function creativeTargets(c:Content){const cfg=normalizeCreative(c.creative);const works=c.works.filter(w=>w.visible&&!isAcademicWork(w)&&w.caseStudyEnabled!==false&&w.slug);return [
 ...(cfg.exhibition&&(works.length||getLabModels(c).length)?['exhibition']:[]),
 ...(cfg.collectionsEnabled&&cfg.collections.some(x=>x.visible&&x.title&&collectionProjects(x.slugs,c.works).length)?['collections']:[]),
 ...(cfg.assetsEnabled&&cfg.assets.some(a=>a.visible&&a.title&&a.url&&a.license)?['assets-library']:[]),
 ...(cfg.presentation&&works.some(w=>w.featured)?['presentation']:[]),
 ...(cfg.sinhala?['si']:[]),...(cfg.portalEnabled?['client-portal']:[]),
];}
export function CreativeLinks(){const c=useContent(),cfg=normalizeCreative(c.creative);return <div className="mt-10 flex flex-wrap gap-2" aria-label="Creative experiences">{cfg.exhibition&&<a className={button} href="/exhibition">Virtual exhibition ↗</a>}{cfg.collectionsEnabled&&cfg.collections.some(x=>x.visible&&collectionProjects(x.slugs,c.works).length>0)&&<a className={button} href="/collections">Collections ↗</a>}{cfg.assetsEnabled&&cfg.assets.some(x=>x.visible&&x.url&&x.license)&&<a className={button} href="/assets-library">Asset library ↗</a>}{cfg.presentation&&<a className={button} href="/presentation">Presentation mode ↗</a>}{cfg.sinhala&&<a className={button} href="/si" lang="si">සිංහල ↗</a>}{cfg.portalEnabled&&<a className={button} href="/client-portal">Client portal ↗</a>}</div>;}
export const ThemeSelector = ScrollThemeControl;
export function CreativeThemeControl({enabled}:{enabled:boolean}){const c=useContent();return <ThemeSelector enabled={enabled&&normalizeCreative(c.creative).themes}/>;}
function Shell({title,kicker,children,lang='en'}:{title:string;kicker:string;children:React.ReactNode;lang?:string}){useCreativeMeta(title,lang);return <main data-creative-page className="mx-auto min-h-screen max-w-[1500px] px-5 pb-32 pt-8 md:px-10" style={{cursor:'auto'}}><nav aria-label="Breadcrumb" className="flex items-center gap-3 border-b border-white/10 pb-5 text-sm"><a className="text-acid" href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav><header className="py-10 md:py-16"><p className="font-mono text-xs uppercase tracking-widest text-acid">{kicker}</p><h1 className="mt-4 break-words text-4xl font-semibold tracking-tight md:text-7xl">{title}</h1></header>{children}</main>;}
const publicWorks=(c:Content)=>c.works.filter(w=>w.visible&&!isAcademicWork(w)&&w.caseStudyEnabled!==false&&w.slug);
function ProjectCard({w}:{w:Work}){return <a href={projectHref(w)} className="block overflow-hidden rounded-2xl border border-white/10 bg-panel hover:border-acid"><div className="aspect-[4/3] bg-black">{publicUrl(w.image)&&<img alt={w.title} className="h-full w-full object-cover" loading="lazy" {...coverImageProps(w.image,'(min-width: 1024px) 30vw, 90vw')}/>}</div><div className="p-4"><p className="text-xs text-acid">{w.year}</p><h3 className="mt-2 text-lg font-semibold">{w.title} ↗</h3></div></a>;}
type JourneyEntry = Content["journey"][number];

/** Keep CMS display order; match all years covered by an explicit date range. */
export function journeyYears(period: string, currentYear = new Date().getFullYear()): number[] {
  const dates = (period.match(/\b(?:19|20)\d{2}\b/g) ?? []).map(Number);
  if (!dates.length) return [];
  const first = dates[0];
  const ongoing = /\b(?:now|present|current|ongoing)\b/i.test(period);
  const end = ongoing ? Math.max(first, currentYear) : dates.length > 1 ? Math.max(first, dates[dates.length - 1]) : first;
  const range = end - first;
  if (range > 100) return [...new Set(dates)];
  return Array.from({ length: range + 1 }, (_, i) => first + i);
}

export function journeyIsCurrent(period: string): boolean {
  return /\b(?:now|present|current|ongoing)\b/i.test(period);
}

function JourneyMark({entry}: {entry: JourneyEntry}) {
  const src = publicUrl(entry.logo);
  const [failed,setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const initials = (entry.org || entry.role).trim().split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase() || "•";
  const background = entry.logoBackground === "light" ? "bg-white" : entry.logoBackground === "dark" ? "bg-black" : "bg-white/[0.04]";
  return <div aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 p-2 sm:h-14 sm:w-14 ${background}`}>
    {src && !failed ? <img src={src} alt="" className="h-full w-full object-contain" loading="lazy" decoding="async" onError={()=>setFailed(true)}/> : <span className={`font-mono text-sm font-bold ${entry.logoBackground==="light"?"text-black":"text-acid"}`}>{initials}</span>}
  </div>;
}
export function JourneyExplorer({entries, ventures=[]}:{entries:Content["journey"];ventures?:Content["ventures"]}) {
  const [filter,setFilter]=useState("All");
  const items=entries.filter(e=>e.role?.trim() || e.org?.trim()).map((e,i)=>{
    const org=(e.org||"").trim().toLowerCase();
    const venture=ventures.find(v=>org===v.name.trim().toLowerCase()||org===`${v.name} ${v.subtitle}`.trim().toLowerCase());
    return {entry:{...e,logo:e.logo||venture?.logo,logoBackground:e.logo?e.logoBackground:venture?.logoPlate},i,current:journeyIsCurrent(e.period||""),years:journeyYears(e.period||"")};
  });
  const years=[...new Set(items.flatMap(e=>e.years))].sort((a,b)=>b-a).map(String);
  const filters=["All",...(items.some(e=>e.current)?["Current"]:[]),...years];
  const active=filters.includes(filter)?filter:"All";
  const filtered=items.filter(e=>active==="All"||(active==="Current"?e.current:e.years.includes(Number(active))));
  return <div className="min-w-0">
    <div role="group" aria-label="Filter career timeline" className="mb-5 flex flex-wrap gap-2">
      {filters.map(y=><button type="button" key={y} aria-pressed={active===y} onClick={()=>setFilter(y)} className={`rounded-full border px-3.5 py-2 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-acid ${active===y?"border-acid bg-acid text-black":"border-white/20 text-white/75 hover:border-acid hover:text-acid"}`}>{y}</button>)}
    </div>
    <p className="sr-only" role="status">{filtered.length} milestones</p>
    <div className="relative ml-1 border-l border-white/15 pl-4 sm:pl-6">
      {filtered.map(({entry:e,i,current})=>{
        const details=e.details?.trim();
        const url=publicUrl(e.url);
        return <article key={i} className="relative mb-3 min-w-0 last:mb-0">
          <span aria-hidden="true" className={`absolute -left-[21px] top-7 h-2.5 w-2.5 rounded-full border border-acid sm:-left-[29px] ${current?"bg-acid":"bg-ink"}`}/>
          <div className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${current?"border-acid/25 bg-panel/85":"border-white/10 bg-panel/55"}`}>
            <div className="flex min-w-0 items-start gap-3 sm:gap-4">
              <JourneyMark entry={e}/>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="font-mono text-[11px] tracking-wide text-acid">{e.period}</p>
                  {current&&<span className="rounded-full border border-acid/30 px-2 py-0.5 text-[10px] font-medium text-acid">Current</span>}
                </div>
                <h4 className="mt-1.5 break-words text-base font-semibold leading-snug sm:text-lg">{e.role}</h4>
                <p className="mt-1 break-words text-sm text-white/65">{e.org}</p>
              </div>
            </div>
            {details&&<details key={active} className="mt-3 border-t border-white/10 pt-3">
              <summary className="cursor-pointer text-xs font-medium text-acid focus-visible:outline-2 focus-visible:outline-acid">Milestone details</summary>
              <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-white/70">{details}</p>
            </details>}
            {url&&<a href={url} target={url.startsWith("https://")?"_blank":undefined} rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-acid hover:underline focus-visible:outline-2 focus-visible:outline-acid">Visit organization <span aria-hidden="true">↗</span></a>}
          </div>
        </article>;
      })}
    </div>
    {!filtered.length&&<p className="rounded-xl border border-white/10 p-4 text-sm text-white/60">No milestones to display.</p>}
  </div>;
}
export function CollectionsPage(){const c=useContent(),cfg=normalizeCreative(c.creative);return <Shell title="Curated collections." kicker="Portfolio / collections">{!cfg.collectionsEnabled?<p>Collections are not currently available.</p>:cfg.collections.filter(x=>x.visible&&x.title).map((x,i)=>{const works=collectionProjects(x.slugs,c.works);return works.length?<section className="mb-14" key={i}><h2 className="text-3xl font-semibold">{x.title}</h2><p className="mt-2 max-w-2xl text-white/65">{x.description}</p><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{works.map(w=><ProjectCard key={w.slug} w={w}/>)}</div></section>:null;})}{cfg.collectionsEnabled&&!cfg.collections.some(x=>x.visible&&x.title&&collectionProjects(x.slugs,c.works).length)&&<p className="text-white/65">No collections published yet.</p>}</Shell>;}
export function AssetLibraryPage(){const c=useContent(),cfg=normalizeCreative(c.creative);const assets=cfg.assetsEnabled?cfg.assets.filter(a=>a.visible&&a.title&&a.url&&a.license):[];const [q,setQ]=useState('');return <Shell title="Creative asset library." kicker="Public resources"><label className="block mb-6 text-sm">Search resources<input className="mt-2 block w-full max-w-xl rounded-xl border border-white/20 bg-panel p-3" value={q} onChange={e=>setQ(e.target.value)}/></label><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{assets.filter(a=>`${a.title} ${a.description}`.toLowerCase().includes(q.toLowerCase())).map((a,i)=><article className="overflow-hidden rounded-2xl border border-white/10 bg-panel" key={i}>{a.preview&&<img src={a.preview} loading="lazy" alt="" className="aspect-video w-full object-cover"/>}<div className="grid gap-3 p-5"><h2 className="text-xl font-semibold">{a.title}</h2><p className="text-sm text-white/65">{a.description}</p><p className="text-xs text-acid">License: {a.license}</p><a className={button} href={a.url} target="_blank" rel="noopener noreferrer" download>Open / download resource ↗</a></div></article>)}</div>{!assets.length&&<p className="text-white/65">No public resources published yet.</p>}</Shell>;}
export function SinhalaPage(){const c=useContent(),cfg=normalizeCreative(c.creative);return <Shell title={cfg.sinhala?cfg.sinhalaTitle:'සිංහල'} kicker="නිර්මාණ එකතුව" lang="si">{cfg.sinhala?<><p className="max-w-3xl text-xl text-white/80">{cfg.sinhalaIntro}</p><p className="mt-6 max-w-3xl whitespace-pre-line text-white/70">{cfg.sinhalaAbout}</p><div className="my-8 flex flex-wrap gap-3"><a className={primary} href="/#contact">ව්‍යාපෘතියක් ගැන කතා කරමු</a><a className={button} href="/" lang="en">English portfolio ↗</a></div><h2 className="mb-5 text-2xl font-semibold">තෝරාගත් ව්‍යාපෘති</h2><p className="mb-5 text-sm text-white/60">ව්‍යාපෘති විස්තර මුල් භාෂාවෙන් පෙන්වයි.</p><div lang="en" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{publicWorks(c).filter(w=>w.featured).slice(0,6).map(w=><ProjectCard key={w.slug} w={w}/>)}</div></>:<p>සිංහල පිටුව දැනට ලබාගත නොහැක.</p>}</Shell>;}
function useSlides(count:number,enabled:boolean){const [index,setIndex]=useState(0);const idx=Math.min(index,Math.max(0,count-1));const step=(n:number)=>setIndex(i=>Math.max(0,Math.min(count-1,i+n)));useEffect(()=>{if(!enabled)return;const key=(e:KeyboardEvent)=>{if((e.target as HTMLElement)?.closest('input,textarea,select,button,a,[contenteditable]'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1);}if(e.key==='Home')setIndex(0);if(e.key==='End')setIndex(Math.max(0,count-1));};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[count,enabled]);return {index:idx,setIndex,step};}
function SlideNav({count,index,step,setIndex}:{count:number;index:number;step:(n:number)=>void;setIndex:(n:number)=>void}){return <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><button type="button" className={button} disabled={index===0} onClick={()=>step(-1)}>← Previous</button><label className="flex items-center gap-2 text-sm"><span>{index+1} / {count}</span><input aria-label="Select project" type="range" min={0} max={Math.max(0,count-1)} value={index} onChange={e=>setIndex(+e.target.value)} className="w-24 accent-[var(--color-acid)]"/></label><button type="button" className={button} disabled={index>=count-1} onClick={()=>step(1)}>Next →</button></div>;}
export function ExhibitionPage(){const c=useContent(),cfg=normalizeCreative(c.creative),reduce=useReducedMotion();const works=cfg.exhibition?publicWorks(c):[];const {index,setIndex,step}=useSlides(works.length,works.length>0);const selected=works[index];const models=cfg.exhibition?getLabModels(c):[];const [showModels,setShowModels]=useState(false);return <Shell title="Walk through the work." kicker="Spatial gallery / curated exhibition">{selected?<><p className="mb-5 text-white/65">Explore the portfolio room by room. Use previous/next, the slider or arrow keys.</p><div className="rounded-3xl border border-white/10 bg-panel p-5 overflow-hidden" style={{perspective:'1000px'}}><div className="grid grid-cols-[1fr_3fr_1fr] items-center gap-3 min-h-56 sm:min-h-80">{[-1,0,1].map(offset=>{const w=works[index+offset];return w?<button key={offset} aria-label={`${offset===0?'Open':'Select'} ${w.title}`} className={`overflow-hidden rounded-xl border ${offset===0?'border-acid':'border-white/20 opacity-60'} bg-black`} style={!reduce&&offset!==0?{transform:`rotateY(${offset*-38}deg) translateZ(-45px)`}:undefined} onClick={()=>offset===0?location.assign(projectHref(w)):setIndex(index+offset)} type="button">{publicUrl(w.image)&&<img alt="" className="aspect-[4/3] w-full object-cover" {...coverImageProps(w.image,'60vw')}/>}<span className="block px-2 py-3 text-xs sm:text-base">{w.title}</span></button>:<span key={offset}/>;})}</div></div><div className="mt-5"><h2 className="text-2xl font-semibold">{selected.title}</h2><p className="mt-2 max-w-xl text-white/65">{selected.description}</p><a className="mt-3 inline-block text-acid" href={projectHref(selected)}>Read case study ↗</a></div><SlideNav count={works.length} index={index} step={step} setIndex={setIndex}/></>:<p>No exhibition projects available.</p>}{models.length>0&&<section className="mt-14 border-t border-white/10 pt-8"><h2 className="text-3xl font-semibold">3D exhibits</h2><p className="mt-2 mb-4 text-sm text-white/60">Open the interactive collection to inspect actual GLB models. Models load only when selected.</p><button className={button} type="button" aria-expanded={showModels} onClick={()=>setShowModels(v=>!v)}>{showModels?"Close 3D exhibits":"Open 3D exhibits"}</button>{showModels&&<div className="mt-8"><LoadBoundary fallback={<p role="alert">3D exhibits unavailable. Refresh to try again.</p>}><Suspense fallback={<p role="status">Loading 3D exhibits…</p>}><Playground models={models} accent={c.theme.accent}/></Suspense></LoadBoundary></div>}</section>}</Shell>;}
export function PresentationPage(){const c=useContent(),cfg=normalizeCreative(c.creative);const works=cfg.presentation?publicWorks(c).filter(w=>w.featured):[];const {index,setIndex,step}=useSlides(works.length,works.length>0);const frame=useRef<HTMLDivElement>(null);const [msg,setMsg]=useState('');const w=works[index];async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(frame.current?.requestFullscreen)await frame.current.requestFullscreen();else setMsg('Fullscreen is not supported here.');}catch{setMsg('Fullscreen unavailable in this browser.');}}return <Shell title="Portfolio presentation." kicker="Selected work / meeting mode">{w?<div ref={frame} className="bg-ink rounded-2xl border border-white/15 p-5 overflow-auto" ><div className="flex flex-wrap justify-between gap-3 mb-4"><p className="text-xs text-acid">{index+1} / {works.length}</p><button className={button} type="button" onClick={fullscreen}>Toggle fullscreen</button></div><div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-center">{publicUrl(w.image)&&<img alt={w.title} className="max-h-[65vh] w-full rounded-xl object-contain bg-black" {...coverImageProps(w.image,'65vw')}/>}<div><h2 className="text-3xl font-semibold md:text-5xl">{w.title}</h2><p className="mt-4 text-white/70 whitespace-pre-line">{w.description}</p><p className="mt-4 text-acid text-sm">{w.year} · {w.renderer}</p><a className="mt-5 inline-block text-acid" href={projectHref(w)}>Open case study ↗</a></div></div><SlideNav count={works.length} index={index} step={step} setIndex={setIndex}/><p role="status" className="mt-3 text-sm text-white/60">{msg||'Use arrow keys or controls to navigate. Exit fullscreen with Esc.'}</p></div>:<p>No featured projects available for presentation.</p>}</Shell>;}
