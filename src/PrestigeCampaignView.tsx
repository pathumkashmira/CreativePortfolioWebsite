import type {CSSProperties} from "react";
import {projectHref,type Work} from "./content";
import {publicUrl} from "./creativeConfig";
import {InlineVideo} from "./InlineVideo";
import {MediaGallery,galleryItems} from "./MediaGallery";
import {PRESTIGE_POSTER,prestigeIndependentMedia,isRejectedPrestigeFrame} from "./prestigePresentation";

export const prestigeTheme={"--color-acid":"#e4c38b"} as CSSProperties;
const eyebrow="font-mono text-[11px] uppercase tracking-[0.18em] text-[#bb9d72]";
const headline="break-words font-serif font-normal leading-[1.04] tracking-tight text-[#f8e9cf] [text-shadow:none]";
const action="inline-flex min-h-11 items-center gap-4 border-b border-[#c7a36b]/60 py-2 text-sm font-medium text-[#f3d7a7] hover:border-[#f8e9cf] hover:text-[#f8e9cf] focus-visible:outline-2 focus-visible:outline-[#e4c38b]";

function Brand({work}:{work:Work}){
 const logo=publicUrl(work.campaignLogo);
 return <div className="min-w-0">
   {logo&&!isRejectedPrestigeFrame(logo)?<img src={logo} alt="PRESTIGE Eau de Parfum" className="mb-4 h-16 w-auto max-w-full object-contain object-left sm:h-20"/>:null}
   <p className="break-words text-[clamp(1.15rem,3vw,2rem)] font-medium tracking-[0.18em] text-[#f8e9cf] [text-shadow:none]">PRESTIGE</p>
   <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.25em] text-[#bb9d72]">Eau de Parfum</p>
 </div>;
}
function CampaignPlayer({work}:{work:Work}){
 return <div className="min-w-0 overflow-hidden bg-black">
   {publicUrl(work.video)?<InlineVideo src={work.video!} poster={PRESTIGE_POSTER} title="PRESTIGE fragrance campaign film" campaign loop/>:<img src={PRESTIGE_POSTER} alt="PRESTIGE fragrance film title" className="block w-full"/>}
 </div>;
}
function FilmMeta(){return <div className="flex flex-wrap gap-x-4 gap-y-2 font-mono text-[10px] uppercase tracking-wider text-[#bb9d72]"><span>Fragrance</span><span>20-second film</span><span>16:9</span></div>;}

export function PrestigeSpotlight({work}:{work:Work}){
 return <section id="prestige-campaign" aria-label="Featured PRESTIGE campaign" style={prestigeTheme} className="mx-auto max-w-[1500px] scroll-mt-24 px-5 py-12 md:px-10 md:py-20">
   <div className="border-y border-[#c7a36b]/30 bg-[#100d09] px-4 py-6 sm:px-8 sm:py-10 lg:px-12">
     <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><p className={eyebrow}>Selected campaign / Product motion</p><FilmMeta/></div>
     <div className="grid min-w-0 items-center gap-7 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-12">
       <div className="min-w-0"><Brand work={work}/><h2 className={headline+" mt-6 text-[clamp(2.3rem,5vw,5rem)]"}>Luxury, expressed in motion.</h2><p className="mt-4 max-w-md text-base leading-relaxed text-[#d5c5af]">An atmospheric fragrance film shaped by sculptural glass, flowing amber and light.</p><a href={projectHref(work)} className={action+" mt-6"}>View case study <span aria-hidden="true">↗</span></a></div>
       <div className="min-w-0 border border-[#c7a36b]/20"><CampaignPlayer work={work}/></div>
     </div>
   </div>
 </section>;
}
export function PrestigeFilm({work}:{work:Work}){
 return <section className="min-w-0 overflow-hidden bg-[#100d09] text-[#f8e9cf]">
   <header className="grid min-w-0 items-end gap-6 border-b border-[#c7a36b]/25 px-5 py-8 sm:px-10 sm:py-12 lg:grid-cols-[1.2fr_0.8fr]">
     <div><p className={eyebrow}>Selected work / Fragrance campaign</p><div className="mt-6"><Brand work={work}/></div><h1 className={headline+" mt-6 text-[clamp(2.5rem,6vw,6rem)]"}>Luxury, expressed in motion.</h1></div>
     <div className="min-w-0"><p className="max-w-lg text-base leading-relaxed text-[#d5c5af]">{work.description||"An atmospheric study of light, glass and amber."}</p><div className="mt-5"><FilmMeta/></div></div>
   </header>
   <CampaignPlayer work={work}/>
   <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c7a36b]/25 px-5 py-4 sm:px-10"><p className={eyebrow}>01 / The film</p><p className="text-xs text-[#d5c5af]">PRESTIGE · Product advertising</p></div>
 </section>;
}
export function PrestigeStills({work}:{work:Work}){
 const media=galleryItems(prestigeIndependentMedia(work.gallery),"Campaign artwork");
 const stories=[["02 / The brief","The objective",work.caseBrief],["03 / The approach","Light, fluidity and form",work.caseDirection],["04 / The sequence","From shadow to signature",work.caseProcess],["05 / The result","A focused product reveal",work.caseOutcome]].filter(([, ,body])=>body?.trim());
 return <section className="mt-10 min-w-0 border-y border-[#c7a36b]/25 bg-[#100d09] px-5 py-8 sm:px-10 sm:py-12 md:mt-16" style={prestigeTheme}>
   {stories.map(([number,title,body])=><div key={number} className="grid gap-4 border-b border-[#c7a36b]/20 py-8 first:pt-0 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-10"><div><p className={eyebrow}>{number}</p><h2 className={headline+" mt-3 text-3xl sm:text-4xl"}>{title}</h2></div><p className="self-center whitespace-pre-line break-words text-base leading-relaxed text-[#d5c5af] sm:text-lg">{body}</p></div>)}
   <div className="grid items-start gap-7 pt-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-10"><div><p className={eyebrow}>06 / Visual direction</p><h2 className={headline+" mt-3 text-3xl sm:text-4xl"}>A palette of warmth.</h2><p className="mt-4 text-sm leading-relaxed text-[#d5c5af]">The campaign's colour treatment draws from dark glass, amber reflections and champagne highlights.</p></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Obsidian","#100d09"],["Amber","#ab6328"],["Champagne","#e4c38b"],["Ivory","#f8e9cf"]].map(([name,hex])=><div key={hex} className="min-w-0"><div className="h-20 border border-white/15 sm:h-24" style={{background:hex}}/><p className="mt-2 text-xs text-[#f8e9cf]">{name}</p><p className="mt-1 font-mono text-[10px] text-[#bb9d72]">{hex}</p></div>)}</div></div>
   {media.length>0&&<div className="mt-10 border-t border-[#c7a36b]/20 pt-8"><p className={eyebrow}>Campaign artwork</p><div className="mt-5"><MediaGallery items={media}/></div></div>}
 </section>;
}
