import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ProjectGallery } from "./ProjectGallery";
import { isAcademicWork } from "./workClassification";
import { parseCommercialPath } from "./commercialConfig";
import { projectSlugFromPath } from "./projectRoutes";
import QuickSearch from "./QuickSearch";
import FitHeroName from "./FitHeroName";
import AboutPortrait from "./AboutPortrait";
import { NotFound, PrivacyPage, WorkIndex, AboutPage } from "./UtilityPages";
import { AnalyticsTracker, AnalyticsPrivacy } from "./AnalyticsTracker";
import { analyticsAllowed, trackEvent } from "./analytics";
import Navigation from "./Navigation";
import GlobalNavigation from "./GlobalNavigation";
import { publicNavigationTargets } from "./publicNavigation";
import { MotionProvider, useReducedMotion } from "./Motion";
import CreativeThemeControl from "./ScrollThemeControl";
import HeroCanvas from "./HeroCanvas";
import { LoadBoundary, PageLoading, PageError } from "./Deferred";
import { usePath } from "./router";
import { robotsPolicy, setCanonical } from "./seoPolicy";
import ProjectInquiry from "./ProjectInquiry";
import ClientPortal from "./ClientPortal";
import Archive, { Detail } from "./Archive";
import { Glass, VideoBg } from "./Video";
import {
  ContentProvider,
  api,
  useContent,
  useContentCtx,
  useSeo,
  type Section,
  type Work,
} from "./content";
import { Scramble, SplitTitle, Typewriter } from "./Text";
import { Cursor, Reveal, ScrollBar, TiltCard } from "./Fx";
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

const CaseStudy = lazy(() => import("./CaseStudy"));
const BlogIndex = lazy(() => import("./Blog").then((m) => ({ default: m.BlogIndex })));
const BlogPost = lazy(() => import("./Blog").then((m) => ({ default: m.BlogPost })));
const LightPreview = lazy(() => import("./LightPreview"));
const Admin = lazy(() => import("./Admin"));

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
    <div className="overflow-hidden group">
      <div className={`marquee group-hover:[animation-play-state:paused] ${rev ? "rev" : ""}`}>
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

function Gallery({ n, s }: { n: string; s: Section }) {
  const { works: allWorks, categories } = useContent();
  const works = allWorks.filter((w) => w.visible && !isAcademicWork(w) && w.featured);
  if (!works.length) return null;
  return (
    <section id="work" className="mx-auto max-w-[1500px] px-5 py-24 md:px-10 md:py-36">
      <Reveal>
        <SectionHead n={n} s={s} />
      </Reveal>
      <div className="mt-10">
        <ProjectGallery
          items={works}
          categoryName={(id) => categories.find((c) => c.id === id)?.name || "Project"}
        />
      </div>
      <a
        href="/work"
        className="mt-8 inline-flex rounded-full border border-acid/40 px-6 py-3 text-sm font-semibold text-acid hover:bg-acid hover:text-black"
      >
        Explore all work ↗
      </a>
    </section>
  );
}

function Services({ n, s }: { n: string; s: Section }) {
  const c = useContent();
  return (
    <section
      className="border-t border-white/10 bg-panel py-28 md:py-40"
      id="services"
      key={s.id}
    >
      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <Reveal>
          <SectionHead n={n} s={s} />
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
                    <p className="mt-2 font-mono text-xs uppercase tracking-widest text-acid">{t}</p>
                    <Cta>{linkLabel || (link ? "View offer" : "Get a quote")}</Cta>
                  </div>
                </Glass>
                <CardLink
                  href={link || "#contact"}
                  label={`${n}: ${linkLabel || (link ? "View offer" : "Get a quote")}`}
                  onClick={
                    link ? undefined : () => prefill(n, `Hi, I'd like a quote for ${n.toLowerCase()}. `)
                  }
                />
              </TiltCard>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <p className="mt-10 max-w-3xl text-sm text-white/55 md:text-base">{c.servicesNote}</p>
        </Reveal>
        <div className="mt-14 grid gap-5 md:grid-cols-2">
          {c.process.slice(0, 4).map(({ title: t, description: d }, i) => (
            <Reveal className="rounded-2xl border border-white/10 bg-ink/60 p-6" delay={i * 90} key={t + i}>
              <p className="font-mono text-xs text-acid">0{i + 1}</p>
              <h3 className="mt-3 text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-white/60">{d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function About({ n, s }: { n: string; s: Section }) {
  const c = useContent();
  return (
    <section className="mx-auto max-w-[1500px] px-5 py-28 md:px-10 md:py-40" id="about" key={s.id}>
      <Reveal>
        <Label n={n}>{s.label}</Label>
      </Reveal>
      <AboutPortrait
        key={c.profile.aboutPortrait?.src}
        settings={c.profile.aboutPortrait}
        name={`${c.hero.first} ${c.hero.last}`}
      >
        {(withPortrait) => <ScrollText text={c.profile.about} compact={withPortrait} />}
      </AboutPortrait>
      <div className="mt-16 grid gap-8 border-t border-white/15 pt-10 sm:grid-cols-3">
        {c.aboutFacts.map((f) => (
          <Reveal key={f.label}>
            <p className="font-mono text-xs uppercase tracking-widest text-acid">{f.label}</p>
            <p className="mt-3 text-xl font-semibold tracking-tight md:text-2xl">{f.value}</p>
          </Reveal>
        ))}
      </div>
      <div className="mt-16 grid items-start gap-8 border-t border-white/15 pt-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-14">
        <Reveal className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-widest text-acid">01 / Behind the work</p>
          <h3 className="mt-5 text-3xl font-semibold tracking-tight md:text-4xl">Art meets technology.</h3>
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
        <Reveal delay={100} className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.025] p-5 backdrop-blur-md sm:p-8">
          <p className="font-mono text-xs uppercase tracking-widest text-acid">02 / Connect with me</p>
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
          <h3 className="mt-4 text-3xl font-semibold tracking-tight">Let&apos;s connect.</h3>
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
                        className={`transition-transform duration-300 group-hover:scale-110 ${Icon === SiFiverr ? "h-8 w-11" : "h-6 w-6"}`}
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
    </section>
  );
}

function LatestJournal() {
  const c = useContent();
  const posts = c.articles.filter((a) => a.title?.trim()).slice(0, 3);
  if (!posts.length) return null;
  return (
    <section className="mx-auto max-w-[1500px] border-t border-white/10 px-5 py-24 md:px-10 md:py-36" id="journal">
      <Reveal>
        <Label n="04">From the journal</Label>
      </Reveal>
      <h2 className="mt-2 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
        Notes from the studio.
      </h2>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {posts.map(({ date, title, readTime, url }, i) => {
          const href = url?.trim() || "/blog";
          const meta = [date, readTime ? (/\bread\b/i.test(readTime) ? readTime : readTime + " read") : ""]
            .filter(Boolean)
            .join(" · ");
          return (
            <a
              key={title + i}
              href={href}
              {...(href.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group block min-w-0 rounded-2xl border border-white/10 bg-panel/60 p-5 transition-colors hover:border-acid/50"
            >
              <span className="font-mono text-[10px] uppercase tracking-wider text-acid">
                {String(i + 1).padStart(2, "0")} / Article
              </span>
              <h3 className="mt-3 break-words text-lg font-semibold leading-snug">{title}</h3>
              {meta && <p className="mt-3 break-words font-mono text-[11px] text-white/60">{meta}</p>}
            </a>
          );
        })}
      </div>
      <a href="/blog" className="mt-8 inline-flex items-center gap-3 rounded-full border border-acid/40 px-5 py-3 text-sm font-semibold text-acid transition-colors hover:bg-acid hover:text-black">
        Read the journal <span aria-hidden="true">→</span>
      </a>
    </section>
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickProject, setQuickProject] = useState<Work | null>(null);
  const openSearch = () => setSearchOpen(true);
  useSearchShortcut(openSearch);
  useSeo(c);
  useEffect(() => {
    if (!analyticsAllowed() || sessionStorage.getItem("pk_tracked")) return;
    sessionStorage.setItem("pk_tracked", "1");
    api("/track", { body: {} }).catch(() => {});
  }, []);

  const sections = c.sections.filter((x) => x.show && x.id !== "clients" && x.id !== "testimonials");
  const num = (id: string) => String(sections.findIndex((x) => x.id === id) + 1).padStart(2, "0");
  const navigationTargets = publicNavigationTargets(c);

  const render: Record<string, (s: Section) => ReactNode> = {
    featured: (s) => <Gallery key={s.id} n={num(s.id)} s={s} />,
    about: (s) => <About key={s.id} n={num(s.id)} s={s} />,
    capabilities: (s) => <Services key={s.id} n={num(s.id)} s={s} />,
    pricing: (s) => <Services key={s.id} n={num(s.id)} s={s} />,
    process: (s) => <Services key={s.id} n={num(s.id)} s={s} />,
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
        showreel={false}
        onShowreel={() => {}}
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
        <div aria-hidden="true" className="absolute inset-0 opacity-80">
          <HeroCanvas accent={c.theme.accent} />
        </div>
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/70 via-ink/40 to-transparent"
          aria-hidden="true"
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
              href={navigationTargets.includes("work") ? "#work" : "#contact"}
            >
              {c.hero.cta1}
            </a>
            <a
              className="rounded-full border border-white/30 px-7 py-4 font-mono text-xs uppercase tracking-widest transition hover:border-acid hover:text-acid"
              href="#contact"
            >
              {c.hero.cta2}
            </a>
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

      {sections.map((s) => render[s.id]?.(s))}
      <LatestJournal />

      {/* CONTACT */}
      <footer className="relative overflow-hidden border-t border-white/10 bg-black pt-24" id="contact">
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
              Have a product, campaign or creative idea in mind? Let&apos;s create distinctive CGI,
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

function useSearchShortcut(open: () => void) {
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k" || e.altKey || e.shiftKey || e.repeat || e.isComposing) return;
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]') || document.fullscreenElement) return;
      e.preventDefault();
      open();
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [open]);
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

function PublicBackdrop({ children }: { children: ReactNode }) {
  const { theme } = useContent();
  return (
    <div className="site-backdrop-shell">
      <div className="site-backdrop" aria-hidden="true">
        <HeroCanvas accent={theme.accent} />
      </div>
      <div className="site-backdrop-content">{children}</div>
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
  const lightPreview = !admin && !pathname && project === null &&
    new URLSearchParams(location.search).get("preview") === "light";
  const page = admin ? (
    <AdminMeta>
      <Admin />
    </AdminMeta>
  ) : commercialRoute ? (
    <CommercialRedirect />
  ) : project !== null ? (
    <CaseStudy key={project} slug={project} />
  ) : pathname === "/about" ? (
    <AboutPage />
  ) : pathname === "/work" ? (
    <WorkIndex />
  ) : pathname === "/blog" ? (
    <BlogIndex />
  ) : slug ? (
    <BlogPost key={slug} slug={slug} />
  ) : pathname === "/client-portal" ? (
    <ClientPortal />
  ) : pathname === "/privacy" ? (
    <PrivacyPage />
  ) : lightPreview ? (
    <LightPreview />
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
      {!lightPreview && !admin && pathname !== "/client-portal" && <AnalyticsTracker path={path} />}
      <MotionProvider
        enabled={!admin && pathname !== "/client-portal"}
        displayOptions={!lightPreview && <CreativeThemeControl enabled={!admin && pathname !== "/client-portal"} />}
      >
        <LoadBoundary key={`${admin ? "admin" : path}`} fallback={<PageError />}>
          <Suspense fallback={<PageLoading />}>
            {!lightPreview && !admin && pathname !== "/client-portal" ? <PublicBackdrop>{publicPage}</PublicBackdrop> : publicPage}
          </Suspense>
        </LoadBoundary>
      </MotionProvider>
    </ContentProvider>
  );
}

/** Old deep links to removed pages now land on the homepage instead of a 404. */
function CommercialRedirect() {
  useEffect(() => {
    window.history.replaceState({}, "", "/");
    window.dispatchEvent(new Event("pk-nav"));
  }, []);
  return <Site />;
}
