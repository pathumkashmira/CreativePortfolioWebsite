import type { MaterialChoice, MaterialSettings } from "./LabModes";
export type Finish = Pick<MaterialSettings, "color" | "metalness" | "roughness">;
export type Configuration = Record<string, Finish>;
export const originalFinish: Finish = { color: null, metalness: null, roughness: null };
export const finishes: {name:string; value: Partial<Finish>}[] = [
  {name:"Matte",value:{metalness:0,roughness:.85}},
  {name:"Glossy",value:{metalness:0,roughness:.15}},
  {name:"Brushed metal",value:{metalness:1,roughness:.4}},
  {name:"Polished metal",value:{metalness:1,roughness:.12}},
];
const hex = /^#[0-9a-f]{6}$/i;
export function palette(value: unknown): string[] {
  const items = typeof value === "string" ? value.slice(0,500).split(/[\s,;]+/).filter(c=>hex.test(c)).map(c=>c.toLowerCase()) : [];
  return [...new Set(items)].slice(0,12);
}
export function patchFinish(config: Configuration, id: string, patch: Partial<Finish>): Configuration {
  const v = {...originalFinish,...config[id],...patch};
  const next = {...config};
  if(Object.values(v).every(x=>x===null)) delete next[id]; else next[id]=v;
  return next;
}
export function configurationSummary(name:string, materials:MaterialChoice[], config:Configuration) {
  return {product:name, materials:materials.filter(m=>Object.prototype.hasOwnProperty.call(config,m.id)).map(m=>({material:m.name,...config[m.id]}))};
}
