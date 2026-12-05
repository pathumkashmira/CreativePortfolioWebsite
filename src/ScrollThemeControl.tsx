import { useEffect, useState } from 'react';
import { useContent } from './content';
import { useReducedMotion } from './Motion';
import { themePresets, type ThemeChoice } from './creativeConfig';
import { scrollPalette, type SitePalette } from './scrollTheme';
const KEY='pk_scroll_colours_v1';
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key: string,value: string) => { try { localStorage.setItem(key,value); } catch { /* private browsing */ } };
export default function ScrollThemeControl({enabled}:{enabled:boolean}) {
  const {theme}=useContent();
  const reduced=useReducedMotion();
  const [choice,setChoice]=useState<ThemeChoice>(()=>{const v=read('pk_visual_theme')||'original';return Object.prototype.hasOwnProperty.call(themePresets,v)?v as ThemeChoice:'original';});
  const [dynamic,setDynamic]=useState(()=>read(KEY)!=='off');
  useEffect(()=>{
    if(!enabled)return;
    const root=document.documentElement;
    const base:SitePalette=themePresets[choice]??{accent:theme.accent,ink:'#08080c',panel:'#101016'};
    const animated=dynamic&&!reduced;
    let frame=0,previous=-1,disposed=false,lastTime=0;
    const apply=(p:SitePalette)=>{
      root.style.setProperty('--color-acid',p.accent);
      root.style.setProperty('--color-ink',p.ink);
      root.style.setProperty('--color-panel',p.panel);
    };
    const update=(now=performance.now())=>{
      frame=0;if(disposed)return;
      const max=root.scrollHeight-window.innerHeight;
      const target=animated&&max>0?Math.min(1,Math.max(0,window.scrollY/max)):0;
      const dt=lastTime?Math.min(.05,Math.max(.001,(now-lastTime)/1000)):.016;lastTime=now;
      const p=previous<0||!animated||Math.abs(target-previous)<.0005?target:previous+(target-previous)*(1-Math.exp(-dt*12));
      if(p!==previous){previous=p;apply(animated?scrollPalette(base,p):base);}
      if(animated&&p!==target)frame=requestAnimationFrame(update);
    };
    const schedule=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(update);};
    root.dataset.chromaticTheme='active';
    update();
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(schedule):null;
    ro?.observe(document.body);
    return ()=>{disposed=true;cancelAnimationFrame(frame);ro?.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);delete root.dataset.chromaticTheme;for(const k of ['--color-acid','--color-ink','--color-panel'])root.style.removeProperty(k);};
  },[enabled,choice,dynamic,reduced,theme.accent]);
  if(!enabled)return null;
  return <div className="grid gap-2">
    <label className="flex items-center gap-2 text-xs text-white/70">Visual theme<select className="rounded-lg border border-white/20 bg-ink px-2 py-2 text-white" value={choice} onChange={e=>{const v=e.target.value as ThemeChoice;setChoice(v);save('pk_visual_theme',v);}}>{Object.keys(themePresets).map(k=><option key={k} value={k}>{k[0].toUpperCase()+k.slice(1)}</option>)}</select></label>
    <label className="flex items-center gap-2 text-xs text-white/80"><input type="checkbox" className="accent-[var(--color-acid)]" checked={dynamic} onChange={e=>{setDynamic(e.target.checked);save(KEY,e.target.checked?'on':'off');}}/> Scroll colours (cool palette)</label>
    {dynamic&&reduced&&<span className="text-[10px] text-white/60">Fixed palette while reduced motion is active.</span>}
  </div>;
}
