import {TestimonialGrid} from "./Testimonials";
import {projectTestimonials} from "./testimonialProjects";
import {publicProjectPresentation} from "./prestigePresentation";
import {PrestigeFilm,PrestigeStills,prestigeTheme} from "./PrestigeCampaignView";
import {isPrestige} from "./prestigeCampaign";
import { isAcademicWork } from "./workClassification";
import RenderCompare from "./RenderCompare";
import { coverImageProps } from "./coverImages";
import { trackEvent } from "./analytics";
import { robotsPolicy, setCanonical } from "./seoPolicy";
import { absoluteUrl, canonicalUrl, siteOrigin } from "./seoUrls";
import { useEffect, useMemo, useRef, useState } from "react";
import { projectHref, useContentCtx, type Work } from "./content";
import {InlineVideo} from "./InlineVideo";
import {MediaGallery,galleryItems} from "./MediaGallery";
import {ProjectGallery} from "./ProjectGallery";

const button = "inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-medium transition hover:border-acid hover:text-acid focus-visible:outline-2 focus-visible:outline-acid";
const label = "font-mono text-xs uppercase tracking-[0.18em] text-acid";

function CaseMedia({work}:{work:Work}){
  if(!work.image&&!work.video)return null;
  return <div className={`grid min-w-0 items-start gap-4 ${work.image&&work.video?"lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]":""}`}>
    {work.video&&<InlineVideo src={work.video} poster={work.image} title={work.title}/>}
    {work.image&&<figure className="overflow-hidden rounded-2xl border border-white/10 bg-black"><img {...coverImageProps(work.image,"(min-width:1280px) 60vw, 100vw")} alt={`${work.title} — project cover`} className="max-h-[75vh] w-full object-contain" fetchPriority="high"/></figure>}
  </div>;
}

function useCaseMeta(work: Work | undefined, loaded: boolean, siteUrl: string, name: string, fallbackImage: string) {
  useEffect(() => {
    if (!loaded) return;
    const cleanups: (() => void)[] = [];
    const previousTitle = document.title;
    document.title = work ? `${work.title} | ${name} — Portfolio` : `Project not found | ${name}`;
    const set = (attribute: "name" | "property", key: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      const existing = !!el;
      if (!el) { el = document.createElement("meta"); el.setAttribute(attribute, key); document.head.appendChild(el); }
      const old = el.getAttribute("content");
      el.content = value;
      cleanups.push(() => { if (!existing) el!.remove(); else if (old === null) el!.removeAttribute("content"); else el!.content = old; });
    };
    const description = (work?.caseBrief || work?.description || "Explore the portfolio.").replace(/\s+/g, " ").slice(0, 160);
    const origin = siteOrigin(siteUrl, location.origin);
    const absolute = (path: string) => absoluteUrl(path, origin);
    const canonical = canonicalUrl(work ? projectHref(work) : location.pathname + location.search, origin);
    const image = absolute(work?.shareImage || "") || absolute(work?.image || "") || absolute(fallbackImage) || absolute("/works/1.png");
    set("name", "description", description);
    set("property", "og:title", document.title);
    set("property", "og:description", description);
    set("property", "og:url", canonical);
    set("property", "og:type", "website");
    set("name", "twitter:title", document.title);
    set("name", "twitter:description", description);
    if (image) {
      const abs = absolute(image);
      set("property", "og:image", abs); set("name", "twitter:image", abs); set("property", "og:image:alt", work?.title || name);
    }
    set("name", "robots", robotsPolicy(!work));
    const ld = document.head.querySelector('script[type="application/ld+json"]');
    if (ld) {
      const before = ld.textContent;
      ld.textContent = work ? JSON.stringify({ "@context": "https://schema.org", "@type": "CreativeWork", name: work.title, description, url: canonical, ...(image ? { image: absolute(image) } : {}), creator: { "@type": "Person", name } }) : "";
      cleanups.push(() => { ld.textContent = before; });
    }
    setCanonical(work ? canonical : "");
    return () => { document.title = previousTitle; cleanups.reverse().forEach(fn => fn()); };
  }, [work, loaded, siteUrl, name, fallbackImage]);
}

export default function CaseStudy({ slug }: { slug: string }) {
  const { content: c, loaded } = useContentCtx();
  const works = c.works.filter(w => w.visible && !isAcademicWork(w) && w.caseStudyEnabled !== false);
  const originalWork = works.find(w => w.slug === slug);
  const work = useMemo(()=>originalWork ? publicProjectPresentation(originalWork) : undefined,[originalWork]);
  const moved = loaded && c.sections.some(s => s.id === "about" && s.show) && c.works.some(w => w.visible && isAcademicWork(w) && w.slug === slug);
  useEffect(() => { if (moved) location.replace("/about#education"); }, [moved]);
  const tracked = useRef(false);
  useEffect(() => { if (loaded && work && !tracked.current) { tracked.current = true; trackEvent("project", work.slug || ""); } }, [loaded, work]);
  const name = `${c.hero.first} ${c.hero.last}`;
  useCaseMeta(work, loaded, c.seo.siteUrl, name, c.seo.ogImage);
  const [share, setShare] = useState("");
  const shareLink = work ? new URL(projectHref(work), location.origin).href : "";
  const copy = async () => {
    try { await navigator.clipboard.writeText(shareLink); setShare("Link copied."); }
    catch { setShare("Copy the project URL below."); }
  };
  const back = "/work";
  const blocks = work ? [
    ["Project overview", work.description], ["The brief", work.caseBrief],
    ["Creative direction", work.caseDirection], ["Production process", work.caseProcess],
    ["Final outcome", work.caseOutcome],
  ].filter(([, body]) => body?.trim()) : [];
  const details = work ? [
    ["Category", c.categories.find(cat => cat.id === work.category)?.name], ["Year", work.year],
    ["Client / context", work.caseClient], ["My role", work.caseRole], ["Tools / renderer", work.renderer],
    ["Deliverables", work.caseDeliverables], ["Location", work.location], ["Geometry", work.polygons],
  ].filter(([, val]) => val?.trim()) : [];
  const next = work && works.length>1 ? works[(works.indexOf(originalWork!)+1)%works.length] : undefined;
  const related = work ? works.filter(w => w.slug !== work.slug).sort((a,b) => Number(b.category === work.category) - Number(a.category === work.category)).slice(0,3) : [];
  if (moved) return <main className="mx-auto max-w-3xl px-5 py-24"><h1 className="text-3xl font-semibold">Education &amp; qualifications</h1><a href="/about#education" className="mt-5 inline-block text-acid underline">This entry has moved to the professional profile →</a></main>;
  return (
    <main className="frame-case min-h-screen text-white">
      {work?.image && !isPrestige(work) && <div className="frame-tint" aria-hidden="true">
        <img {...coverImageProps(work.image, "50vw")} alt="" />
      </div>}
      <div className="mx-auto max-w-[1500px] px-5 pt-6 md:px-10"><a className="font-mono text-xs uppercase tracking-wider text-acid hover:underline" href={back}>← All work</a></div>
      {!loaded ? <p className="mx-auto max-w-5xl px-5 py-24 text-white/60" role="status">Loading project…</p> : !work ? (
        <section className="mx-auto max-w-3xl px-5 py-24"><p className={label}>Portfolio / 404</p><h1 className="mt-5 text-4xl font-semibold md:text-6xl">Project not found.</h1><p className="mt-5 text-white/65">This project may have been renamed or unpublished.</p><a className={`${button} mt-8`} href={back}>Return to portfolio ↗</a></section>
      ) : (
        <article style={isPrestige(work)?prestigeTheme:undefined} className="mx-auto max-w-[1500px] px-5 pb-24 pt-12 md:px-10 md:pt-24">
          {!isPrestige(work)&&<div className="mb-8 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <div className="min-w-0"><p className={label}>Selected work / {c.categories.find(cat => cat.id === work.category)?.name || "Project"}</p><h1 className="mt-5 break-words text-4xl font-semibold leading-[1.03] tracking-tight sm:text-5xl md:text-7xl">{work.title}</h1>{work.subtitle && <p className="mt-4 text-lg text-white/65">{work.subtitle}</p>}</div>
            <div className="flex flex-col items-start gap-2 md:items-end"><button className={button} onClick={copy} type="button">Copy project link ↗</button>{share && <p className="text-xs text-acid" role="status">{share}</p>}{share.startsWith("Copy") && <input aria-label="Project URL" className="w-full max-w-xs rounded-lg border border-white/15 bg-panel p-2 text-xs" readOnly value={shareLink} onFocus={e=>e.target.select()} />}</div>
          </div>}
          {isPrestige(work)?<PrestigeFilm work={work}/>:<CaseMedia key={work.slug} work={work} />}
          <RenderCompare key={`compare-${work.slug}`} before={work.compareBefore} after={work.compareAfter} beforeLabel={work.compareBeforeLabel || "Before"} afterLabel={work.compareAfterLabel || "After"} />
          {details.length > 0 && <dl className="mt-8 grid gap-5 rounded-2xl border border-white/10 bg-panel/70 p-5 sm:grid-cols-2 lg:grid-cols-4 md:p-8">{details.map(([key,val]) => <div key={key} className="min-w-0"><dt className="font-mono text-[10px] uppercase tracking-widest text-white/45">{key}</dt><dd className="mt-2 break-words text-sm font-medium">{val}</dd></div>)}</dl>}
          {!isPrestige(work)&&<div className="mx-auto mt-16 max-w-5xl space-y-12 md:mt-24">{blocks.map(([heading,body],i) => <section className="grid gap-4 border-t border-white/10 pt-8 md:grid-cols-[0.7fr_1.3fr]" key={heading}><h2 className="text-2xl font-semibold tracking-tight"><span className={`${label} mr-3`}>{String(i+1).padStart(2,"0")}</span>{heading}</h2><p className="whitespace-pre-line break-words leading-relaxed text-white/70 md:text-lg">{body}</p></section>)}</div>}
          {isPrestige(work)&&<PrestigeStills work={work}/>}
          {[{ title:"Behind the scenes", images:work.caseProcessImages }, ...(isPrestige(work)?[]:[{title:"Project gallery",images:work.gallery}])].map(group => {
            const images = (group.images ?? []).filter(Boolean); if (!images.length) return null;
            return <section className="mt-16 md:mt-24" key={group.title}><h2 className="mb-6 text-3xl font-semibold tracking-tight">{group.title}<span className="text-acid">.</span></h2><MediaGallery items={galleryItems(images,work.title+" — "+group.title)}/></section>;
          })}
          {projectTestimonials(c.testimonials,work).length>0&&<section id="client-feedback" className="mt-16 min-w-0 border-t border-white/15 pt-8 md:mt-24 md:pt-12">
            <p className={label}>Client feedback / In their words</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">The client’s perspective.</h2>
            <TestimonialGrid entries={projectTestimonials(c.testimonials,work)}/>
          </section>}
          {work.link && /^https?:\/\//i.test(work.link) && <a className={`${button} mt-8`} href={work.link} rel="noopener noreferrer" target="_blank">{work.linkLabel || "View original project"} ↗</a>}
          <section className="mt-20 rounded-3xl border border-white/10 bg-panel/70 p-6 md:p-10"><p className={label}>{c.profile.available ? "Available for creative projects" : "Project inquiries"}</p><h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">Have something in mind?</h2><a className="mt-6 inline-flex rounded-full bg-acid px-6 py-3 text-sm font-semibold text-black transition hover:bg-white" href="/#contact">Start a project ↗</a></section>
          {next && <a className="frame-next" href={projectHref(next)}>
            <small className="frame-label">Next project</small>{next.title} ↗
          </a>}
          {related.length > 0 && <section className="mt-20"><h2 className="mb-6 text-3xl font-semibold">Explore more work.</h2><ProjectGallery items={related} categoryName={id=>c.categories.find(cat=>cat.id===id)?.name||"Project"}/></section>}
        </article>
      )}
      <footer className="border-t border-white/10 px-5 py-8 text-center text-xs text-white/50">© {new Date().getFullYear()} {name} · <a href="/" className="hover:text-acid">pethum.dev</a> · <a className="hover:text-acid" href="/privacy">Privacy</a></footer>
    </main>
  );
}
