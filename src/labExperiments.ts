import {parseParticles,particleFields,particleRanges,boundParticle,type ParticleSettings,type ParticleValues,type ParticleEmitter} from './particleSimulation.ts';
import {parseComposite,compositeFields,compositeRanges,boundComposite,type CompositeSettings,type CompositeValues} from './compositing.ts';
import {normalizeBlenderSource} from './blenderSource.ts';
export type LabMediaKind = 'image' | 'video' | 'nodes';
export type LabMedia = {id:string; name:string; category:string; description:string; kind:LabMediaKind; image:string; video:string; poster:string; graphImage:string; graph:string; blenderSource?:string; compositeOverlay?:string; tools?:string; notes?:string; gallery?:string; layout:'auto'|'wide'|'square'|'portrait'; visible:boolean};
const text=(v:unknown,n:number)=>typeof v==='string'?v.trim().slice(0,n):'';
export function labMediaUrl(value:unknown):string {
  const s=text(value,2048); if(!s||/[\u0000-\u001f\u007f\\]/.test(s))return '';
  if(/^\/(?!\/)/.test(s))return s;
  try {const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
}
export type NodeOp='value'|'time'|'add'|'multiply'|'sine'|'clamp';
export type GraphNode={id:string;label:string;op:NodeOp;value:number;inputs:string[];position?:{x:number;y:number};group?:string};
export type GeometryShape='torus'|'wave'|'ribbon';
export type GeometrySettings={shape:GeometryShape;resolution:number};
export type MaterialPattern='noise'|'voronoi'|'wave';
export const materialPatterns:MaterialPattern[]=['noise','voronoi','wave'];
export const materialPatternNames:Record<MaterialPattern,string>={noise:'Noise texture',voronoi:'Voronoi cells',wave:'Wave bands'};
export const materialFields=['scale','phase','metallic','roughness','emission','threshold'] as const;
export type MaterialField=typeof materialFields[number];
export type MaterialSettings={pattern:MaterialPattern;low:string;high:string;bindings:Record<MaterialField,string>};
export type Graph={nodes:GraphNode[];output:{radius:string;amplitude:string;frequency:string;rotation:string;hue:string};geometry?:GeometrySettings;material?:MaterialSettings;compositor?:CompositeSettings;particles?:ParticleSettings;};
export const geometryShapes:GeometryShape[]=['torus','wave','ribbon'];
export const geometryShapeNames:Record<GeometryShape,string>={torus:'Ripple torus',wave:'Wave surface',ribbon:'Twisted ribbon'};
export const ops:Record<NodeOp,number>={value:0,time:0,add:2,multiply:2,sine:1,clamp:1};
const fields=['radius','amplitude','frequency','rotation','hue'] as const;
const bounded=(v:number,a=-1000,b=1000)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:0));
export const exampleGraph=JSON.stringify({nodes:[{id:'r',label:'Radius',op:'value',value:80},{id:'amp',label:'Amplitude',op:'value',value:22},{id:'freq',label:'Frequency',op:'value',value:6},{id:'t',label:'Time',op:'time'},{id:'speed',label:'Speed',op:'value',value:1.2},{id:'rot',label:'Rotation',op:'multiply',inputs:['t','speed']},{id:'hue',label:'Hue',op:'value',value:95}],output:{radius:'r',amplitude:'amp',frequency:'freq',rotation:'rot',hue:'hue'}},null,2);
export function parseGraph(raw:unknown):Graph|null {
  if(typeof raw!=='string'||raw.length>16000)return null;
  try {const x=JSON.parse(raw);if(!x||!Array.isArray(x.nodes)||!x.nodes.length||x.nodes.length>18||!x.output)return null;
    const seen=new Set<string>(),nodes:GraphNode[]=[];
    for(const n of x.nodes){if(!n||typeof n.id!=='string'||!/^[-_a-zA-Z0-9]{1,32}$/.test(n.id)||seen.has(n.id)||typeof n.op!=='string'||!Object.prototype.hasOwnProperty.call(ops,n.op))return null;
      const op=n.op as NodeOp,inputs=n.inputs??[];if(!Array.isArray(inputs)||inputs.length!==ops[op]||!inputs.every((id:unknown)=>typeof id==='string'&&seen.has(id)))return null;
      if(op==='value'&&(typeof n.value!=='number'||!Number.isFinite(n.value)))return null;
      nodes.push({id:n.id,label:text(n.label,60)||n.id,op,value:bounded(typeof n.value==='number'?n.value:0),inputs:[...inputs],...(text(n.group,40)?{group:text(n.group,40)}:{}),...(n.position&&Number.isFinite(n.position.x)&&Number.isFinite(n.position.y)?{position:{x:Math.round(bounded(n.position.x,-4000,4000)),y:Math.round(bounded(n.position.y,-4000,4000))}}:{})});seen.add(n.id);
    }
    if(!fields.every(k=>typeof x.output[k]==='string'&&seen.has(x.output[k])))return null;
    let geometry:GeometrySettings|undefined;
    if(x.geometry!==undefined){
      const g=x.geometry;
      if(!g||!geometryShapes.includes(g.shape)||!Number.isInteger(g.resolution)||g.resolution<12||g.resolution>64)return null;
      geometry={shape:g.shape,resolution:g.resolution};
    }
    let material:MaterialSettings|undefined;
    if(x.material!==undefined){
      const m=x.material;
      if(!geometry||!m||!materialPatterns.includes(m.pattern)||typeof m.low!=='string'||typeof m.high!=='string'||!/^#[0-9a-f]{6}$/i.test(m.low)||!/^#[0-9a-f]{6}$/i.test(m.high)||!m.bindings||!materialFields.every(k=>typeof m.bindings[k]==='string'&&seen.has(m.bindings[k])))return null;
      material={pattern:m.pattern,low:m.low,high:m.high,bindings:Object.fromEntries(materialFields.map(k=>[k,m.bindings[k]])) as MaterialSettings['bindings']};
    }
    let compositor:CompositeSettings|undefined;
    if(x.compositor!==undefined){const c=parseComposite(x.compositor,seen);if(!c||geometry||material)return null;compositor=c;}
    let particles:ParticleSettings|undefined;
    if(x.particles!==undefined){const p=parseParticles(x.particles,seen);if(!p||geometry||material||compositor)return null;particles=p;}
    return {nodes,output:{radius:x.output.radius,amplitude:x.output.amplitude,frequency:x.output.frequency,rotation:x.output.rotation,hue:x.output.hue},...(geometry?{geometry}:{}),...(material?{material}:{}),...(compositor?{compositor}:{}),...(particles?{particles}:{})};
  }catch{return null;}
}
// Presets are draft-only until explicitly published by the administrator.
export function geometryExample(shape:GeometryShape):string {
  const g=parseGraph(exampleGraph)!;
  return JSON.stringify({...g,geometry:{shape,resolution:48}},null,2);
}
export function materialExample(pattern:MaterialPattern):string {
  const g=parseGraph(geometryExample('torus'))!;
  g.nodes.push(...([
    ['ms','Texture scale',5],['mm','Metallic',.45],['mr','Roughness',.32],['me','Emission',.15],['mt','Ramp midpoint',.5],['zero','Static geometry phase',0]
  ] as const).map(([id,label,value]):GraphNode=>({id,label,value,op:'value',inputs:[]})));
  g.output.rotation='zero';
  g.nodes.find(n=>n.id==='amp')!.value=0;
  g.material={pattern,low:'#192333',high:'#b9ef62',bindings:{scale:'ms',phase:'rot',metallic:'mm',roughness:'mr',emission:'me',threshold:'mt'}};
  return JSON.stringify(g,null,2);
}
export function compositeExample(source:'image'|'video'='image'):string {
  const nodes:GraphNode[]=compositeFields.map(k=>({id:k,label:k,op:'value',value:compositeRanges[k][2],inputs:[]}));
  nodes.push({id:'time',label:'Scene time',op:'time',value:0,inputs:[]});
  return JSON.stringify({nodes,output:Object.fromEntries(fields.map(k=>[k,'exposure'])),compositor:{source,blend:'screen',bindings:Object.fromEntries(compositeFields.map(k=>[k,k]))}},null,2);
}
export function particleExample(emitter:ParticleEmitter='point'):string {
  const nodes:GraphNode[]=particleFields.map(k=>({id:k,label:k,op:'value',value:particleRanges[k][2],inputs:[]}));
  nodes.push({id:'time',label:'Scene time',op:'time',value:0,inputs:[]});
  return JSON.stringify({nodes,output:Object.fromEntries(fields.map(k=>[k,'hue'])),particles:{emitter,seed:42,bindings:Object.fromEntries(particleFields.map(k=>[k,k]))}},null,2);
}
export function evaluateParticles(g:Graph,t:number):ParticleValues|undefined{
  if(!g.particles)return undefined;const values=evaluateNodes(g,t),p=g.particles;
  return Object.fromEntries(particleFields.map(k=>[k,boundParticle(k,values.get(p.bindings[k])??0)])) as ParticleValues;
}
export function evaluateComposite(g:Graph,t:number):CompositeValues|undefined{
  if(!g.compositor)return undefined;const values=evaluateNodes(g,t),c=g.compositor;
  return {...Object.fromEntries(compositeFields.map(k=>[k,boundComposite(k,values.get(c.bindings[k])??0)])),blend:c.blend} as CompositeValues;
}
export function liveLabGraph(m:LabMedia):Graph|null{const g=parseGraph(m.graph);return g?.compositor&&!labMediaUrl(m[g.compositor.source])?null:g;}
export function evaluateNodes(g:Graph,t:number) {
  const values=new Map<string,number>();
  for(const n of g.nodes){const a=values.get(n.inputs[0])??0,b=values.get(n.inputs[1])??0;values.set(n.id,bounded(n.op==='value'?n.value:n.op==='time'?t:n.op==='add'?a+b:n.op==='multiply'?a*b:n.op==='sine'?Math.sin(a):bounded(a,0,1)));}
  return values;
}
export function evaluateGraph(g:Graph,t:number) {
  const values=evaluateNodes(g,t);
  const get=(k:typeof fields[number])=>values.get(g.output[k])??0;
  return {radius:bounded(get('radius'),12,100),amplitude:bounded(get('amplitude'),-50,50),frequency:Math.round(bounded(get('frequency'),1,24)),rotation:get('rotation'),hue:((get('hue')%360)+360)%360};
}
export function evaluateMaterial(g:Graph,t:number){
  const m=g.material;if(!m)return undefined;
  const values=evaluateNodes(g,t),get=(k:MaterialField)=>values.get(m.bindings[k])??0;
  return {pattern:m.pattern,low:m.low,high:m.high,scale:bounded(get('scale'),.2,32),phase:bounded(get('phase'),-1000,1000),metallic:bounded(get('metallic'),0,1),roughness:bounded(get('roughness'),.04,1),emission:bounded(get('emission'),0,3),threshold:bounded(get('threshold'),0,1)};
}
export type MaterialValues=NonNullable<ReturnType<typeof evaluateMaterial>>;
export function normalizeLabMedia(value:unknown):LabMedia[] {
  if(!Array.isArray(value))return [];
  const seen=new Set<string>();return value.slice(0,100).flatMap((v,i)=>{if(!v||typeof v!=='object')return [];const id=text(v.id,100)||`media-${i}`;if(seen.has(id))return [];seen.add(id);
    const kind:LabMediaKind=v.kind==='video'||v.kind==='nodes'?v.kind:'image';const layout=v.layout==='wide'||v.layout==='square'||v.layout==='portrait'?v.layout:'auto';
    return [{id,name:text(v.name,120),category:text(v.category,80),description:text(v.description,3000),kind,image:labMediaUrl(v.image),video:labMediaUrl(v.video),poster:labMediaUrl(v.poster),graphImage:labMediaUrl(v.graphImage),graph:typeof v.graph==='string'?v.graph.slice(0,16000):'',blenderSource:normalizeBlenderSource(v.blenderSource),compositeOverlay:labMediaUrl(v.compositeOverlay),tools:text(v.tools,240),notes:text(v.notes,6000),gallery:labGallery(v.gallery).join('\n'),layout,visible:v.visible===true}];});
}
export function visibleLabMedia(value:unknown){return normalizeLabMedia(value).filter(m=>m.visible&&m.name&&(m.kind==='image'?m.image:m.kind==='video'?m.video:liveLabGraph(m)||m.graphImage||m.image||m.video||m.blenderSource));}

/** Permanent public routes use asset IDs, not editable titles. Hash only IDs that cannot safely form a URL segment. */
export function labEntryPath(kind:'model'|'media',id:string):string {
  if(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)&&id.length<=100)return `/lab/${kind}-id-${id}`;
  let hash=14695981039346656037n;
  for(const byte of new TextEncoder().encode(id))hash=BigInt.asUintN(64,(hash^BigInt(byte))*1099511628211n);
  return `/lab/${kind}-key-${hash.toString(16).padStart(16,'0')}`;
}
export const labKindLabels={model:'3D / CGI',image:'Image / render',video:'Motion / video',nodes:'Node experiment'} as const;
export type LabPageModel={id:string;name:string;category:string;description:string;poster?:string;labLayout?:string;tools?:string;notes?:string;gallery?:string};
export type LabPageEntry<M extends LabPageModel=LabPageModel>={path:string;id:string;name:string;category:string;description:string;poster:string;layout:string;kind:'model'|LabMediaKind;model?:M;media?:LabMedia;tools:string;notes:string;gallery:string[]};
export function labGallery(value:unknown):string[]{return [...new Set(text(value,24000).split(/\r?\n/).map(labMediaUrl).filter(Boolean))].slice(0,12);}
export function validLabModelUrl(value:unknown):boolean {
  if(typeof value!=='string')return false;
  const s=value.trim();if(!/^https?:\/\//i.test(s)&&!/^\/(?!\/)/.test(s))return false;
  try{const u=new URL(s,'https://local.invalid');return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&/\.glb$/i.test(u.pathname);}catch{return false;}
}
export function bundledLabName(path:string):string {return path.split('/').pop()!.replace(/\.glb$/i,'').replace(/[-_]+/g,' ').replace(/^cam$/i,'Camera').replace(/\b\w/g,c=>c.toUpperCase());}
/** Match CMS merge and getLabModels for the Node-only SEO generator. Bundled metadata is supplied separately. */
export function customLabPageModels(value:unknown):LabPageModel[]{
  if(!Array.isArray(value))return [];
  return value.filter(m=>m&&typeof m==='object').flatMap((m,i)=>m.visible===true&&typeof m.name==='string'&&m.name.trim()&&validLabModelUrl(m.url)?[{id:`custom:${typeof m.id==='string'&&m.id?m.id:`lab-${i}`}`,name:m.name,category:typeof m.category==='string'?m.category:'',description:typeof m.description==='string'?m.description:'',poster:labMediaUrl(m.poster),tools:text(m.tools,240),notes:text(m.notes,6000),gallery:text(m.gallery,24000)}]:[]);
}
export function labPageEntries<M extends LabPageModel>(models:readonly M[],media:unknown):LabPageEntry<M>[] {
  const entries:LabPageEntry<M>[]=[...models.map(m=>({path:labEntryPath('model',m.id),id:m.id,name:m.name,category:m.category,description:m.description,poster:labMediaUrl(m.poster),layout:m.labLayout||'auto',kind:'model' as const,model:m,tools:text(m.tools,240),notes:text(m.notes,6000),gallery:labGallery(m.gallery)})),...visibleLabMedia(media).map(m=>({path:labEntryPath('media',m.id),id:`media:${m.id}`,name:m.name,category:m.category,description:m.description,poster:m.poster||m.image||m.graphImage,layout:m.layout,kind:m.kind,media:m,tools:text(m.tools,240),notes:text(m.notes,6000),gallery:labGallery(m.gallery)}))];
  const seen=new Set<string>();return entries.filter(e=>{if(seen.has(e.path))return false;seen.add(e.path);return true;});
}
