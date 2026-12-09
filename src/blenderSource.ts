/** Data-only reference format; never executes Blender code or loads external paths. */
export const SOURCE_LIMIT=48000;
export type SourceSocket={name:string;value:number|string|boolean|number[]|null};
export type SourceNode={id:string;name:string;label:string;type:string;operation:string;clamp:boolean;muted:boolean;x:number;y:number;inputs:SourceSocket[];outputs:SourceSocket[]};
export type BlenderSource={format:'pethum-blender-source-v1';name:string;treeType:string;version:string;animated:boolean;fps:number;start:number;end:number;nodes:SourceNode[];links:{from:string;out:number;to:string;input:number;inactive:boolean}[]};
const short=(v:unknown,n=120)=>typeof v==='string'?v.slice(0,n):'';
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const index=(v:unknown,n:number):v is number=>finite(v)&&Number.isInteger(v)&&v>=0&&v<n;
function socket(v:unknown):SourceSocket|null {
  if(!v||typeof v!=='object')return null;
  const s=v as Record<string,unknown>,a=s.value;
  const value=finite(a)||typeof a==='boolean'?a:typeof a==='string'?short(a,120):Array.isArray(a)&&a.length<=4&&a.every(finite)?a:null;
  return {name:short(s.name,80),value};
}
export function parseBlenderSource(raw:unknown):BlenderSource|null {
  if(typeof raw!=='string'||raw.length>SOURCE_LIMIT||new TextEncoder().encode(raw).length>SOURCE_LIMIT)return null;
  try {
    const a=JSON.parse(raw);if(!a||a.format!=='pethum-blender-source-v1'||!Array.isArray(a.nodes)||a.nodes.length<1||a.nodes.length>100||!Array.isArray(a.links)||a.links.length>240||!finite(a.fps)||a.fps<=0||!finite(a.start)||!finite(a.end)||a.end<a.start||typeof a.animated!=='boolean')return null;
    const nodes:SourceNode[]=[],ids=new Map<string,SourceNode>();
    for(const n of a.nodes){if(!n||typeof n.id!=='string'||!/^n[0-9]{1,3}$/.test(n.id)||ids.has(n.id)||!finite(n.x)||!finite(n.y)||!Array.isArray(n.inputs)||!Array.isArray(n.outputs)||n.inputs.length>40||n.outputs.length>40)return null;
      const inputs=n.inputs.map(socket),outputs=n.outputs.map(socket);if(inputs.some((s:SourceSocket|null)=>!s)||outputs.some((s:SourceSocket|null)=>!s))return null;
      const node={id:n.id,name:short(n.name),label:short(n.label),type:short(n.type),operation:short(n.operation),clamp:n.clamp===true,muted:n.muted===true,x:Math.max(-100000,Math.min(100000,n.x)),y:Math.max(-100000,Math.min(100000,n.y)),inputs:inputs as SourceSocket[],outputs:outputs as SourceSocket[]};nodes.push(node);ids.set(node.id,node);
    }
    const links:BlenderSource['links']=[];for(const l of a.links){if(!l||!ids.has(l.from)||!ids.has(l.to)||!index(l.out,ids.get(l.from)!.outputs.length)||!index(l.input,ids.get(l.to)!.inputs.length))return null;links.push({from:l.from,out:l.out,to:l.to,input:l.input,inactive:l.inactive===true});}
    return {format:a.format,name:short(a.name)||'Blender node tree',treeType:short(a.treeType),version:short(a.version,40),animated:a.animated,fps:a.fps,start:a.start,end:a.end,nodes,links};
  }catch{return null;}
}
export function normalizeBlenderSource(raw:unknown):string {const s=parseBlenderSource(raw);if(!s)return '';const json=JSON.stringify(s);return new TextEncoder().encode(json).length<=SOURCE_LIMIT?json:'';}
