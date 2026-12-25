import { useEffect, useState, type ReactNode } from "react";
import { useContentCtx, projectHref, type Work as Project } from "./content";
import { usePageMeta, NotFound } from "./UtilityPages";
import { collectionProjects, normalizeCreative, publicUrl } from "./creativeConfig";
import { publicProjectPresentation } from "./prestigePresentation";
import { coverImageProps } from "./coverImages";
import { isAcademicWork } from "./workClassification";
import Archive from "./Archive";
import Films from "./Films";
import AboutPortrait from "./AboutPortrait";
import { ResourceCards } from "./Resources";
import { JourneyExplorer } from "./CreativeExperiences";
import { TestimonialGrid, visibleTestimonials } from "./Testimonials";
import { CollaborationGrid, visibleCollaborations } from "./Clients";
import { InlineVideo } from "./InlineVideo";
import "./Editions.css";

// Restore deep links after the CMS loads, including destinations inside disclosures.
function useAnchor(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    function reveal() {
      const anchor = document.getElementById(location.hash.slice(1));
      if (!anchor) return;
      const folder = anchor.closest("details");
      if (folder) folder.open = true;
      anchor.scrollIntoView({ block: "start" });
    }
    const frame = requestAnimationFrame(reveal);
    window.addEventListener("hashchange", reveal);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", reveal);
    };
  }, [ready]);
}

function Plates({ items }: { items: Project[] }) {
  return (
    <div className="ed-plates">
      {items.map((source, i) => {
        const w = publicProjectPresentation(source);
        const cover = publicUrl(w.image) || publicUrl(w.shareImage);
        return (
          <a key={w.slug || i} href={projectHref(w)} className="ed-plate">
            <div className="ed-cover">
              {cover ? (
                <img
                  {...coverImageProps(cover, "(min-width:800px) 56vw, 95vw")}
                  alt=""
                  loading={i < 2 ? "eager" : "lazy"}
                />
              ) : (
                <span aria-hidden="true">{w.title.slice(0, 2)}</span>
              )}
              <span className="ed-number" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="ed-caption">
              <h3>{w.title}</h3>
              <span aria-hidden="true">↗</span>
            </div>
            <p className="ed-tag">{[w.year, w.subtitle].filter(Boolean).join(" / ")}</p>
          </a>
        );
      })}
    </div>
  );
}

export function Work() {
  const { content: c, loaded } = useContentCtx();
  const works = c.works.filter(
    (w) => w.visible && !isAcademicWork(w) && w.caseStudyEnabled !== false,
  );
  const cfg = normalizeCreative(c.creative);
  const collections = cfg.collectionsEnabled
    ? cfg.collections
        .filter((x) => x.visible && x.title)
        .map((x) => ({ ...x, items: collectionProjects(x.slugs, c.works) }))
        .filter((x) => x.items.length)
    : [];
  const archive = c.sections.find((s) => s.id === "archive" && s.show);
  const films =
    c.films.some((f) => f.visible && f.video) && c.sections.find((s) => s.id === "films" && s.show);
  const [filter, setFilter] = useState("");
  const groups = c.categories.filter((g) => works.some((w) => w.category === g.id));
  const selected = groups.some((g) => g.id === filter)
    ? works.filter((w) => w.category === filter)
    : works;
  usePageMeta(
    "Selected work | " + c.hero.first + " " + c.hero.last,
    loaded && !works.length && !films && !archive,
    "Explore CGI, 3D animation, product visualization and creative projects.",
  );
  useAnchor(loaded);
  return (
    <main className="editions">
      <div className="ed-margin">
        <p className="ed-tag">Portfolio / Project index</p>
        <div className="ed-mast">
          <h1>
            Work<span>.</span>
          </h1>
          <nav aria-label="Work sections" className="ed-links">
            {!!collections.length && <a href="#collections">Collections ↓</a>}
            {films && <a href="#films">Films ↓</a>}
            {archive && <a href="#archive">Archive ↓</a>}
          </nav>
        </div>
        {!loaded ? (
          <p role="status">Loading projects…</p>
        ) : !!works.length ? (
          <section aria-label="Case studies">
            <div className="ed-switch" role="group" aria-label="Filter case studies">
              {[{ id: "", name: "All" }, ...groups].map((g) => (
                <button key={g.id} aria-pressed={g.id === filter} onClick={() => setFilter(g.id)}>
                  {g.name}
                </button>
              ))}
              <span role="status" className="ed-tag">
                {selected.length} {selected.length === 1 ? "case study" : "case studies"}
              </span>
            </div>
            <Plates items={selected} />
          </section>
        ) : !archive && !films ? (
          <p>No projects available.</p>
        ) : null}
        {loaded && !!collections.length && (
          <section id="collections" className="ed-group">
            <h2>Collections</h2>
            {collections.map((x, i) => (
              <details key={i} className="ed-fold">
                <summary>{x.title}</summary>
                <p className="ed-copy">{x.description}</p>
                <Plates items={x.items} />
              </details>
            ))}
          </section>
        )}
      </div>
      {loaded && films && <Films n="↳" s={films} />}
      {loaded && archive && (
        <details className="ed-fold ed-margin">
          <summary>Search the archive</summary>
          <Archive n="↳" s={archive} />
        </details>
      )}
    </main>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="ed-row">
      <h3>{title}</h3>
      <div className="ed-copy">{children}</div>
    </div>
  );
}
function Visit({ url, label }: { url?: string; label?: string }) {
  const href = publicUrl(url);
  return href ? (
    <a className="ed-visit" href={href} rel="noopener noreferrer">
      {label || "View"} ↗
    </a>
  ) : null;
}

export function About() {
  const { content: c, loaded } = useContentCtx();
  const { profile: p, hero } = c;
  const name = hero.first + " " + hero.last;
  const show = (id: string) => c.sections.some((s) => s.id === id && s.show);
  const cfg = normalizeCreative(c.creative);
  const assets = cfg.assetsEnabled
    ? cfg.assets.filter((a) => a.visible && a.title && a.license && a.url)
    : [];
  const [query, setQuery] = useState("");
  const matches = assets.filter((a) =>
    (a.title + " " + a.description).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const credentials = c.works.filter((w) => w.visible && isAcademicWork(w));
  usePageMeta("About | " + name, loaded && !show("about"), p.intro);
  useAnchor(loaded);
  if (!loaded)
    return (
      <main className="editions ed-margin" role="status">
        Loading profile…
      </main>
    );
  if (!show("about") && !assets.length) return <NotFound />;
  return (
    <main className="editions ed-margin">
      {show("about") ? (
        <>
          <p className="ed-tag">About / {p.location}</p>
          <div className="ed-profile">
            <AboutPortrait settings={p.aboutPortrait} name={name}>
              {(withPortrait) => (
                <div className={withPortrait ? "ed-tight" : ""}>
                  <h1>
                    {hero.first}
                    <br />
                    {hero.last}
                    <span>.</span>
                  </h1>
                  <p className="ed-role">{p.role}</p>
                  <p className="ed-copy">{p.about || p.intro}</p>
                  {p.bio && (
                    <details className="ed-fold">
                      <summary>Full biography</summary>
                      <p className="ed-copy">{p.bio}</p>
                    </details>
                  )}
                  <div className="ed-links">
                    {c.links.map((l, i) => (
                      <Visit key={i} url={l.url} label={l.label} />
                    ))}
                  </div>
                </div>
              )}
            </AboutPortrait>
            {c.resources.showAbout && <ResourceCards resources={c.resources} />}
          </div>
          {show("capabilities") && !!c.capabilities.length && (
            <section id="services" className="ed-group">
              <h2 id="capabilities">Services</h2>
              {c.capabilities.map((x, i) => (
                <details className="ed-fold" key={i}>
                  <summary>{x.title}</summary>
                  <p className="ed-copy">{x.description}</p>
                  {x.video && <InlineVideo src={x.video} title={x.title} />}
                  <Visit url={x.link} label={x.linkLabel} />
                </details>
              ))}
            </section>
          )}
          {show("clients") && visibleCollaborations(c.collaborations).length > 0 && (
            <section className="ed-group" id="clients">
              <h2>Collaborations</h2>
              <CollaborationGrid entries={c.collaborations} />
            </section>
          )}
          {show("testimonials") && visibleTestimonials(c.testimonials).length > 0 && (
            <section className="ed-group" id="testimonials">
              <h2>Client feedback</h2>
              <TestimonialGrid entries={c.testimonials} />
            </section>
          )}
          <div className="ed-folds">
            {show("process") && !!c.process.length && (
              <details className="ed-fold" id="process">
                <summary>Process</summary>
                {c.process.map((x, i) => (
                  <Row key={i} title={x.title}>
                    {x.description}
                  </Row>
                ))}
              </details>
            )}
            {show("ventures") && !!c.ventures.length && (
              <details className="ed-fold" id="ventures">
                <summary>Ventures</summary>
                {c.ventures.map((x, i) => (
                  <Row key={i} title={x.name}>
                    <p className="ed-tag">{x.subtitle}</p>
                    {x.description}
                    <Visit url={x.url} label={x.linkLabel} />
                    {x.video && <InlineVideo src={x.video} title={x.name} />}
                  </Row>
                ))}
              </details>
            )}
            {show("journey") && !!c.journey.length && (
              <details className="ed-fold" id="journey">
                <summary>Professional journey</summary>
                <JourneyExplorer entries={c.journey} ventures={c.ventures} />
              </details>
            )}
            {show("toolkit") && !!c.tools.length && (
              <details className="ed-fold" id="tools">
                <summary id="toolkit">Toolkit</summary>
                {c.tools.map((x, i) => (
                  <Row key={i} title={x.name}>
                    {x.use}
                  </Row>
                ))}
              </details>
            )}
            {(!!credentials.length || (show("toolkit") && !!c.education.length)) && (
              <details className="ed-fold" id="education">
                <summary>Education</summary>
                {show("toolkit") &&
                  c.education.map((x, i) => (
                    <Row key={i} title={x.label}>
                      {x.text}
                    </Row>
                  ))}
                {credentials.map((w, i) => (
                  <Row key={w.slug || w.title + i} title={w.title}>
                    {w.image && <img {...coverImageProps(w.image)} alt="" loading="lazy" />}
                    <p className="ed-tag">
                      {w.year} {w.subtitle}
                    </p>
                    {w.description}
                    <p>{w.highlight}</p>
                    <Visit url={w.link} label={w.linkLabel} />
                  </Row>
                ))}
              </details>
            )}
            {show("pricing") && !!c.services.length && (
              <details className="ed-fold" id="pricing">
                <summary>Commissions</summary>
                {c.services.map((x, i) => (
                  <Row key={i} title={x.name}>
                    {x.price}
                    <p>{x.turnaround}</p>
                    <Visit url={x.link || "/contact"} label={x.linkLabel || "Enquire"} />
                    {x.video && <InlineVideo src={x.video} title={x.name} />}
                  </Row>
                ))}
                <p className="ed-copy">{c.servicesNote}</p>
              </details>
            )}
            {show("faq") && !!c.faqs.length && (
              <details className="ed-fold" id="faq">
                <summary>Frequently asked questions</summary>
                {c.faqs.map((x, i) => (
                  <Row key={i} title={x.question}>
                    {x.answer}
                  </Row>
                ))}
              </details>
            )}
          </div>
        </>
      ) : (
        <h1>Resources</h1>
      )}
      {!!assets.length && (
        <section className="ed-group" id="assets">
          <h2 id="assets-library">Asset library</h2>
          <input
            className="p-3 w-full border border-white/30"
            type="search"
            aria-label="Search assets"
            placeholder="Search assets"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {matches.map((x, i) => (
            <Row key={i} title={x.title}>
              {x.preview && <img src={x.preview} loading="lazy" alt="" />}
              {x.description}
              <p>License · {x.license}</p>
              <a
                className="ed-visit"
                href={x.url}
                download
                rel="noopener noreferrer"
                target="_blank"
              >
                Open resource ↗
              </a>
            </Row>
          ))}
          {!matches.length && <p role="status">No matching resources.</p>}
        </section>
      )}
    </main>
  );
}
