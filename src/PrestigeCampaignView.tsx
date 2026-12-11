import type {CSSProperties} from "react";
import {projectHref,type Work} from "./content";
import {publicUrl} from "./creativeConfig";
import {InlineVideo} from "./InlineVideo";
import {coverImageProps} from "./coverImages";
import {prestigeFrameTitle} from "./prestigeCampaign";
export const prestigeTheme={"--color-acid":"#e4c38b"} as CSSProperties;
const eyebrow="font-mono text-[10px] uppercase tracking-[0.25em] text-[#e4c38b]";
const cta="inline-flex items-center gap-3 rounded-full border border-[#c7a36b]/50 px-5 py-3 text-sm font-medium text-[#f3d7a7] transition-colors hover:bg-[#e4c38b] hover:text-black focus-visible:outline-2 focus-visible:outline-[#e4c38b]";
function Wordmark(){return <div aria-label="Prestige Eau de Parfum"><p className="text-[clamp(1.2rem,4.2vw,3.4rem)] font-normal leading-tight tracking-[0.2em] text-[#f8e9cf]">PRESTIGE</p><p className="mt-2 font-mono text-[10px] uppercase tracking-[0.3em] text-[#d8bd92]">Eau de Parfum</p></div>;}
export function PrestigeSpotlight({work}:{work:Work}){
  return <article style={prestigeTheme} className="relative mb-8 overflow-hidden rounded-3xl border border-[#c7a36b]/30 bg-[#100d09] text-[#fff5e5]">
    <div className="grid min-w-0 items-center lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="min-w-0 p-6 sm:p-10 lg:p-12"><p className={eyebrow}>Featured campaign / Fragrance film</p><div className="mt-7"><Wordmark/></div><h3 className="mt-6 font-serif text-4xl font-normal leading-[1.08] tracking-tight sm:text-5xl">The art of presence.</h3><p className="mt-4 max-w-md text-sm leading-relaxed text-[#d9cbbb]">Amber light. Sculptural glass. A cinematic expression of luxury.</p><p className="mt-5 font-mono text-[10px] uppercase tracking-wider text-[#b9a688]">20 seconds · Product advertising · 16:9</p><a className={cta+" mt-7"} href={projectHref(work)}>Explore the campaign <span aria-hidden="true">↗</span></a></div>
      <div className="min-w-0 border-t border-[#c7a36b]/20 bg-black lg:border-l lg:border-t-0"><InlineVideo src={work.video!} poster={work.image} title={work.title}/></div>
    </div>
  </article>;
}
export function PrestigeFilm({work}:{work:Work}){
  return <section style={prestigeTheme} className="overflow-hidden rounded-3xl border border-[#c7a36b]/25 bg-[#100d09] text-[#fff5e5]">
    <header className="grid items-end gap-5 p-6 sm:p-10 md:grid-cols-[1fr_auto]" style={{background:"radial-gradient(ellipse at top right,#493016,#100d09 65%)"}}><div><p className={eyebrow}>Campaign film / Fragrance</p><div className="mt-6"><Wordmark/></div><h2 className="mt-5 max-w-2xl font-serif text-3xl font-normal tracking-tight sm:text-5xl">The art of presence.</h2></div><div className="md:text-right"><p className="font-mono text-[10px] uppercase tracking-widest text-[#d8bd92]">20 seconds · 16:9</p><p className="mt-2 text-xs text-[#d9cbbb]">Product film / visual identity</p></div></header>
    {publicUrl(work.video)?<InlineVideo src={work.video!} poster={work.image} title={work.title}/>:work.image?<img src={work.image} alt={work.title} className="w-full"/>:null}
    <div className="grid gap-5 border-t border-[#c7a36b]/20 p-6 sm:p-10 md:grid-cols-2">
      <div><p className={eyebrow}>Visual language</p><p className="mt-3 font-serif text-2xl text-[#f8e9cf]">Light, fluidity and form.</p><p className="mt-3 text-sm leading-relaxed text-[#d9cbbb]">A restrained composition lets the bottle, reflections and amber liquid carry the story.</p></div>
      <div className="flex flex-wrap content-start gap-4 md:justify-end" aria-label="Campaign color palette">{[["Obsidian","#100d09"],["Amber","#ab6328"],["Champagne","#e4c38b"],["Ivory","#f8e9cf"]].map(([name,hex])=><div key={hex} className="min-w-[64px]"><div className="mb-2 h-9 w-full rounded-lg border border-white/20" style={{background:hex}}/><p className="text-xs text-[#e4cfb5]">{name}</p><p className="font-mono text-[10px] text-[#b9a688]">{hex}</p></div>)}</div>
    </div>
  </section>;
}
export function PrestigeStills({work}:{work:Work}){
  const frames=[...(work.image?[work.image]:[]),...(work.gallery??[])].filter((url,i,a)=>!!publicUrl(url)&&a.indexOf(url)===i);
  if(!frames.length)return null;
  return <section className="mt-16 md:mt-24" style={prestigeTheme}><p className={eyebrow}>Campaign imagery / Selected frames</p><h2 className="mb-6 mt-3 font-serif text-3xl font-normal text-[#f8e9cf] sm:text-4xl">Every detail, illuminated.</h2>
    <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2">{frames.map((src,i)=><figure key={src} className={"group overflow-hidden rounded-2xl border border-[#c7a36b]/25 bg-[#100d09] "+(i===0?"md:col-span-2":"")}><img {...coverImageProps(src,"(min-width:768px) 50vw, 100vw")} loading="lazy" className="block h-auto max-h-[75vh] w-full object-contain" alt={i===0?"PRESTIGE hero bottle in golden light":prestigeFrameTitle(src,i-1)}/><figcaption className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><span className="text-sm font-medium text-[#e4cfb5]">{i===0?"Hero composition":prestigeFrameTitle(src,i-1)}</span><a href={src} rel="noopener noreferrer" target="_blank" className="text-xs text-[#e4c38b] hover:underline">View still ↗</a></figcaption></figure>)}</div>
    <p className="mt-4 text-xs leading-relaxed text-white/55">Stills and packaging details are taken from the supplied film. The displayed wordmark is a typographic presentation of the product name.</p></section>;
}
