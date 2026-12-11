import {useRef,useState} from "react";
import {api,type Work} from "./content";
import {makePrestigeWork,prestigeFiles,type PrestigeAssets} from "./prestigeCampaign";
import {publicUrl} from "./creativeConfig";
type Props={token:string;category:string;exists:boolean;onImport:(work:Work)=>void;notify:(m:string,k?:"ok"|"err")=>void};
export default function PrestigeImport({token,category,exists,onImport,notify}:Props){
 const input=useRef<HTMLInputElement>(null),running=useRef(false);
 const [selected,setSelected]=useState<File[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const cache=useRef<Partial<PrestigeAssets>>({});
 const byName=new Map(selected.map(f=>[f.name.toLowerCase(),f]));
 const missing=prestigeFiles.filter(name=>!byName.has(name));
 async function upload(){
  if(running.current||exists||missing.length||!category)return;
  running.current=true;setBusy(true);
  try{
   const result:Partial<PrestigeAssets>={...cache.current};
   for(const [i,name] of prestigeFiles.entries()){
    const f=byName.get(name)!;
    if(!f.size||f.size>(name.endsWith(".mp4")?50:8)*1024*1024)throw Error("Invalid file size: "+name);
    if(result[name])continue;
    setStatus("Uploading "+(i+1)+"/"+prestigeFiles.length+": "+name);
    const form=new FormData();form.append("file",f);
    const response=await api<{url:string}>("/admin/upload",{form,token});
    if(!publicUrl(response.url))throw Error("Storage did not return a valid URL.");
    result[name]=response.url;cache.current[name]=response.url;
   }
   onImport(makePrestigeWork(result as PrestigeAssets,category));setStatus("Campaign added to your draft. Review and Publish changes.");notify("PRESTIGE campaign ready to publish.");
  }catch(e){setStatus((e as Error).message+" — retry to resume remaining uploads.");notify((e as Error).message,"err");}
  finally{running.current=false;setBusy(false);}
 }
 return <section className="rounded-2xl border border-[#c7a36b]/35 bg-[#1c150d] p-5 text-white"><p className="font-mono text-[10px] uppercase tracking-widest text-[#e4c38b]">Campaign import</p><h3 className="mt-2 text-xl font-semibold">PRESTIGE / Eau de Parfum</h3><p className="mt-2 text-sm text-white/70">Import the prepared MP4 and seven WebP images together. This creates an editable featured project with a dedicated campaign design. Media is uploaded to public storage; the project becomes visible only after you publish the draft.</p>
 {exists?<p className="mt-4 text-sm text-[#e4c38b]">This campaign already exists. Edit it in Works below.</p>:<><input ref={input} type="file" multiple accept=".mp4,.webp,video/mp4,image/webp" className="hidden" onChange={e=>{cache.current={};setSelected(Array.from(e.target.files??[]));setStatus("");}}/><div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled={busy} className="rounded-lg border border-white/20 px-4 py-2.5 text-sm" onClick={()=>input.current?.click()}>Select campaign files</button><button type="button" disabled={busy||!!missing.length||!category} className="rounded-lg bg-[#e4c38b] px-4 py-2.5 text-sm font-semibold text-black disabled:opacity-40" onClick={()=>void upload()}>{busy?"Importing…":"Import campaign to draft"}</button></div><p className="mt-3 text-xs text-white/65">{prestigeFiles.length-missing.length}/{prestigeFiles.length} required files selected. {missing.length>0&&selected.length>0?"Missing: "+missing.join(", "):""}</p>{!category&&<p className="mt-2 text-xs text-red-300">Add a creative portfolio category before importing.</p>}</>}
 {status&&<p role="status" className="mt-3 break-words text-sm text-[#e4c38b]">{status}</p>}</section>;
}
