import Arrow from "./Arrow";
import { useEffect, useState, type ReactNode } from "react";
import { useContent, type Work } from "./content";
import { publicNavigationTargets } from "./publicNavigation";
import Navigation from "./Navigation";
import { useContentCtx } from "./content";
import CommercialLinks from "./CommercialLinks";
import { AnalyticsPrivacy } from "./AnalyticsTracker";
import { normalizeCreative } from "./creativeConfig";
import QuickSearch from "./QuickSearch";
import { Detail } from "./Archive";
import { ShowreelPlayer, showreelSource } from "./Showreel";
import { trackEvent } from "./analytics";

export function useSearchShortcut(open: () => void) {
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (
        !(e.ctrlKey || e.metaKey) ||
        e.key.toLowerCase() !== "k" ||
        e.altKey ||
        e.shiftKey ||
        e.repeat ||
        e.isComposing
      )
        return;
      if (
        document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]') ||
        document.fullscreenElement
      )
        return;
      e.preventDefault();
      open();
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [open]);
}
export default function GlobalNavigation({ children }: { children: ReactNode }) {
  const c = useContent();
  const [search, setSearch] = useState(false),
    [project, setProject] = useState<Work | null>(null),
    [reel, setReel] = useState(false);
  const available = publicNavigationTargets(c);
  const hasReel = c.showreel.enabled && !!showreelSource(c.showreel.video);
  useSearchShortcut(() => setSearch(true));
  const { loaded } = useContentCtx();
  const config = normalizeCreative(c.creative);
  useEffect(() => {
    if (!loaded) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(location.hash.slice(1))?.scrollIntoView(),
    );
    return () => cancelAnimationFrame(frame);
  }, [loaded]);
  return (
    <div className="af-site" data-page={location.pathname.split("/")[1]}>
      <a
        href="#public-page-content"
        className="site-skip-link"
        onClick={(e) => {
          e.preventDefault();
          const node = document.getElementById("public-page-content");
          node?.focus({ preventScroll: true });
          node?.scrollIntoView({ block: "start" });
        }}
      >
        Skip to main content
      </a>
      <Navigation onSearch={() => setSearch(true)} />
      <QuickSearch
        home={false}
        open={search}
        onClose={() => setSearch(false)}
        available={available}
        showreel={hasReel}
        onShowreel={() => {
          trackEvent("showreel");
          setReel(true);
        }}
        onProject={setProject}
        onService={(service) => {
          try {
            sessionStorage.setItem("pk-inquiry-service", service);
          } catch {
            /* Storage unavailable; open contact without prefill. */
          }
          location.assign("/contact#project-inquiry");
        }}
      />
      <div id="public-page-content" tabIndex={-1} className="scroll-mt-16">
        {children}
      </div>
      <footer className="af-end">
        {location.pathname !== "/contact" && (
          <a href="/contact" className="af-pitch">
            {c.hero.cta2 || "Start a project"}{" "}
            <span>
              <Arrow />
            </span>
          </a>
        )}
        <CommercialLinks />
        <div className="af-footlinks">
          <a href="/">
            {c.hero.first} {c.hero.last}
          </a>
          <a href="/work">Work</a>
          <a href="/about">About</a>
          <a href="/blog">Blog</a>
          <a href="/contact">Contact</a>
          {config.sinhala && <a href="/si">සිංහල</a>}
          {config.portalEnabled && <a href="/client-portal">Client portal</a>}
          <a href="/privacy">Privacy</a>
          <AnalyticsPrivacy />
        </div>
        {c.footerNote && <p>{c.footerNote}</p>}
      </footer>
      {project && (
        <Detail
          items={[project]}
          index={0}
          onIndex={() => {}}
          onClose={() => setProject(null)}
          catName={(id) => c.categories.find((cat) => cat.id === id)?.name ?? "Other"}
        />
      )}
      {reel && hasReel && <ShowreelPlayer reel={c.showreel} onClose={() => setReel(false)} />}
    </div>
  );
}
