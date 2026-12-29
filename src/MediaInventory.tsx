import {useMemo,useState} from 'react';
import type {Content} from './content';
import {mediaReferences} from './mediaPolicy';
export default function MediaInventory({draft,published}:{draft:Content;published:Content}) {
  const [scope,setScope]=useState<'draft'|'published'>('draft');
  const entries=useMemo(()=>mediaReferences(scope==='draft'?draft:published),[scope,draft,published]);
  const other=useMemo(()=>new Set(mediaReferences(scope==='draft'?published:draft).map(e=>e.url)),[scope,draft,published]);
  const [query,setQuery]=useState(''),[kind,setKind]=useState('all');
  const filtered=entries.filter(e=>(kind==='all'||e.kind===kind)&&`${e.url} ${e.fields.join(' ')}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <section className="grid gap-5 rounded-2xl border border-white/10 bg-panel p-5">
    <div><h2 className="text-xl font-semibold">Media inventory</h2><p className="mt-2 text-sm text-white/65">Read-only inventory of media URLs in the selected CMS snapshot. No remote requests, deletion or automatic replacement. Includes unpublished entries; excludes separate blog records and private client files. URL extensions determine type; file sizes and storage usage are not measured.</p></div>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{['image','video','model','document'].map(k=><div key={k} className="rounded-lg border border-white/10 p-3"><p className="text-xs capitalize text-white/60">{k}s</p><p className="text-2xl text-acid">{entries.filter(e=>e.kind===k).length}</p></div>)}</div>
    <div className="flex flex-wrap gap-3"><select aria-label="Media reference scope" className="rounded border border-white/20 bg-ink p-2" value={scope} onChange={e=>setScope(e.target.value==='published'?'published':'draft')}><option value="draft">Draft references</option><option value="published">Published references</option></select><button type="button" className="rounded border border-white/20 px-3 py-2 text-sm" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({scope,entries:filtered},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`media-references-${scope}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}>Export filtered JSON</button><input aria-label="Search media references" className="min-w-0 flex-1 rounded border border-white/20 bg-ink p-2" placeholder="Find URL or CMS field…" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Media type" className="rounded border border-white/20 bg-ink p-2" value={kind} onChange={e=>setKind(e.target.value)}>{['all','image','video','model','document'].map(k=><option key={k} value={k}>{k}</option>)}</select></div>
    <p className="text-sm text-white/60">{filtered.length} of {entries.length} unique references · {entries.reduce((n,e)=>n+e.fields.length,0)} total uses</p>
    <div className="grid max-h-[65vh] gap-2 overflow-auto">{filtered.map(e=><article key={e.url} className="min-w-0 rounded-lg border border-white/10 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs uppercase text-acid">{e.kind}</span><span className="text-xs text-white/60">{e.fields.length} use(s) · {other.has(e.url)?"Both snapshots":scope==="draft"?"Draft only":"Published only"}</span></div><p className="mt-2 break-all text-sm">{e.url}</p><p className="mt-2 break-words text-xs text-white/55">{e.fields.join(' · ')}</p></article>)}</div>
    {!filtered.length&&<p className="text-sm text-white/60">No matching references.</p>}
  </section>;
}

