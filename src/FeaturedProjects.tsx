import { useState } from "react";
import { projectHref, useContent, type Work } from "./content";
import { coverImageProps } from "./coverImages";
import { publicUrl } from "./creativeConfig";
import { publicProjectPresentation } from "./prestigePresentation";
import { InlineProjectPanel } from "./ProjectGallery";
import { Reveal } from "./Fx";
import { isAcademicWork } from "./workClassification";

function Poster({ item, index }: { item: Work; index: number }) {
  const [failed, setFailed] = useState(false);
  const { categories } = useContent();
  const category = categories.find((c) => c.id === item.category)?.name;
  return (
    <>
      <div className="classic-image">
        {publicUrl(item.image) && !failed ? (
          <img
            {...coverImageProps(item.image, "(min-width: 800px) 54vw, 94vw")}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="font-mono text-acid">
            {item.video ? "▶ Play film" : "View project ↗"}
          </span>
        )}
        <small aria-hidden="true">{String(index + 1).padStart(2, "0")}</small>
        {item.video && <span className="classic-film">▶ Film</span>}
      </div>
      <div className="classic-title">
        <div>
          <h3>{item.title}</h3>
          <p>{[category, item.year].filter(Boolean).join(" / ")}</p>
        </div>
        <span aria-hidden="true">↗</span>
      </div>
    </>
  );
}

export function FeaturedProjects({ items }: { items: Work[] }) {
  const c = useContent();
  const [selected, setSelected] = useState<Work | null>(null);
  const hasArchive = c.sections.some((s) => s.show && s.id === "archive");
  const hasIndex = c.works.some(
    (w) => w.visible && !isAcademicWork(w) && w.caseStudyEnabled !== false,
  );
  return (
    <>
      <div className="classic-grid">
        {items.map((source, index) => {
          const work = publicProjectPresentation(source);
          const poster = <Poster item={work} index={index} />;
          return (
            <Reveal className="min-w-0" key={work.slug || index} delay={(index % 2) * 65}>
              {work.caseStudyEnabled !== false ? (
                <a className="classic-card" href={projectHref(work)}>
                  {poster}
                </a>
              ) : (
                <button
                  type="button"
                  className="classic-card"
                  aria-expanded={selected === source}
                  onClick={() => setSelected(selected === source ? null : source)}
                >
                  {poster}
                </button>
              )}
            </Reveal>
          );
        })}
      </div>
      {selected && (
        <InlineProjectPanel
          work={selected}
          category={c.categories.find((cat) => cat.id === selected.category)?.name}
          onClose={() => setSelected(null)}
        />
      )}
      <div className="mt-10 flex flex-wrap items-center gap-6">
        {(hasArchive || hasIndex) && (
          <a
            className="rounded-full border border-acid/50 px-6 py-3 text-sm font-semibold text-acid transition-colors hover:bg-acid hover:text-black"
            href={hasArchive ? "#archive" : "/work"}
          >
            Explore all work ↗
          </a>
        )}
        {c.sections.some((s) => s.show && s.id === "films") &&
          c.films.some((f) => f.visible && f.video) && (
            <a href="#films" className="text-sm hover:text-acid">
              Watch films ↗
            </a>
          )}
      </div>
    </>
  );
}
