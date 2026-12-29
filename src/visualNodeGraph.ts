import {ops,type Graph,type GraphNode,type NodeOp,type MaterialField} from './labExperiments.ts';
export const MAX_NODES=18;
export const nodeNames:Record<NodeOp,string>={value:'Value',time:'Scene time',add:'Add',multiply:'Multiply',sine:'Sine',clamp:'Clamp'};
export function nodePosition(n:GraphNode,i:number){return n.position??{x:28+(i%4)*240,y:28+Math.floor(i/4)*190};}
export function freezePositions(g:Graph):Graph{return {...g,nodes:g.nodes.map((n,i)=>({...n,position:nodePosition(n,i)}))};}
export function moveNode(g:Graph,id:string,x:number,y:number):Graph {
  if(!Number.isFinite(x)||!Number.isFinite(y))return g;
  return {...g,nodes:g.nodes.map(n=>n.id===id?{...n,position:{x:Math.round(Math.max(-4000,Math.min(4000,x))),y:Math.round(Math.max(-4000,Math.min(4000,y)))}}:n)};
}
// Stable dependency order keeps the existing sequential evaluator and JSON validation compatible.
export function sortNodes(nodes:GraphNode[]):GraphNode[]|null {
  const ids=new Set(nodes.map(n=>n.id));if(ids.size!==nodes.length)return null;
  const result:GraphNode[]=[],done=new Set<string>();
  while(result.length<nodes.length){const n=nodes.find(n=>!done.has(n.id)&&n.inputs.every(id=>done.has(id)));if(!n)return null;result.push(n);done.add(n.id);}
  return result;
}
export function connectNode(g:Graph,source:string,target:string,index:number):Graph|null {
  if(!g.nodes.some(n=>n.id===source)||!g.nodes.some(n=>n.id===target&&Number.isInteger(index)&&index>=0&&index<n.inputs.length))return null;
  const next=freezePositions(g);const nodes=sortNodes(next.nodes.map(n=>n.id===target?{...n,inputs:n.inputs.map((id,i)=>i===index?source:id)}:n));
  return nodes?{...next,nodes}:null;
}
export function bindOutput(g:Graph,source:string,kind:'geometry'|'material'|'compositor'|'particles',key:string):Graph|null {
  if(!g.nodes.some(n=>n.id===source))return null;
  if(kind==='geometry'&&Object.prototype.hasOwnProperty.call(g.output,key))return {...g,output:{...g.output,[key]:source}};
  if(kind==='material'&&g.material&&Object.prototype.hasOwnProperty.call(g.material.bindings,key))return {...g,material:{...g.material,bindings:{...g.material.bindings,[key as MaterialField]:source}}};
  if(kind==='compositor'&&g.compositor&&Object.prototype.hasOwnProperty.call(g.compositor.bindings,key))return {...g,compositor:{...g.compositor,bindings:{...g.compositor.bindings,[key]:source}}};
  if(kind==='particles'&&g.particles&&Object.prototype.hasOwnProperty.call(g.particles.bindings,key))return {...g,particles:{...g.particles,bindings:{...g.particles.bindings,[key]:source}}};
  return null;
}
export function addNode(g:Graph,op:NodeOp):Graph|null {
  if(g.nodes.length>=MAX_NODES||!Object.prototype.hasOwnProperty.call(ops,op)||!g.nodes.length)return null;
  let i=1;while(g.nodes.some(n=>n.id===`node-${i}`))i++;
  const next=freezePositions(g);const occupied=new Set(next.nodes.map(n=>`${n.position!.x},${n.position!.y}`));let slot=0;while(occupied.has(`${28+(slot%4)*240},${28+Math.floor(slot/4)*190}`))slot++;
  const n:GraphNode={id:`node-${i}`,label:nodeNames[op],op,value:1,inputs:Array.from({length:ops[op]},()=>g.nodes[0].id),position:{x:28+(slot%4)*240,y:28+Math.floor(slot/4)*190}};
  return {...next,nodes:[...next.nodes,n]};
}
export function nodeReferences(g:Graph,id:string):string[]{return [...g.nodes.filter(n=>n.inputs.includes(id)).map(n=>n.label),...Object.entries(g.compositor||g.particles?{}:g.output).filter(([,v])=>v===id).map(([k])=>`Output: ${k}`),...Object.entries(g.material?.bindings??{}).filter(([,v])=>v===id).map(([k])=>`Material: ${k}`),...Object.entries(g.compositor?.bindings??{}).filter(([,v])=>v===id).map(([k])=>`Compositor: ${k}`),...Object.entries(g.particles?.bindings??{}).filter(([,v])=>v===id).map(([k])=>`Particles: ${k}`)];}
export function deleteNode(g:Graph,id:string):Graph|null {
  if(g.nodes.length<=1||!g.nodes.some(n=>n.id===id)||nodeReferences(g,id).length)return null;
  const next=freezePositions(g);const nodes=next.nodes.filter(n=>n.id!==id);return {...next,nodes,...(g.compositor||g.particles?{output:Object.fromEntries(Object.entries(g.output).map(([k,v])=>[k,v===id?nodes[0].id:v])) as Graph['output']}: {})};
}

export type NodePoint={x:number;y:number};
export function moveNodes(g:Graph,positions:ReadonlyMap<string,NodePoint>):Graph {
  let next=g;for(const [id,p] of positions)next=moveNode(next,id,p.x,p.y);return next;
}
// Duplicate the selected subgraph, preserving internal links, without changing any output binding.
export function duplicateNodes(g:Graph,selected:ReadonlySet<string>):{graph:Graph;ids:string[]}|null {
  const originals=g.nodes.filter(n=>selected.has(n.id));if(!originals.length||g.nodes.length+originals.length>MAX_NODES)return null;
  const used=new Set(g.nodes.map(n=>n.id)),ids=new Map<string,string>();let counter=1;
  for(const n of originals){while(used.has(`node-${counter}`))counter++;const id=`node-${counter++}`;used.add(id);ids.set(n.id,id);}
  const frozen=freezePositions(g);const copies=frozen.nodes.filter(n=>ids.has(n.id)).map(n=>({...n,id:ids.get(n.id)!,label:`${n.label.slice(0,54)} copy`,inputs:n.inputs.map(id=>ids.get(id)??id),position:{x:Math.min(4000,n.position!.x+36),y:Math.min(4000,n.position!.y+36)}}));
  return {graph:{...frozen,nodes:[...frozen.nodes,...copies]},ids:[...ids.values()]};
}
export function deleteNodes(g:Graph,selected:ReadonlySet<string>):Graph|null {
  const kept=g.nodes.filter(n=>!selected.has(n.id));if(!kept.length||kept.length===g.nodes.length||kept.some(n=>n.inputs.some(id=>selected.has(id))))return null;
  const active=[...Object.values(g.compositor||g.particles?{}:g.output),...Object.values(g.material?.bindings??{}),...Object.values(g.compositor?.bindings??{}),...Object.values(g.particles?.bindings??{})];
  if(active.some(id=>selected.has(id)))return null;
  const frozen=freezePositions(g);return {...frozen,nodes:frozen.nodes.filter(n=>!selected.has(n.id)),...(g.compositor||g.particles?{output:Object.fromEntries(Object.entries(g.output).map(([k,v])=>[k,selected.has(v)?kept[0].id:v])) as Graph['output']}: {})};
}
// Organizational labels only: grouping never changes the evaluator or the dependency order.
export function groupNodes(g:Graph,selected:ReadonlySet<string>,name:string):Graph {
  const group=name.trim().slice(0,40).trim();return {...g,nodes:g.nodes.map(n=>{if(!selected.has(n.id))return n;const {group:previous,...rest}=n;return group?{...rest,group}:rest;})};
}
export function autoLayout(g:Graph):Graph {
  const depths=new Map<string,number>(),rows=new Map<number,number>();
  return {...g,nodes:g.nodes.map(n=>{const depth=n.inputs.length?1+Math.max(...n.inputs.map(id=>depths.get(id)??0)):0;depths.set(n.id,depth);const row=rows.get(depth)??0;rows.set(depth,row+1);return {...n,position:{x:28+depth*230,y:28+row*205}};})};
}

