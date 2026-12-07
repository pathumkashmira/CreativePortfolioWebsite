import { useContent, type Content } from './content';
import { visibleNavigation, NAV_TARGETS } from './navConfig';
import { discoveryDescriptions, discoveryTargets, publicNavigationTargets, publicHref } from './publicNavigation';
import { useCreativeMeta } from './CreativeExperiences';
import { pageKinds, publicPages, kindLabels } from './commercialConfig';

export function FeatureDiscovery({ compact = false }: { compact?: boolean }) {
  const c = useContent();
  const available = publicNavigationTargets(c);
  if (compact && !visibleNavigation(c.navigation, available).some(l => l.target === 'experiences')) return null;
  const links = visibleNavigation(c.navigation, available).filter(l => discoveryTargets.some(t => t === l.target));
  if (!links.length) return null;
  const displayed = compact ? [...links].sort((a,b)=>Number(b.target.startsWith('commercial-')||b.target==='product-studio')-Number(a.target.startsWith('commercial-')||a.target==='product-studio')).slice(0,6) : links;
  return <section aria-labelledby="feature-directory-title" className={compact ? 'mx-auto max-w-[1500px] px-5 py-14 md:px-10' : 'mt-8'}>
    {compact && <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="font-mono text-xs uppercase tracking-widest text-acid">Explore the portfolio</p><h2 id="feature-directory-title" className="mt-2 text-3xl font-semibold md:text-5xl">Discover more.</h2></div><a href="/experiences" className="rounded-full border border-acid/40 px-5 py-3 text-sm text-acid hover:bg-acid hover:text-black">All experiences ↗</a></div>}
    {!compact && <h2 id="feature-directory-title" className="sr-only">Available experiences</h2>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{displayed.map(l=><a key={l.target} href={publicHref(l.href, compact)} className="group flex min-h-36 flex-col justify-between rounded-2xl border border-white/15 bg-panel/80 p-5 transition hover:border-acid focus-visible:outline-2 focus-visible:outline-acid"><span className="font-mono text-[10px] uppercase tracking-widest text-acid">{l.group}</span><span className="mt-3 text-xl font-semibold">{l.label}</span><span className="mt-2 text-sm leading-relaxed text-white/65">{discoveryDescriptions[l.target]}</span><span className="mt-4 text-sm text-acid" aria-hidden="true">Explore ↗</span></a>)}</div>
  </section>;
}
export function ExperiencesPage(){useCreativeMeta('Explore the portfolio');return <main className="mx-auto min-h-screen max-w-[1500px] px-5 pb-24 pt-12 md:px-10"><nav aria-label="Breadcrumb" className="flex gap-3 text-sm"><a href="/" className="text-acid">Home</a><span aria-hidden="true">/</span><span aria-current="page">Experiences</span></nav><h1 className="mt-8 text-4xl font-semibold md:text-7xl">Explore the portfolio.</h1><p className="mt-4 max-w-2xl text-white/70">Find published work, services and available interactive experiences in one place.</p><FeatureDiscovery/><a href="/#contact" className="mt-10 inline-block rounded-full bg-acid px-5 py-3 text-black">Start a project ↗</a></main>}

export function FeatureReadiness({ draft }: { draft: Content }) {
  const targets = publicNavigationTargets(draft);
  const visible = new Set(visibleNavigation(draft.navigation,targets).map(l=>l.target));
  const pages = publicPages(draft.commercial);
  const rows = discoveryTargets.map(target=>({target,label:NAV_TARGETS.find(t=>t.target===target)?.label||target,status:visible.has(target)?'Ready in draft':targets.includes(target)?'Hidden in menu':'Needs content or activation'}));
  return <section className="rounded-xl border border-white/15 bg-panel p-4"><h3 className="text-lg font-semibold">Feature discovery checklist</h3><p className="mt-2 text-sm text-white/60">These statuses reflect the current editor draft, not the live deployment. Publish changes after reviewing them.</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{rows.map(row=><div key={row.target} className="rounded-lg border border-white/10 p-3"><p className="text-sm">{row.label}</p><p className={`mt-1 text-xs ${visible.has(row.target)?'text-acid':'text-white/60'}`}>{row.status}</p></div>)}</div><p className="mt-4 text-sm text-white/60">Eligible commercial pages: {pageKinds.map(k=>`${kindLabels[k]} ${pages.filter(p=>p.kind===k).length}`).join(' · ')}. Configure commercial pages, creative experiences and models in their existing modules, then publish. Menu visibility is managed below.</p></section>;
}
