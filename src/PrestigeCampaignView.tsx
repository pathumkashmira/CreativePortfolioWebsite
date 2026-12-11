import type {CSSProperties} from "react";
import {projectHref,type Work} from "./content";
import {publicUrl} from "./creativeConfig";
import {InlineVideo} from "./InlineVideo";
import {MediaGallery,galleryItems} from "./MediaGallery";
import {PRESTIGE_MARK,PRESTIGE_POSTER,prestigeIndependentMedia} from "./prestigePresentation";
export const prestigeTheme={"--color-acid":"#e4c38b"} as CSSProperties;
const eyebrow="font-mono text-[11px] uppercase tracking-[0.2em] text-[#d6b984]";
const cta="inline-flex min-h-11 items-center justify-center gap-3 rounded-full border border-[#c7a36b]/50 px-5 py-3 text-sm font-medium text-[#f3d7a7] transition-colors hover:bg-[#e4c38b] hover:text-black focus-visible:outline-2 focus-visible:outline-[#e4c38b]";
const surface={background:"radial-gradient(ellipse at 85% 0%, #392711 0%, #100d09 55%)"};
function Wordmark({compact=false}:{compact?:boolean}){
  return <div className="flex min-w-0 items-center gap-4" aria-label="PRESTIGE Eau de Parfum">
    <img src={PRESTIGE_MARK} alt="" className={compact?"h-12 w-11 shrink-0":"h-16 w-14 shrink-0 sm:h-20 sm:w-[72px]"}/>
    <div className="min-w-0"><p className="break-words font-sans text-[clamp(1.1rem,4vw,2.6rem)] font-medium leading-tight tracking-[0.15em] text-[#f8e9cf] [text-shadow:none]">PRESTIGE</p><p className="mt-2 font-mono text-[9px] uppercase tracking-[0.23em] text-[#d8bd92] sm:text-xs">Eau de Parfum</p></div>
  </div>;
}
function CampaignPlayer({work}:{work:Work}){
  return <div className="min-w-0 overflow-hidden bg-black">
    {publicUrl(work.video)?<InlineVideo src={work.video!} poster={PRESTIGE_POSTER} title="PRESTIGE — fragrance campaign film" campaign loop/>:<img src={PRESTIGE_POSTER} alt="PRESTIGE campaign identity" className="block w-full"/>}
  </div>;
}
function FilmMeta(){return <div className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-wider text-[#d8bd92]"><span>Product film</span><span>20 sec</span><span>16:9</span></div>;}
export function PrestigeSpotlight({work}:{work:Work}){
  return <section id="prestige-campaign" aria-label="Featured PRESTIGE campaign" className="mx-auto max-w-[1500px] scroll-mt-24 px-5 py-12 md:px-10 md:py-20" style={prestigeTheme}>
    <div className="overflow-hidden rounded-3xl border border-[#c7a36b]/30 bg-[#100d09] text-[#fff5e5]" style={surface}>
      <header className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8"><Wordmark compact/><p className={eyebrow}>Featured campaign / 01</p></header>
      <CampaignPlayer work={work}/>
      <div className="grid min-w-0 items-end gap-6 p-6 sm:p-10 lg:grid-cols-[1.35fr_0.65fr]">
        <div><p className={eyebrow}>Fragrance in motion</p><h2 className="mt-3 break-words font-serif text-[clamp(2.25rem,5vw,4.5rem)] font-normal leading-[1.05] tracking-tight text-[#f8e9cf] [text-shadow:none]">The art of presence.</h2><p className="mt-4 max-w-xl text-base leading-relaxed text-[#d9cbbb]">Light, glass and amber in motion. A cinematic fragrance campaign built around the product itself.</p></div>
        <div className="flex flex-col items-start gap-4 lg:items-end"><FilmMeta/><a className={cta} href={projectHref(work)}>Explore the campaign <span aria-hidden="true">↗</span></a></div>
      </div>
    </div>
  </section>;
}
export function PrestigeFilm({work}:{work:Work}){
  return <section className="overflow-hidden rounded-3xl border border-[#c7a36b]/25 bg-[#100d09] text-[#fff5e5]" style={surface}>
    <header className="grid items-end gap-5 px-5 py-7 sm:p-10 md:grid-cols-[minmax(0,1fr)_auto]"><div><p className={eyebrow}>01 / Campaign film</p><div className="mt-5"><Wordmark/></div><h2 className="mt-6 break-words font-serif text-[clamp(2rem,5vw,4rem)] font-normal leading-tight text-[#f8e9cf] [text-shadow:none]">The art of presence.</h2></div><FilmMeta/></header>
    <CampaignPlayer work={work}/>
    <div className="grid items-start gap-6 px-5 py-7 sm:p-10 md:grid-cols-[1fr_1fr]"><div><p className={eyebrow}>02 / Visual language</p><h3 className="mt-3 font-serif text-3xl font-normal text-[#f8e9cf] [text-shadow:none]">Light, fluidity &amp; form.</h3><p className="mt-3 text-base leading-relaxed text-[#d9cbbb]">A dark, restrained composition lets the glass, reflections and warm amber motion carry the story.</p></div><div><p className={eyebrow}>Campaign palette</p><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Obsidian","#100d09"],["Amber","#ab6328"],["Champagne","#e4c38b"],["Ivory","#f8e9cf"]].map(([name,hex])=><div key={hex} className="min-w-0"><div className="h-12 rounded-md border border-white/15 sm:h-16" style={{background:hex}}/><p className="mt-2 text-xs text-[#f8e9cf]">{name}</p><p className="mt-1 font-mono text-[10px] text-[#d8bd92]">{hex}</p></div>)}</div></div></div>
  </section>;
}
export function PrestigeStills({work}:{work:Work}){
  const media=galleryItems(prestigeIndependentMedia(work.gallery),"Campaign artwork");
  return <section className="mt-12 md:mt-20" style={prestigeTheme}>
    <div className="grid min-w-0 items-center gap-8 overflow-hidden rounded-3xl border border-[#c7a36b]/25 bg-[#100d09] p-6 sm:p-10 md:grid-cols-[1fr_1fr]" style={surface}>
      <div><p className={eyebrow}>03 / Brand identity</p><h2 className="mt-3 font-serif text-[clamp(2rem,4vw,3rem)] font-normal leading-tight text-[#f8e9cf] [text-shadow:none]">A distinctive signature.</h2><p className="mt-4 max-w-lg text-base leading-relaxed text-[#d9cbbb]">A clean monogram, spaced lettering and champagne accents capture the visual character of PRESTIGE.</p></div>
      <div className="grid min-h-52 min-w-0 place-items-center rounded-xl border border-[#c7a36b]/25 bg-[#17110a] p-5 sm:min-h-64"><Wordmark/></div>
    </div>
    {media.length>0&&<div className="mt-12"><h2 className="mb-5 font-serif text-3xl text-[#f8e9cf]">Campaign artwork</h2><MediaGallery items={media}/></div>}
  </section>;
}
