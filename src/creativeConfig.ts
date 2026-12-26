import { isAcademicWork } from "./workClassification.ts";
export type Collection = { title: string; description: string; slugs: string; visible: boolean };
export type PublicAsset = { title: string; description: string; url: string; preview: string; license: string; visible: boolean };
export type CreativeSettings = { exhibition: boolean; collectionsEnabled: boolean; assetsEnabled: boolean; presentation: boolean; themes: boolean; portalEnabled: boolean; sinhala: boolean; sinhalaTitle: string; sinhalaIntro: string; sinhalaAbout: string; collections: Collection[]; assets: PublicAsset[] };
export const creativeDefaults: CreativeSettings = { exhibition: true, collectionsEnabled: true, assetsEnabled: false, presentation: true, themes: true, portalEnabled: false, sinhala: false, sinhalaTitle: "නිර්මාණශීලී අදහස්. ඩිජිටල් අත්දැකීම්.", sinhalaIntro: "ත්‍රිමාණ නිර්මාණ, CGI, නිෂ්පාදන සජීවීකරණ සහ නිර්මාණාත්මක වෙළඳ දැන්වීම්.", sinhalaAbout: "මගේ නිර්මාණ සහ ව්‍යාපෘති පහතින් නරඹන්න. ඔබේ ව්‍යාපෘතිය ගැන සාකච්ඡා කිරීමට සම්බන්ධ වන්න.", collections: [], assets: [] };
const text = (v: unknown, max = 4000) => typeof v === 'string' ? v.slice(0,max).trim() : '';
export function publicUrl(v: unknown): string {
  if (typeof v !== 'string' || !v.trim()) return '';
  const s = v.trim(); if (/[\u0000-\u001f\u007f]/.test(s)) return ''; if (/^\/(?!\/)/.test(s) && !s.includes('\\')) return s;
  try {const u = new URL(s); return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';} catch {return '';}
}
export function normalizeCreative(v: unknown): CreativeSettings {
  const o = v && typeof v === 'object' ? v as Partial<CreativeSettings> : {};
  const out = {...creativeDefaults};
  for (const k of ['exhibition','collectionsEnabled','assetsEnabled','presentation','themes','portalEnabled','sinhala'] as const) if(typeof o[k] === 'boolean') out[k] = o[k]!;
  for (const k of ['sinhalaTitle','sinhalaIntro','sinhalaAbout'] as const) if(typeof o[k] === 'string') out[k] = text(o[k]);
  out.collections = Array.isArray(o.collections) ? o.collections.filter(x=>x && typeof x==='object').slice(0,50).map(x=>({title:text(x.title,120),description:text(x.description),slugs:text(x.slugs),visible:x.visible===true})) : [];
  out.assets = Array.isArray(o.assets) ? o.assets.filter(x=>x && typeof x==='object').slice(0,100).map(x=>({title:text(x.title,120),description:text(x.description),url:publicUrl(x.url),preview:publicUrl(x.preview),license:text(x.license,300),visible:x.visible===true})) : [];
  return out;
}
export function collectionProjects<T extends {slug?:string;visible:boolean;caseStudyEnabled?:boolean;category?:string}>(slugs:string, works:T[]):T[] {
  const bySlug = new Map(works.filter(w=>w.visible && !isAcademicWork(w) && w.caseStudyEnabled!==false && w.slug).map(w=>[w.slug!,w]));
  return [...new Set(slugs.split(/[,\n]+/).map(s=>s.trim()).filter(Boolean))].flatMap(s=>{const w=bySlug.get(s);return w?[w]:[];});
}
export const themePresets = { original: null, glacier: {accent:'#73ddff',ink:'#091219',panel:'#12212b'}, amber:{accent:'#ffd083',ink:'#100d0b',panel:'#211913'}, violet:{accent:'#c7b6ff',ink:'#100d19',panel:'#1e182c'} } as const;
export type ThemeChoice = keyof typeof themePresets;
