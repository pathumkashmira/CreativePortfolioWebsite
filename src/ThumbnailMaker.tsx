import { useEffect, useRef, useState } from "react";
import { api } from "./content";
import { isDirectVideo } from "./Video";

/** Generate a real video frame, never substitute a fabricated project render. */
export async function captureFrame(source: string | File, fraction: number): Promise<Blob> {
  const video = document.createElement("video");
  const local = source instanceof File;
  const url = local ? URL.createObjectURL(source) : source;
  video.muted = true; video.preload = "auto"; video.playsInline = true;
  if (!local) video.crossOrigin = "anonymous";
  const wait = (event: string, start: () => void) => new Promise<void>((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); video.removeEventListener(event, ok); video.removeEventListener("error", fail); };
    const ok = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error("Video could not be decoded or accessed. Try a local MP4/WebM file.")); };
    const timer = setTimeout(fail, 15000);
    video.addEventListener(event, ok, { once: true }); video.addEventListener("error", fail, { once: true });
    start();
  });
  try {
    await wait("loadeddata", () => { video.src = url; video.load(); });
    if (!video.videoWidth || !video.videoHeight || !Number.isFinite(video.duration) || video.duration <= 0) throw new Error("A finite, playable video is required.");
    const t = Math.min(video.duration * fraction, Math.max(0, video.duration - .05));
    if (Math.abs(video.currentTime - t) > .01) await wait("seeked", () => { video.currentTime = t; });
    const canvas = document.createElement("canvas"); const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale)); canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas is unavailable.");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("Could not encode thumbnail.")), "image/jpeg", .9));
  } finally { video.removeAttribute("src"); video.load(); if (local) URL.revokeObjectURL(url); }
}
export default function ThumbnailMaker({video, token, onChange, notify}: {video?:string;token:string;onChange:(url:string)=>void;notify:(m:string,k?:"ok"|"err")=>void}) {
  const input = useRef<HTMLInputElement>(null), latest = useRef(onChange); latest.current = onChange;
  const alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  const [busy,setBusy]=useState(false), [fraction,setFraction]=useState(.2);
  const generate=async(source:string|File)=>{setBusy(true);try {const blob=await captureFrame(source,fraction);if(!alive.current)return;const form=new FormData();form.append("file",blob,"project-thumbnail.jpg");const r=await api<{url:string}>("/admin/upload",{form,token});if(!alive.current)return;latest.current(r.url);notify("Thumbnail generated. Publish to make it live.");}catch(e){notify(e instanceof Error?e.message:"Thumbnail generation failed", "err");}finally{if(alive.current)setBusy(false);}};
  return <div className="mt-3 grid gap-2 rounded-lg border border-white/10 p-3" onClick={e=>e.stopPropagation()}><p className="text-xs text-white/60">Automatic video thumbnail · replaces the current cover after upload. Choose a frame and keep this editor open until finished.</p><div className="flex flex-wrap items-center gap-2"><select aria-label="Frame position" className="rounded border border-white/20 bg-ink p-2 text-xs" value={fraction} onChange={e=>setFraction(Number(e.target.value))} disabled={busy}>{[.1,.2,.5,.8].map(v=><option key={v} value={v}>{v*100}% into video</option>)}</select><button type="button" className="rounded border border-white/20 px-3 py-2 text-xs hover:text-acid disabled:opacity-40" disabled={busy||!video||!isDirectVideo(video)} onClick={()=>video&&void generate(video)}>{busy?"Generating…":"Generate from project video"}</button><button type="button" className="rounded border border-white/20 px-3 py-2 text-xs hover:text-acid disabled:opacity-40" disabled={busy} onClick={()=>input.current?.click()}>Use local video</button><input ref={input} type="file" accept="video/*" className="hidden" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void generate(f);}}/></div><p className="text-[11px] text-white/45">External videos need CORS permission and browser-supported codecs. Embedded YouTube/Vimeo videos cannot be captured here.</p></div>;
}

