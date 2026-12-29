import {useState} from "react";
import {publicUrl} from "./creativeConfig";
import {coverImageProps} from "./coverImages";
import {mediaKind} from "./mediaPolicy";
import {showreelSource} from "./videoSource";
import {InlineVideo} from "./InlineVideo";
export type MediaItem={src:string;title:string;kind?:"image"|"video";poster?:string;description?:string};
export function galleryItems(urls:string[]|undefined,title:string):MediaItem[]{
  return [...new Set((urls??[]).map(publicUrl).filter(Boolean))].map((src,i)=>({src,kind:mediaKind(src)==="video"||showreelSource(src)?.embed?"video":"image",title:`${title} ${i+1}`}));
}
export function MediaGallery({items}:{items:MediaItem[]}){
  const [expanded,setExpanded]=useState("");
  return <div className="columns-1 gap-4 sm:columns-2 xl:columns-3">
    {items.filter(m=>publicUrl(m.src)).map((m,i)=>{
      const video=m.kind==="video"||mediaKind(m.src)==="video"||!!showreelSource(m.src)?.embed,key=m.src+"-"+i,open=expanded===key;
      const toggle=()=>setExpanded(open?"":key);
      return <figure key={key} className="group mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-white/10 bg-panel/70">
        {video?<InlineVideo src={m.src} poster={m.poster} title={m.title}/>:<button type="button" onClick={toggle} aria-expanded={open} aria-label={`Details for ${m.title}`} className="relative block w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-acid"><img {...coverImageProps(m.src)} alt={m.title} loading="lazy" className="block h-auto max-h-[75vh] w-full object-contain"/><span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-4 pt-10 text-sm text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">{m.title}</span></button>}
        <figcaption className="px-3 py-2.5"><button type="button" aria-expanded={open} onClick={toggle} className="flex w-full items-center justify-between gap-3 text-left text-xs font-medium text-white/75 hover:text-acid focus-visible:outline-2 focus-visible:outline-acid"><span className="break-words">{video?"Motion":"Image"} · {m.title}</span><span className="shrink-0 text-acid" aria-hidden="true">{open?"−":"+"}</span></button>{open&&<div className="mt-3 border-t border-white/10 pt-3 text-xs text-white/65">{m.description&&<p className="mb-2 whitespace-pre-line break-words">{m.description}</p>}<a href={publicUrl(m.src)} target="_blank" rel="noopener noreferrer" className="text-acid underline">Open original media ↗</a></div>}</figcaption>
      </figure>;
    })}
  </div>;
}

