import {lazy,Suspense,useState} from 'react';
import {parseGraph,type LabMedia} from './labExperiments';
import {LoadBoundary} from './Deferred';
const NodeExperiment=lazy(()=>import('./NodeExperiment'));
export default function LabGraphAuthor({media,onSave}:{media:LabMedia[];onSave:(id:string,json:string)=>void}){
  const [id,setId]=useState(''),[saved,setSaved]=useState('');
  const entries=media.filter(m=>m.kind==='nodes'&&parseGraph(m.graph));
  const chosen=entries.find(m=>m.id===id),graph=chosen&&parseGraph(chosen.graph);
  return <div className="mt-4 space-y-3 rounded-xl border border-white/15 p-3"><h4 className="font-semibold">Live graph authoring</h4><p className="text-xs text-white/60">Select a valid draft graph to preview and edit. Save graph to draft, then publish separately. Closing without saving discards preview edits.</p><label className="flex flex-wrap items-center gap-2 text-sm">Experiment<select className="min-w-0 max-w-full rounded bg-[#25292e] p-2" value={chosen?.id||''} onChange={e=>{setId(e.target.value);setSaved('');}}><option value="">Choose an experiment…</option>{entries.map(m=><option key={m.id} value={m.id}>{m.name||'Untitled experiment'}</option>)}</select></label>{chosen&&graph&&<LoadBoundary key={chosen.id} fallback={<p>Preview unavailable; edit the graph JSON above.</p>}><Suspense fallback={<p>Loading graph editor…</p>}><NodeExperiment key={chosen.id+':'+chosen.graph} graph={graph} media={chosen} onSave={json=>{onSave(chosen.id,json);setSaved(chosen.id);}}/></Suspense></LoadBoundary>}{chosen&&saved===chosen.id&&<p role="status" className="text-xs text-acid">Graph saved to CMS draft. Publish separately.</p>}</div>;
}

