import { trackEvent } from "./analytics";
import type { Content } from "./content";

/** Only public, direct PDF links; reject javascript/data and protocol-relative URLs. */
export function pdfUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const text = value.trim();
  if (!text || /[\\\s\u0000-\u001f\u007f]/.test(text)) return "";
  try {
    const local = text.startsWith("/") && !text.startsWith("//");
    if (!local && !/^https:\/\//i.test(text)) return "";
    const url = new URL(text, "https://portfolio.invalid");
    if (url.protocol !== "https:" || url.username || url.password || !/\.pdf$/i.test(url.pathname) || (local && url.pathname.startsWith("//"))) return "";
    return local ? `${url.pathname}${url.search}${url.hash}` : url.href;
  } catch { return ""; }
}

export function resourceLinks(resources: Content["resources"]) {
  return ([
    { key: "cv", title: "Curriculum vitae", action: "CV", filename: "Pethum-Kashmira-CV.pdf", document: resources.cv },
    { key: "mediaKit", title: "Media kit", action: "media kit", filename: "Pethum-Kashmira-Media-Kit.pdf", document: resources.mediaKit },
  ] as const).flatMap((item) => {
    const href = pdfUrl(item.document.url);
    if (!item.document.enabled || !href) return [];
    const local = href.startsWith("/");
    const url = new URL(href, "https://portfolio.invalid");
    // Supabase public objects support the download query option. Other remote
    // hosts control whether their PDFs open inline or download.
    const storage = /\.supabase\.co$/i.test(url.hostname) && url.pathname.startsWith("/storage/v1/object/public/");
    if (storage) url.searchParams.set("download", item.filename);
    return [{ ...item, href, downloadHref: local ? href : storage ? url.href : "", local }];
  });
}

function FileIcon() {
  return <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

export function ResourceCards({ resources }: { resources: Content["resources"] }) {
  const links = resourceLinks(resources);
  if (!resources.showAbout || !links.length) return null;
  return <div className="mt-12 border-t border-white/10 pt-8" id="resources">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="font-mono text-xs uppercase tracking-widest text-acid">Professional resources</p><h3 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Take my work with you.</h3></div>
      <p className="max-w-sm text-sm text-white/55">Documents for recruiters, clients and creative collaborators.</p>
    </div>
    <div className={`mt-6 grid gap-4 ${links.length > 1 ? "md:grid-cols-2" : ""}`}>
      {links.map((item) => <article className="group flex min-w-0 flex-col gap-4 rounded-2xl border border-white/10 bg-panel/80 p-5 transition-colors hover:border-acid/50 sm:p-6" key={item.key}>
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-acid/25 bg-acid/10 text-acid"><FileIcon /></div>
          <div className="min-w-0 flex-1"><p className="font-mono text-[10px] uppercase tracking-widest text-acid">PDF document{item.document.updated.trim() ? ` · ${item.document.updated.trim()}` : ""}</p><h4 className="mt-1 text-xl font-semibold tracking-tight">{item.title}</h4>{item.document.description.trim() && <p className="mt-2 break-words text-sm leading-relaxed text-white/60">{item.document.description}</p>}</div>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-3">
          {item.downloadHref && <a className="rounded-full bg-acid px-5 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-black transition hover:bg-white focus-visible:outline-2 focus-visible:outline-acid" onClick={() => trackEvent("resource", item.key === "cv" ? "CV" : "Media kit")} data-resource-link href={item.downloadHref} {...(item.local ? { download: item.filename } : {})}>Download {item.action} ↓</a>}
          <a className="rounded-full border border-white/20 px-5 py-2.5 font-mono text-[11px] uppercase tracking-wider text-white transition hover:border-acid hover:text-acid" onClick={() => trackEvent("resource", item.key === "cv" ? "CV" : "Media kit")} data-resource-link href={item.href} target="_blank" rel="noopener noreferrer">{item.downloadHref ? `Preview ${item.action}` : `Open ${item.action} (PDF)`} ↗</a>
        </div>
      </article>)}
    </div>
  </div>;
}

export function ResourceFooterLinks({ resources }: { resources: Content["resources"] }) {
  if (!resources.showFooter) return null;
  const links = resourceLinks(resources);
  if (!links.length) return null;
  return <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/10 pt-6">
    <span className="mr-2 font-mono text-xs uppercase tracking-widest text-white/50">Professional resources</span>
    {links.map((item) => <a key={item.key} className="rounded-full border border-white/20 px-4 py-2 font-mono text-xs uppercase tracking-wider transition hover:border-acid hover:text-acid" onClick={() => trackEvent("resource", item.key === "cv" ? "CV" : "Media kit")} data-resource-link href={item.downloadHref || item.href} {...(item.downloadHref ? (item.local ? { download: item.filename } : {}) : { target: "_blank", rel: "noopener noreferrer" })}>{item.downloadHref ? `Download ${item.action} ↓` : `Open ${item.action} ↗`}</a>)}
  </div>;
}
