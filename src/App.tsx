import { isAcademicWork } from "./workClassification";
import { publicUrl } from "./creativeConfig";
import { parseCommercialPath } from "./commercialConfig";
import CommercialLinks from "./CommercialLinks";
import { projectSlugFromPath } from "./projectRoutes";
import {
  CreativeLinks,
  CreativeThemeControl,
  JourneyExplorer,
  ExhibitionPage,
  CollectionsPage,
  AssetLibraryPage,
  SinhalaPage,
  PresentationPage,
} from "./CreativeExperiences";
import QuickSearch from "./QuickSearch";
import FitHeroName from "./FitHeroName";
import AboutPortrait from "./AboutPortrait";
import { coverImageProps } from "./coverImages";
import { NotFound, PrivacyPage, WorkIndex, AboutPage } from "./UtilityPages";
import { AnalyticsTracker, AnalyticsPrivacy } from "./AnalyticsTracker";
import { analyticsAllowed, trackEvent } from "./analytics";
import Navigation from "./Navigation";
import GlobalNavigation, { useSearchShortcut } from "./GlobalNavigation";
import { publicNavigationTargets } from "./publicNavigation";
import { FeatureDiscovery, ExperiencesPage } from "./FeatureDiscovery";
import { MotionProvider, useReducedMotion } from "./Motion";
import { ResourceCards, ResourceFooterLinks } from "./Resources";
import CreativeLab from "./CreativeLab";
import { visibleLabMedia } from "./labExperiments";
import { getLabModels } from "./LabModels";
import { heroAssetAllowed } from "./sceneAssetPolicy";
import { TestimonialGrid, visibleTestimonials } from "./Testimonials";
import { CollaborationGrid, visibleCollaborations } from "./Clients";

import { ShowreelPlayer, ShowreelSection, ShowreelTrigger, showreelSource } from "./Showreel";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DeferredHero, LoadBoundary, PageLoading, PageError } from "./Deferred";
import { usePath } from "./router";
import { robotsPolicy, setCanonical } from "./seoPolicy";
import ProjectInquiry from "./ProjectInquiry";

import Archive, { Detail } from "./Archive";
import Films from "./Films";

import { AutoVideo, Glass, VideoBg, isDirectVideo } from "./Video";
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
import { Scramble, SplitTitle, Typewriter } from "./Text";
import { Cursor, CountUp, Reveal, ScrollBar, TiltCard } from "./Fx";
import {
  type IconType,
  FaLinkedinIn,
  FaFacebookF,
  FaInstagram,
  FaYoutube,
  FaBehance,
  FaArtstation,
  FaGithub,
  FaXTwitter,
  FaTiktok,
  FaWhatsapp,
  FaEnvelope,
  FaGlobe,
  FaCube,
  FaDribbble,
  SiFiverr,
} from "./SocialIcons";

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

const socialIcons: Record<string, IconType> = {
  linkedin: FaLinkedinIn,
  facebook: FaFacebookF,
  instagram: FaInstagram,
  youtube: FaYoutube,
  behance: FaBehance,
  artstation: FaArtstation,
  github: FaGithub,
  fiverr: SiFiverr,
  twitter: FaXTwitter,
  x: FaXTwitter,
  "x / twitter": FaXTwitter,
  tiktok: FaTiktok,
  cgtrader: FaCube,
  dribbble: FaDribbble,
  whatsapp: FaWhatsapp,
  email: FaEnvelope,
};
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

function Marquee({ items, rev = false }: { items: string[]; rev?: boolean }) {
  const reduced = useReducedMotion();
  if (reduced)
    return (
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 px-5 font-semibold text-xl md:text-2xl">
        {items.map((w, i) => (
          <span key={i}>
            {w}{" "}
            <span className="text-acid" aria-hidden="true">
              ✦
            </span>
          </span>
        ))}
      </div>
    );
  return (
    <div className="overflow-hidden">
      <div className={`marquee ${rev ? "rev" : ""}`}>
        {[...items, ...items, ...items, ...items].map((w, i) => (
          <span
            className={`flex items-center gap-8 whitespace-nowrap pr-8 text-4xl font-semibold tracking-tight md:text-6xl ${i % 2 ? "outline" : ""}`}
            key={i}
          >
            {w} <span className="text-lg text-acid">✦</span>
          </span>
        ))}
      </div>
    </div>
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

/** Pinned section: vertical scroll drives a horizontal gallery on desktop */
function Gallery({ n, s }: { n: string; s: Section }) {
  const { works: allWorks, categories } = useContent();
  const reduced = useReducedMotion();
  const works = allWorks.filter((w) => w.visible && !isAcademicWork(w) && w.featured);
  const outer = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLElement | null)[]>([]);
  const [playing, setPlaying] = useState<number | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduced || !works.length) {
      if (track.current) track.current.style.transform = "";
      imgs.current.forEach((im) => {
        if (im) im.style.transform = "";
      });
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const o = outer.current,
        t = track.current;
      if (!o || !t) return;
      if (window.innerWidth < 768) {
        t.style.transform = "";
        imgs.current.forEach((im) => im && (im.style.transform = ""));
        return;
      }
      const total = Math.max(1, o.offsetHeight - window.innerHeight);
      const p = Math.min(Math.max(-o.getBoundingClientRect().top / total, 0), 1);
      const max = Math.max(0, t.scrollWidth - window.innerWidth);
      t.style.transform = `translate3d(${-p * max}px,0,0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      setActive(Math.min(works.length - 1, Math.max(0, Math.floor(p * works.length * 0.999))));
      imgs.current.forEach((im) => {
        if (!im) return;
        const r = im.parentElement!.getBoundingClientRect();
        const off = (r.left + r.width / 2 - window.innerWidth / 2) / window.innerWidth;
        im.style.transform = `translate3d(${-off * 90}px,0,0) scale(1.18)`;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [works.length, reduced]);

  if (!works.length) return null;

  return (
    <section id="work">
      <div className="mx-auto flex max-w-[1500px] justify-end px-5 pt-4 md:px-10">
        <a
          href="/work"
          className="font-mono text-xs uppercase tracking-widest text-acid hover:underline"
        >
          All case studies ↗
        </a>
      </div>
      <div
        className={reduced ? "relative" : "relative md:h-[calc(var(--n)*90vh+50vh)]"}
        ref={outer}
        style={{ ["--n" as string]: works.length }}
      >
        <div className={reduced ? "" : "md:sticky md:top-0 md:h-screen md:overflow-hidden"}>
          <div
            className={
              reduced
                ? "mx-auto grid max-w-[1500px] gap-10 px-5 py-24 md:grid-cols-2 md:px-10"
                : "flex flex-col gap-10 px-5 py-24 md:h-full md:w-max md:flex-row md:items-center md:gap-14 md:px-[8vw] md:py-0"
            }
            ref={track}
          >
            <div
              className={
                reduced
                  ? "w-full md:col-span-2"
                  : "w-full whitespace-normal md:w-[34vw] md:shrink-0"
              }
            >
              <SectionHead n={n} s={s} />
              <p
                className={
                  reduced
                    ? "hidden"
                    : "mt-10 hidden items-center gap-3 font-mono text-xs uppercase tracking-widest text-white/50 md:flex"
                }
              >
                Keep scrolling <span className="inline-block animate-pulse">→</span>
              </p>
            </div>

            {works.map((w, i) => (
              <article
                aria-label={`View details: ${w.title}`}
                className={
                  reduced
                    ? "slide min-w-0 w-full cursor-pointer whitespace-normal"
                    : "slide w-full cursor-pointer whitespace-normal md:w-[58vw] md:shrink-0"
                }
                data-hover
                key={w.title + i}
                onClick={() => setPlaying(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setPlaying(i);
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <div
                  className={`relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-panel ${reduced ? "" : "md:aspect-auto md:h-[54vh]"}`}
                >
                  {isDirectVideo(w.video) ? (
                    <AutoVideo
                      className="absolute inset-0 h-full w-full object-cover md:will-change-transform"
                      poster={w.image}
                      refCb={(el) => {
                        imgs.current[i] = el;
                      }}
                      src={w.video!}
                    />
                  ) : (
                    <img
                      alt={`${w.title} — 3D render by Pethum Kashmira`}
                      className="absolute inset-0 h-full w-full object-cover md:will-change-transform"
                      loading="lazy"
                      ref={(el) => {
                        imgs.current[i] = el;
                      }}
                      {...coverImageProps(w.image, "(min-width: 768px) 58vw, 100vw")}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span className="absolute left-5 top-5 font-mono text-xs tracking-widest text-white/80">
                    {String(i + 1).padStart(2, "0")} / {String(works.length).padStart(2, "0")}
                  </span>
                  {w.highlight && (
                    <span className="hl-badge absolute left-5 top-12">★ {w.highlight}</span>
                  )}
                  <span className="absolute right-5 top-5 rounded-full border border-white/30 bg-black/30 px-3 py-1 font-mono text-[10px] uppercase tracking-widest backdrop-blur">
                    {w.renderer}
                  </span>
                  {w.video && (
                    <button
                      aria-label={`Play video: ${w.title}`}
                      className="glass absolute bottom-5 right-5 flex items-center gap-2 rounded-full px-4 py-2 font-mono text-[11px] uppercase tracking-widest transition hover:bg-acid hover:text-black"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPlaying(i);
                      }}
                      type="button"
                    >
                      <span className="text-sm">▶</span> Watch
                    </button>
                  )}
                  <span className="absolute bottom-5 left-5 rounded-full bg-acid px-4 py-1.5 font-mono text-[11px] font-medium uppercase tracking-widest text-black">
                    {w.polygons}
                  </span>
                </div>
                <div className="mt-5 flex items-start justify-between gap-8">
                  <div className="max-w-xl">
                    <h3 className="text-2xl font-semibold tracking-tight md:text-3xl">{w.title}</h3>
                    <div className="slide-line mt-3 h-px w-full bg-acid" />
                    <p className="mt-3 text-sm text-white/60 md:text-base">{w.description}</p>
                  </div>
                  <span className="flex flex-col items-end gap-2 font-mono text-sm text-acid">
                    {w.year}
                    <span className="slide-more text-[11px] uppercase tracking-widest text-white/60">
                      View details ↗
                    </span>
                  </span>
                </div>
              </article>
            ))}
            <div className={reduced ? "hidden" : "hidden w-[20vw] shrink-0 md:block"} />
          </div>

          <div
            className={
              reduced
                ? "hidden"
                : "pointer-events-none absolute inset-x-[8vw] bottom-8 hidden items-center gap-5 md:flex"
            }
          >
            <span className="font-mono text-xs text-white/60">
              {String(active + 1).padStart(2, "0")}
            </span>
            <div className="h-px flex-1 bg-white/15">
              <div
                className="h-full origin-left bg-acid"
                ref={bar}
                style={{ transform: "scaleX(0)" }}
              />
            </div>
            <span className="font-mono text-xs text-white/60">
              {String(works.length).padStart(2, "0")}
            </span>
          </div>
        </div>
      </div>
      {playing !== null && works[playing] && (
        <Detail
          catName={(id) => categories.find((c) => c.id === id)?.name ?? "Other"}
          index={playing}
          items={works}
          onClose={() => setPlaying(null)}
          onIndex={setPlaying}
        />
      )}
    </section>
  );
}

// Bundled brand marks are used only when the CMS has no custom logo.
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

function ScrollText({ text, compact = false }: { text: string; compact?: boolean }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");
  useEffect(() => {
    if (reduced) return;
    const f = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(
        Math.max((window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.35), 0),
        1,
      );
      const n = p * words.length;
      el.querySelectorAll<HTMLElement>("span").forEach((w, i) => {
        w.style.opacity = String(0.18 + Math.min(Math.max(n - i, 0), 1) * 0.82);
      });
    };
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, [words.length, reduced]);
  return (
    <p
      className={`font-semibold leading-[1.15] tracking-tight ${compact ? "text-2xl md:text-3xl xl:text-4xl" : "text-3xl md:text-5xl lg:text-6xl"}`}
      ref={ref}
    >
      {words.map((w, i) => (
        <span
          className="transition-opacity duration-200"
          key={i}
          style={{ opacity: reduced ? 1 : 0.18 }}
        >
          {w}{" "}
        </span>
      ))}
    </p>
  );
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

function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const f = () => setShow(window.scrollY > 900);
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <a
      aria-label="Back to top"
      className={`fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-acid text-black shadow-lg transition-all duration-300 hover:bg-white ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}
      href="#top"
    >
      ↑
    </a>
  );
}

function Site() {
  const { content: c, loaded } = useContentCtx();
  useEffect(() => {
    if (!loaded || !/^#[a-z][a-z0-9-]*$/i.test(location.hash)) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [loaded]);
  const [showreelOpen, setShowreelOpen] = useState(false);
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
  const heroModelUrls = useMemo(
    () => labModels.filter(heroAssetAllowed).map((model) => model.url),
    [labModels],
  );
  const heroWalkerUrl = labModels.find(
    (model) => model.assetType === "character" && !model.disableHero,
  )?.url;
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
    clients: (s) => (
      <section
        id="clients"
        key={s.id}
        className="mx-auto max-w-[1500px] scroll-mt-24 px-5 py-20 md:px-10 md:py-28"
      >
        <SectionHead n={num(s.id)} s={s} />
        <CollaborationGrid entries={c.collaborations} />
      </section>
    ),
    featured: (s) => <Gallery key={s.id} n={num(s.id)} s={s} />,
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

    about: (s) => (
      <section
        className="mx-auto max-w-[1500px] px-5 py-28 md:px-10 md:py-40"
        id="about"
        key={s.id}
      >
        <Reveal>
          <Label n={num(s.id)}>{s.label}</Label>
        </Reveal>

        <AboutPortrait
          key={c.profile.aboutPortrait?.src}
          settings={c.profile.aboutPortrait}
          name={`${c.hero.first} ${c.hero.last}`}
        >
          {(withPortrait) => <ScrollText text={c.profile.about} compact={withPortrait} />}
        </AboutPortrait>

        {/* Professional overview */}
        <div className="mt-16 grid gap-8 border-t border-white/15 pt-10 sm:grid-cols-3">
          {c.aboutFacts.map((f) => (
            <Reveal key={f.label}>
              <p className="font-mono text-xs uppercase tracking-widest text-acid">{f.label}</p>

              <p className="mt-3 text-xl font-semibold tracking-tight md:text-2xl">{f.value}</p>
            </Reveal>
          ))}
        </div>

        {/* Biography and professional networks */}
        <div className="mt-16 grid items-start gap-8 border-t border-white/15 pt-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-14">
          {/* Biography */}
          <Reveal className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-widest text-acid">
              01 / Behind the work
            </p>

            <h3 className="mt-5 text-3xl font-semibold tracking-tight md:text-4xl">
              Art meets technology.
            </h3>

            <p className="mt-6 max-w-2xl whitespace-pre-line break-words text-base leading-relaxed text-white/65 md:text-lg">
              {c.profile.bio}
            </p>

            <a
              href="/about"
              className="mt-7 inline-flex items-center gap-5 rounded-full border border-acid/40 px-6 py-3.5 text-sm font-semibold text-acid transition-all duration-300 hover:border-acid hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid"
            >
              Explore my profile
              <span aria-hidden="true">↗</span>
            </a>
          </Reveal>

          {/* Professional connections */}
          <Reveal
            delay={100}
            className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.025] p-5 backdrop-blur-md sm:p-8"
          >
            <p className="font-mono text-xs uppercase tracking-widest text-acid">
              02 / Connect with me
            </p>

            {c.profile.available && (
              <div className="mt-5 flex items-center gap-3">
                <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-acid opacity-50 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-acid" />
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-acid">
                  Open to global collaborations
                </span>
              </div>
            )}

            <h3 className="mt-4 text-3xl font-semibold tracking-tight">
              Let&apos;s connect.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-white/60">
              {c.profile.available
                ? "Open to creative projects, professional networking and international collaborations."
                : "Explore my creative work and connect across professional networks."}
            </p>

            {c.links.some((l) => /^https?:\/\//i.test(l.url.trim())) && (
              <div className="mt-6 flex flex-wrap gap-3">
                {c.links
                  .filter((l) => /^https?:\/\//i.test(l.url.trim()))
                  .map((l, i) => {
                    const Icon = socialIcons[l.label.trim().toLowerCase()] || FaGlobe;
                    return (
                      <a
                        key={`${l.label}-${i}`}
                        href={l.url.trim()}
                        target="_blank"
                        rel="me noopener noreferrer"
                        aria-label={`Visit my ${l.label} profile`}
                        data-hover
                        className="group relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.025] text-white/80 transition-all duration-300 hover:-translate-y-1 hover:border-acid hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid"
                      >
                        <Icon
                          aria-hidden="true"
                          className={`transition-transform duration-300 group-hover:scale-110 ${
                            Icon === SiFiverr ? "h-8 w-11" : "h-6 w-6"
                          }`}
                        />
                        <span className="pointer-events-none absolute -top-10 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md bg-acid px-3 py-1.5 text-xs font-semibold text-black opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                          {l.label}
                        </span>
                      </a>
                    );
                  })}
              </div>
            )}

            {(c.profile.email || c.profile.whatsapp) && (
              <div className="mt-7 grid gap-2 border-t border-white/10 pt-5">
                <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-white/50">
                  Direct contact
                </p>
                {c.profile.email && (
                  <a
                    href={`mailto:${c.profile.email}`}
                    className="group flex min-w-0 items-center gap-3 rounded-xl border border-white/10 px-4 py-3.5 text-sm font-medium transition hover:border-acid hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid"
                  >
                    <FaEnvelope aria-hidden="true" className="h-5 w-5 shrink-0 text-acid group-hover:text-black" />
                    <span className="flex-1">Email me</span>
                    <span aria-hidden="true" className="shrink-0">↗</span>
                  </a>
                )}
                {c.profile.whatsapp && (
                  <a
                    href={`https://wa.me/${c.profile.whatsapp.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-w-0 items-center gap-3 rounded-xl border border-white/10 px-4 py-3.5 text-sm font-medium transition hover:border-acid hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid"
                  >
                    <FaWhatsapp aria-hidden="true" className="h-5 w-5 shrink-0 text-acid group-hover:text-black" />
                    <span className="flex-1">WhatsApp</span>
                    <span aria-hidden="true" className="shrink-0">↗</span>
                  </a>
                )}
              </div>
            )}

            {c.profile.location && (
              <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-5 text-sm text-white/60">
                <FaGlobe aria-hidden="true" className="h-4 w-4 shrink-0 text-acid" />
                <span className="min-w-0 break-words">{c.profile.location} · Worldwide</span>
              </div>
            )}
          </Reveal>
        </div>
        <ResourceCards resources={c.resources} />
      </section>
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
    testimonials: (s) => (
      <section
        id="testimonials"
        key={s.id}
        className="mx-auto max-w-[1500px] scroll-mt-24 px-5 py-20 md:px-10 md:py-28"
      >
        <SectionHead n={num(s.id)} s={s} />
        <TestimonialGrid entries={c.testimonials} />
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
      <Cursor />
      <ScrollBar />
      <Navigation available={navigationTargets} onSearch={openSearch} />
      <QuickSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        available={navigationTargets}
        showreel={hasShowreel}
        onShowreel={() => {
          trackEvent("showreel");
          setShowreelOpen(true);
        }}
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
      <BackToTop />

      {/* HERO */}
      <header
        className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden px-4 pb-8 pt-24 sm:px-5 md:px-10 md:pb-10 md:pt-28"
        id="top"
        tabIndex={-1}
      >
        {c.hero.style !== "particle-cinema" && (
          <DeferredHero
            accent={c.theme.accent}
            variant={c.hero.style}
            modelUrls={c.hero.style === "particles" ? heroModelUrls : undefined}
            walkerUrl={c.hero.style === "particles" ? heroWalkerUrl : undefined}
          />
        )}
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${
            c.hero.style === "particles" || c.hero.style === "particle-cinema"
              ? "from-ink/45 via-ink/15 to-transparent"
              : "from-ink via-ink/70 to-transparent md:via-ink/25"
          }`}
        />
        <div className="relative z-10 mx-auto w-full max-w-[1500px]">
          <p className="mb-5 flex items-center gap-3 font-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-white/70 md:mb-6 md:text-xs md:tracking-[0.25em]">
            {c.profile.available && (
              <span className="pulse-dot h-2 w-2 shrink-0 rounded-full bg-acid" />
            )}{" "}
            {c.profile.available ? c.profile.availability : "Portfolio"} · {c.profile.location}
          </p>

          <FitHeroName first={c.hero.first} last={c.hero.last} font={c.theme.font} />

          <p className="mt-6 min-h-[3em] break-words font-mono text-base leading-relaxed text-acid md:mt-8 md:min-h-[1.5em] md:text-2xl">
            <span className="text-white/60">&gt; </span>I&apos;m a{" "}
            <Typewriter words={c.hero.roles} />
          </p>
          {c.commercial?.headline && (
            <p className="mt-4 max-w-3xl text-xl font-semibold text-white md:text-2xl">
              {c.commercial.headline}
            </p>
          )}
          <p className="mt-3 max-w-xl text-base leading-relaxed text-white/75 md:mt-5 md:text-xl">
            {c.profile.intro}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3 md:mt-10 md:gap-4">
            <a
              className="rounded-full bg-acid px-7 py-4 font-mono text-xs font-medium uppercase tracking-widest text-black transition hover:bg-white"
              href={
                navigationTargets.includes("featured")
                  ? "#work"
                  : navigationTargets.includes("archive")
                    ? "#archive"
                    : "#contact"
              }
            >
              {c.hero.cta1}
            </a>
            <a
              className="rounded-full border border-white/30 px-7 py-4 font-mono text-xs uppercase tracking-widest transition hover:border-acid hover:text-acid"
              href="#contact"
            >
              {c.hero.cta2}
            </a>
            {hasShowreel && reel.heroButton && (
              <ShowreelTrigger
                onPlay={() => {
                  trackEvent("showreel");
                  setShowreelOpen(true);
                }}
              />
            )}
          </div>

          <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-x-4 gap-y-5 border-t border-white/15 pt-6 min-[400px]:grid-cols-3 md:mt-14 md:gap-6">
            {c.hero.stats.map((st) => (
              <div key={st.label}>
                <dt className="break-words text-2xl font-semibold md:text-3xl">{st.value}</dt>
                <dd className="mt-1 font-mono text-[10px] uppercase tracking-widest text-white/50 md:text-xs">
                  {st.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <section className="border-y border-white/10 bg-black py-6">
        <Marquee items={c.keywords.length ? c.keywords : ["3D"]} />
      </section>

      <FeatureDiscovery compact />
      {hasShowreel && reel.showSection && (
        <ShowreelSection
          reel={reel}
          onPlay={() => {
            trackEvent("showreel");
            setShowreelOpen(true);
          }}
        />
      )}
      {sections.map((s) => render[s.id]?.(s))}
      {hasShowreel && showreelOpen && (
        <ShowreelPlayer reel={reel} onClose={() => setShowreelOpen(false)} />
      )}

      {/* CONTACT */}
      <footer
        className="relative overflow-hidden border-t border-white/10 bg-black pt-24"
        id="contact"
      >
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <Reveal>
            <p className="mb-6 font-mono text-xs uppercase tracking-[0.25em] text-acid">
              <Scramble text={c.contact.kicker} />
            </p>

            <h2
              className="min-w-0 max-w-full text-[clamp(1.9rem,7.5vw,7rem)] font-extrabold leading-[1.05] tracking-[-0.04em] [overflow-wrap:anywhere]"
              style={{ fontFamily: "var(--font-hero)" }}
            >
              <span className="block">{c.contact.headline1}</span>
              <span className="outline block">{c.contact.headlineOutline}</span>
              <span className="block">
                {c.contact.headline2.replace(/\s*↗\s*$/, "")}{" "}
                <span className="text-acid" aria-hidden="true">
                  ↗
                </span>
              </span>
            </h2>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/65 md:text-xl">
              Have a product, campaign or creative idea in mind? Let's create distinctive CGI,
              compelling product animations and memorable digital experiences.
            </p>

            <a
              href="#project-inquiry"
              className="mt-7 inline-flex rounded-full bg-acid px-7 py-4 font-mono text-xs font-bold uppercase tracking-wider text-black transition hover:bg-white"
            >
              Start a project ↗
            </a>
          </Reveal>

          <div className="mt-12 grid min-w-0 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <Reveal className="min-w-0">
              <dl className="grid gap-5">
                {[
                  ["Email", c.profile.email ? "Send me an email" : "", `mailto:${c.profile.email}`],
                  [
                    "WhatsApp",
                    c.profile.whatsapp ? "Let's chat" : "",
                    `https://wa.me/${c.profile.whatsapp.replace(/\D/g, "")}`,
                  ],
                  [
                    "Freelance projects",
                    "Hire me on Fiverr",
                    c.links
                      .find((l) => /fiverr/i.test(l.label) && /^https?:\/\//i.test(l.url.trim()))
                      ?.url.trim() ?? "",
                  ],
                ]
                  .filter(([, v, h]) => v && h)
                  .map(([k, v, h]) => (
                    <div className="min-w-0 border-t border-white/15 pt-5" key={k}>
                      <dt className="font-mono text-[11px] uppercase tracking-widest text-white/50">
                        {k}
                      </dt>
                      <dd className="mt-2">
                        <a
                          className="flex items-center justify-between gap-3 text-lg font-semibold transition hover:text-acid sm:text-xl"
                          href={h}
                          target={/^https?:\/\//i.test(h) ? "_blank" : undefined}
                          rel={/^https?:\/\//i.test(h) ? "noopener noreferrer" : undefined}
                        >
                          <span className="min-w-0 break-words">{v}</span>
                          <span className="shrink-0 text-acid" aria-hidden="true">
                            ↗
                          </span>
                        </a>
                      </dd>
                    </div>
                  ))}

                <div className="border-t border-white/15 pt-5">
                  <dt className="font-mono text-[11px] uppercase tracking-widest text-white/50">
                    Based in
                  </dt>
                  <dd className="mt-2">
                    <span className="block text-lg font-semibold">Sri Lanka</span>
                    <span className="mt-1 block text-sm text-white/50">
                      Available for remote collaborations worldwide.
                    </span>
                  </dd>
                </div>
              </dl>
            </Reveal>

            <Reveal delay={100} className="min-w-0">
              <div id="project-inquiry" className="scroll-mt-24">
                <ProjectInquiry allowSearchPrefill />
              </div>
            </Reveal>
          </div>

          {c.links.some((l) => /^https?:\/\//i.test(l.url.trim())) && (
            <div className="mt-12 border-t border-white/10 pt-8">
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-acid">
                Connect with me
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                {c.links
                  .filter((l) => /^https?:\/\//i.test(l.url.trim()))
                  .map((l, i) => {
                    const Icon = socialIcons[l.label.trim().toLowerCase()] || FaGlobe;

                    return (
                      <a
                        key={`${l.label}-${i}`}
                        href={l.url.trim()}
                        target="_blank"
                        rel="me noopener noreferrer"
                        aria-label={`Visit my ${l.label} profile`}
                        data-hover
                        className="group relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.03] text-white/80 transition-all duration-300 hover:-translate-y-1 hover:border-acid hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid sm:h-14 sm:w-14"
                      >
                        <Icon
                          aria-hidden="true"
                          className={`transition-transform duration-300 group-hover:scale-110 ${
                            Icon === SiFiverr ? "h-6 w-10 sm:w-12" : "h-5 w-5 sm:h-6 sm:w-6"
                          }`}
                        />

                        <span className="pointer-events-none absolute -top-10 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md bg-acid px-3 py-1.5 text-xs font-semibold text-black opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                          {l.label}
                        </span>
                      </a>
                    );
                  })}
              </div>

              <p className="mt-5 text-sm text-white/45">
                Explore my work and connect across platforms.
              </p>
            </div>
          )}
          <ResourceFooterLinks resources={c.resources} />
          <CreativeLinks />
          <CommercialLinks />
        </div>
        <div className="mt-20 border-y border-white/10 py-4 text-white/15">
          <Marquee
            items={[`${c.hero.first} ${c.hero.last}`, ...c.ventures.map((v) => v.name)]}
            rev
          />
        </div>
        {c.footerNote && (
          <p className="px-5 pt-6 text-center text-sm text-white/50">{c.footerNote}</p>
        )}
        <p className="px-5 py-6 text-center font-mono text-[11px] uppercase tracking-widest text-white/40">
          © {new Date().getFullYear()} {c.hero.first} {c.hero.last} · {c.profile.location} ·{" "}
          <a className="underline-offset-4 hover:text-acid hover:underline" href="#/admin">
            Admin
          </a>
          {" · "}
          <a href="/privacy" className="hover:text-acid">
            Privacy
          </a>
          {" · "}
          <AnalyticsPrivacy />
        </p>
      </footer>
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

function PublicParticleShell({ children }: { children: ReactNode }) {
  const { theme } = useContent();

  return (
    <div className="particle-site-shell">
      <div className="particle-site-backdrop" aria-hidden="true">
        <DeferredHero variant="particle-cinema" accent={theme.accent} ambient />
      </div>

      <div className="particle-site-content">{children}</div>
    </div>
  );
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
  const publicBackdrop =
    !labRoute &&
    !admin &&
    pathname !== "/client-portal" &&
    !commercialRoute &&
    pathname !== "/product-studio";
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
            {publicBackdrop ? <PublicParticleShell>{publicPage}</PublicParticleShell> : publicPage}
          </Suspense>
        </LoadBoundary>
      </MotionProvider>
    </ContentProvider>
  );
}
