import {useRef,useState} from "react";
import {api,type Work} from "./content";
import {makePrestigeWork,prestigeFiles,type PrestigeAssets} from "./prestigeCampaign";
import {publicUrl} from "./creativeConfig";
type Props={token:string;category:string;exists:boolean;onImport:(work:Work)=>void;notify:(m:string,k?:"ok"|"err")=>void};
const MiB=1024*1024;
function nameOf(name:string){return name.split(/[\\/]/).pop()!.toLowerCase().trim();}
function fileLimit(name:string){return (name.endsWith(".mp4")?50:8)*MiB;}
function allowedName(name:string){return prestigeFiles.some(f=>f===name);}

/** Read the supplied campaign archive without adding a new dependency.
 * Only known campaign files are accepted; no paths are extracted to disk.
 * Reject encrypted, streaming-descriptor, ZIP64 and oversized entries.
 */
async function unpackCampaign(zip:File):Promise<File[]>{
  if(zip.size>100*MiB)throw Error("Campaign ZIP exceeds 100 MiB.");
  const bytes=await zip.arrayBuffer(),view=new DataView(bytes),decoder=new TextDecoder();
  const files:File[]=[];let offset=0,total=0,entries=0;
  while(offset+4<=view.byteLength){
    const signature=view.getUint32(offset,true);
    if(signature===0x02014b50||signature===0x06054b50)break;
    if(signature!==0x04034b50||offset+30>view.byteLength||++entries>128)throw Error("Unsupported ZIP structure. Extract the archive and select the media files instead.");
    const flags=view.getUint16(offset+6,true),method=view.getUint16(offset+8,true);
    const compressed=view.getUint32(offset+18,true),size=view.getUint32(offset+22,true);
    const nameLength=view.getUint16(offset+26,true),extraLength=view.getUint16(offset+28,true);
    const start=offset+30+nameLength+extraLength,end=start+compressed;
    if((flags&9)||start>view.byteLength||end>view.byteLength||size===0xffffffff||compressed===0xffffffff)throw Error("Unsupported ZIP entry. Extract the archive and select the files.");
    const name=nameOf(decoder.decode(new Uint8Array(bytes,offset+30,nameLength)));
    offset=end;
    if(!allowedName(name))continue;
    if(!size||size>fileLimit(name)||total+size>100*MiB)throw Error("Invalid media size: "+name);
    total+=size;
    if(files.some(f=>f.name===name))throw Error("Duplicate ZIP entry: "+name);
    const packed=bytes.slice(start,end);let data:Blob;
    if(method===0){if(compressed!==size)throw Error("Invalid ZIP entry size.");data=new Blob([packed]);}
    else if(method===8){
      if(typeof DecompressionStream==="undefined")throw Error("This browser cannot extract ZIPs. Extract it first and select the files.");
      const reader=new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
      const parts:BlobPart[]=[];let read=0;
      try{while(true){const item=await reader.read();if(item.done)break;read+=item.value.byteLength;if(read>size)throw Error("ZIP entry exceeds declared size.");parts.push(new Uint8Array(item.value));}}
      finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
      if(read!==size)throw Error("Incomplete ZIP entry: "+name);
      data=new Blob(parts);
    }else throw Error("Unsupported ZIP compression. Extract the files first.");
    files.push(new File([data],name,{type:name.endsWith(".mp4")?"video/mp4":"image/webp"}));
  }
  if(!files.length)throw Error("No PRESTIGE campaign media found in the ZIP.");
  return files;
}
export default function PrestigeImport({token,category,exists,onImport,notify}:Props){
  const input=useRef<HTMLInputElement>(null),running=useRef(false);
  const [selected,setSelected]=useState<File[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[uploaded,setUploaded]=useState<string[]>([]),[added,setAdded]=useState(false);
  const cache=useRef<Partial<PrestigeAssets>>({});
  const byName=new Map(selected.map(f=>[nameOf(f.name),f]));
  const missing=prestigeFiles.filter(name=>!byName.has(name));
  async function selectFiles(list:File[]){
    if(running.current||!list.length)return;
    running.current=true;setBusy(true);
    try{
      const incoming:File[]=[];const ignored:string[]=[];
      for(const f of list){
        if(/\.zip$/i.test(f.name)){setStatus("Reading "+f.name+"…");incoming.push(...await unpackCampaign(f));}
        else if(allowedName(nameOf(f.name)))incoming.push(f);else ignored.push(f.name);
      }
      for(const f of incoming){const n=nameOf(f.name);if(!f.size||f.size>fileLimit(n))throw Error("Invalid media size: "+f.name);}
      const merged=new Map(byName);
      for(const f of incoming){const n=nameOf(f.name);merged.set(n,f);delete cache.current[n as keyof PrestigeAssets];}
      setSelected([...merged.values()]);setUploaded(Object.keys(cache.current));
      setStatus(merged.size+"/"+prestigeFiles.length+" files ready."+ (ignored.length?" Ignored: "+ignored.join(", "):"")+(merged.size===prestigeFiles.length?" Click Import campaign to draft.":" Add the remaining files."));
    }catch(e){setStatus((e as Error).message);notify((e as Error).message,"err");}
    finally{running.current=false;setBusy(false);}
  }
  async function upload(){
    if(running.current||exists||missing.length||!category)return;
    running.current=true;setBusy(true);
    try{
      const result:Partial<PrestigeAssets>={...cache.current};
      for(const [i,name] of prestigeFiles.entries()){
        const f=byName.get(name)!;
        if(result[name])continue;
        setStatus("Uploading "+(i+1)+"/"+prestigeFiles.length+": "+name);
        const form=new FormData();form.append("file",f,name);
        const response=await api<{url:string}>("/admin/upload",{form,token});
        if(!publicUrl(response.url))throw Error("Storage did not return a valid URL for "+name);
        result[name]=response.url;cache.current[name]=response.url;setUploaded(Object.keys(cache.current));
      }
      onImport(makePrestigeWork(result as PrestigeAssets,category));setAdded(true);setStatus("All 8 files uploaded. PRESTIGE has been added to your draft. Click Publish changes at the top of the dashboard.");notify("PRESTIGE campaign ready to publish.");
    }catch(e){setStatus((e as Error).message+" — click Import campaign to retry remaining uploads.");notify((e as Error).message,"err");}
    finally{running.current=false;setBusy(false);}
  }
  return <section className="rounded-2xl border border-[#c7a36b]/35 bg-[#1c150d] p-5 text-white">
    <p className="font-mono text-[10px] uppercase tracking-widest text-[#e4c38b]">Campaign import</p><h3 className="mt-2 text-xl font-semibold">PRESTIGE / Eau de Parfum</h3>
    <p className="mt-2 text-sm text-white/70">Select the supplied PRESTIGE-Campaign-Assets.zip directly, or add the eight extracted files in any number of selections. Import creates a draft; Publish changes makes it public.</p>
    {exists||added?<div className="mt-4 rounded-xl border border-[#e4c38b]/30 p-4"><p className="font-semibold text-[#e4c38b]">Campaign exists in Works</p><p className="mt-2 text-sm text-white/70">If you just imported it, click Publish changes at the top of this dashboard. Ensure Visible on website, Featured and full case study are enabled.</p><a className="mt-3 inline-block text-sm text-[#e4c38b] underline" href="/#work" target="_blank" rel="noopener noreferrer">Check public featured work ↗</a></div>:<>
    <input ref={input} type="file" multiple accept=".zip,.mp4,.webp,application/zip,application/x-zip-compressed,video/mp4,image/webp" className="hidden" onChange={e=>{const list=Array.from(e.target.files??[]);e.target.value="";void selectFiles(list);}}/>
    <div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled={busy} className="rounded-lg border border-white/20 px-4 py-2.5 text-sm" onClick={()=>input.current?.click()}>{selected.length?"Add / replace files":"Select ZIP or campaign files"}</button><button type="button" disabled={busy||!!missing.length||!category} className="rounded-lg bg-[#e4c38b] px-4 py-2.5 text-sm font-semibold text-black disabled:opacity-40" onClick={()=>void upload()}>{busy?"Processing…":"Import campaign to draft"}</button>{selected.length>0&&<button type="button" disabled={busy} className="rounded-lg border border-white/20 px-4 py-2.5 text-sm" onClick={()=>{cache.current={};setSelected([]);setUploaded([]);setStatus("");}}>Clear selection</button>}</div>
    <p className="mt-4 text-sm font-medium text-[#e4c38b]">{prestigeFiles.length-missing.length}/8 selected · {uploaded.length}/8 uploaded</p>
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#e4c38b] transition-all" style={{width:((prestigeFiles.length-missing.length)/prestigeFiles.length*100)+"%"}}/></div>
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">{prestigeFiles.map(name=><li key={name} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs"><span className="min-w-0 break-all">{name}</span><span className={uploaded.includes(name)?"shrink-0 text-green-300":byName.has(name)?"shrink-0 text-[#e4c38b]":"shrink-0 text-white/50"}>{uploaded.includes(name)?"Uploaded":byName.has(name)?"Ready":"Missing"}</span></li>)}</ul>
    {!category&&<p className="mt-2 text-sm text-red-300">The 3D & CGI category is missing. Restore it before importing.</p>}
    </>}
    {status&&<p role="status" aria-live="polite" className="mt-4 break-words rounded-lg border border-white/10 p-3 text-sm text-[#e4c38b]">{status}</p>}
  </section>;
}
