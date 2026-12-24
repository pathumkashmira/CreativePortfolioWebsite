import { useEffect, useState, type ReactNode } from 'react';
import { useContent, type Work } from './content';
import { publicNavigationTargets } from './publicNavigation';
import {FrameNav as Navigation} from './Frames';
import QuickSearch from './QuickSearch';
import { Detail } from './Archive';
import { ShowreelPlayer, showreelSource } from './Showreel';
import { trackEvent } from './analytics';

export function useSearchShortcut(open: () => void) {
  useEffect(()=>{
    const shortcut = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k' || e.altKey || e.shiftKey || e.repeat || e.isComposing) return;
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]') || document.fullscreenElement) return;
      e.preventDefault(); open();
    };
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  },[open]);
}
export default function GlobalNavigation({children}: {children:ReactNode}) {
  const c = useContent();
  const [search,setSearch] = useState(false), [project,setProject] = useState<Work|null>(null), [reel,setReel] = useState(false);
  const available = publicNavigationTargets(c);
  const hasReel = c.showreel.enabled && !!showreelSource(c.showreel.video);
  useSearchShortcut(()=>setSearch(true));
  return <div className="frame-pages pt-16">
    <a href="#public-page-content" className="site-skip-link" onClick={e=>{e.preventDefault(); const node=document.getElementById('public-page-content');node?.focus({preventScroll:true});node?.scrollIntoView({block:'start'});}}>Skip to main content</a>
    <Navigation home={false} available={available} onSearch={()=>setSearch(true)}/>
    <QuickSearch home={false} open={search} onClose={()=>setSearch(false)} available={available} showreel={hasReel} onShowreel={()=>{trackEvent('showreel');setReel(true);}} onProject={setProject} onService={service=>{try{sessionStorage.setItem('pk-inquiry-service',service);}catch{/* Storage unavailable; open contact without prefill. */}location.assign('/#contact');}}/>
    <div id="public-page-content" tabIndex={-1} className="scroll-mt-16">{children}</div>
    {project && <Detail items={[project]} index={0} onIndex={()=>{}} onClose={()=>setProject(null)} catName={id=>c.categories.find(cat=>cat.id===id)?.name??'Other'}/>}
    {reel && hasReel && <ShowreelPlayer reel={c.showreel} onClose={()=>setReel(false)}/>}
  </div>;
}
