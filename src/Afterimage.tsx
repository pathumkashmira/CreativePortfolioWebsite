import Arrow from "./Arrow";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useContent, useSeo, projectHref, type Work } from "./content";
import { usePageMeta } from "./UtilityPages";
import { useReducedMotion } from "./Motion";
import { showreelSource, ShowreelPlayer } from "./Showreel";
import { isAcademicWork } from "./workClassification";
import { publicProjectPresentation } from "./prestigePresentation";
import { coverImageProps, optimizedCover } from "./coverImages";
import { Detail } from "./Archive";
import ProjectInquiry from "./ProjectInquiry";
import { ResourceFooterLinks } from "./Resources";
import { Reveal } from "./Fx";
import { Scramble } from "./Text";
import { api } from "./content";
import { analyticsAllowed } from "./analytics";
const Liquid = lazy(() => import("./Liquid"));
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
export function Contact() {
  const c = useContent();
  usePageMeta(
    "Contact · " + c.hero.first + " " + c.hero.last,
    false,
    "Project inquiries for CGI, product animation and creative direction.",
  );
  return (
    <main className="af-contact">
      {" "}
      <section
        className="relative overflow-hidden border-t border-white/10 bg-black pt-24"
        id="contact"
      >
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <Reveal>
            <p className="mb-6 font-mono text-xs uppercase tracking-[0.25em] text-acid">
              <Scramble text={c.contact.kicker} />
            </p>

            <h1
              className="min-w-0 max-w-full text-[clamp(1.9rem,7.5vw,7rem)] font-extrabold leading-[1.05] tracking-[-0.04em] [overflow-wrap:anywhere]"
              style={{ fontFamily: "var(--font-hero)" }}
            >
              <span className="block">{c.contact.headline1}</span>
              <span className="outline block">{c.contact.headlineOutline}</span>
              <span className="block">
                {c.contact.headline2.replace(/\s*↗\s*$/, "")}{" "}
                <span className="text-acid" aria-hidden="true">
                  <Arrow />
                </span>
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/65 md:text-xl">
              Have a product, campaign or creative idea in mind? Let's create distinctive CGI,
              compelling product animations and memorable digital experiences.
            </p>

            <a
              href="#project-inquiry"
              className="mt-7 inline-flex rounded-full bg-acid px-7 py-4 font-mono text-xs font-bold uppercase tracking-wider text-black transition hover:bg-white"
            >
              Start a project <Arrow />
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
                            <Arrow />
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
        </div>
      </section>
    </main>
  );
}
function Reel({ items }: { items: Work[] }) {
  const c = useContent(),
    ref = useRef<HTMLDivElement>(null),
    [detail, setDetail] = useState<Work | null>(null);
  const reduced = useReducedMotion();
  const stage = useRef<HTMLElement>(null);
  // Use ordinary vertical scroll for the filmstrip only when the entire reel fits.
  useEffect(() => {
    const node = ref.current,
      section = stage.current;
    if (!node || !section || reduced) return;
    const panel = section.firstElementChild as HTMLElement;
    let distance = 0;
    const update = () => {
      if (!distance) return;
      const progress = -section.getBoundingClientRect().top;
      node.scrollLeft = Math.max(0, Math.min(progress, distance));
    };
    const measure = () => {
      distance =
        innerWidth > 900 &&
        panel.offsetHeight <= innerHeight &&
        matchMedia("(pointer:fine)").matches
          ? node.scrollWidth - node.clientWidth
          : 0;
      section.style.height = distance ? panel.offsetHeight + distance + "px" : "";
      section.classList.toggle("af-pinned", distance > 0);
      update();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", measure);
      section.style.height = "";
      section.classList.remove("af-pinned");
    };
  }, [items.length, reduced]);
  const slide = (dir: number) => {
    const node = ref.current;
    if (!node) return;
    const step =
      (node.children[1] as HTMLElement)?.offsetLeft -
        (node.children[0] as HTMLElement).offsetLeft || node.clientWidth;
    const target = Math.max(
      0,
      Math.min(node.scrollLeft + dir * step, node.scrollWidth - node.clientWidth),
    );
    const section = stage.current;
    if (section?.classList.contains("af-pinned")) {
      window.scrollTo({
        top: scrollY + section.getBoundingClientRect().top + target,
        behavior: "smooth",
      });
    } else node.scrollTo({ left: target, behavior: reduced ? "instant" : "smooth" });
  };
  return (
    <section id="work" ref={stage}>
      <div className="af-work">
        <div className="af-row">
          <h2>
            Selected work<span>.</span>
          </h2>
          <div>
            <button aria-label="Previous work" onClick={() => slide(-1)}>
              ←
            </button>
            <button aria-label="Next work" onClick={() => slide(1)}>
              →
            </button>
          </div>
        </div>
        <div
          className="af-track"
          ref={ref}
          tabIndex={0}
          role="region"
          aria-label="Selected work"
          onKeyDown={(e) => {
            if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
              e.preventDefault();
              slide(e.key === "ArrowLeft" ? -1 : 1);
            }
          }}
        >
          {items.map((source, i) => {
            const w = publicProjectPresentation(source);
            const body = (
              <>
                <div
                  className="af-frame"
                  onPointerMove={(e) => {
                    if (reduced || e.pointerType !== "mouse") return;
                    const el = e.currentTarget,
                      b = el.getBoundingClientRect();
                    el.style.transform =
                      "rotateY(" +
                      ((e.clientX - b.left) / b.width - 0.5) * 6 +
                      "deg) rotateX(" +
                      (0.5 - (e.clientY - b.top) / b.height) * 5 +
                      "deg)";
                  }}
                  onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
                >
                  {w.image && (
                    <img
                      {...coverImageProps(w.image, "(max-width:720px) 84vw, 54vw")}
                      loading="lazy"
                      alt=""
                    />
                  )}
                  <b>
                    <Arrow />
                  </b>
                </div>
                <div className="af-meta">
                  <small>
                    {String(i + 1).padStart(2, "0")} / {w.year}
                  </small>
                  <strong>{w.title}</strong>
                </div>
              </>
            );
            return w.caseStudyEnabled === false ? (
              <button key={i} onClick={() => setDetail(source)}>
                {body}
              </button>
            ) : (
              <a key={i} href={projectHref(source)}>
                {body}
              </a>
            );
          })}
        </div>
        <a className="af-link" href="/work">
          All projects <Arrow />
        </a>
      </div>
      {detail && (
        <Detail
          items={[detail]}
          index={0}
          onIndex={() => {}}
          onClose={() => setDetail(null)}
          catName={(id) => c.categories.find((x) => x.id === id)?.name || ""}
        />
      )}
    </section>
  );
}
export default function Home() {
  const c = useContent(),
    { profile: p, hero: h, showreel: r } = c,
    [play, setPlay] = useState(false);
  const reduced = useReducedMotion();
  useSeo(c);
  useEffect(() => {
    if (analyticsAllowed() && !sessionStorage.getItem("pk_tracked")) {
      sessionStorage.setItem("pk_tracked", "1");
      api("/track", { body: {} }).catch(() => {});
    }
  }, []);
  const visible = (id: string) => c.sections.some((x) => x.id === id && x.show);
  const works = c.works.filter((w) => w.visible && !isAcademicWork(w)),
    selected = works.filter((w) => w.featured);
  const poster =
    optimizedCover(works.find((w) => /liquid artifact/i.test(w.title))?.image) || "/works/4.webp";
  const featured = visible("featured") && !!selected.length;
  return (
    <main className="af-home">
      <section className="af-hero" id="home">
        <div className="af-copy">
          <div className="af-tag">
            <i /> CGI Artist &amp; Creative Director
          </div>
          <h1>
            <span>{h.first}</span>{" "}
            <span>
              {h.last}
              <em>.</em>
            </span>
          </h1>
          <div className="af-actions">
            <a className="af-button" href={featured ? "#work" : "/work"}>
              {h.cta1 || "View work ↓"}
            </a>
            {r.enabled && showreelSource(r.video) ? (
              <button id="showreel" onClick={() => setPlay(true)}>
                ▶ Play showreel
              </button>
            ) : (
              <a href="/about">
                About me <Arrow />
              </a>
            )}
          </div>
        </div>
        <div className="af-object">
          <Suspense fallback={<img src={poster} alt="" className="object-contain size-full" />}>
            {reduced ? (
              <img src={poster} alt="Liquid Artifact" className="object-contain size-full" />
            ) : (
              <Liquid poster={poster} />
            )}
          </Suspense>
        </div>
        <div className="af-tick">
          <span>{p.location}</span>
          <span>✳ &nbsp; Liquid Artifact <span className="af-live"> / Interactive</span></span>
        </div>
      </section>
      {featured && <Reel items={selected} />}
      {visible("about") && (
        <section id="about" className="af-bio">
          <small>✳ &nbsp; The artist</small>
          <Reveal>
            <p>{p.intro || p.about}</p>
            <a className="af-link" href="/about">
              About & services <Arrow />
            </a>
          </Reveal>
        </section>
      )}
      {play && <ShowreelPlayer reel={r} onClose={() => setPlay(false)} />}
    </main>
  );
}
