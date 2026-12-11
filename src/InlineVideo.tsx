import {useEffect,useRef,useState} from "react";
import {useReducedMotion} from "./Motion";
import {optimizedCover} from "./coverImages";
import {publicUrl} from "./creativeConfig";
import {showreelSource} from "./videoSource";

type Props={src:string;poster?:string;title:string;captions?:string;loop?:boolean;campaign?:boolean};
/** Public videos stay in the page; user controls take precedence over autoplay. */
export function InlineVideo(props:Props){return <Player key={props.src} {...props}/>;}
function Player({src,poster,title,captions,loop=true,campaign=false}:Props){
  const source=showreelSource(src),url=publicUrl(source?.src),embed=!!source?.embed;
  const reduced=useReducedMotion();
  const frame=useRef<HTMLDivElement>(null),video=useRef<HTMLVideoElement>(null);
  const inView=useRef(false),manualPause=useRef(false),systemPause=useRef(false);
  const [visible,setVisible]=useState(false),[loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false),[opened,setOpened]=useState(false),[ratio,setRatio]=useState(16/9);
  useEffect(()=>{
    const el=frame.current;if(!el)return;
    let intersecting=false;
    const sync=()=>{inView.current=intersecting&&!document.hidden;setVisible(inView.current);if(intersecting)setLoaded(true);};
    const io=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([e])=>{intersecting=e.isIntersecting&&e.intersectionRatio>=.2;sync();},{threshold:[0,.2,.5,1]}):null;
    if(io)io.observe(el);else{intersecting=true;sync();}
    document.addEventListener("visibilitychange",sync);
    return()=>{io?.disconnect();document.removeEventListener("visibilitychange",sync);};
  },[]);
  useEffect(()=>{
    const v=video.current;if(!v)return;
    if(!visible||reduced){if(!v.paused){systemPause.current=true;v.pause();}return;}
    if(loaded&&!manualPause.current&&v.paused){v.muted=true;void v.play().catch(()=>{});}
  },[visible,loaded,reduced]);
  useEffect(()=>{if(!visible)setOpened(false);},[visible]);
  const cover=optimizedCover(publicUrl(poster)||undefined);
  return <div ref={frame} className={"relative min-w-0 overflow-hidden bg-black "+(campaign?"":"rounded-xl")}>
    {!url||failed?<div className="grid min-h-40 place-items-center gap-2 p-5 text-center text-sm text-white/65">Video unavailable.{!campaign&&publicUrl(src)&&<a href={publicUrl(src)} className="text-acid underline" target="_blank" rel="noopener noreferrer">Open original file ↗</a>}</div>:embed?opened?<iframe title={title} src={url} className="aspect-video w-full" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:<button type="button" onClick={()=>setOpened(true)} aria-label={`Play ${title} inline`} className="group relative grid aspect-video w-full place-items-center overflow-hidden focus-visible:outline-2 focus-visible:outline-acid">{cover&&<img alt="" src={cover} loading="lazy" className="absolute inset-0 h-full w-full object-cover"/>}<span className="relative rounded-full bg-black/80 px-5 py-3 text-sm font-semibold text-white group-hover:bg-acid group-hover:text-black">▶ Play video</span></button>:<video ref={video} src={loaded?url:undefined} poster={cover} aria-label={title} className={"block w-full object-contain "+(campaign?"":"max-h-[75vh]")} style={{aspectRatio:String(ratio)}} muted playsInline controls autoPlay={campaign&&visible&&!reduced&&!manualPause.current} loop={loop} preload={campaign&&loaded?"metadata":"none"} onCanPlay={e=>{const v=e.currentTarget;if(campaign&&inView.current&&!reduced&&!manualPause.current&&v.paused){v.muted=true;void v.play().catch(()=>{});}}} onLoadedMetadata={e=>{const v=e.currentTarget;if(v.videoWidth&&v.videoHeight)setRatio(Math.max(.4,Math.min(3,v.videoWidth/v.videoHeight)));}} onError={()=>{if(loaded)setFailed(true);}} onPlay={()=>{manualPause.current=false;systemPause.current=false;}} onPause={()=>{if(systemPause.current){systemPause.current=false;return;}if(inView.current)manualPause.current=true;}}>
      {publicUrl(captions)&&<track default kind="captions" label="English" srcLang="en" src={publicUrl(captions)}/>}
    </video>}
  </div>;
}
