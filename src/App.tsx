import { FrameNav, Frames } from "./Frames";
import { ShowreelPlayer, showreelSource } from "./Showreel";
import { FaGlobe } from "./SocialIcons";
import { NAV_TARGETS } from "./navConfig";
import { publicUrl } from "./creativeConfig";
import { parseCommercialPath } from "./commercialConfig";
import CommercialLinks from "./CommercialLinks";
import { projectSlugFromPath } from "./projectRoutes";
import {
  CreativeThemeControl,
  JourneyExplorer,
  ExhibitionPage,
  CollectionsPage,
  AssetLibraryPage,
  SinhalaPage,
  PresentationPage,
} from "./CreativeExperiences";
import QuickSearch from "./QuickSearch";
import { NotFound, PrivacyPage, WorkIndex, AboutPage } from "./UtilityPages";
import { AnalyticsTracker } from "./AnalyticsTracker";
import { analyticsAllowed, trackEvent } from "./analytics";
import GlobalNavigation, { useSearchShortcut } from "./GlobalNavigation";
import { publicNavigationTargets } from "./publicNavigation";
import { ExperiencesPage } from "./FeatureDiscovery";
import { MotionProvider } from "./Motion";
import CreativeLab from "./CreativeLab";
import { visibleLabMedia } from "./labExperiments";
import { getLabModels } from "./LabModels";
import { visibleTestimonials } from "./Testimonials";
import { visibleCollaborations } from "./Clients";

import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { LoadBoundary, PageLoading, PageError } from "./Deferred";
import { usePath } from "./router";
import { robotsPolicy, setCanonical } from "./seoPolicy";
import Archive, { Detail } from "./Archive";
import Films from "./Films";

import { Glass, VideoBg, isDirectVideo } from "./Video";
import {
  ContentProvider,
  api,
  useContent,
  useContentCtx,
  useSeo,
  TOOL_GROUPS,
  toolGroup,
  type StudioTool,
  type EducationEntry,
  type Section,
  type Work,
} from "./content";
import { Scramble, SplitTitle } from "./Text";
import { CountUp, Reveal, TiltCard } from "./Fx";
const CommercialPageRoute = lazy(() =>
  import("./CommercialPages").then((m) => ({ default: m.CommercialPageRoute })),
);
const ProductStudioPage = lazy(() =>
  import("./CommercialPages").then((m) => ({ default: m.ProductStudioPage })),
);
const ClientPortal = lazy(() => import("./ClientPortal"));
const ExperimentPages = lazy(() => import("./ExperimentPages"));
const Admin = lazy(() => import("./Admin"));
const CaseStudy = lazy(() => import("./CaseStudy"));
const BlogIndex = lazy(() => import("./Blog").then((m) => ({ default: m.BlogIndex })));
const BlogPost = lazy(() => import("./Blog").then((m) => ({ default: m.BlogPost })));
const LatestPosts = lazy(() => import("./Blog").then((m) => ({ default: m.LatestPosts })));

const isExternal = (u: string) => /^https?:\/\//.test(u);
const prefill = (service: string, message = "") =>
  window.dispatchEvent(new CustomEvent("pk-prefill", { detail: { service, message } }));

/** Stretched link that makes a whole card clickable */
function CardLink({ href, label, onClick }: { href: string; label: string; onClick?: () => void }) {
  return (
    <a
      aria-label={label}
      className="absolute inset-0 z-10 rounded-[inherit]"
      data-hover
      href={href}
      onClick={onClick}
      {...(isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    />
  );
}
function Cta({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <span
      className={`mt-8 inline-flex items-center gap-2 rounded-full border px-5 py-2.5 font-mono text-[11px] uppercase tracking-widest transition ${dark ? "border-current/40 group-hover:bg-current/10" : "border-white/30 group-hover:border-acid group-hover:bg-acid group-hover:text-black"}`}
    >
      {children}
      <span className="transition-transform group-hover:translate-x-1">→</span>
    </span>
  );
}

function Label({ n, children }: { n: string; children: string }) {
  return (
    <p className="mb-5 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-acid">
      <span>{n}</span>
      <span className="h-px w-10 bg-acid/60" />
      <Scramble text={children} />
    </p>
  );
}

function SectionHead({ n, s, className = "" }: { n: string; s: Section; className?: string }) {
  return (
    <div className={className}>
      <Label n={n}>{s.label}</Label>
      {(s.title || s.accent) && (
        <SplitTitle
          accent={s.accent}
          className="max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl"
          title={s.title}
        />
      )}
      {s.intro && <p className="mt-6 max-w-2xl text-white/60">{s.intro}</p>}
    </div>
  );
}

function defaultToolLogo(name: string): { src: string; light?: boolean } | undefined {
  const n = name.trim().toLowerCase();
  const base = "/logos/toolkit/";
  if (/^blender(?:\s|$)/.test(n)) return { src: base + "blender.svg" };
  if (/^(?:adobe\s+)?photoshop\b/.test(n)) return { src: base + "photoshop.svg" };
  if (/^(?:adobe\s+)?illustrator\b/.test(n)) return { src: base + "illustrator.svg" };
  if (/^coreldraw\b/.test(n)) return { src: base + "coreldraw.svg" };
  if (/^figma\b/.test(n)) return { src: base + "figma.svg" };
  if (/^three\.js\b|^three\.js\s*\/|^webgl$/.test(n)) return { src: base + "threejs.svg", light: true };
  if (/^aws\b|^amazon web services\b/.test(n)) return { src: base + "aws.svg", light: true };
  if (/^(?:microsoft\s+)?excel\b|^work smarter with microsoft excel\b/.test(n)) return { src: base + "excel.svg" };
  return undefined;
}

function ToolLogo({ tool, large = false, initials: customInitials }: { tool: StudioTool; large?: boolean; initials?: string }) {
  const fallback = defaultToolLogo(tool.name);
  const src = tool.logo?.trim() || fallback?.src || "";
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const initials = customInitials || tool.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "?";
  const light = tool.logoBackground === "light" || (!tool.logo?.trim() && fallback?.light);
  const background = light ? "bg-white" : tool.logoBackground === "dark" ? "bg-black" : "bg-white/[0.04]";
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-xl border border-white/10 ${large ? "h-16 w-16 p-2.5 sm:h-20 sm:w-20 sm:p-3" : "h-11 w-11 p-2 sm:h-12 sm:w-12"} ${background}`}>
      {src && !failed ? (
        <img alt="" className="h-full w-full object-contain" decoding="async" loading="lazy" onError={() => setFailed(true)} src={src} />
      ) : (
        <span aria-hidden="true" className={`font-mono text-sm font-bold ${light ? "text-black" : "text-acid"}`}>{initials}</span>
      )}
    </div>
  );
}

function ToolTile({ tool }: { tool: StudioTool }) {
  return (
    <article className="group flex min-w-0 items-start gap-3 rounded-xl border border-white/10 bg-panel/70 p-3 transition-colors hover:border-acid/50 sm:p-4">
      <ToolLogo tool={tool} />
      <div className="min-w-0 flex-1 self-center">
        <h4 className="break-words text-sm font-semibold leading-snug sm:text-base">{tool.name}</h4>
        {tool.use && <p className="mt-1 break-words text-xs leading-relaxed text-white/65 sm:text-sm">{tool.use}</p>}
      </div>
    </article>
  );
}

function credentialCards(entries: EducationEntry[]) {
  return entries.filter(e => e.text?.trim()).flatMap(e => {
    // Only split the existing compact training list when there is no explicit institution or logo.
    const details = e.text.trim();
    const chunks = !e.institution && !e.logo && /^training$/i.test(e.label) ? details.split(/\s+·\s+/).filter(Boolean) : [details];
    return chunks.map(text => {
      const inferred = /University of Ruhuna/i.test(text) ? "University of Ruhuna" : /Chartered Accountancy|ICASL|CA Sri Lanka/i.test(text) ? "CA Sri Lanka" : /^AWS\b/i.test(text) ? "Amazon Web Services" : /\bExcel\b/i.test(text) ? "Microsoft Excel" : "";
      const name = e.institution?.trim() || inferred || e.label || "Professional development";
      const initials = inferred === "University of Ruhuna" ? "UOR" : inferred === "CA Sri Lanka" ? "CA" : undefined;
      return { ...e, text, name, initials };
    });
  });
}

function Faq() {
  const { faqs } = useContent();
  const [open, setOpen] = useState(0);
  return (
    <div className="border-b border-white/15">
      {faqs.map(({ question: q, answer: a }, i) => (
        <div className="border-t border-white/15" key={q + i}>
          <button
            aria-expanded={open === i}
            className="flex w-full items-center justify-between gap-6 py-6 text-left text-lg font-semibold transition-colors hover:text-acid md:text-2xl"
            onClick={() => setOpen(open === i ? -1 : i)}
            type="button"
          >
            {q}
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 text-xl transition-transform duration-300 ${open === i ? "rotate-45 bg-acid text-black" : ""}`}
            >
              +
            </span>
          </button>
          <div
            className={`grid transition-[grid-template-rows] duration-500 ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
          >
            <p className="overflow-hidden pr-12 text-white/60 md:text-lg">
              <span className="block pb-6">{a}</span>
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function Site() {
  const { content: c, loaded } = useContentCtx();

  // Secondary sections remain accessible through existing bookmarks and search.
  const [hash,setHash]=useState(location.hash);
  useEffect(()=>{
    const sync=()=>setHash(location.hash);
    window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[]);
  useEffect(() => {
    if (!loaded || !/^#[a-z][a-z0-9-]*$/i.test(location.hash)) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [loaded, hash]);
  const [showreelOpen, setShowreelOpen] = useState(false);

  const openShowreel=()=>{trackEvent("showreel");setShowreelOpen(true)};
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickProject, setQuickProject] = useState<Work | null>(null);
  const openSearch = () => setSearchOpen(true);
  useSearchShortcut(openSearch);
  const reel = c.showreel;
  const hasShowreel = reel.enabled && !!showreelSource(reel.video);
  useSeo(c);
  useEffect(() => {
    if (!analyticsAllowed() || sessionStorage.getItem("pk_tracked")) return;
    sessionStorage.setItem("pk_tracked", "1");
    api("/track", { body: {} }).catch(() => {});
  }, []);

  const labModels = useMemo(() => getLabModels(c), [c.labModels, c.labIncludeBundled]);
  const sections = c.sections.filter(
    (x) =>
      x.show &&
      (x.id !== "clients" || visibleCollaborations(c.collaborations).length > 0) &&
      (x.id !== "testimonials" || visibleTestimonials(c.testimonials).length > 0) &&
      (x.id !== "playground" || labModels.length > 0 || visibleLabMedia(c.labMedia).length > 0),
  );
  const num = (id: string) => String(sections.findIndex((x) => x.id === id) + 1).padStart(2, "0");
  const navigationTargets = publicNavigationTargets(c);

  const render: Record<string, (s: Section) => ReactNode> = {
    films: (s) => <Films key={s.id} n={num(s.id)} s={s} />,
    archive: (s) => <Archive key={s.id} n={num(s.id)} s={s} />,
    blog: (s) => (
      <LoadBoundary
        key={s.id}
        fallback={
          <section id="blog" className="mx-auto max-w-[1500px] px-5 py-24">
            <a className="text-acid underline" href="/blog">
              Read articles →
            </a>
          </section>
        }
      >
        <Suspense
          fallback={
            <section
              id="blog"
              className="mx-auto max-w-[1500px] px-5 py-24 text-white/60"
              role="status"
            >
              Loading articles…
            </section>
          }
        >
          <LatestPosts
            accent={s.accent}
            intro={s.intro}
            key={s.id}
            label={s.label}
            n={num(s.id)}
            title={s.title}
          />
        </Suspense>
      </LoadBoundary>
    ),

    process: (s) => (
      <section className="border-y border-white/10 bg-panel py-28 md:py-40" id="process" key={s.id}>
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <SectionHead n={num(s.id)} s={s} />
          <div className="relative mt-16 grid gap-5 md:grid-cols-4">
            <div className="absolute left-0 right-0 top-[22px] hidden h-px bg-white/15 md:block" />
            {c.process.map(({ title: t, description: d }, i) => (
              <Reveal className="relative" delay={i * 120} key={t + i}>
                <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full border border-acid bg-panel font-mono text-sm text-acid">
                  {i + 1}
                </span>
                <h3 className="mt-6 text-2xl font-semibold">{t}</h3>
                <p className="mt-3 text-white/60">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    ),
    ventures: (s) => (
      <section className="py-28 md:py-40" id="ventures" key={s.id}>
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <SectionHead n={num(s.id)} s={s} />
          <div
            className={`mt-16 grid gap-5 sm:grid-cols-2 ${c.ventures.length >= 3 ? "xl:grid-cols-3" : ""}`}
          >
            {c.ventures
              .filter((v) => v.name.trim())
              .map((v, i) => {
                const hasVideo = !!v.video && isDirectVideo(v.video);
                const accent = v.tone === "accent" && !hasVideo;
                const url = (v.url ?? "").trim();
                const external = /^https?:\/\//i.test(url);
                const linked = external || url === "#contact";
                const logoPlate =
                  v.logoPlate === "light" ? "bg-white" : v.logoPlate === "dark" ? "bg-black" : "";
                return (
                  <Reveal className="h-full min-w-0" delay={(i % 3) * 100} key={`${v.name}-${i}`}>
                    <TiltCard
                      className={`group relative h-full overflow-hidden rounded-3xl border p-5 md:p-7 ${accent ? "border-acid bg-acid text-black" : "border-white/10 bg-panel text-white"}`}
                    >
                      {hasVideo && <VideoBg src={v.video} />}
                      <Glass className="flex h-full min-h-[420px] flex-col" on={hasVideo}>
                        <div className="mb-7 flex h-20 items-center justify-between gap-3">
                          {v.logo ? (
                            <div
                              className={`flex h-full max-w-[80%] items-center rounded-xl ${logoPlate ? `${logoPlate} px-3 py-2` : ""}`}
                            >
                              <img
                                alt={`${v.name} logo`}
                                className="max-h-full w-auto max-w-full object-contain object-left"
                                src={v.logo}
                                loading="lazy"
                                decoding="async"
                              />
                            </div>
                          ) : (
                            <span
                              aria-hidden="true"
                              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border text-2xl font-bold ${accent ? "border-black/20 bg-black/5" : "border-white/15 bg-white/5"}`}
                            >
                              {v.name.trim().slice(0, 2).toUpperCase()}
                            </span>
                          )}
                          <span className="font-mono text-xs text-current/50">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <p
                          className={`font-mono text-[10px] uppercase tracking-widest ${accent ? "text-black/70" : "text-acid"}`}
                        >
                          {v.period}
                        </p>
                        <h3 className="mt-3 break-words text-3xl font-semibold tracking-tight md:text-4xl">
                          {v.name}
                        </h3>
                        <p className="mt-2 text-sm text-current/70">{v.subtitle}</p>
                        <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-current/80 md:text-base">
                          {v.description}
                        </p>
                        {v.showFilxyStats && c.profile.filxyStatsVerified === true && (
                          <div className="mt-7 grid grid-cols-2 gap-3 border-t border-current/20 pt-5 sm:grid-cols-3">
                            {[
                              {
                                label: "Customers",
                                value: c.profile.filxyCustomers,
                                suffix: "+",
                                decimals: 0,
                              },
                              {
                                label: "Orders",
                                value: c.profile.filxyOrders,
                                suffix: "+",
                                decimals: 0,
                              },
                              {
                                label: "Rating",
                                value: c.profile.filxyRating,
                                suffix: "★",
                                decimals: 1,
                              },
                            ].map((stat) => (
                              <div className="min-w-0" key={stat.label}>
                                <b className="block text-xl font-semibold tracking-tight">
                                  <CountUp
                                    to={stat.value}
                                    suffix={stat.suffix}
                                    decimals={stat.decimals}
                                  />
                                </b>
                                <span className="font-mono text-[9px] uppercase tracking-wide text-current/70">
                                  {stat.label}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="mt-auto pt-8">
                          {linked && (
                            <a
                              className={`relative z-10 inline-flex w-full items-center justify-between gap-3 rounded-full border px-4 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${accent ? "border-black/30 hover:bg-black hover:text-white focus-visible:outline-black" : "border-white/25 hover:border-acid hover:bg-acid hover:text-black focus-visible:outline-acid"}`}
                              href={url}
                              {...(external
                                ? { target: "_blank", rel: "noopener noreferrer" }
                                : {})}
                              onClick={
                                url === "#contact"
                                  ? () =>
                                      prefill("Something else", `I'd like to talk about ${v.name}.`)
                                  : undefined
                              }
                              data-hover
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <FaGlobe aria-hidden="true" className="h-4 w-4 shrink-0" />
                                <span className="break-words">
                                  {v.linkLabel || (external ? "Visit website" : "Get in touch")}
                                </span>
                              </span>
                              <span aria-hidden="true" className="shrink-0">
                                ↗
                              </span>
                            </a>
                          )}
                        </div>
                      </Glass>
                    </TiltCard>
                  </Reveal>
                );
              })}
          </div>
        </div>
      </section>
    ),
    toolkit: (s) => {
      const credentials = credentialCards(c.education);
      const groups = TOOL_GROUPS.map(group => ({ group, tools: c.tools.filter(tool => toolGroup(tool) === group) })).filter(item => item.tools.length);
      return (
        <section className="mx-auto max-w-[1500px] px-5 py-24 md:px-10 md:py-36" id="toolkit" key={s.id}>
          <div className="grid min-w-0 items-start gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
            <div className="min-w-0">
              <SectionHead n={num(s.id)} s={s} />
              {groups.length > 0 && (
                <div className="mt-8 flex flex-wrap gap-2 border-t border-white/10 pt-6">
                  {groups.map(({group}) => <span key={group} className="rounded-full border border-white/15 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-white/70">{group}</span>)}
                </div>
              )}
            </div>
            <div className="grid min-w-0 gap-5">
              {groups.map(({group, tools}) => (
                <div className="rounded-2xl border border-white/10 bg-panel/40 p-3 sm:p-5" key={group}>
                  <h3 className="mb-4 flex min-w-0 items-center gap-3 font-mono text-[11px] uppercase tracking-widest text-acid">
                    <span className="h-px w-5 shrink-0 bg-acid/60" />
                    <span className="min-w-0 break-words">{group}</span>
                    <span aria-label={tools.length + " tools"} className="ml-auto shrink-0 text-white/50">{String(tools.length).padStart(2, "0")}</span>
                  </h3>
                  <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                    {tools.map((tool, i) => <ToolTile key={tool.name + "-" + i} tool={tool} />)}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {credentials.length > 0 && (
            <div className="mt-14 border-t border-white/15 pt-10 md:mt-20 md:pt-12">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-acid">Learning &amp; professional development</p>
                  <h3 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Academic &amp; professional foundations.</h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">Education and training that complement my creative practice.</p>
                </div>
              </div>
              <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {credentials.map((entry, i) => (
                  <article key={entry.name + "-" + i} className="flex min-w-0 items-center gap-4 rounded-2xl border border-white/10 bg-panel/65 p-4 transition-colors hover:border-acid/40 sm:p-5">
                    <ToolLogo tool={{ name: entry.name, use: "", logo: entry.logo, logoBackground: entry.logoBackground }} large initials={entry.initials} />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-acid">{entry.label}</p>
                      <h4 className="mt-1 break-words text-base font-semibold leading-snug">{entry.name}</h4>
                      <p className="mt-1 break-words text-sm leading-relaxed text-white/65">{entry.text}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      );
    },
    capabilities: (s) => (
      <section
        className="mx-auto max-w-[1500px] px-5 py-28 md:px-10 md:py-40"
        id="services"
        key={s.id}
        aria-labelledby="cap-title"
      >
        <Reveal>
          <SectionHead n={num(s.id)} s={s} />
        </Reveal>
        <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {c.capabilities.map(({ title: t, description: d, video, link, linkLabel }, i) => (
            <Reveal className="bg-ink" delay={(i % 3) * 80} key={t + i}>
              <article
                className={`group relative h-full overflow-hidden transition-colors ${video ? "p-3" : "p-8 hover:bg-panel"}`}
              >
                {video && <VideoBg src={video} />}
                <Glass className="h-full" on={!!video}>
                  <span className="font-mono text-xs text-acid">0{i + 1}</span>
                  <h3 className="mt-4 text-xl font-semibold">{t}</h3>
                  <p className={`mt-3 ${video ? "text-white/80" : "text-white/60"}`}>{d}</p>
                  <span className="mt-6 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-white/70 transition group-hover:text-acid">
                    {linkLabel || (link ? "Learn more" : "Request a quote")}{" "}
                    <span className="transition-transform group-hover:translate-x-1">→</span>
                  </span>
                </Glass>
                <CardLink
                  href={link || "#contact"}
                  label={`${t}: ${linkLabel || (link ? "Learn more" : "Request a quote")}`}
                  onClick={
                    link
                      ? undefined
                      : () => prefill(t, `Hi, I'm interested in ${t.toLowerCase()}. `)
                  }
                />
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    ),
    pricing: (s) => (
      <section className="border-t border-white/10 bg-panel py-28 md:py-40" id="pricing" key={s.id}>
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <Reveal>
            <SectionHead n={num(s.id)} s={s} />
          </Reveal>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {c.services.map(({ name: n, price: p, turnaround: t, video, link, linkLabel }, i) => (
              <Reveal className="h-full" delay={i * 120} key={n + i}>
                <TiltCard
                  className={`group relative h-full overflow-hidden rounded-3xl border border-white/10 bg-ink transition-colors hover:border-acid/60 ${video ? "p-3" : "p-8"}`}
                >
                  {video && <VideoBg src={video} />}
                  <Glass className="flex h-full flex-col justify-between" on={!!video}>
                    <div>
                      <span className="font-mono text-xs text-acid">0{i + 1}</span>
                      <h3 className="mt-3 text-2xl font-semibold leading-tight">{n}</h3>
                    </div>
                    <div className="mt-16">
                      <p className="font-mono text-xs uppercase tracking-widest text-white/50">
                        Starting from
                      </p>
                      <p className="text-6xl font-semibold tracking-tight">{p}</p>
                      <p className="mt-2 font-mono text-xs uppercase tracking-widest text-acid">
                        {t}
                      </p>
                      <Cta>{linkLabel || (link ? "View offer" : "Get a quote")}</Cta>
                    </div>
                  </Glass>
                  <CardLink
                    href={link || "#contact"}
                    label={`${n}: ${linkLabel || (link ? "View offer" : "Get a quote")}`}
                    onClick={
                      link
                        ? undefined
                        : () => prefill(n, `Hi, I'd like a quote for ${n.toLowerCase()}. `)
                    }
                  />
                </TiltCard>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <p className="mt-10 max-w-3xl text-sm text-white/55 md:text-base">{c.servicesNote}</p>
            <div className="mt-6">
              <CommercialLinks />
            </div>
          </Reveal>
        </div>
      </section>
    ),
    playground: (s) => (
      <section
        id="playground"
        key={s.id}
        className="mx-auto max-w-[1500px] scroll-mt-24 px-5 py-20 md:px-10 md:py-28"
      >
        <SectionHead n={num(s.id)} s={s} />
        <CreativeLab accent={c.theme.accent} models={labModels} media={c.labMedia} />
      </section>
    ),
    faq: (s) => (
      <section className="mx-auto max-w-[1500px] px-5 py-28 md:px-10 md:py-40" id="faq" key={s.id}>
        <div className="grid gap-12 md:grid-cols-[0.8fr_1.2fr]">
          <SectionHead n={num(s.id)} s={s} />
          <Reveal delay={100}>
            <Faq />
          </Reveal>
        </div>
      </section>
    ),
    journey: (s) => (
      <section className="mx-auto max-w-[1500px] border-t border-white/10 px-5 py-24 md:px-10 md:py-36" id="journey" key={s.id}>
        <Reveal>
          <SectionHead n={num(s.id)} s={{...s, title:s.title || "Always evolving.", accent:s.accent || "Always creating.", intro:s.intro || "A journey through creative work, entrepreneurship and technology — with notes from the process along the way."}} />
        </Reveal>
        <div className="mt-10 grid min-w-0 items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14">
          <div className="min-w-0">
            <div className="mb-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-acid">01 / Career &amp; milestones</p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">My professional journey.</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/65">Roles, ventures and creative experience over time.</p>
            </div>
            <JourneyExplorer entries={c.journey} ventures={c.ventures} />
          </div>
          <aside className="min-w-0 rounded-3xl border border-white/10 bg-panel/40 p-4 sm:p-7" aria-label="Writing and insights">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-acid">02 / Writing &amp; insights</p>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Notes from the studio.</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/65">Articles and ideas on creative practice, tools and technology.</p>
            <div className="mt-6 grid gap-3">
              {c.articles.filter(a=>a.title?.trim()).map(({date,title,readTime,url},i)=>{
                const href=publicUrl(url);
                const meta=[date,readTime?(/\bread\b/i.test(readTime)?readTime:readTime+" read"):""].filter(Boolean).join(" · ");
                const inner=(
                  <>
                    <div className="flex min-w-0 items-center justify-between gap-3">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-acid">{String(i+1).padStart(2,"0")} / Article</span>
                      {href&&<span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-acid transition-colors group-hover:bg-acid group-hover:text-black">↗</span>}
                    </div>
                    <h4 className="mt-3 break-words text-base font-semibold leading-snug sm:text-lg">{title}</h4>
                    {meta&&<p className="mt-3 break-words font-mono text-[11px] text-white/60">{meta}</p>}
                    {!href&&<p className="mt-2 text-xs text-white/50">Link not available</p>}
                  </>
                );
                const style="group block min-w-0 rounded-2xl border border-white/10 bg-ink/60 p-4 sm:p-5";
                return href?<a key={title+i} href={href} target={href.startsWith("https://")?"_blank":undefined} rel="noopener noreferrer" className={style+" transition-colors hover:border-acid/50 focus-visible:outline-2 focus-visible:outline-acid"}>{inner}</a>:<article key={title+i} className={style}>{inner}</article>;
              })}
            </div>
            <a href="/blog" className="mt-6 inline-flex items-center gap-3 rounded-full border border-acid/40 px-5 py-3 text-sm font-semibold text-acid transition-colors hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid">Explore the journal <span aria-hidden="true">→</span></a>
          </aside>
        </div>
      </section>
    ),
  };

  const target=NAV_TARGETS.find(t=>"#"+t.anchor===hash)?.target;
  const extra=sections.find(s=>s.id===target);
  return (
    <main className="relative overflow-x-clip">
      <a
        href="#top"
        className="site-skip-link"
        onClick={(e) => {
          e.preventDefault();
          const target = document.getElementById("top");
          target?.focus({ preventScroll: true });
          target?.scrollIntoView({ behavior: "instant" });
        }}
      >
        Skip to main content
      </a>

      <FrameNav available={navigationTargets} onSearch={openSearch} />
      <QuickSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        available={navigationTargets}
        showreel={hasShowreel}

        onShowreel={openShowreel}
        onProject={setQuickProject}
        onService={(service) => {
          prefill(service, `Hi, I'm interested in ${service}.`);
          location.hash = "#contact";
          document.getElementById("contact")?.scrollIntoView();
        }}
      />
      {quickProject && (
        <Detail
          items={[quickProject]}
          index={0}
          onIndex={() => {}}
          onClose={() => setQuickProject(null)}
          catName={(id) => c.categories.find((cat) => cat.id === id)?.name ?? "Other"}
        />
      )}

      {showreelOpen&&hasShowreel&&<ShowreelPlayer reel={reel} onClose={()=>setShowreelOpen(false)}/>}
      <Frames play={openShowreel} hasReel={hasShowreel} onPreview={setQuickProject}>
        {extra && render[extra.id]?.(extra)}
      </Frames>
    </main>
  );
}

function ThemeApplier() {
  const { theme } = useContent();
  useEffect(() => {
    document.documentElement.style.setProperty("--site-base-accent", theme.accent);
    document.documentElement.dataset.font = theme.font;
    document.documentElement.style.setProperty(
      "--glass-a",
      String((theme.glassOpacity ?? 55) / 100),
    );
    document.documentElement.style.setProperty("--glass-blur", `${theme.glassBlur ?? 16}px`);
    document.documentElement.style.setProperty("--video-dim", String((theme.videoDim ?? 25) / 100));
  }, [theme]);
  return null;
}

function AdminMeta({ children }: { children: ReactNode }) {
  useEffect(() => {
    const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previous = document.title;
    if (robots) robots.content = robotsPolicy(true);
    setCanonical("");
    document.title = "Portfolio Admin";
    return () => {
      if (robots) robots.content = robotsPolicy();
      document.title = previous;
    };
  }, []);
  return children;
}

const isAdminRoute = () => location.hash.startsWith("#/admin");

export default function App() {
  const [admin, setAdmin] = useState(isAdminRoute());
  const path = usePath();
  useEffect(() => {
    const f = () => setAdmin(isAdminRoute());
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const pathname = path.split("?")[0].replace(/\/+$/, "");
  let slug = "";
  if (pathname.startsWith("/blog/")) {
    try {
      slug = decodeURIComponent(pathname.slice(6));
    } catch {
      slug = pathname.slice(6);
    }
  }
  const project = projectSlugFromPath(path);
  const commercialRoute = parseCommercialPath(pathname);
  const labRoute = pathname === "/lab" || pathname.startsWith("/lab/");
  const page = admin ? (
    <AdminMeta>
      <Admin />
    </AdminMeta>
  ) : labRoute ? (
    <ExperimentPages key={pathname} pathname={pathname} />
  ) : commercialRoute ? (
    <CommercialPageRoute {...commercialRoute} />
  ) : pathname === "/product-studio" ? (
    <ProductStudioPage />
  ) : project !== null ? (
    <CaseStudy key={project} slug={project} />
  ) : pathname === "/experiences" ? (
    <ExperiencesPage />
  ) : pathname === "/about" ? (
    <AboutPage />
  ) : pathname === "/work" ? (
    <WorkIndex />
  ) : pathname === "/blog" ? (
    <BlogIndex />
  ) : slug ? (
    <BlogPost key={slug} slug={slug} />
  ) : pathname === "/exhibition" ? (
    <ExhibitionPage />
  ) : pathname === "/collections" ? (
    <CollectionsPage />
  ) : pathname === "/assets-library" ? (
    <AssetLibraryPage />
  ) : pathname === "/si" ? (
    <SinhalaPage />
  ) : pathname === "/presentation" ? (
    <PresentationPage />
  ) : pathname === "/client-portal" ? (
    <ClientPortal />
  ) : pathname === "/privacy" ? (
    <PrivacyPage />
  ) : !pathname ? (
    <Site />
  ) : (
    <NotFound />
  );
  const withNav = !admin && pathname !== "/client-portal" && (!!pathname || project !== null);
  const publicPage = withNav ? <GlobalNavigation>{page}</GlobalNavigation> : page;
  return (
    <ContentProvider>
      <ThemeApplier />
      {!admin && pathname !== "/client-portal" && <AnalyticsTracker path={path} />}
      <MotionProvider
        enabled={!admin && pathname !== "/client-portal"}
        displayOptions={<CreativeThemeControl enabled={!admin && pathname !== "/client-portal"} />}
      >
        <LoadBoundary key={`${admin ? "admin" : path}`} fallback={<PageError />}>
          <Suspense fallback={<PageLoading />}>
            {publicPage}
          </Suspense>
        </LoadBoundary>
      </MotionProvider>
    </ContentProvider>
  );
}
