import { useRef, useState } from "react";
import { useContentCtx, projectHref, type Content } from "./content";
import { isAcademicWork } from "./workClassification";
import { aboutImageUrl } from "./aboutPortrait";
import { ShowreelPlayer, showreelSource } from "./Showreel";
import { useReducedMotion } from "./Motion";
import "./light-preview.css";

export default function LightPreview() {
  const { content, loaded } = useContentCtx();
  return loaded ? (
    <LightHome content={content} />
  ) : (
    <p className="p-12" role="status">
      Loading portfolio…
    </p>
  );
}

export function LightHome({ content: c }: { content: Content }) {
  const menu = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const enabled = (id: string) => c.sections.find((s) => s.id === id)?.show !== false;
  const works = enabled("featured")
    ? c.works.filter((w) => w.visible && w.featured && !isAcademicWork(w)).slice(0, 4)
    : [];
  const portrait = c.profile.aboutPortrait;
  const process = works
    .flatMap((w) => (w.caseStudyEnabled === false ? [] : (w.caseProcessImages ?? [])))
    .map(aboutImageUrl)
    .find(Boolean);
  const photo = (portrait.enabled && aboutImageUrl(portrait.src)) || process;
  const reel = c.showreel;
  const playable = reel.enabled && showreelSource(reel.video);
  const links = (
    <>
      <a href={works.length ? "#work" : "/work"}>Work</a>
      <a href={enabled("about") ? "#about" : "/about"}>About</a>
      <a href="#contact">Contact</a>
    </>
  );
  return (
    <main className="pk-light" id="top">
      <header
        className="pk-hero"
        onPointerMove={(e) => {
          if (reduced || e.pointerType !== "mouse") return;
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--x", e.clientX - box.left + "px");
          e.currentTarget.style.setProperty("--y", e.clientY - box.top + "px");
        }}
      >
        <nav aria-label="Main">
          <a href="#top" aria-label="Pethum Kashmira home">
            PK
          </a>
          <div className="hidden gap-8 md:flex">{links}</div>
          <button className="md:hidden" onClick={() => menu.current?.showModal()}>
            Menu ＋
          </button>
        </nav>
        <dialog
          ref={menu}
          aria-label="Navigation"
          onClick={(e) => {
            if ((e.target as Element).closest("button,a")) menu.current?.close();
          }}
        >
          <button>Close ×</button>
          {links}
        </dialog>
        <div className="pk-title">
          <h1>
            {c.hero.first}
            <br />
            {c.hero.last}
          </h1>
          <p>3D Artist &amp; Creative Director</p>
        </div>
        <div className="pk-actions">
          <a href={works.length ? "#work" : "/work"}>Explore work ↘</a>
          {playable && reel.heroButton ? (
            <button onClick={() => setPlaying(true)}>Play reel ▸</button>
          ) : (
            <a href="#contact">Get in touch ↗</a>
          )}
        </div>
      </header>
      {works.length > 0 && (
        <section id="work">
          <div className="flex items-end justify-between gap-4">
            <h2>
              Selected <i>Work</i>
            </h2>
            <a className="pk-link" href="/work">
              View all work ↗
            </a>
          </div>
          <div className="pk-gallery">
            {works.map((w, i) => {
              const image = aboutImageUrl(w.image);
              const label = c.categories.find((t) => t.id === w.category)?.name || w.category;
              const contents = (
                <>
                  <div className="pk-media">
                    {image && (
                      <img
                        loading="lazy"
                        src={image}
                        alt=""
                        onError={(e) => (e.currentTarget.hidden = true)}
                      />
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-3">
                    <small>0{i + 1}</small>
                    <h3>{w.title}</h3>
                    {w.caseStudyEnabled !== false && <span>↗</span>}
                  </div>
                  <p>{[label, w.caseRole, w.year].filter(Boolean).join(" / ")}</p>
                </>
              );
              return (
                <article key={w.slug || w.title}>
                  {w.caseStudyEnabled === false ? (
                    contents
                  ) : (
                    <a href={projectHref(w)}>{contents}</a>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
      {enabled("about") && (
        <section id="about">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <h2>
                <i>I work with light, materials and motion.</i>
              </h2>
              <a className="pk-link" href="/about">
                About me ↗
              </a>
            </div>
            {photo ? (
              <img
                loading="lazy"
                alt={photo === process ? "CGI process" : portrait.alt}
                src={photo}
                style={{ objectPosition: portrait.positionX + "% " + portrait.positionY + "%" }}
              />
            ) : (
              <p>{c.profile.about}</p>
            )}
          </div>
          <div className="pk-skills">
            <strong>Capabilities</strong>
            <span>Product CGI</span>
            <span>Animation</span>
            <span>Art Direction</span>
          </div>
        </section>
      )}
      {playable && reel.showSection && (
        <button className="pk-film" onClick={() => setPlaying(true)}>
          {aboutImageUrl(reel.poster) && <img loading="lazy" alt="" src={reel.poster} />}
          <span>Play reel ▸</span>
        </button>
      )}
      {playing && <ShowreelPlayer reel={reel} onClose={() => setPlaying(false)} />}
      <footer id="contact">
        <h2>
          Have a project
          <br />
          <i>in mind?</i>
        </h2>
        <a className="pk-link" href={"mailto:" + c.profile.email}>
          {c.profile.email} ↗
        </a>
        <div className="mt-20 flex justify-between">
          <span>{c.profile.location}</span>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </main>
  );
}
