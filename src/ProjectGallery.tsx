import {publicProjectPresentation,isPrestigeProject} from "./prestigePresentation";
import {useEffect,useRef,useState} from "react";
import {projectHref,type Work} from "./content";
import {publicUrl} from "./creativeConfig";
import {coverImageProps} from "./coverImages";
import {trackEvent} from "./analytics";
import {InlineVideo} from "./InlineVideo";
import {MediaGallery,galleryItems} from "./MediaGallery";
const ratios=["aspect-[4/3]","aspect-[4/5]","aspect-[16/10]","aspect-square","aspect-[3/2]"];
export function ProjectDetails({work:source,category,includePrimary=false}:{work:Work;category?:string;includePrimary?:boolean}){
  const work=publicProjectPresentation(source);
  const media=galleryItems([...(!isPrestigeProject(work)&&work.image&&(includePrimary||work.video)?[work.image]:[]),...(work.gallery??[]),...(work.caseProcessImages??[])],work.title);
  return <div className="grid min-w-0 gap-4">
    {includePrimary&&work.video&&<InlineVideo src={work.video} poster={work.image} title={work.title} campaign={isPrestigeProject(work)}/>}
    {work.description&&<p className="whitespace-pre-line break-words text-sm leading-relaxed text-white/75">{work.description}</p>}
    {work.caseBrief&&work.caseBrief!==work.description&&<p className="whitespace-pre-line break-words text-sm text-white/65">{work.caseBrief}</p>}
    <dl className="grid gap-3 text-xs sm:grid-cols-2">{[["Category",category],["Year",work.year],["Tools",work.renderer],["Role",work.caseRole],["Geometry",work.polygons],["Location",work.location]].filter(([,val])=>!!val).map(([label,val])=><div key={label}><dt className="text-white/50">{label}</dt><dd className="mt-1 break-words text-white/90">{val}</dd></div>)}</dl>
    {media.length>0&&<MediaGallery items={media}/>}
    <div className="flex flex-wrap gap-3">{work.caseStudyEnabled!==false&&<a href={projectHref(work)} className="rounded-full bg-acid px-4 py-2.5 text-xs font-semibold text-black">Full case study ↗</a>}{publicUrl(work.link)&&<a href={publicUrl(work.link)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-2.5 text-xs text-acid">{work.linkLabel||"Original project"} ↗</a>}</div>
  </div>;
}
export function ProjectGallery({items,categoryName,uniform=false}:{items:Work[];categoryName?:(id:string)=>string;uniform?:boolean}){
  const [selected,setSelected]=useState("");
  return <div className={uniform?"grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3":"columns-1 gap-4 sm:columns-2 xl:columns-3"}>
    {items.map((source,i)=>{
      const w=publicProjectPresentation(source);
      const key=(w.slug||w.title)+"-"+i,open=selected===key;
      const toggle=()=>{setSelected(open?"":key);if(!open)trackEvent("project",w.slug||"");};
      const category=categoryName?.(w.category)||"Project";
      return <article key={key} className={`group relative min-w-0 break-inside-avoid overflow-hidden rounded-2xl border bg-panel/80 transition-colors hover:border-acid/60 ${uniform?"":"mb-4"} ${open?"border-acid/50":"border-white/10"}`}>
        {publicUrl(w.video)?<div className="relative"><InlineVideo src={w.video!} poster={w.image} title={w.title} campaign={isPrestigeProject(w)}/><div className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/80 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-white">Motion</div></div>:<button type="button" aria-expanded={open} aria-label={`Details for ${w.title}`} onClick={toggle} className={`relative block w-full overflow-hidden bg-ink text-left focus-visible:outline-2 focus-visible:outline-acid ${uniform?"aspect-[4/3]":ratios[i%ratios.length]}`}>
          {publicUrl(w.image)?<img {...coverImageProps(w.image)} alt={w.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.035]"/>:<div className="grid h-full place-items-center text-sm text-white/50">Project details</div>}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-4 pt-12 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"><p className="font-mono text-[10px] uppercase tracking-wider text-acid">{category}</p><p className="mt-1 font-semibold">{w.title}</p>{w.description&&<p className="mt-1 line-clamp-3 text-xs text-white/80">{w.description}</p>}</div>
        </button>}
        <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full min-w-0 items-center justify-between gap-3 p-4 text-left hover:text-acid focus-visible:outline-2 focus-visible:outline-acid">
          <span className="min-w-0"><span className="block break-words font-mono text-[10px] uppercase tracking-wider text-acid">{[category,w.year,w.renderer].filter(Boolean).join(" · ")}</span><span className="mt-1 block break-words text-lg font-semibold leading-snug">{w.title}</span><span className="mt-1 block text-xs text-white/55">{open?"Hide details":"View details"}</span></span><span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-acid">{open?"−":"+"}</span>
        </button>
        {open&&<div className="border-t border-white/10 p-4"><ProjectDetails work={w} category={category}/></div>}
      </article>;
    })}
  </div>;
}
export function InlineProjectPanel({work,category,onClose}:{work:Work;category?:string;onClose:()=>void}){
  const ref=useRef<HTMLElement>(null);
  useEffect(()=>{ref.current?.scrollIntoView({block:"start"});ref.current?.focus({preventScroll:true});trackEvent("project",work.slug||"");},[work]);
  return <section ref={ref} tabIndex={-1} className="mx-auto my-8 max-w-[1500px] scroll-mt-24 rounded-2xl border border-acid/40 bg-panel p-5 focus:outline-none md:p-8"><div className="mb-5 flex items-start justify-between gap-3"><h2 className="break-words text-2xl font-semibold">{work.title}</h2><button type="button" className="shrink-0 rounded-full border border-white/20 px-4 py-2 text-sm" onClick={onClose}>Close ×</button></div><ProjectDetails work={work} category={category} includePrimary/></section>;
}
