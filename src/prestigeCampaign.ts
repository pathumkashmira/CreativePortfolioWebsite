import type {Work} from "./content";
import {publicUrl} from "./creativeConfig";
export const PRESTIGE_SLUG="prestige-eau-de-parfum";
export const prestigeFiles=["prestige-film.mp4","prestige-hero.webp","prestige-reveal.webp","prestige-liquid.webp","prestige-cap.webp","prestige-detail.webp","prestige-label.webp","prestige-share.webp"] as const;
export type PrestigeAssets=Record<typeof prestigeFiles[number],string>;
export const isPrestige=(w:Work)=>w.slug===PRESTIGE_SLUG;
export const prestigeReady=(w:Work)=>isPrestige(w)&&w.visible&&w.caseStudyEnabled!==false&&!!publicUrl(w.video)&&!!publicUrl(w.image);
export function makePrestigeWork(a:PrestigeAssets,category:string):Work {
  for(const f of prestigeFiles)if(!publicUrl(a[f]))throw Error("Missing valid asset: "+f);
  if(!category)throw Error("A creative category is required.");
  return {slug:PRESTIGE_SLUG,visible:true,featured:true,caseStudyEnabled:true,category,
    title:"PRESTIGE — Eau de Parfum",subtitle:"Luxury fragrance / product film",year:"",
    description:"A cinematic fragrance film that explores light, material and motion. A sculptural glass bottle emerges from darkness, surrounded by flowing amber liquid and luminous particles, before resolving into a golden hero reveal.",
    caseBrief:"Present PRESTIGE Eau de Parfum through a concise, visually led luxury product film.",
    caseDirection:"An obsidian-black setting, warm amber tones and champagne-gold highlights frame the bottle. Macro details emphasize the black cap, metallic collar, glass edges and PRESTIGE label.",
    caseProcess:"The film moves through an atmospheric introduction, an expressive liquid-motion sequence, intimate packaging details and a final illuminated product composition. All gallery stills come from the supplied film.",
    caseDeliverables:"20-second landscape product film and selected campaign stills",
    caseOutcome:"The closing composition centers the bottle and its visual identity against a luminous gold halo.",
    image:a["prestige-hero.webp"],video:a["prestige-film.mp4"],shareImage:a["prestige-share.webp"],
    gallery:[a["prestige-reveal.webp"],a["prestige-liquid.webp"],a["prestige-cap.webp"],a["prestige-detail.webp"],a["prestige-label.webp"]],
    polygons:"",renderer:"",tags:"fragrance, product advertising, perfume, luxury, motion design, product visualization",highlight:"Featured campaign"};
}
export function prestigeFrameTitle(src:string,i:number){
  for(const [file,label] of [["prestige-reveal.","Emerging from darkness"],["prestige-liquid.","Amber in motion"],["prestige-cap.","Sculptural cap"],["prestige-detail.","Material and reflection"],["prestige-label.","The brand signature"]])if(src.includes(file))return label;
  return "Campaign still "+(i+1);
}
