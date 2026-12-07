import {useState} from "react";
import type {MaterialChoice} from "./LabModes";
import {configurationSummary, finishes, originalFinish, palette, patchFinish, type Configuration, type Finish} from "./productConfiguration";
const button = "min-h-11 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium hover:border-acid hover:text-acid disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-acid";
const defaultColors = ["#20242b","#e1e3e6","#bba36d","#305a46","#3154a3","#8d303d"];
export default function ProductConfigurator({name,materials,colors,configuration,onChange}:{name:string;materials:MaterialChoice[];colors?:string;configuration:Configuration;onChange:(next:Configuration)=>void}) {
  const [selected,setSelected]=useState("");
  const [notice,setNotice]=useState("");
  const target=materials.some(m=>m.id===selected)?selected:materials[0]?.id;
  if(!target)return null;
  const finish=configuration[target]??originalFinish;
  const swatches=palette(colors); const choices=swatches.length?swatches:defaultColors;
  const change=(patch:Partial<Finish>)=>{onChange(patchFinish(configuration,target,patch));setNotice("");};
  const summary=()=>configurationSummary(name,materials,configuration);
  const download=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(summary(),null,2)],{type:"application/json"})); const a=document.createElement("a");a.href=url;a.download="product-configuration.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  const copy=async()=>{try{const data=summary();await navigator.clipboard.writeText([`Product: ${data.product}`,...data.materials.map(m=>`${m.material}: colour ${m.color??"original"}, metalness ${m.metalness??"original"}, roughness ${m.roughness??"original"}`)].join("\n"));setNotice("Configuration copied. Paste it into your project inquiry.");}catch{setNotice("Clipboard unavailable. Download the configuration instead.");}};
  return <section className="grid gap-4 rounded-2xl border border-acid/25 bg-ink/80 p-4 sm:p-6" aria-label="Product configurator">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-mono text-[10px] uppercase tracking-widest text-acid">Product experience / configurator</p><h4 className="mt-1 text-xl font-semibold">Customize {name}</h4></div><button type="button" className={button} onClick={()=>{onChange({});setNotice("");}}>Restore all materials</button></div>
    <p className="text-xs text-white/65">Customize each supported material independently. Preview changes are local to this viewer; original textures and geometry are retained.</p>
    <label className="grid gap-2 text-sm">Material<select className="min-h-11 rounded-lg border border-white/15 bg-ink px-3 text-sm" value={target} onChange={e=>setSelected(e.target.value)}>{materials.map(m=><option key={m.id} value={m.id}>{m.name}{configuration[m.id]?" · Customized":""}</option>)}</select></label>
    <div className="grid gap-2"><p className="text-xs text-white/70">Colour</p><div className="flex flex-wrap gap-2">{choices.map(c=><button key={c} type="button" title={c} aria-label={`Colour ${c}`} aria-pressed={finish.color===c} className={`h-11 w-11 rounded-full border ${finish.color===c?"ring-2 ring-acid ring-offset-2 ring-offset-ink":"border-white/25"}`} style={{background:c}} onClick={()=>change({color:c})}/>)}<input className="h-11 w-12 rounded-lg bg-ink" type="color" aria-label="Custom colour" value={finish.color??"#ffffff"} onChange={e=>change({color:e.target.value})}/><button type="button" className={button} onClick={()=>change({color:null})}>Original colour</button></div></div>
    <div className="grid gap-2"><p className="text-xs text-white/70">Finish</p><div className="flex flex-wrap gap-2">{finishes.map(f=><button key={f.name} type="button" className={button} aria-pressed={finish.metalness===f.value.metalness&&finish.roughness===f.value.roughness} onClick={()=>change(f.value)}>{f.name}</button>)}<button type="button" className={button} onClick={()=>change({metalness:null,roughness:null})}>Original finish</button></div></div>
    {([['metalness','Metalness',0],['roughness','Roughness',.5]] as const).map(([key,label,initial])=><label key={key} className="grid gap-2 text-xs text-white/70"><span>{label} · {finish[key]?.toFixed(2)??"Original"}</span><input type="range" min={0} max={1} step={.05} className="w-full accent-[var(--color-acid)]" value={finish[key]??initial} onChange={e=>change({[key]:Number(e.target.value)})}/></label>)}
    <button type="button" className={button} onClick={()=>change(originalFinish)}>Restore selected material</button>
    <div className="border-t border-white/10 pt-3"><p className="text-sm text-white/75">{summary().materials.length} / {materials.length} materials customized</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" className={button} onClick={copy}>Copy configuration</button><button type="button" className={button} onClick={download}>Download configuration JSON</button></div><p className="mt-2 text-xs text-white/55" role="status">{notice}</p></div>
  </section>;
}
