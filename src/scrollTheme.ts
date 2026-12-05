import { clamp01, palettePosition } from './particleMotion';

export type SitePalette = { accent: string; ink: string; panel: string };
// Cool, high-contrast accents; surfaces stay almost neutral instead of
// following the saturated hue. Amber remains an explicit manual theme only.
const stages: SitePalette[] = [
  { accent:'#70e7f5', ink:'#080a0d', panel:'#101419' },
  { accent:'#93adff', ink:'#090a10', panel:'#131621' },
  { accent:'#c3adff', ink:'#0b0910', panel:'#171421' },
  { accent:'#80e5c8', ink:'#080d0c', panel:'#111a18' },
  { accent:'#c6ff6b', ink:'#080a0b', panel:'#111613' },
];
function channels(hex: string): number[] {
  const v = hex.trim().replace(/^#/, '');
  const full = v.length === 3 ? v.split('').map(c=>c+c).join('') : v;
  return /^[\da-f]{6}$/i.test(full) ? [0,2,4].map(i=>parseInt(full.slice(i,i+2),16)) : [198,255,61];
}
function blend(a: string, b: string, t: number): string {
  const y=channels(b); return '#'+channels(a).map((x,i)=>Math.round(x+(y[i]-x)*clamp01(t)).toString(16).padStart(2,'0')).join('');
}
export function scrollPalette(base: SitePalette, progress: number): SitePalette {
  // Keep a manually selected accent at the top, but do not tint the entire page.
  const palette=[{ accent:base.accent, ink:'#08080c', panel:'#101016' },...stages];
  const {index,next,mix}=palettePosition(progress,palette.length);
  const a=palette[index],b=palette[next];
  return {accent:blend(a.accent,b.accent,mix),ink:blend(a.ink,b.ink,mix),panel:blend(a.panel,b.panel,mix)};
}
