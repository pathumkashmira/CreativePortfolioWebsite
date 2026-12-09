import {geometryExample,materialExample,parseGraph,type GraphNode,type GeometryShape,type MaterialPattern} from './labExperiments.ts';
import type {BlenderSource,SourceNode} from './blenderSource.ts';
export type ImportPreset=GeometryShape|`material:${MaterialPattern}`;
/** Explicit opt-in binding: node label web:<field>. This is a web preset, not a Blender evaluator. */
export function convertBlenderBindings(source:BlenderSource,preset:ImportPreset):{graph:string;bindings:string[]} {
  if(source.animated)throw Error('The source tree has animation data. Import as reference only; keyframes and drivers are not translated.');
  const base=parseGraph(preset.startsWith('material:')?materialExample(preset.slice(9) as MaterialPattern):geometryExample(preset as GeometryShape));if(!base)throw Error('Unsupported preset.');
  const targets:Record<string,string>={...base.output,...(base.material?.bindings??{})};
  const selected=source.nodes.filter(n=>n.label.startsWith('web:'));
  if(!selected.length)throw Error('Label at least one supported Blender node web:radius, web:amplitude, web:frequency, web:rotation, web:hue or a material field.');
  const nodes:GraphNode[]=[],done=new Map<string,string>(),visiting=new Set<string>();
  const byId=new Map(source.nodes.map(n=>[n.id,n]));
  const constant=(value:unknown,label:string)=>{if(typeof value!=='number'||!Number.isFinite(value)||Math.abs(value)>1000)throw Error(`${label}: scalar must be finite and between -1000 and 1000.`);const id=`bc${nodes.length}`;nodes.push({id,label:label.slice(0,60),op:'value',value,inputs:[]});return id;};
  function visit(n:SourceNode,out:number):string {
    const key=`${n.id}:${out}`;if(done.has(key))return done.get(key)!;if(visiting.has(key))throw Error('Circular dependency in source graph.');visiting.add(key);
    const label=n.label||n.name;let id:string;if(!n.outputs[out])throw Error(`${label}: missing output socket.`);if(n.muted)throw Error(`${label}: muted nodes are not translated.`);
    const input=(i:number)=>{const links=source.links.filter(l=>l.to===n.id&&l.input===i);if(links.some(l=>l.inactive))throw Error(`${label}: inactive source links are not translated.`);if(links.length>1)throw Error(`${label}: multiple input links are unsupported.`);return links.length?visit(byId.get(links[0].from)!,links[0].out):constant(n.inputs[i]?.value,`${label} input ${i+1}`);};
    if(n.type==='ShaderNodeValue'&&out===0)id=constant(n.outputs[0]?.value,label);
    else if(n.type==='GeometryNodeInputSceneTime'&&n.outputs[out]?.name==='Seconds'){id=`bt${nodes.length}`;nodes.push({id,label,op:'time',value:0,inputs:[]});}
    else if(n.type==='ShaderNodeMath'&&out===0&&!n.clamp&&['ADD','MULTIPLY','SINE'].includes(n.operation)){
      const inputs=[input(0)];if(n.operation!=='SINE')inputs.push(input(1));id=`bm${nodes.length}`;nodes.push({id,label,op:n.operation==='ADD'?'add':n.operation==='MULTIPLY'?'multiply':'sine',value:0,inputs});
    }else throw Error(`${label}: unsupported ${n.type} / ${n.operation||'output'}; keep as reference or simplify the tagged dependency chain.`);
    visiting.delete(key);done.set(key,id);return id;
  }
  const bindings:string[]=[];
  for(const n of selected){const field=n.label.slice(4).trim();if(!Object.prototype.hasOwnProperty.call(targets,field)||bindings.includes(field))throw Error(`Unknown or duplicate binding: ${field}`);const out=n.type==='GeometryNodeInputSceneTime'?n.outputs.findIndex(s=>s.name==='Seconds'):0;const id=visit(n,out);bindings.push(field);if(Object.prototype.hasOwnProperty.call(base.output,field))base.output[field as keyof typeof base.output]=id;else if(base.material)base.material.bindings[field as keyof typeof base.material.bindings]=id;}
  const all=[...base.nodes,...nodes],needed=new Set<string>();function mark(id:string){if(needed.has(id))return;needed.add(id);all.find(n=>n.id===id)?.inputs.forEach(mark);}
  [...Object.values(base.output),...Object.values(base.material?.bindings??{})].forEach(mark);base.nodes=all.filter(n=>needed.has(n.id));
  const graph=JSON.stringify(base,null,2);if(!parseGraph(graph))throw Error('Converted graph exceeds runtime limits (18 nodes / 16,000 characters) or is invalid.');return {graph,bindings};
}
