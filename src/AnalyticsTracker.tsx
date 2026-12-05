import { parseCommercialPath } from "./commercialConfig";
import { projectSlugFromPath } from "./projectRoutes";
import { useEffect, useRef, useState } from "react";
import { ANALYTICS_KEY, analyticsAllowed, trackEvent } from "./analytics";

export function AnalyticsTracker({ path }: { path: string }) {
  const last = useRef("");
  useEffect(() => {
    const u = new URL(path, location.origin);
    const p = u.pathname.replace(/\/+$/, "");
    const project = projectSlugFromPath(u.pathname + u.search);
    const commercial = parseCommercialPath(p);
    const category = commercial ? ({services:"Service",industries:"Industry",films:"Film",careers:"Career"})[commercial.kind] : p==="/product-studio"?"Product studio":"";
    const label = category || (project ? "Case study" : !p ? "Home" : p === "/blog" ? "Blog" : p.startsWith("/blog/") ? "Article" : "Other");
    // Ignore arbitrary query parameters and hash-only navigation.
    const route = project ? `project:${project}` : p || "/";
    if (last.current !== route) { last.current = route; trackEvent("page", label); }
  }, [path]);
  useEffect(() => {
    const click = (event: MouseEvent) => {
      const a = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || a.hasAttribute("data-resource-link")) return;
      try { const u = new URL(a.href, location.origin); if (["http:","https:"].includes(u.protocol) && u.origin !== location.origin) trackEvent("outbound"); } catch { /* ignore */ }
    };
    document.addEventListener("click",click,true);
    return () => document.removeEventListener("click",click,true);
  }, []);
  return null;
}
export function AnalyticsPrivacy() {
  const [enabled, setEnabled] = useState(analyticsAllowed);
  return <button type="button" title="Controls optional anonymous engagement counters. Saved inquiries are counted separately." className="underline-offset-4 hover:text-acid hover:underline" onClick={() => { try { if (enabled) localStorage.setItem(ANALYTICS_KEY,"1"); else localStorage.removeItem(ANALYTICS_KEY); setEnabled(analyticsAllowed()); } catch { setEnabled(false); } }}>Analytics: {enabled ? "on" : "off"}</button>;
}
