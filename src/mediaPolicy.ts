export const MiB = 1024 * 1024;
export const MAX_MODEL_BYTES = 64 * MiB;
export const PUBLIC_IMAGE_LIMIT = 8 * MiB;
export const IMAGE_PROFILES = { web: {edge:1920, quality:.86}, thumbnail:{edge:640,quality:.82}, detail:{edge:2560,quality:.9} } as const;
export type ImageProfile = keyof typeof IMAGE_PROFILES;
export function fitImage(w:number,h:number,edge:number) {
  if (![w,h,edge].every(n=>Number.isFinite(n)&&n>0)) throw new Error('Invalid image dimensions');
  const scale=Math.min(1,edge/Math.max(w,h));
  return {width:Math.max(1,Math.round(w*scale)),height:Math.max(1,Math.round(h*scale))};
}
// APNG acTL must precede IDAT. Unknown/truncated headers are not converted.
export function isStillPng(bytes:Uint8Array):boolean {
  if (bytes.length<33 || ![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)) return false;
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for(let p=8;p+8<=bytes.length;) {
    const length=view.getUint32(p), type=String.fromCharCode(...bytes.subarray(p+4,p+8));
    if(type==='acTL')return false;
    if(type==='IDAT')return true;
    if(length>bytes.length-p-12)return false;
    p+=length+12;
  }
  return false;
}
export function formatBytes(n:number){return n>=MiB?`${(n/MiB).toFixed(2)} MiB`:`${(n/1024).toFixed(0)} KiB`;}
export function mediaKind(value:string):'image'|'video'|'model'|'document'|undefined {
  if(!/^https?:\/\//i.test(value)&&!/^\/(?!\/)/.test(value))return;
  try {const u=new URL(value,'https://local.invalid');if(u.username||u.password)return;const p=u.pathname.toLowerCase();if(/\.(png|jpe?g|webp|avif|gif|svg)$/.test(p))return 'image';if(/\.(mp4|webm|mov|m4v)$/.test(p))return 'video';if(/\.glb$/.test(p))return 'model';if(/\.pdf$/.test(p))return 'document';} catch {return;}
}
export function mediaReferences(data:unknown){
  const found=new Map<string,{url:string;kind:NonNullable<ReturnType<typeof mediaKind>>;fields:string[]}>();
  function visit(value:unknown,path:string){if(typeof value==='string'){const url=value.trim();const kind=mediaKind(url);if(kind){const previous=found.get(url);if(previous)previous.fields.push(path);else found.set(url,{url,kind,fields:[path]});}}else if(Array.isArray(value))value.forEach((v,i)=>visit(v,`${path}[${i+1}]`));else if(value&&typeof value==='object')Object.entries(value).forEach(([k,v])=>visit(v,path?`${path}.${k}`:k));}
  visit(data,'');return [...found.values()];
}
