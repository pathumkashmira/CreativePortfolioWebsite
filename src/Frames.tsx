import { useEffect, useRef, useState, type ReactNode } from "react";
import { projectHref, useContent, useContentCtx, type Work } from "./content";
import { publicUrl } from "./creativeConfig";
import { publicProjectPresentation } from "./prestigePresentation";
import { isAcademicWork } from "./workClassification";
import { coverImageProps } from "./coverImages";
import { visibleNavigation } from "./navConfig";
import { publicNavigationTargets } from "./publicNavigation";
import { useReducedMotion } from "./Motion";
import { showreelSource } from "./videoSource";
import { normalizeAboutPortrait, aboutImageUrl } from "./aboutPortrait";
import { CollaborationGrid, visibleCollaborations } from "./Clients";
import { visibleTestimonials, reviewSource } from "./Testimonials";
import ProjectInquiry from "./ProjectInquiry";
import { AnalyticsPrivacy } from "./AnalyticsTracker";
import { InlineProjectPanel } from "./ProjectGallery";
import "./frames.css";
import "./motionGallery.css";

const number = (i: number) => String(i).padStart(2, "0");

export function FrameNav({
  available,
  onSearch,
  home = true,
}: {
  available: string[];
  onSearch: () => void;
  home?: boolean;
}) {
  const c = useContent();
  const targets = visibleNavigation(c.navigation, available).map((l) => l.target);
  const prefix = home ? "" : "/";
  const work =
    !home && targets.includes("work-index")
      ? "/work"
      : targets.includes("featured")
        ? prefix + "#work"
        : targets.includes("work-index")
          ? "/work"
          : targets.includes("archive")
            ? prefix + "#archive"
            : "";
  const about = targets.includes("about")
    ? prefix + "#about"
    : targets.includes("about-page")
      ? "/about"
      : "";
  return (
    <>
      <CursorLight />
      <nav className="frame-nav" aria-label="Main">
        <span className="reading-line" aria-hidden="true" />
        <a className="frame-mark" aria-label="Home" href={home ? "#top" : "/"}>
          {c.hero.first[0]}
          {c.hero.last[0]}
          <i />
        </a>
        {work && <a href={work}>Work</a>}
        {about && <a href={about}>About</a>}
        <button aria-label="Search portfolio" onClick={onSearch}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="M15 15l7 7" />
          </svg>
        </button>
        <a href={prefix + "#contact"}>
          Contact <span>↗</span>
        </a>
      </nav>
    </>
  );
}

function ProjectLink({
  work,
  children,
  onPreview,
}: {
  work: Work;
  children: ReactNode;
  onPreview: (w: Work) => void;
}) {
  return work.caseStudyEnabled === false ? (
    <button className="frame-link" onClick={() => onPreview(work)}>
      {children}
    </button>
  ) : (
    <a className="frame-link" href={projectHref(work)}>
      {children}
    </a>
  );
}

function HeroMedia({ work }: { work: Work }) {
  const reduced = useReducedMotion();
  const [wide, setWide] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const media = matchMedia("(min-width: 800px)");
    const sync = () => setWide(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const clip = showreelSource(work.video || "");
  const video = wide && !reduced && !failed && clip && !clip.embed ? clip.src : "";
  return (
    <>
      {publicUrl(work.image) && (
        <img
          className="frame-art"
          {...coverImageProps(work.image, "100vw")}
          fetchPriority="high"
          alt=""
          onError={(e) => (e.currentTarget.hidden = true)}
        />
      )}
      {video && !paused && (
        <video
          className="frame-art"
          style={{ opacity: playing ? 1 : 0 }}
          src={video}
          aria-hidden="true"
          muted
          autoPlay
          loop
          playsInline
          onPlaying={() => setPlaying(true)}
          onError={() => setFailed(true)}
        />
      )}
      {video && (playing || paused) && (
        <button
          className="frame-pause"
          onClick={() => {
            setPaused(!paused);
            setPlaying(false);
          }}
        >
          {paused ? "Play" : "Pause"} motion
        </button>
      )}
    </>
  );
}

export function FrameGrid({ items, onPreview }: { items: Work[]; onPreview?: (w: Work) => void }) {
  const c = useContent();
  const [preview, setPreview] = useState<Work | null>(null);
  const category = (w: Work) => c.categories.find((cat) => cat.id === w.category)?.name;
  return (
    <>
      <div className="frame-grid">
        {items.map((source, i) => {
          const w = publicProjectPresentation(source);
          return (
            <ProjectLink key={w.slug || i} work={w} onPreview={onPreview || setPreview}>
              <div className="frame-cover">
                {publicUrl(w.image) ? (
                  <img
                    {...coverImageProps(
                      w.image,
                      i % 3 === 0 ? "92vw" : "(min-width: 760px) 50vw, 92vw",
                    )}
                    alt=""
                    loading="lazy"
                    onError={(e) => (e.currentTarget.hidden = true)}
                  />
                ) : (
                  <span>{w.video ? "▶ Film" : w.title}</span>
                )}
                <span className="frame-index">F / {number(i + 1)}</span>
              </div>
              <div className="frame-caption">
                <h3>{w.title}</h3>
                <span aria-hidden="true">↗</span>
              </div>
              <p className="frame-label">{[category(w), w.year].filter(Boolean).join("  /  ")}</p>
            </ProjectLink>
          );
        })}
      </div>
      {preview && (
        <InlineProjectPanel
          work={preview}
          category={category(preview)}
          onClose={() => setPreview(null)}
        />
      )}
    </>
  );
}

function LightLines() {
  return (
    <svg
      className="light-lines"
      viewBox="0 0 800 500"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          d={`M-70 ${220 + i * 10} C225 ${610 - i * 5} 390 ${-120 + i * 14} 870 ${100 + i * 10}`}
          stroke="currentColor"
          strokeWidth=".75"
        />
      ))}
    </svg>
  );
}

function CursorLight() {
  const light = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = light.current;
    if (!node || reduced) return;
    let frame = 0,
      x = 0,
      y = 0;
    const paint = () => {
      frame = 0;
      node.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      node.style.opacity = "1";
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const hide = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      node.style.opacity = "0";
    };
    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    return () => {
      hide();
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
    };
  }, [reduced]);
  return <div className="cursor-light" ref={light} aria-hidden="true" />;
}

function Kinetic({ text }: { text: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = el.current;
    if (reduced || !node || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add("arrive");
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [text, reduced]);
  return (
    <span ref={el} className="kinetic">
      {text
        .trim()
        .split(/\s+/)
        .map((word, i) => (
          <span key={i}>
            <b style={{ animationDelay: Math.min(i, 18) * 38 + "ms" }}>{word}</b>{" "}
          </span>
        ))}
    </span>
  );
}

function WorkShowcase({ items, onPreview }: { items: Work[]; onPreview: (w: Work) => void }) {
  const reduced = useReducedMotion();
  const [grid, setGrid] = useState(false);
  const [active, setActive] = useState(0);
  const [short, setShort] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const c = useContent();
  const count = items.length;
  const flat = grid || reduced || short;
  const current = Math.min(active, count - 1);
  const work = publicProjectPresentation(items[current]);
  const category = c.categories.find((cat) => cat.id === work.category)?.name;
  useEffect(() => {
    const media = matchMedia("(max-height: 550px)");
    const update = () => setShort(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  // The pinned view follows native scroll. Only the artwork pair crossing the viewport moves.
  useEffect(() => {
    const root = track.current,
      stage = pin.current;
    if (flat || !root || !stage) return;
    const layers = Array.from(stage.querySelectorAll<HTMLElement>(".reel-shot"));
    let request = 0;
    const update = () => {
      request = 0;
      const rect = root.getBoundingClientRect();
      const range = rect.height - stage.offsetHeight;
      const progress = range > 0 ? Math.min(1, Math.max(0, (64 - rect.top) / range)) : 0;
      const position = progress * (count - 1);
      setActive(Math.round(position));
      stage.style.setProperty("--progress", String((position + 1) / count));
      layers.forEach((layer, i) => {
        const d = i - position;
        const amount = Math.min(1, Math.max(0, (d - 0.16) / 0.68));
        const visible = d > -1 && d < 1;
        layer.style.visibility = visible ? "visible" : "hidden";
        if (visible) {
          layer.style.clipPath = "inset(" + amount * 100 + "% 0 0 0)";
          layer.style.setProperty("--zoom", String(1 + 0.115 * Math.abs(d)));
        }
      });
    };
    const schedule = () => {
      if (!request) request = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(request);
    };
  }, [count, flat]);
  function seek(i: number) {
    const root = track.current,
      stage = pin.current;
    if (!root || !stage || count < 2) return;
    window.scrollTo({
      top:
        window.scrollY +
        root.getBoundingClientRect().top -
        64 +
        ((root.offsetHeight - stage.offsetHeight) * i) / (count - 1),
      behavior: "smooth",
    });
  }
  function switchView() {
    setGrid(!grid);
    requestAnimationFrame(() =>
      document.getElementById("work")?.scrollIntoView({ behavior: "instant" }),
    );
  }
  return (
    <section id="work" aria-label="Selected work">
      <div
        ref={track}
        className={flat ? "reel-flat" : "reel-track"}
        style={flat ? undefined : { height: "calc(" + (100 + 58 * (count - 1)) + "svh - 64px)" }}
      >
        <div ref={pin} className={flat ? "reel-static" : "reel-pin"}>
          <div className="reel-head">
            <h2>
              <Kinetic text="Selected" /> <em>work</em>
              <span>.</span>
            </h2>
            {!reduced && !short && (
              <button onClick={switchView} className="reel-switch">
                <svg viewBox="0 0 16 16" width="14" fill="currentColor" aria-hidden="true">
                  <path
                    d={flat ? "M0 2h16v12H0z" : "M0 0h7v7H0zM9 0h7v7H9zM0 9h7v7H0zM9 9h7v7H9z"}
                  />
                </svg>
                {flat ? "Scroll view" : "Grid view"}
              </button>
            )}
          </div>
          {flat ? (
            <FrameGrid items={items} onPreview={onPreview} />
          ) : (
            <>
              <div className="reel-window">
                <ProjectLink work={work} onPreview={onPreview}>
                  {items.map((item, i) => {
                    const w = publicProjectPresentation(item);
                    return (
                      <div key={item.slug || i} className="reel-shot" aria-hidden="true">
                        {publicUrl(w.image) && (
                          <img
                            className="reel-haze"
                            {...coverImageProps(w.image, "92vw")}
                            loading="lazy"
                            alt=""
                            onError={(e) => (e.currentTarget.hidden = true)}
                          />
                        )}
                        <span>{w.title}</span>
                        {publicUrl(w.image) && (
                          <img
                            {...coverImageProps(w.image, "92vw")}
                            loading="lazy"
                            alt=""
                            onError={(e) => (e.currentTarget.hidden = true)}
                          />
                        )}
                      </div>
                    );
                  })}
                  <div key={work.slug || current} className="reel-info">
                    <span className="frame-label">
                      {[category, work.year].filter(Boolean).join("　 /　 ")}
                    </span>
                    <h3>
                      <Kinetic text={work.title} />
                    </h3>
                  </div>
                  <span className="reel-arrow" aria-hidden="true">
                    ↗
                  </span>
                </ProjectLink>
              </div>
              <div className="reel-controls">
                <span className="frame-label">
                  {number(current + 1)} / {number(count)}
                </span>
                {count > 1 && (
                  <>
                    <div className="reel-scale">
                      {items.map((item, i) => (
                        <button
                          key={i}
                          aria-label={"Show artwork " + item.title}
                          aria-current={i === current ? "step" : undefined}
                          onClick={() => seek(i)}
                        />
                      ))}
                    </div>
                    <div className="frame-steps">
                      {[-1, 1].map((dir) => (
                        <button
                          key={dir}
                          aria-label={dir < 0 ? "Previous artwork" : "Next artwork"}
                          onClick={() => seek((current + dir + count) % count)}
                        >
                          {dir < 0 ? "←" : "→"}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <a href="#after-work" className="reel-skip">
                  Skip ↓
                </a>
              </div>
            </>
          )}
        </div>
      </div>
      <div id="after-work">
        <WorkLinks />
      </div>
    </section>
  );
}

export function Artist({ full = false }: { full?: boolean }) {
  const c = useContent(),
    p = c.profile;
  const [broken, setBroken] = useState("");
  const portrait = normalizeAboutPortrait(p.aboutPortrait);
  const src = portrait.enabled && portrait.src !== broken ? aboutImageUrl(portrait.src) : "";
  const name = c.hero.first + " " + c.hero.last;
  const links = visibleNavigation(c.navigation, publicNavigationTargets(c));
  return (
    <section id="about" className="artist">
      <div className="artist-visual">
        {src ? (
          <img
            src={src}
            loading="lazy"
            alt={portrait.alt || name}
            onError={() => setBroken(src)}
            style={{
              objectFit: portrait.fit,
              objectPosition: portrait.positionX + "% " + portrait.positionY + "%",
            }}
          />
        ) : (
          <div className="artist-orbit" aria-hidden="true">
            <strong>
              {c.hero.first[0]}
              {c.hero.last[0]}
            </strong>
            {Array.from({ length: 13 }, (_, i) => (
              <i key={i} style={{ transform: "rotate(" + i * 13.85 + "deg)" }} />
            ))}
          </div>
        )}
        <div className="frame-label">{src && portrait.caption ? portrait.caption : p.location}</div>
      </div>
      <div className="artist-copy">
        <p className="frame-label">About the artist</p>
        {full ? (
          <h1>
            <Kinetic text={name} />
          </h1>
        ) : (
          <h2>
            <Kinetic text={"I’m " + c.hero.first + "."} />
          </h2>
        )}
        <p className="artist-intro">
          <Kinetic text={(full ? p.about : p.intro) || p.about || p.role} />
        </p>
        {full && p.bio && <p className="artist-bio">{p.bio}</p>}
        {c.sections.some((s) => s.show && s.id === "capabilities") &&
          c.capabilities.slice(0, 3).map((v, i) => (
            <details key={i}>
              <summary>
                <small className="frame-label">{number(i + 1)}</small>
                {v.title}
              </summary>
              <p>{v.description}</p>
            </details>
          ))}
        <div className="frame-actions">
          {!full && links.some((l) => l.target === "about-page") && (
            <a href="/about">Full profile ↗</a>
          )}
          <a href={full ? "/#contact" : "#contact"}>Start a project ↗</a>
        </div>
      </div>
    </section>
  );
}

function WorkLinks() {
  const c = useContent();
  const links = visibleNavigation(c.navigation, publicNavigationTargets(c));
  const nav = (id: string) => links.some((l) => l.target === id);
  const all = nav("work-index") ? "/work" : nav("archive") ? "#archive" : "";
  return (
    <div className="frame-actions">
      {all && (
        <a className="frame-pill" href={all}>
          All projects ↗
        </a>
      )}
      {nav("films") && c.films.some((f) => f.visible && f.video) && <a href="#films">Films ↗</a>}
    </div>
  );
}

export function Frames({
  play,
  hasReel,
  onPreview,
  children,
}: {
  play: () => void;
  hasReel: boolean;
  onPreview: (w: Work) => void;
  children: ReactNode;
}) {
  const { content: c, loaded } = useContentCtx();
  const { profile: p, hero, showreel } = c;
  const enabled = (id: string) => c.sections.some((s) => s.id === id && s.show);
  const links = visibleNavigation(c.navigation, publicNavigationTargets(c));
  const nav = (id: string) => links.find((l) => l.target === id);
  const projects = loaded ? c.works.filter((w) => w.visible && !isAcademicWork(w)) : [];
  const featured = enabled("featured") ? projects.filter((w) => w.featured) : [];
  const selection = featured.length ? featured : enabled("archive") ? projects : [];
  const shots = selection
    .map(publicProjectPresentation)
    .filter((w) => publicUrl(w.image) || publicUrl(w.video))
    .slice(0, 4);
  const [index, setIndex] = useState(0);
  const pos = index % Math.max(1, shots.length);
  const shot = shots[pos];
  const start = useRef<{ x: number; y: number } | null>(null);
  function step(dir: number) {
    if (shots.length > 1) setIndex((pos + dir + shots.length) % shots.length);
  }
  const reviews = enabled("testimonials") ? visibleTestimonials(c.testimonials).slice(0, 3) : [];
  const clients = enabled("clients") ? visibleCollaborations(c.collaborations) : [];
  const name = hero.first + " " + hero.last;
  const phone = p.whatsapp.replace(/\D/g, "");
  const all = nav("work-index") ? "/work" : nav("archive") ? "#archive" : "";
  return (
    <div className="frames">
      <header className="frame-hero" id="top" tabIndex={-1}>
        {shot && (
          <div
            className="frame-screen"
            onTouchStart={(e) => {
              const t = e.touches[0];
              start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
            }}
            onTouchEnd={(e) => {
              const from = start.current;
              start.current = null;
              if (!from) return;
              const t = e.changedTouches[0],
                dx = t.clientX - from.x;
              if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(t.clientY - from.y))
                step(dx < 0 ? 1 : -1);
            }}
          >
            <HeroMedia key={shot.slug || pos} work={shot} />
            <div aria-hidden="true" className="frame-gate">
              <div className="frame-counter frame-label">
                Frame　{number(pos + 1)} / {number(shots.length)}
              </div>
              <div className="frame-ticks" />
            </div>
          </div>
        )}
        <LightLines />
        <div className="frame-place frame-label">{p.location}</div>
        <div className="frame-identity">
          <p className="frame-label">
            <svg key={pos} className="frame-burst" viewBox="0 0 48 48" aria-hidden="true">
              {Array.from({ length: 6 }, (_, i) => (
                <path
                  key={i}
                  d="M24 0v48"
                  stroke="currentColor"
                  strokeWidth="5"
                  transform={"rotate(" + i * 30 + " 24 24)"}
                />
              ))}
            </svg>
            {p.role || "CGI Artist & Creative Director"}
          </p>
          <h1
            style={{
              fontSize:
                "min(" +
                Math.min(12, 80 / Math.max(hero.first.length, hero.last.length, 1)) +
                "vw, 18svh)",
            }}
          >
            <Kinetic text={hero.first} />
            <br />
            <Kinetic text={hero.last} />
            <span>.</span>
          </h1>
          <div className="frame-actions">
            {hasReel && showreel.heroButton && (
              <button className="frame-pill" onClick={play}>
                ▶ Play showreel
              </button>
            )}
            <a href={selection.length ? "#work" : all || "#contact"}>
              {selection.length || all ? hero.cta1 || "View work ↓" : "Contact ↗"}
            </a>
          </div>
        </div>
        <div className="frame-strip">
          {shots.length > 1 && (
            <div className="frame-thumbs" role="group" aria-label="Featured projects">
              {shots.map((w, i) => (
                <button
                  key={w.slug || i}
                  aria-label={"Show " + w.title}
                  aria-pressed={i === pos}
                  onClick={() => setIndex(i)}
                >
                  <span>{number(i + 1)}</span>
                  {publicUrl(w.image) && (
                    <img
                      {...coverImageProps(w.image, "100px")}
                      alt=""
                      onError={(e) => (e.currentTarget.hidden = true)}
                    />
                  )}
                </button>
              ))}
            </div>
          )}
          {shot && (
            <>
              <div className="frame-credit" aria-live="polite">
                <ProjectLink work={shot} onPreview={onPreview}>
                  <small>
                    {[
                      c.categories.find((cat) => cat.id === shot.category)?.name ||
                        "Featured project",
                      shot.year,
                    ]
                      .filter(Boolean)
                      .join(" / ")}
                  </small>{" "}
                  {shot.title} ↗
                </ProjectLink>
              </div>
              {shots.length > 1 && (
                <div className="frame-steps">
                  {[-1, 1].map((dir) => (
                    <button
                      key={dir}
                      aria-label={dir === 1 ? "Next project" : "Previous project"}
                      onClick={() => step(dir)}
                    >
                      {dir === 1 ? "→" : "←"}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </header>
      {hasReel && showreel.showSection && (
        <button className="frame-reel" id="showreel" onClick={play}>
          <span>▶　{showreel.title}</span>{" "}
          <span className="frame-label">Showreel {showreel.duration}</span>
        </button>
      )}
      {selection.length > 0 && <WorkShowcase items={selection.slice(0, 6)} onPreview={onPreview} />}
      {enabled("about") && <Artist />}
      {!!clients.length && (
        <section className="frame-block" id="clients">
          <h2>
            Collaborations<span>.</span>
          </h2>
          <CollaborationGrid entries={clients} />
        </section>
      )}
      {!!reviews.length && (
        <section className="frame-block" id="testimonials">
          <p className="frame-label">Client notes</p>
          {reviews.map((r, i) => (
            <figure key={i}>
              <blockquote>“{r.quote}”</blockquote>
              <figcaption>
                {[r.name, r.role, r.project].filter(Boolean).join(" · ")}{" "}
                {reviewSource(r.sourceUrl) && <a href={r.sourceUrl}>Review ↗</a>}
              </figcaption>
            </figure>
          ))}
        </section>
      )}
      {children}
      <footer className="frame-block" id="contact">
        <div className="frame-contact">
          <div>
            <p className="frame-label">{p.available ? p.availability : "Contact"}</p>
            <h2>
              {c.contact.headline1} <span>{c.contact.headlineOutline}</span> {c.contact.headline2}
            </h2>
            {p.email && <a href={"mailto:" + p.email}>{p.email} ↗</a>}
            {phone && <a href={"https://wa.me/" + phone}>WhatsApp ↗</a>}
          </div>
          <div id="project-inquiry">
            <ProjectInquiry allowSearchPrefill />
          </div>
        </div>
        <div className="frame-foot">
          {c.links
            .filter((l) => /^https?:\/\//i.test(l.url.trim()))
            .map((l, i) => (
              <a key={i} href={l.url} target="_blank" rel="noopener noreferrer">
                {l.label} ↗
              </a>
            ))}
        </div>
        <div className="frame-foot">
          <span>
            © {new Date().getFullYear()} {name}
          </span>
          {links
            .filter((l) =>
              ["pricing", "blog", "client-portal", "si", "archive", "commercial-services"].includes(
                l.target,
              ),
            )
            .map((l) => (
              <a key={l.target} href={l.href}>
                {l.label}
              </a>
            ))}
          <a href="/privacy">Privacy</a>
          <AnalyticsPrivacy />
          <a href="#top">Back to top ↑</a>
        </div>
        {c.footerNote && <p>{c.footerNote}</p>}
      </footer>
    </div>
  );
}
