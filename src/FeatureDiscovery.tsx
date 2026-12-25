import type { Content } from './content';
import { visibleNavigation, NAV_TARGETS } from './navConfig';
import { discoveryTargets, publicNavigationTargets } from './publicNavigation';
import { pageKinds, publicPages, kindLabels } from './commercialConfig';
export function FeatureReadiness({ draft }: { draft: Content }) {
  const targets = publicNavigationTargets(draft);
  const visible = new Set(visibleNavigation(draft.navigation,targets).map(l=>l.target));
  const pages = publicPages(draft.commercial);
  const rows = discoveryTargets.map(target=>({target,label:NAV_TARGETS.find(t=>t.target===target)?.label||target,status:visible.has(target)?'Ready in draft':targets.includes(target)?'Hidden in menu':'Needs content or activation'}));
  return <section className="rounded-xl border border-white/15 bg-panel p-4"><h3 className="text-lg font-semibold">Feature discovery checklist</h3><p className="mt-2 text-sm text-white/60">These statuses reflect the current editor draft, not the live deployment. Publish changes after reviewing them.</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{rows.map(row=><div key={row.target} className="rounded-lg border border-white/10 p-3"><p className="text-sm">{row.label}</p><p className={`mt-1 text-xs ${visible.has(row.target)?'text-acid':'text-white/60'}`}>{row.status}</p></div>)}</div><p className="mt-4 text-sm text-white/60">Eligible commercial pages: {pageKinds.map(k=>`${kindLabels[k]} ${pages.filter(p=>p.kind===k).length}`).join(' · ')}. Configure commercial pages, creative experiences and models in their existing modules, then publish. Menu visibility is managed below.</p></section>;
}
