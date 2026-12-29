export const compositeFields=['exposure','saturation','contrast','blur','bloom','vignette','aberration','mix'] as const;
export type CompositeField=typeof compositeFields[number];
export const blendModes=['normal','screen','multiply','add'] as const;
export type BlendMode=typeof blendModes[number];
export type CompositeSettings={source:'image'|'video';blend:BlendMode;bindings:Record<CompositeField,string>};
export type CompositeValues=Record<CompositeField,number>&{blend:BlendMode};
export const compositeRanges:Record<CompositeField,[number,number,number]>={exposure:[-2,2,0],saturation:[0,2,1],contrast:[0,2,1],blur:[0,8,0],bloom:[0,2,0],vignette:[0,1,0],aberration:[0,6,0],mix:[0,1,0]};
export function boundComposite(key:CompositeField,n:number){const [a,b,d]=compositeRanges[key];return Math.max(a,Math.min(b,Number.isFinite(n)?n:d));}
export function parseComposite(raw:unknown,seen:Set<string>):CompositeSettings|null{
  if(!raw||typeof raw!=='object')return null;const v=raw as Partial<CompositeSettings>;
  if((v.source!=='image'&&v.source!=='video')||!blendModes.includes(v.blend as BlendMode)||!v.bindings||!compositeFields.every(k=>typeof v.bindings![k]==='string'&&seen.has(v.bindings![k])))return null;
  return {source:v.source,blend:v.blend!,bindings:Object.fromEntries(compositeFields.map(k=>[k,v.bindings![k]])) as CompositeSettings['bindings']};
}
const clamp=(n:number)=>Math.max(0,Math.min(255,n));
export function blendChannel(a:number,b:number,mode:BlendMode){return mode==='screen'?255-(255-a)*(255-b)/255:mode==='multiply'?a*b/255:mode==='add'?Math.min(255,a+b):b;}
export function previewSize(w:number,h:number,max=640){if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return [0,0] as const;const f=Math.min(1,max/Math.max(w,h));return [Math.max(1,Math.round(w*f)),Math.max(1,Math.round(h*f))] as const;}
/** Bounded CPU preview: sampled soft blur and highlight glow, not a physically based compositor. */
export function compositePixels(src:Uint8ClampedArray,w:number,h:number,v:CompositeValues,overlay?:Uint8ClampedArray):Uint8ClampedArray{
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>640||h>640||src.length!==w*h*4||overlay&&overlay.length!==src.length)throw new Error('Invalid preview dimensions');
  const q=Object.fromEntries(compositeFields.map(k=>[k,boundComposite(k,v[k])])) as Record<CompositeField,number>;
  const out=new Uint8ClampedArray(src.length),gain=2**q.exposure,blur=Math.round(q.blur),shift=Math.round(q.aberration),glow=q.bloom,blend=q.mix;
  const at=(x:number,y:number)=>4*(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x);let r=src[at(x+shift,y)],g=src[i+1],b=src[at(x-shift,y)+2];
    if(blur){const l=at(x-blur,y),rr=at(x+blur,y),u=at(x,y-blur),d=at(x,y+blur);r=(r+src[l]+src[rr]+src[u]+src[d])/5;g=(g+src[l+1]+src[rr+1]+src[u+1]+src[d+1])/5;b=(b+src[l+2]+src[rr+2]+src[u+2]+src[d+2])/5;}
    const lum=.2126*r+.7152*g+.0722*b; r=((lum+(r-lum)*q.saturation)*gain-127.5)*q.contrast+127.5;g=((lum+(g-lum)*q.saturation)*gain-127.5)*q.contrast+127.5;b=((lum+(b-lum)*q.saturation)*gain-127.5)*q.contrast+127.5;
    if(glow){const a=at(x-5,y-5),c=at(x+5,y+5),d=at(x-5,y+5),e=at(x+5,y-5);const h=(k:number)=>Math.max(0,src[k]-175);r+=glow*(h(a)+h(c)+h(d)+h(e))/4;g+=glow*(h(a+1)+h(c+1)+h(d+1)+h(e+1))/4;b+=glow*(h(a+2)+h(c+2)+h(d+2)+h(e+2))/4;}
    if(overlay&&blend){const m=blend*overlay[i+3]/255;r=clamp(r)*(1-m)+blendChannel(clamp(r),overlay[i],v.blend)*m;g=clamp(g)*(1-m)+blendChannel(clamp(g),overlay[i+1],v.blend)*m;b=clamp(b)*(1-m)+blendChannel(clamp(b),overlay[i+2],v.blend)*m;}
    const nx=(x+.5)/w*2-1,ny=(y+.5)/h*2-1,fade=1-q.vignette*Math.min(1,(nx*nx+ny*ny)/2);out[i]=r*fade;out[i+1]=g*fade;out[i+2]=b*fade;out[i+3]=src[i+3];
  }return out;
}

