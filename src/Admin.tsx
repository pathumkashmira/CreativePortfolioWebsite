import {hasPrestigeReview,prestigeReviewDraft} from "./testimonialProjects";
import PrestigeImport from "./PrestigeImport";
import {PRESTIGE_SLUG} from "./prestigeCampaign";
import {mediaKind as galleryMediaKind} from "./mediaPolicy";
import BlenderImport from "./BlenderImport";
import {labEntryPath} from "./labExperiments";
import {getLabModels} from "./LabModels";
import {particleExample,compositeExample,exampleGraph,geometryExample,geometryShapes,geometryShapeNames,materialExample,materialPatterns,materialPatternNames,parseGraph,type LabMedia} from "./labExperiments";
import LabGraphAuthor from "./LabGraphAuthor";
import { RevisionHistory, WebsiteDiagnostics } from "./StudioManagement";
import { changedSections } from "./studioDiagnostics";
import { FeatureReadiness } from "./FeatureDiscovery";
import { isAcademicWork } from "./workClassification";
import CommercialAdmin from "./CommercialAdmin";
import { normalizeCommercial } from "./commercialConfig";
import { AboutPortraitFigure } from "./AboutPortrait";
import { aboutImageUrl, normalizeAboutPortrait, type AboutPortraitSettings } from "./aboutPortrait";
import { optimizePublicImage } from "./optimizeUpload";
import { formatBytes, PUBLIC_IMAGE_LIMIT, type ImageProfile } from "./mediaPolicy";
import MediaInventory from "./MediaInventory";
import {normalizeCreative} from "./creativeConfig";
import CreativeAdmin from "./CreativeAdmin";
import ClientPortalAdmin from "./ClientPortalAdmin";
import { buildSitemap, type SitemapPost } from "./sitemap";
import { indexingBlockedAtBuild } from "./seoPolicy";
import { validCanonicalOrigin } from "./seoUrls";
import ContentWorkspace from "./ContentWorkspace";
import ThumbnailMaker from "./ThumbnailMaker";
import AnalyticsDashboard from "./AnalyticsDashboard";
import { defaultNavigation, NAV_GROUPS, NAV_TARGETS, type NavItem } from "./navConfig";
import { pdfUrl } from "./Resources";
import { showreelSource } from "./Showreel";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import PostsAdmin from "./PostsAdmin";
import InquiryCRM from "./InquiryCRM";
import { api, defaultContent, LAYOUTS, merge, normalizeWorkSlugs, TOOL_GROUPS, toolGroup, useContentCtx, type Collaboration, type Testimonial, type LabModel, type Content, type Layout, type Work, type StudioTool } from "./content";

type Field = { key: string; label: string; type?: "text" | "textarea" | "number" | "image" | "video" | "model" | "gallery" | "bool" | "select"; options?: string[]; choices?: { value: string; label: string }[]; hint?: string; wide?: boolean };
type Stats = { days: { day: string; views: number; clicks: number }[]; totalViews: number; messages: number; unread: number; updatedAt?: string };

const TOKEN_KEY = "pk_admin_token";
const DRAFT_KEY = "pk_admin_draft";
const inputCls = "w-full rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-acid";
const btn = "rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-40";
const btnPrimary = `${btn} bg-acid text-black hover:bg-white`;
const btnGhost = `${btn} border border-white/20 text-white hover:border-acid hover:text-acid`;

const ADMIN_NAV_GROUPS: { label: string; items: [string, string][] }[] = [
  { label: "Workspace", items: [["overview", "Overview"], ["analytics", "Visitor analytics"], ["messages", "Client inquiries"], ["clientportal", "Private client portal"]] },
  { label: "Portfolio", items: [["works", "Works"], ["categories", "Categories"], ["films", "Films & AI"], ["posts", "Blog posts"], ["lab", "Creative Lab"], ["creative", "Creative experiences"]] },
  { label: "Brand & website", items: [["site", "Hero & theme"], ["sections", "Sections & text"], ["navigation", "Navigation"], ["profile", "Profile & links"], ["ventures", "Ventures"], ["clients", "Clients & collaborations"], ["testimonials", "Client testimonials"], ["resources", "CV & media kit"]] },
  { label: "Services & expertise", items: [["capabilities", "Capabilities"], ["services", "Pricing"], ["commercial", "Commercial growth & SEO"], ["process", "Process"], ["tools", "Toolkit"], ["faqs", "FAQ"], ["journey", "Journey"], ["articles", "Writing links"]] },
  { label: "Settings", items: [["workspace", "Backup & drafts"], ["revisions", "Publication history"], ["diagnostics", "Website diagnostics"], ["media", "Media inventory"], ["seo", "SEO"], ["security", "Security"]] },
 ];
const NAV = ADMIN_NAV_GROUPS.flatMap((group) => group.items);
const ADMIN_TAB_KEY = "pk_admin_last_panel";
function initialAdminTab() {
  try {
    const saved = sessionStorage.getItem(ADMIN_TAB_KEY);
    if (saved && NAV.some(([id]) => id === saved)) return saved;
  } catch { /* storage may be unavailable */ }
  return "overview";
}
function AdminSidebar({ tab, go, unread, query, setQuery, close, searchRef }: {
  tab: string; go: (id: string) => void; unread: number;
  query: string; setQuery: (value: string) => void; close: () => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
}) {
  const q = query.trim().toLowerCase();
  const groups = ADMIN_NAV_GROUPS.map(group => ({ ...group, items: group.items.filter(([id, label]) => `${group.label} ${id} ${label}`.toLowerCase().includes(q)) })).filter(group => group.items.length);
  return (
    <>
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-acid text-sm font-bold text-black">PK</span>
        <div className="min-w-0 flex-1"><p className="text-sm font-semibold">Studio workspace</p><p className="text-xs text-white/50">Portfolio manager</p></div>
        <button aria-label="Close admin menu" className="h-10 w-10 rounded-lg border border-white/20 lg:hidden" onClick={close} type="button">✕</button>
      </div>
      <div className="sticky top-0 z-10 mb-5 bg-panel pb-2 pt-1">
        <label className="sr-only" htmlFor="admin-module-search">Find a dashboard module</label>
        <div className="relative">
          <input autoComplete="off" className={`${inputCls} pr-10`} id="admin-module-search" onChange={e => setQuery(e.target.value)} placeholder="Find a module…" ref={searchRef} type="text" value={query} />
          {query && <button aria-label="Clear module search" className="absolute inset-y-0 right-0 w-9 text-white/70 hover:text-acid" onClick={() => {setQuery(""); searchRef.current?.focus();}} type="button">✕</button>}
        </div>
        {q && <p className="mt-2 text-xs text-white/50" aria-live="polite">{groups.reduce((n, group) => n + group.items.length, 0)} matching modules</p>}
      </div>
      <nav aria-label="Admin modules" className="grid gap-5">
        {groups.map(group => (
          <div className="grid gap-1" key={group.label}>
            <h2 className="px-3 pb-1 font-mono text-[10px] uppercase tracking-widest text-white/50">{group.label}</h2>
            {group.items.map(([id, label]) => (
              <button aria-current={tab === id ? "page" : undefined} className={`flex min-h-10 items-center justify-between gap-2 rounded-lg border border-transparent px-3 py-2 text-left text-sm leading-tight transition focus-visible:outline-2 focus-visible:outline-acid ${tab === id ? "border-acid/30 bg-acid/10 font-semibold text-acid" : "text-white/70 hover:bg-white/5 hover:text-white"}`} key={id} onClick={() => go(id)} type="button">
                <span className="min-w-0">{label}</span>
                {id === "messages" && unread > 0 && <span className="shrink-0 rounded-full bg-hot px-2 text-[11px] font-bold text-white">{unread}</span>}
              </button>
            ))}
          </div>
        ))}
        {!groups.length && <p className="px-2 py-3 text-sm text-white/55">No matching modules. Try another term.</p>}
      </nav>
    </>
  );
}

/* ---------- small building blocks ---------- */
function Toast({ msg, kind }: { msg: string; kind: "ok" | "err" }) {
  return (
    <div className={`fixed bottom-6 left-1/2 z-[200] -translate-x-1/2 rounded-full px-5 py-3 text-sm font-semibold shadow-xl ${kind === "ok" ? "bg-acid text-black" : "bg-red-500 text-white"}`} role="status">
      {msg}
    </div>
  );
}

function Card({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-panel p-5 md:p-6">
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between gap-4">
          {title && <h3 className="text-base font-semibold">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function Label({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-widest text-white/55">
      {children}
      {hint && <span className="ml-2 normal-case tracking-normal text-white/35">{hint}</span>}
    </span>
  );
}

function ImageInput({ value, onChange, token, notify, kind = "image" }: { value: string; onChange: (v: string) => void; token: string; notify: (m: string, k?: "ok" | "err") => void; kind?: "image" | "video" }) {
  const [busy, setBusy] = useState(false);
  const [optimize, setOptimize] = useState(true);
  const [profile, setProfile] = useState<ImageProfile>("web");
  const ref = useRef<HTMLInputElement>(null);
  const isVideo = kind === "video";
  const upload = async (file: File) => {
    if (isVideo && file.size > 50 * 1024 * 1024) {if(ref.current)ref.current.value="";return notify("Video must be under 50 MB. Compress it or paste a YouTube/Vimeo link.", "err");}
    setBusy(true);
    try {
      const form = new FormData();
      const prepared = !isVideo && optimize ? await optimizePublicImage(file, profile) : file;
      if (!isVideo && prepared.size > PUBLIC_IMAGE_LIMIT) throw new Error("Image exceeds 8 MiB after preparation. Resize or compress it first.");
      form.append("file", prepared);
      const r = await api<{ url: string }>("/admin/upload", { form, token });
      onChange(r.url);
      notify(isVideo ? `Video uploaded (${formatBytes(prepared.size)})` : `Image uploaded (${formatBytes(file.size)} → ${formatBytes(prepared.size)})`);
    } catch (e) {
      notify((e as Error).message, "err");
    } finally {
      setBusy(false); if (ref.current) ref.current.value = "";
    }
  };
  const isEmbed = /youtu|vimeo/.test(value);
  return (
    <div className="flex gap-3">
      <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-black">
        {!value ? (
          <div className="flex h-full items-center justify-center text-xs text-white/30">{isVideo ? "No video" : "No image"}</div>
        ) : isVideo ? (
          isEmbed ? <div className="flex h-full items-center justify-center text-xs text-white/60">▶ Embed</div> : <video className="h-full w-full object-cover" muted playsInline preload="none" src={value} />
        ) : (
          <img alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" src={value} />
        )}
      </div>
      <div className="grid flex-1 gap-2">
        <input className={inputCls} disabled={busy} onChange={(e) => onChange(e.target.value)} placeholder={isVideo ? "Video URL (MP4/WebM, YouTube or Vimeo) or upload" : "Image URL or upload"} value={value} />
        <div className="flex flex-wrap items-center gap-2">
          <input accept={isVideo ? "video/mp4,video/webm,video/quicktime" : "image/png,image/jpeg,image/webp,image/gif,image/avif"} className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} ref={ref} type="file" />
          <button className={`${btnGhost} !px-3 !py-1.5 text-xs`} disabled={busy} onClick={() => ref.current?.click()} type="button">{busy ? "Uploading..." : isVideo ? "Upload video" : "Upload image"}</button>
          {value && <button className={`${btnGhost} !px-3 !py-1.5 text-xs`} disabled={busy} onClick={() => onChange("")} type="button">Remove</button>}
          {!isVideo && <label className="flex items-center gap-2 text-[11px] text-white/55"><input type="checkbox" checked={optimize} onChange={e=>setOptimize(e.target.checked)} disabled={busy} /> Optimize still PNG/JPEG to WebP</label>}
          {!isVideo && optimize && <label className="flex items-center gap-2 text-xs text-white/65">Image size <select aria-label="Image optimization profile" className="rounded border border-white/20 bg-ink p-1" disabled={busy} value={profile} onChange={e=>setProfile(e.target.value as ImageProfile)}><option value="web">Web · 1920px</option><option value="thumbnail">Thumbnail · 640px</option><option value="detail">Detail · 2560px</option></select></label>}
          {isVideo && <span className="text-[11px] text-white/40">MP4/WebM under 50 MB. Short loops (5–15 s) work best.</span>}
        </div>
      </div>
    </div>
  );
}

function GalleryInput({ value, onChange, token, notify }: { value: string[]; onChange: (v: string[]) => void; token: string; notify: (m: string, k?: "ok" | "err") => void }) {
  const [busy, setBusy] = useState(false);
  const [optimize, setOptimize] = useState(true);
  const [profile, setProfile] = useState<ImageProfile>("web");
  const ref = useRef<HTMLInputElement>(null);
  const add = async (files: FileList) => {
    setBusy(true);
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      try {
        const form = new FormData();
        const video=/^video\/(mp4|webm|quicktime)$/.test(file.type);
        if(!video&&!file.type.startsWith("image/"))throw new Error("Choose an image, MP4, WebM or MOV.");
        const prepared=!video&&optimize?await optimizePublicImage(file,profile):file;
        if(prepared.size>(video?50*1024*1024:PUBLIC_IMAGE_LIMIT))throw new Error(video?"Video exceeds 50 MiB. Compress it first.":"Image exceeds 8 MiB. Resize or compress it first.");
        form.append("file", prepared);
        urls.push((await api<{ url: string }>("/admin/upload", { form, token })).url);
      } catch (e) {
        notify(`${file.name}: ${(e as Error).message}`, "err");
      }
    }
    if (urls.length) { onChange([...value, ...urls]); notify(`${urls.length} media file${urls.length > 1 ? "s" : ""} uploaded`); }
    setBusy(false); if (ref.current) ref.current.value="";
  };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {value.map((u, i) => (
          <div className="group relative h-20 w-28 overflow-hidden rounded-lg border border-white/15" key={u + i}>
            {galleryMediaKind(u)==="video"?<video src={u} muted playsInline preload="metadata" className="h-full w-full object-cover"/>:<img alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" src={u} />}
            <button aria-label="Remove media" className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-black/80 text-xs text-white" disabled={busy} onClick={() => onChange(value.filter((_, x) => x !== i))} type="button">✕</button>
          </div>
        ))}
        <input accept="image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime" className="hidden" multiple onChange={(e) => e.target.files?.length && add(e.target.files)} ref={ref} type="file" />
        <button className="flex h-20 w-28 items-center justify-center rounded-lg border border-dashed border-white/30 text-xs text-white/60 transition hover:border-acid hover:text-acid" disabled={busy} onClick={() => ref.current?.click()} type="button">{busy ? "Uploading..." : "+ Add media"}</button>
      </div>
      <label className="mt-2 flex items-center gap-2 text-xs text-white/55"><input type="checkbox" checked={optimize} disabled={busy} onChange={e=>setOptimize(e.target.checked)} /> Optimize still PNG/JPEG to WebP</label>
      {optimize && <label className="flex items-center gap-2 text-xs text-white/65">Image size <select aria-label="Image optimization profile" className="rounded border border-white/20 bg-ink p-1" disabled={busy} value={profile} onChange={e=>setProfile(e.target.value as ImageProfile)}><option value="web">Web · 1920px</option><option value="thumbnail">Thumbnail · 640px</option><option value="detail">Detail · 2560px</option></select></label>}
      <p className="mt-2 text-[11px] text-white/40">Select images and videos together. They appear in the project's mixed-media gallery. MP4/WebM recommended.</p>
    </div>
  );
}

function ModelInput({ value, onChange, token, notify }: { value: string; onChange: (value: string) => void; token: string; notify: (m: string, k?: "ok" | "err") => void }) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const upload = async (file: File) => {
    if (!/\.glb$/i.test(file.name) || file.size < 20 || file.size > 20 * 1024 * 1024) return notify("Choose a .glb file (up to 20 MB).", "err");
    setBusy(true);
    try {
      const header = new DataView(await file.slice(0,12).arrayBuffer());
      if (header.getUint32(0,true)!==0x46546c67 || header.getUint32(4,true)!==2 || header.getUint32(8,true)!==file.size) throw new Error("Invalid GLB 2.0 file.");
      const form = new FormData(); form.append("file", file);
      const result = await api<{ url: string }>("/admin/upload", { form, token });
      onChange(result.url); notify("GLB model uploaded. Publish changes to display it.");
    } catch (e) { notify((e as Error).message, "err"); }
    finally { setBusy(false); if (input.current) input.current.value=""; }
  };
  return <div className="grid gap-2">
    <input className={inputCls} disabled={busy} value={value} onChange={e=>onChange(e.target.value)} placeholder="Direct HTTPS .glb URL or /models/file.glb" />
    <div className="flex flex-wrap items-center gap-2">
      <input ref={input} type="file" accept=".glb,model/gltf-binary" className="hidden" onChange={e=>{if(e.target.files?.[0])void upload(e.target.files[0]);}} />
      <button className={btnGhost} type="button" disabled={busy} onClick={()=>input.current?.click()}>{busy?"Uploading model…":"Upload GLB"}</button>
      {value && <button className={btnGhost} type="button" disabled={busy} onClick={()=>onChange("")}>Remove link</button>}
    </div>
    <p className="text-xs text-white/45">GLB 2.0 (including supported animation), up to 20 MB. Direct uploads require the updated Supabase Edge Function. External URLs must allow CORS. Public files can be downloaded by visitors.</p>
  </div>;
}

function PdfInput({ value, onChange, token, notify }: { value: string; onChange: (value: string) => void; token: string; notify: (m: string, k?: "ok" | "err") => void }) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const upload = async (file: File) => {
    if (!/\.pdf$/i.test(file.name) || file.size < 5 || file.size > 10 * 1024 * 1024) {
      notify("Choose a PDF file up to 10 MB.", "err");
      if (input.current) input.current.value = "";
      return;
    }
    setBusy(true);
    try {
      if (await file.slice(0, 5).text() !== "%PDF-") throw new Error("Invalid PDF header.");
      const form = new FormData(); form.append("file", file);
      const result = await api<{ url: string }>("/admin/upload", { form, token });
      if (!pdfUrl(result.url)) throw new Error("Upload did not return a valid PDF URL.");
      onChange(result.url); notify("PDF uploaded. Enable the document and publish changes.");
    } catch (error) { notify((error as Error).message, "err"); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  return <div className="grid gap-2">
    <input aria-label="Public PDF URL" className={inputCls} disabled={busy} value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://.../file.pdf or /documents/file.pdf" />
    {value.trim() && !pdfUrl(value) && <p className="text-xs text-red-400" role="alert">Use a direct HTTPS PDF link or a local path ending in .pdf.</p>}
    <div className="flex flex-wrap items-center gap-2">
      <input ref={input} accept="application/pdf,.pdf" type="file" className="hidden" onChange={(e) => { if (e.target.files?.[0]) void upload(e.target.files[0]); }} />
      <button className={btnGhost} type="button" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Uploading PDF…" : "Upload PDF"}</button>
      {pdfUrl(value) && <a className={btnGhost} href={pdfUrl(value)} target="_blank" rel="noopener noreferrer">Open PDF ↗</a>}
      {value && <button className={btnGhost} type="button" disabled={busy} onClick={() => onChange("")}>Remove link</button>}
    </div>
    <p className="text-xs leading-relaxed text-white/45">PDF up to 10 MB. Upload requires the updated Supabase function. External PDF links may open in the browser. Files are public even if you disable the website link.</p>
  </div>;
}

function FieldInput({ f, value, onChange, token, notify }: { f: Field; value: any; onChange: (v: any) => void; token: string; notify: (m: string, k?: "ok" | "err") => void }) {
  switch (f.type) {
    case "textarea":
      return <textarea className={`${inputCls} min-h-24 resize-y`} onChange={(e) => onChange(e.target.value)} value={value ?? ""} />;
    case "number":
      return <input className={inputCls} onChange={(e) => onChange(Number(e.target.value))} type="number" value={value ?? 0} />;
    case "bool":
      return (
        <button aria-pressed={!!value} className={`relative h-7 w-12 rounded-full transition ${value ? "bg-acid" : "bg-white/20"}`} onClick={() => onChange(!value)} type="button">
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-black transition-all ${value ? "left-6" : "left-1 bg-white"}`} />
        </button>
      );
    case "select":
      return (
        <select className={inputCls} onChange={(e) => onChange(e.target.value)} value={value}>
          {f.choices
            ? f.choices.map((o) => <option className="bg-ink" key={o.value} value={o.value}>{o.label}</option>)
            : f.options!.map((o) => <option className="bg-ink" key={o}>{o}</option>)}
        </select>
      );
    case "model":
      return <ModelInput notify={notify} onChange={onChange} token={token} value={value ?? ""} />;
    case "gallery":
      return <GalleryInput notify={notify} onChange={onChange} token={token} value={value ?? []} />;
    case "image":
      return <ImageInput notify={notify} onChange={onChange} token={token} value={value ?? ""} />;
    case "video":
      return <ImageInput kind="video" notify={notify} onChange={onChange} token={token} value={value ?? ""} />;
    default:
      return <input className={inputCls} onChange={(e) => onChange(e.target.value)} value={value ?? ""} />;
  }
}

function ListEditor<T extends Record<string, any>>({
  items, onChange, fields, make, titleOf, noun, token, notify, filter, fixed, itemKey, onFieldChange,
}: {
  items: T[]; onChange: (v: T[]) => void; fields: Field[]; make: () => T; titleOf: (t: T) => string; noun: string; filter?: (t: T) => boolean; fixed?: boolean;
  token: string; notify: (m: string, k?: "ok" | "err") => void;
  itemKey?: (item: T) => string; onFieldChange?: (item: T, key: string, value: any) => void;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const eligible = items.map((_, i) => i).filter((i) => (filter ? filter(items[i]) : true));
  const shown = eligible.filter(i => !q || i === open || [titleOf(items[i]), ...fields.filter(f => !f.type || f.type === "text" || f.type === "textarea" || f.type === "select").map(f => items[i][f.key])].filter(v => typeof v === "string").join(" ").toLowerCase().includes(q));
  const move = (i: number, d: number) => {
    if (q) return;
    const pos = shown.indexOf(i) + d;
    if (pos < 0 || pos >= shown.length) return;
    const j = shown[pos];
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
    setOpen(j);
  };
  const set = (i: number, k: string, v: any) => onFieldChange ? onFieldChange(items[i], k, v) : onChange(items.map((it, x) => (x === i ? { ...it, [k]: v } : it)));
  return (
    <div className="grid gap-3">
      {(items.length >= 5 || search) && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-panel p-3">
          <input aria-label={`Search ${noun} entries`} className={`${inputCls} min-w-0 flex-1`} onChange={e => { setOpen(null); setSearch(e.target.value); }} placeholder={`Search ${noun} entries…`} type="search" value={search} />
          {search && <button className={btnGhost} onClick={() => setSearch("")} type="button">Clear</button>}
          <span className="text-xs text-white/55" aria-live="polite">{shown.length} / {eligible.length}</span>
          {q && <p className="w-full text-xs text-white/45">Clear search to reorder entries. An open editor stays visible while you edit.</p>}
        </div>
      )}
      {shown.length === 0 && <p className="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-white/50">{q ? "No matching entries. Clear search or try another term." : "No entries in this view."}</p>}
      {shown.map((i) => { const it = items[i]; return (
        <div className="rounded-xl border border-white/10 bg-ink" key={itemKey?.(it) ?? i}>
          <div className="flex items-center gap-2 p-3">
            <button aria-expanded={open === i} className="flex min-w-0 flex-1 items-center gap-2 text-left sm:gap-3" onClick={() => setOpen(open === i ? null : i)} type="button">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/10 font-mono text-xs">{i + 1}</span>
              <span className="truncate text-sm font-semibold">{titleOf(it) || `Untitled ${noun}`}</span>
              {"visible" in it && !it.visible && <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-widest text-white/60">Hidden</span>}
            </button>
            <button aria-label="Move up" className="h-8 w-8 shrink-0 rounded-md border border-white/15 hover:border-acid disabled:opacity-30" disabled={!!q || shown.indexOf(i) === 0} onClick={() => move(i, -1)} type="button">↑</button>
            <button aria-label="Move down" className="h-8 w-8 shrink-0 rounded-md border border-white/15 hover:border-acid disabled:opacity-30" disabled={!!q || shown.indexOf(i) === shown.length - 1} onClick={() => move(i, 1)} type="button">↓</button>
            {!fixed && <button aria-label="Delete" className="h-8 w-8 shrink-0 rounded-md border border-red-500/40 text-red-400 hover:bg-red-500 hover:text-white" onClick={() => { if (confirm(`Delete this ${noun}?`)) { setOpen(null); onChange(items.filter((_, x) => x !== i)); } }} type="button">✕</button>}
          </div>
          {open === i && (
            <div className="grid gap-4 border-t border-white/10 p-4 sm:grid-cols-2">
              {fields.map((f) => (
                <label className={`block ${f.wide || f.type === "textarea" || f.type === "image" || f.type === "video" || f.type === "model" || f.type === "gallery" ? "sm:col-span-2" : ""}`} key={f.key}>
                  <Label hint={f.hint}>{f.label}</Label>
                  <FieldInput f={f} notify={notify} onChange={(v) => set(i, f.key, v)} token={token} value={it[f.key]} />
                  {noun === "work" && f.key === "image" && <ThumbnailMaker video={it.video} token={token} notify={notify} onChange={v=>set(i,"image",v)} />}
                </label>
              ))}
            </div>
          )}
        </div>
      ); })}
      {!fixed && <button className={`${btnGhost} w-fit`} onClick={() => { setSearch(""); onChange([...items, make()]); setOpen(items.length); }} type="button">+ Add {noun}</button>}
    </div>
  );
}

/* ---------- auth ---------- */
function AuthScreen({ onAuth }: { onAuth: (t: string) => void }) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [offline, setOffline] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ configured: boolean }>("/admin/status").then((r) => setConfigured(r.configured)).catch(() => setOffline(true));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (!configured && pw !== pw2) return setErr("Passwords do not match.");
    setBusy(true);
    try {
      const r = await api<{ token: string }>(configured ? "/admin/login" : "/admin/setup", { body: { password: pw, ...(configured ? {} : { setupSecret }) } });
      onAuth(r.token);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-5">
      <form className="w-full max-w-md rounded-3xl border border-white/10 bg-panel p-8" onSubmit={submit}>
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-acid font-bold text-black">PK</div>
        <h1 className="text-3xl font-semibold tracking-tight">{configured === false ? "Create admin password" : "Dashboard sign in"}</h1>
        <p className="mt-2 text-sm text-white/55">
          {configured === false ? "First-time setup requires the private ADMIN_SETUP_SECRET configured in Supabase. Choose a password of at least 12 characters." : "Manage your portfolio content, SEO and messages."}
        </p>
        {offline ? (
          <p className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
            The backend is not reachable. Deploy the Supabase edge function from the Make settings page, then reload this page.
          </p>
        ) : configured === null ? (
          <p className="mt-6 text-sm text-white/50">Connecting...</p>
        ) : (
          <div className="mt-6 grid gap-4">
            <label><Label>Password</Label><input autoFocus className={inputCls} minLength={configured ? 1 : 12} maxLength={configured ? 1024 : 256} autoComplete={configured ? "current-password" : "new-password"} onChange={(e) => setPw(e.target.value)} required type="password" value={pw} /></label>
            {!configured && <label><Label>Setup secret</Label><input className={inputCls} type="password" autoComplete="off" required minLength={32} maxLength={256} value={setupSecret} onChange={e=>setSetupSecret(e.target.value)} /></label>}
            {!configured && <label><Label>Confirm password</Label><input className={inputCls} onChange={(e) => setPw2(e.target.value)} required type="password" autoComplete="new-password" maxLength={256} value={pw2} /></label>}
            {err && <p className="text-sm text-red-400" role="alert">{err}</p>}
            <button className={btnPrimary} disabled={busy} type="submit">{busy ? "Please wait..." : configured ? "Sign in" : "Create password & enter"}</button>
          </div>
        )}
        <a className="mt-6 block text-center text-sm text-white/50 hover:text-acid" href="#top" onClick={() => (location.hash = "")}>← Back to website</a>
      </form>
    </div>
  );
}

/* ---------- panels ---------- */
function Overview({ stats, draft, go }: { stats: Stats | null; draft: Content; go: (t: string) => void }) {
  const days = stats?.days.slice(-14) ?? [];
  const max = Math.max(1, ...days.map((d) => d.views));
  const checks = [
    ["Social links added", draft.links.some((l) => l.url)],
    ["Share image set", !!draft.seo.ogImage],
    ["Meta description is 70–160 characters", draft.seo.description.length >= 70 && draft.seo.description.length <= 160],
    ["At least 3 visible works", draft.works.filter((w) => w.visible && !isAcademicWork(w)).length >= 3],
    ["Article links added", draft.articles.every((a) => a.url)],
  ] as const;
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total page views", stats?.totalViews ?? "—"],
          ["Messages", stats?.messages ?? "—"],
          ["Unread", stats?.unread ?? "—"],
          ["Visible works (draft)", draft.works.filter((w) => w.visible && !isAcademicWork(w)).length],
        ].map(([k, v]) => (
          <div className="rounded-2xl border border-white/10 bg-panel p-5" key={String(k)}>
            <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">{k}</p>
            <p className="mt-2 text-4xl font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <Card title="Page views · last 14 days">
        {days.length === 0 ? (
          <p className="text-sm text-white/50">No visits recorded yet. Views appear here once people open your site.</p>
        ) : (
          <div className="flex h-44 items-end gap-2">
            {days.map((d) => (
              <div className="group flex flex-1 flex-col items-center justify-end gap-2" key={d.day} title={`${d.day}: ${d.views} views`}>
                <span className="text-[10px] text-white/50 opacity-0 group-hover:opacity-100">{d.views}</span>
                <div className="w-full rounded-t bg-acid/80 transition group-hover:bg-acid" style={{ height: `${(d.views / max) * 100}%`, minHeight: 4 }} />
                <span className="font-mono text-[9px] text-white/40">{d.day.slice(8)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Content readiness · current draft">
          <p className="mb-4 text-xs text-white/55">{checks.filter(([, ok]) => ok).length} of {checks.length} basic checks passed. Review actual content before publishing.</p>
          <ul className="grid gap-3">
            {checks.map(([t, ok]) => (
              <li className="flex items-center gap-3 text-sm" key={t}>
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${ok ? "bg-acid text-black" : "border border-white/30 text-white/40"}`}>{ok ? "✓" : ""}</span>
                <span className={ok ? "text-white/80" : "text-white/50"}>{t}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Quick actions">
          <div className="flex flex-wrap gap-3">
            {[["works", "Manage projects"], ["lab", "Manage 3D models"], ["site", "Hero & showreel"], ["analytics", "Visitor analytics"], ["messages", "Client inquiries"], ["workspace", "Backup & drafts"], ["seo", "Edit SEO"]].map(([t, l]) => (
              <button className={btnGhost} key={t} onClick={() => go(t)} type="button">{l}</button>
            ))}
          </div>
          {stats?.updatedAt && <p className="mt-6 text-xs text-white/40">Content last published {new Date(stats.updatedAt).toLocaleString()}</p>}
        </Card>
      </div>
    </div>
  );
}

function SeoPanel({ draft, set, token, notify }: { draft: Content; set: (c: Content) => void; token: string; notify: (m: string, k?: "ok" | "err") => void }) {
  const s = draft.seo;
  const [exporting, setExporting] = useState(false);
  const [exportNote, setExportNote] = useState("");
  const exportFile = async (kind: "sitemap" | "robots") => {
    setExporting(true); setExportNote("");
    try {
      // Fetch what visitors actually receive, not the unsaved editor state.
      const [result, posts] = await Promise.all([
        api<{ content: Partial<Content> | null }>("/content"),
        api<{ posts: SitemapPost[] }>("/posts"),
      ]);
      if (!("content" in result) || !Array.isArray(posts.posts)) throw new Error("Invalid public content response.");
      const published = merge(result.content);
      const files = buildSitemap(published, posts.posts, Date.now(), getLabModels(published));
      const blob = new Blob([kind === "sitemap" ? files.xml : files.robots], { type: kind === "sitemap" ? "application/xml;charset=utf-8" : "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = kind === "sitemap" ? "sitemap.xml" : "robots.txt";
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportNote(`Generated from published content (${files.count} URLs). Save the file to public/ and rebuild before launch.`);
      notify("SEO file generated.");
    } catch (err) { notify(err instanceof Error ? err.message : "SEO export failed", "err"); }
    finally { setExporting(false); }
  };
  const up = (k: keyof Content["seo"], v: string) => set({ ...draft, seo: { ...s, [k]: v } });
  const tOk = s.title.length >= 30 && s.title.length <= 60;
  const dOk = s.description.length >= 70 && s.description.length <= 160;
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card title="Search & sharing">
        <div className="grid gap-5">
          <label><Label hint={`${s.title.length}/60 ${tOk ? "· good" : "· aim for 30–60"}`}>Page title</Label><input className={inputCls} onChange={(e) => up("title", e.target.value)} value={s.title} /></label>
          <label><Label hint={`${s.description.length}/160 ${dOk ? "· good" : "· aim for 70–160"}`}>Meta description</Label><textarea className={`${inputCls} min-h-28`} onChange={(e) => up("description", e.target.value)} value={s.description} /></label>
          <label><Label hint="comma separated">Keywords</Label><textarea className={`${inputCls} min-h-24`} onChange={(e) => up("keywords", e.target.value)} value={s.keywords} /></label>
          <label><Label hint="https://yourdomain.com, no trailing slash">Site URL (canonical)</Label><input className={inputCls} onChange={(e) => up("siteUrl", e.target.value.replace(/\/$/, ""))} value={s.siteUrl} /></label>
          <div><Label>Share image (Open Graph)</Label><ImageInput notify={notify} onChange={(v) => up("ogImage", v)} token={token} value={s.ogImage} /></div>
        </div>
      </Card>
      <div className="grid content-start gap-6">
        <Card title="Google preview">
          <div className="rounded-xl bg-white p-5 text-left">
            <p className="truncate text-xs text-[#4d5156]">{s.siteUrl}</p>
            <p className="mt-1 text-xl leading-snug text-[#1a0dab]">{s.title.slice(0, 66)}</p>
            <p className="mt-1 text-sm text-[#4d5156]">{s.description.slice(0, 165)}</p>
          </div>
        </Card>
        <Card title="Social preview">
          <div className="overflow-hidden rounded-xl border border-white/15">
            {s.ogImage && <img alt="" className="aspect-[1.91/1] w-full object-cover" src={s.ogImage} />}
            <div className="bg-ink p-4">
              <p className="font-mono text-[11px] uppercase text-white/40">{s.siteUrl.replace(/^https?:\/\//, "")}</p>
              <p className="mt-1 font-semibold">{s.title}</p>
            </div>
          </div>
        </Card>
        <Card title="Launch readiness">
          <div className="grid gap-3 text-sm">
            <p className={indexingBlockedAtBuild ? "text-amber-300" : "text-acid"}>{indexingBlockedAtBuild ? "Indexing blocked in this build. Enable only when the final domain is ready." : "Build allows indexing. Confirm deployed robots.txt and response headers."}</p>
            <p className={validCanonicalOrigin(s.siteUrl) ? "text-acid" : "text-amber-300"}>{validCanonicalOrigin(s.siteUrl) ? "Canonical URL format is valid (connectivity not verified)." : "Enter a valid HTTPS origin without a path, query or fragment."}</p>
            <p className="text-white/60">For Vercel production, run pnpm build:seo after publishing to regenerate HTML, sitemap and llms.txt from public content. On Figma Make use the regular build and sitemap export. Old project query links still work.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} disabled={exporting} onClick={() => void exportFile("sitemap")}>Download sitemap.xml</button>
              <button type="button" className={btnGhost} disabled={exporting} onClick={() => void exportFile("robots")}>Download robots.txt</button>
            </div>
            {exportNote && <p role="status" className="text-white/65">{exportNote}</p>}
            <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="w-fit text-acid underline underline-offset-4">Open Google Search Console ↗</a>
          </div>
        </Card>
        <Card title="Included automatically">
          <ul className="grid gap-2 text-sm text-white/65">
            {["Canonical URL and robots directives", "Open Graph and Twitter cards", "JSON-LD for Person, visible works and enabled FAQ (auto-built from your content)", "Robots directives and sitemap export — deploy exported files before indexing"].map((t) => <li key={t}>✓ {t}</li>)}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Security({ token, notify, onLogout }: { token: string; notify: (m: string, k?: "ok" | "err") => void; onLogout: () => void }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm("Changing your password signs out all sessions. Continue?")) return;
    try { await api("/admin/password", { body: { current: cur, next }, token }); onLogout(); }
    catch (er) { notify((er as Error).message, "err"); }
  };
  return (
    <div className="grid max-w-xl gap-6">
      <Card title="Change password">
        <p className="mb-4 text-sm text-white/65">Changing your password revokes all previous sessions. Save or export unfinished drafts before proceeding.</p>
        <form className="grid gap-4" onSubmit={change}>
          <label><Label>Current password</Label><input className={inputCls} onChange={(e) => setCur(e.target.value)} required autoComplete="current-password" maxLength={1024} type="password" value={cur} /></label>
          <label><Label hint="12–256 characters">New password</Label><input className={inputCls} minLength={12} maxLength={256} autoComplete="new-password" onChange={(e) => setNext(e.target.value)} required type="password" value={next} /></label>
          <button className={`${btnPrimary} w-fit`} type="submit">Update password</button>
        </form>
      </Card>
      <Card title="Session"><button className={btnGhost} onClick={onLogout} type="button">Sign out</button></Card>
    </div>
  );
}

function WorksPanel({ draft, setDraft, token, notify }: { draft: Content; setDraft: (c: Content | ((previous: Content)=>Content)) => void; token: string; notify: (m: string, k?: "ok" | "err") => void }) {
  const [cat, setCat] = useState("all");
  const choices = draft.categories.map((c) => ({ value: c.id, label: c.name }));
  const count = (id: string) => draft.works.filter((w) => w.category === id).length;
  return (
    <div className="grid gap-5">
      <p className="text-sm text-white/60">Academic entries appear under About → Education &amp; qualifications, not in project galleries or case studies. Keep their Academic category to preserve this separation.</p>
      <PrestigeImport token={token} notify={notify} exists={draft.works.some(w=>w.slug===PRESTIGE_SLUG)} category={draft.categories.find(c=>c.id==="3d-cgi")?.id||""} onImport={work=>{setCat("all");setDraft(previous=>previous.works.some(w=>w.slug===PRESTIGE_SLUG)?previous:{...previous,works:[work,...previous.works]});}}/>
      <div className="flex flex-wrap items-center gap-2">
        {[{ id: "all", name: "All" }, ...draft.categories].map((c) => (
          <button className={`rounded-full border px-4 py-2 text-sm transition ${cat === c.id ? "border-acid bg-acid font-semibold text-black" : "border-white/20 text-white/70 hover:border-acid hover:text-acid"}`} key={c.id} onClick={() => setCat(c.id)} type="button">
            {c.name} <span className="ml-1 font-mono text-xs opacity-60">{c.id === "all" ? draft.works.length : count(c.id)}</span>
          </button>
        ))}
      </div>
      <ListEditor<Work>
        fields={[
          { key: "title", label: "Title" },
          { key: "subtitle", label: "Subtitle", hint: "institution, client, role..." },
          { key: "category", label: "Category", type: "select", choices },
          { key: "highlight", label: "Highlight badge", hint: "e.g. Award winner, Best project. Leave empty for none" },
          { key: "year", label: "Year / date" }, { key: "location", label: "Location", hint: "optional" },
          { key: "description", label: "Description / story", type: "textarea" },
          { key: "caseStudyEnabled", label: "Enable full project case study page", hint: "Creative projects only; ignored for Academic entries.", type: "bool" },
          { key: "slug", label: "Project URL slug", hint: "Auto-generated when published if empty. Changing a published slug breaks old links." },
          { key: "caseClient", label: "Client / context", hint: "Use an approved name, Personal project, or leave blank" },
          { key: "caseRole", label: "Your role", hint: "e.g. 3D artist / creative direction" },
          { key: "caseBrief", label: "Case study — project brief", type: "textarea", wide: true },
          { key: "caseDirection", label: "Case study — creative direction", type: "textarea", wide: true },
          { key: "caseProcess", label: "Case study — production process", type: "textarea", wide: true },
          { key: "caseDeliverables", label: "Deliverables", hint: "Only actual delivered work", wide: true },
          { key: "caseOutcome", label: "Case study — final outcome", type: "textarea", wide: true, hint: "Include only confirmed results" },
          { key: "compareBefore", label: "Comparison — before / wireframe", type: "image" },
          { key: "compareAfter", label: "Comparison — final render", type: "image" },
          { key: "compareBeforeLabel", label: "Before label" }, { key: "compareAfterLabel", label: "After label" },
          { key: "caseProcessImages", label: "Behind-the-scenes media / wireframes", type: "gallery", wide: true },
          { key: "image", label: "Cover image", type: "image" },
          { key: "shareImage", label: "Social share image (optional)", type: "image", hint: "1200 × 630 px recommended; falls back to project cover" },
          { key: "campaignLogo", label: "Campaign brand logo (optional)", type: "image", wide: true, hint: "Upload the actual authorized brand logo, preferably transparent PNG or WebP. Used on PRESTIGE campaign." },
          { key: "gallery", label: "Project gallery (images & videos)", type: "gallery" },
          { key: "video", label: "Video (optional)", type: "video", hint: "Muted autoplay inline; visitors can pause or enable sound" },
          { key: "link", label: "Link URL", hint: "certificate, paper, project page...", wide: true }, { key: "linkLabel", label: "Link button text", hint: "e.g. View certificate" },
          { key: "tags", label: "Tags", hint: "comma separated", wide: true },
          { key: "polygons", label: "Poly count", hint: "3D works only" }, { key: "renderer", label: "Renderer / tool", hint: "3D works only" },
          { key: "featured", label: "Show in the big scrolling Featured showcase at the top of the site", type: "bool" },
          { key: "visible", label: "Visible on website", type: "bool" },
        ]}
        filter={(w) => cat === "all" || w.category === cat}
        items={draft.works}
        make={() => ({ slug: "", caseStudyEnabled: true, title: "New work", year: String(new Date().getFullYear()), description: "", polygons: "", renderer: "", image: "", gallery: [], tags: "", location: "", category: cat === "all" ? draft.categories[0]?.id ?? "" : cat, featured: (draft.categories.find((c) => c.id === (cat === "all" ? draft.categories[0]?.id : cat))?.layout ?? "") === "spotlight", visible: true })}
        noun="work"
        notify={notify}
        onChange={(works) => setDraft({ ...draft, works })}
        titleOf={(w) => w.title}
        token={token}
      />
    </div>
  );
}

/* ---------- dashboard shell ---------- */
function Dashboard({ token, onLogout }: { token: string; onLogout: () => void }) {
  const { setContent: publishLive } = useContentCtx();
  const [tab, setTab] = useState(initialAdminTab);
  const [moduleSearch, setModuleSearch] = useState("");
  const moduleSearchRef = useRef<HTMLInputElement>(null);
  const mobileMenuRef = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<Content>(defaultContent);
  const [saved, setSaved] = useState<string>(JSON.stringify(defaultContent));
  const [publishedAt, setPublishedAt] = useState<string|null>(null);
  const [ready, setReady] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ m: string; k: "ok" | "err" } | null>(null);
  const [menu, setMenu] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [recovered, setRecovered] = useState<string | null>(null);

  const notify = useCallback((m: string, k: "ok" | "err" = "ok") => {
    setToast({ m, k });
    setTimeout(() => setToast(null), 2800);
  }, []);

  const loadStats = useCallback(() => {
    api<Stats>("/admin/stats", { token }).then(setStats).catch((e) => {
      if (/session|unauthorized/i.test(e.message)) onLogout();
    });
  }, [token, onLogout]);

  useEffect(() => {
    api<{ content: Partial<Content> | null; updatedAt: string|null }>("/admin/content-state", {token})
      .then((r) => {
        setPublishedAt(r.updatedAt);
        const c = merge(r.content);
        setSaved(JSON.stringify(c));
        // bring back edits that were never published (e.g. you left the dashboard before pressing Publish)
        try {
          const raw = localStorage.getItem(DRAFT_KEY);
          if (raw) {
            const d = JSON.parse(raw) as { at: string; draft: Content };
            if (JSON.stringify(merge(d.draft)) !== JSON.stringify(c)) { setDraft(merge(d.draft)); setRecovered(d.at); return; }
            localStorage.removeItem(DRAFT_KEY);
          }
        } catch { localStorage.removeItem(DRAFT_KEY); }
        setDraft(c);
      })
      .catch((e) => { setLoadError(true); notify(`Could not load your saved content: ${e.message}`, "err"); })
      .finally(() => setReady(true));
    loadStats();
  }, [loadStats, notify]);

  const dirty = useMemo(() => JSON.stringify(draft) !== saved, [draft, saved]);

  // keep unpublished edits on this device so nothing is ever lost
  useEffect(() => {
    if (!ready || loadError) return;
    try {
      if (dirty) localStorage.setItem(DRAFT_KEY, JSON.stringify({ at: new Date().toISOString(), draft }));
      else localStorage.removeItem(DRAFT_KEY);
    } catch { notify("Local draft could not be saved. Keep this tab open or use Backup & drafts to save a server draft.", "err"); }
  }, [draft, dirty, ready, loadError, notify]);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const save = async () => {
    if (loadError) return notify("Reload the dashboard first: your saved content could not be loaded, so publishing now would overwrite it.", "err");
    setSaving(true);
    try {
      const next = { ...draft, creative: normalizeCreative(draft.creative), commercial: normalizeCommercial(draft.commercial), works: normalizeWorkSlugs(draft.works) };
      const result = await api<{updatedAt:string;seoDeploy?:string}>("/admin/content", { method: "PUT", body: { content: next, expectedUpdatedAt: publishedAt }, token });
      setPublishedAt(result.updatedAt);
      setDraft(next);
      setSaved(JSON.stringify(next));
      publishLive(next);
      setRecovered(null);
      notify(result.seoDeploy === "queued" ? "Published. SEO deployment requested; check Vercel build status." : result.seoDeploy === "failed" ? "Published, but SEO deployment request failed. Rebuild manually." : "Published. Rebuild production SEO after content changes.", result.seoDeploy === "failed" ? "err" : "ok");
      loadStats();
    } catch (e) {
      notify((e as Error).message, "err");
      if (/session|unauthorized/i.test((e as Error).message)) onLogout();
    } finally {
      setSaving(false);
    }
  };

  const p = (k: keyof Content) => (v: any) => setDraft({ ...draft, [k]: v });
  const tk = { token, notify };
  const closeMenu = () => { setMenu(false); requestAnimationFrame(() => mobileMenuRef.current?.focus()); };
  useEffect(() => {
    try { sessionStorage.setItem(ADMIN_TAB_KEY, tab); } catch { /* storage unavailable */ }
  }, [tab]);
  useEffect(() => {
    if (!menu) return;
    moduleSearchRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); setMenu(false); requestAnimationFrame(() => mobileMenuRef.current?.focus()); } };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onResize = () => { if (desktop.matches) setMenu(false); };
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => { window.removeEventListener("keydown", onKey); desktop.removeEventListener("change", onResize); };
  }, [menu]);
  const go = (t: string) => { setTab(t); setModuleSearch(""); if (menu) closeMenu(); window.scrollTo(0, 0); };
  const unread = stats?.unread ?? 0;

  const panel = () => {
    switch (tab) {
      case "commercial": return <CommercialAdmin draft={draft} setDraft={setDraft} />;
      case "creative": return <CreativeAdmin draft={draft} setDraft={setDraft} />;
      case "clientportal": return <ClientPortalAdmin token={token} />;
      case "media": return <MediaInventory draft={draft} published={JSON.parse(saved)} />;
      case "revisions": return <RevisionHistory token={token} updatedAt={publishedAt} published={JSON.parse(saved)} draft={draft} onRestore={setDraft} notify={notify} />;
      case "diagnostics": return <WebsiteDiagnostics draft={draft} published={JSON.parse(saved)} go={go} />;
      case "overview": return <Overview draft={draft} go={go} stats={stats} />;
      case "analytics": return <AnalyticsDashboard token={token} />;
      case "workspace": return <ContentWorkspace draft={draft} published={JSON.parse(saved)} updatedAt={publishedAt} token={token} notify={notify} disabled={loadError||saving} onRestore={setDraft} />;
      case "posts": return <PostsAdmin Image={ImageInput} notify={notify} siteUrl={draft.seo.siteUrl} token={token} />;
      case "films":
        return (
          <div className="grid gap-6">
            <p className="max-w-2xl text-sm text-white/55">Add AI videos, product promotions, advertisements and films. Upload an MP4/WebM (under 50 MB) or paste a YouTube, Vimeo or direct video link. Films appear in the cinema section on your homepage.</p>
            <ListEditor {...tk} fields={[
              { key: "title", label: "Title" },
              { key: "kind", label: "Type", type: "select", choices: draft.filmKinds.map((k) => ({ value: k, label: k })) },
              { key: "year", label: "Year" }, { key: "duration", label: "Duration", hint: "e.g. 0:45" },
              { key: "client", label: "Client / brand", hint: "optional" }, { key: "tools", label: "Tools used", hint: "comma separated", wide: true },
              { key: "description", label: "Description", type: "textarea" },
              { key: "video", label: "Video", type: "video" },
              { key: "poster", label: "Poster / thumbnail", type: "image" },
              { key: "ai", label: "Show the “AI generated” badge", type: "bool" },
              { key: "featured", label: "Feature first in the playlist", type: "bool" },
              { key: "visible", label: "Visible on website", type: "bool" },
            ]} items={draft.films} make={() => ({ title: "New film", kind: draft.filmKinds[0] ?? "Film", year: String(new Date().getFullYear()), description: "", video: "", poster: "", duration: "", tools: "", client: "", ai: true, featured: false, visible: true })} noun="film" onChange={p("films")} titleOf={(f) => `${f.title}${f.ai ? " · AI" : ""}`} />
            <Card title="Film types"><label><Label hint="one per line, used as filter buttons">Types</Label><textarea className={`${inputCls} min-h-28`} onBlur={() => setDraft({ ...draft, filmKinds: draft.filmKinds.map((k) => k.trim()).filter(Boolean) })} onChange={(e) => setDraft({ ...draft, filmKinds: e.target.value.split("\n") })} value={draft.filmKinds.join("\n")} /></label></Card>
          </div>
        );
      case "works": return <WorksPanel draft={draft} notify={notify} setDraft={setDraft} token={token} />;
      case "categories":
        return (
          <div className="grid gap-5">
            <p className="max-w-2xl text-sm text-white/55">Categories group your works on the website (for example 3D, University life, Day to day). Only categories that contain visible works appear as filters. The order here is the order visitors see.</p>
            <ListEditor {...tk} fields={[{ key: "name", label: "Name" }, { key: "layout", label: "Layout style", type: "select", choices: LAYOUTS.map((l) => ({ value: l.value, label: l.label })) }, { key: "description", label: "Short description", type: "textarea", hint: "shown in the chapter header" }]} items={draft.categories} make={() => ({ id: `cat-${Date.now().toString(36)}`, name: "New category", description: "", layout: "bento" as Layout })} noun="category" onChange={(categories) => {
              const ids = new Set(categories.map((c) => c.id));
              const fallback = categories[0]?.id ?? "";
              setDraft({ ...draft, categories, works: draft.works.map((w) => (ids.has(w.category) ? w : { ...w, category: fallback })) });
            }} titleOf={(c) => `${c.name} (${draft.works.filter((w) => w.category === c.id).length})`} />
          </div>
        );
      case "site": {
        const h = draft.hero, th = draft.theme;
        const uh = (k: keyof Content["hero"], v: any) => setDraft({ ...draft, hero: { ...h, [k]: v } });
        return (
          <div className="grid gap-6">
            <Card title="Hero text">
              <div className="grid gap-5 sm:grid-cols-2">
                <label><Label>First name</Label><input className={inputCls} onChange={(e) => uh("first", e.target.value)} value={h.first} /></label>
                <label><Label>Last name</Label><input className={inputCls} onChange={(e) => uh("last", e.target.value)} value={h.last} /></label>
                <label><Label>Main button</Label><input className={inputCls} onChange={(e) => uh("cta1", e.target.value)} value={h.cta1} /></label>
                <label><Label>Second button</Label><input className={inputCls} onChange={(e) => uh("cta2", e.target.value)} value={h.cta2} /></label>
                <label className="sm:col-span-2"><Label hint="one per line, typed out one after another">Typewriter roles ("I'm a ...")</Label><textarea className={`${inputCls} min-h-28`} onBlur={() => uh("roles", h.roles.map((r) => r.trim()).filter(Boolean))} onChange={(e) => uh("roles", e.target.value.split("\n"))} value={h.roles.join("\n")} /></label>
              </div>
            </Card>
            <Card title="Cinematic showreel">
              <p className="mb-5 text-sm leading-relaxed text-white/60">Add a curated motion portfolio. Visitors load and play the video only after clicking. Enable the feature after adding a working video link.</p>
              <div className="grid gap-5 sm:grid-cols-2">
                {([
                  { key: "enabled", label: "Enable showreel", type: "bool" },
                  { key: "heroButton", label: "Show hero play button", type: "bool" },
                  { key: "showSection", label: "Show cinematic section", type: "bool" },
                  { key: "duration", label: "Video duration (e.g. 00:48)" },
                  { key: "title", label: "Headline" },
                  { key: "accent", label: "Highlighted headline" },
                  { key: "description", label: "Introduction", type: "textarea", wide: true },
                  { key: "video", label: "Showreel video", type: "video", wide: true, hint: "MP4/WebM, YouTube or Vimeo" },
                  { key: "poster", label: "Cover image", type: "image", wide: true },
                  { key: "captions", label: "English captions URL (optional)", wide: true, hint: "WebVTT file for direct video" },
                ] as (Field & { key: keyof Content["showreel"] })[]).map((f) => (
                  <div className={f.wide ? "sm:col-span-2" : ""} key={f.key}>
                    <Label hint={f.hint}>{f.label}</Label>
                    <FieldInput {...tk} f={f} value={draft.showreel[f.key]} onChange={(value) => setDraft((prev) => ({ ...prev, showreel: { ...prev.showreel, [f.key]: value } }))} />
                  </div>
                ))}
              </div>
              {draft.showreel.enabled && !showreelSource(draft.showreel.video) && <p className="mt-4 text-sm text-amber-300">The showreel will stay hidden until a valid video source is entered.</p>}
            </Card>
            <Card title="Hero stats">
              <ListEditor {...tk} fields={[{ key: "value", label: "Big text" }, { key: "label", label: "Small label" }]} items={h.stats} make={() => ({ value: "", label: "" })} noun="stat" onChange={(stats) => uh("stats", stats)} titleOf={(x) => `${x.value} · ${x.label}`} />
            </Card>
            <Card title="Blog page">
              <div className="grid gap-5 sm:grid-cols-2">
                {([["title", "Headline"], ["accent", "Highlighted headline part"], ["author", "Default author name"]] as const).map(([k, l]) => (
                  <label key={k}><Label>{l}</Label><input className={inputCls} onChange={(e) => setDraft({ ...draft, blog: { ...draft.blog, [k]: e.target.value } })} value={draft.blog[k]} /></label>
                ))}
                <label className="sm:col-span-2"><Label>Intro text (also the blog's meta description)</Label><textarea className={`${inputCls} min-h-20`} onChange={(e) => setDraft({ ...draft, blog: { ...draft.blog, intro: e.target.value } })} value={draft.blog.intro} /></label>
              </div>
            </Card>
            
<Card title="3D hero animation">
  <div className="grid gap-3 sm:grid-cols-2">
    {([
      [
        "liquid",
        "Liquid Blob",
        "Interactive iridescent liquid sculpture"
      ],
      [
        "particles",
        "Morphing Particles",
        "Original 3D particle shapes"
      ],
      [
        "knot",
        "Chrome Knot",
        "Reflective metallic sculpture"
      ],
      [
        "particle-cinema",
        "Particle Cinema",
        "Full-screen particles with five cinematic patterns and seamless transitions"
      ]
    ] as const).map(([k, t, d]) => (
      <button
        className={`rounded-xl border p-4 text-left transition ${
          h.style === k
            ? "border-acid bg-acid/10"
            : "border-white/15 hover:border-white/40"
        }`}
        key={k}
        onClick={() => uh("style", k)}
        type="button"
      >
        <p className="font-semibold">{t}</p>
        <p className="mt-1 text-xs text-white/50">
          {d}
        </p>
      </button>
    ))}
  </div>
</Card>

            <Card title="Theme">
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <Label>Accent color</Label>
                  <div className="flex items-center gap-3">
                    <input aria-label="Accent color" className="h-11 w-14 rounded-lg border border-white/20 bg-transparent" onChange={(e) => setDraft({ ...draft, theme: { ...th, accent: e.target.value } })} type="color" value={th.accent} />
                    <input className={inputCls} onChange={(e) => /^#[0-9a-fA-F]{6}$/.test(e.target.value) && setDraft({ ...draft, theme: { ...th, accent: e.target.value } })} defaultValue={th.accent} key={th.accent} />
                  </div>
                  <div className="mt-3 flex gap-2">
                    {["#c6ff3d", "#3df0ff", "#ff3d9a", "#ffb800", "#8b5cf6", "#ff5a36"].map((c) => <button aria-label={`Use ${c}`} className="h-8 w-8 rounded-full border-2 border-white/20" key={c} onClick={() => setDraft({ ...draft, theme: { ...th, accent: c } })} style={{ background: c }} type="button" />)}
                  </div>
                </div>
                <div>
                  <Label>Font style</Label>
                  <div className="grid gap-2">
                    {([["studio", "Studio", "Syne + Bricolage + italic serif accents"], ["editorial", "Editorial", "Fraunces serif throughout"], ["tech", "Tech", "Unbounded wide display"]] as const).map(([k, t, d]) => (
                      <button className={`rounded-xl border px-4 py-3 text-left transition ${th.font === k ? "border-acid bg-acid/10" : "border-white/15 hover:border-white/40"}`} key={k} onClick={() => setDraft({ ...draft, theme: { ...th, font: k } })} type="button">
                        <span className="font-semibold">{t}</span> <span className="text-xs text-white/50">· {d}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-8 border-t border-white/10 pt-6">
                <h4 className="font-semibold">Default website motion</h4>
                <p className="mt-1 text-xs text-white/55">Visitors can change their preference. Reduced-motion and data-saving device settings always take precedence.</p>
                <select aria-label="Default website motion" className={`${inputCls} mt-3 max-w-sm`} value={th.motionDefault ?? "auto"} onChange={e => setDraft({ ...draft, theme: { ...th, motionDefault: e.target.value === "reduced" ? "reduced" : "auto" } })}>
                  <option value="auto">Auto — respect device settings</option><option value="reduced">Reduced — decorative effects off</option>
                </select>
              </div>
              <div className="mt-8 border-t border-white/10 pt-6">
                <h4 className="font-semibold">Glass cards over video</h4>
                <p className="mt-1 text-xs text-white/45">Control how clear the frosted panels are. Raise opacity or dim the video if text is hard to read.</p>
                <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_320px]">
                  <div className="grid gap-5">
                    {([["glassOpacity", "Glass opacity", 10, 95, "%"], ["glassBlur", "Glass blur", 0, 40, "px"], ["videoDim", "Dim video behind", 0, 80, "%"]] as const).map(([k, l, min, max, u]) => (
                      <label key={k}>
                        <span className="mb-2 flex justify-between font-mono text-[11px] uppercase tracking-widest text-white/55"><span>{l}</span><span className="text-acid">{th[k]}{u}</span></span>
                        <input className="w-full accent-[var(--color-acid)]" max={max} min={min} onChange={(e) => setDraft({ ...draft, theme: { ...th, [k]: Number(e.target.value) } })} type="range" value={th[k]} />
                      </label>
                    ))}
                    <button className={`${btnGhost} w-fit !px-3 !py-1.5 text-xs`} onClick={() => setDraft({ ...draft, theme: { ...th, glassOpacity: 55, glassBlur: 16, videoDim: 25 } })} type="button">Reset to default</button>
                  </div>
                  <div className="relative overflow-hidden rounded-2xl border border-white/15 p-5" style={{ background: "linear-gradient(135deg,#ff3d9a,#3df0ff 55%,#c6ff3d)" }}>
                    <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${th.videoDim / 100})` }} />
                    <div className="relative rounded-2xl border border-white/20 p-5 text-white" style={{ background: `rgba(14,14,20,${th.glassOpacity / 100})`, backdropFilter: `blur(${th.glassBlur}px) saturate(140%)`, WebkitBackdropFilter: `blur(${th.glassBlur}px) saturate(140%)` }}>
                      <p className="font-mono text-[10px] uppercase tracking-widest text-acid">Preview</p>
                      <p className="mt-2 text-xl font-semibold">ORVEX</p>
                      <p className="mt-1 text-sm text-white/70">Text on a glass card over a bright video.</p>
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-white/40">Theme changes appear on the website after you publish.</p>
            </Card>
          </div>
        );
      }
      case "navigation":
        return (
          <div className="grid gap-5">
            <Card title="Navigation settings" action={<button className={btnGhost} type="button" onClick={() => { if (confirm("Reset navigation labels, order and groups to defaults?")) p("navigation")(defaultNavigation()); }}>Reset menu</button>}>
              <p className="mb-4 text-sm leading-relaxed text-white/60">Organize the public menu into Work, About, Services and Explore. Hidden website sections automatically disappear from the menu. Moving or hiding a navigation item does not change the order or visibility of the page sections.</p>
              <label className="block max-w-md"><Label>Contact button label</Label><input className={inputCls} maxLength={24} value={draft.navigation.cta} onChange={(e) => p("navigation")({ ...draft.navigation, cta: e.target.value })} /></label>
            </Card>
            <FeatureReadiness draft={draft} />
            <Card title="Menu links">
              <p className="mb-4 text-xs text-white/50">Use the arrows to reorder links within their assigned group. Group names and destination URLs are fixed; customize each label, group and visibility. Changes appear after Publish changes.</p>
              <ListEditor<NavItem> {...tk} fixed items={draft.navigation.items} itemKey={(item) => item.target} fields={[
                { key: "label", label: "Menu label" },
                { key: "group", label: "Menu group", type: "select", options: [...NAV_GROUPS] },
                { key: "visible", label: "Show in navigation", type: "bool" },
              ]} make={() => defaultNavigation().items[0]} noun="menu link" onChange={(items) => p("navigation")({ ...draft.navigation, items })} titleOf={(item) => `${item.group} / ${item.label || NAV_TARGETS.find((t) => t.target === item.target)?.label || item.target} (${item.target})`} />
            </Card>
          </div>
        );
      case "sections":
        return (
          <div className="grid gap-5">
            <p className="max-w-2xl text-sm text-white/55">Reorder sections with the arrows, switch any section off, and edit its label, headline and intro. Section numbers on the site follow this order automatically.</p>
            <ListEditor {...tk} fields={[
              { key: "label", label: "Label (small caps)" },
              { key: "show", label: "Show on website", type: "bool" },
              { key: "title", label: "Headline" }, { key: "accent", label: "Highlighted part of the headline", hint: "shown in the accent color, italic serif" },
              { key: "intro", label: "Intro text", type: "textarea" },
            ]} fixed items={draft.sections} make={() => ({ id: "", label: "", title: "", accent: "", intro: "", show: true })} noun="section" onChange={p("sections")} titleOf={(x) => `${x.label}${x.show ? "" : " (hidden)"}`} />
          </div>
        );
      case "ventures":
        return (
          <div className="grid gap-6">
            <Card title="Manage ventures">
              <p className="mb-5 text-sm text-white/60">Add, reorder or remove ventures. Upload a logo and enter the official website URL for each business.</p>
              <ListEditor<Content["ventures"][number]> {...tk} fields={[
                { key: "name", label: "Company name" }, { key: "subtitle", label: "Business category / subtitle" },
                { key: "period", label: "Role & period", wide: true },
                { key: "description", label: "Description", type: "textarea" },
                { key: "logo", label: "Company logo", type: "image", hint: "Transparent PNG or WebP recommended" },
                { key: "logoPlate", label: "Logo background", type: "select", choices: [{ value: "transparent", label: "Transparent" }, { value: "light", label: "White plate" }, { value: "dark", label: "Black plate" }] },
                { key: "tone", label: "Card colour", type: "select", choices: [{ value: "dark", label: "Dark" }, { value: "accent", label: "Theme accent (without video)" }] },
                { key: "url", label: "Official website URL / contact link", hint: "https://your-domain.com or #contact", wide: true },
                { key: "linkLabel", label: "Button text", hint: "e.g. Visit website" },
                { key: "showFilxyStats", label: "Show Filxy Store statistics", type: "bool" },
                { key: "video", label: "Background video (optional)", type: "video", hint: "Use a direct MP4/WebM file" },
              ]} items={draft.ventures} make={() => ({ period: "", name: "", subtitle: "", description: "", video: "", logo: "", logoPlate: "transparent" as const, tone: "dark" as const, url: "", linkLabel: "Visit website", showFilxyStats: false })} noun="venture" onChange={p("ventures")} titleOf={(x) => x.name} />
            </Card>
            <Card title="Filxy Store numbers">
              <label className="mb-4 flex items-center gap-2 text-sm text-white/75"><input type="checkbox" checked={draft.profile.filxyStatsVerified === true} onChange={e => setDraft({...draft,profile:{...draft.profile,filxyStatsVerified:e.target.checked}})} />I have checked these numbers against actual business records.</label>
              <p className="mb-4 text-xs text-white/55">Unverified numbers remain hidden on the public site. Editing a value clears this confirmation.</p>
              <div className="grid gap-5 sm:grid-cols-3">
                {([ ["filxyCustomers", "Customers"], ["filxyOrders", "Orders"], ["filxyRating", "Rating"] ] as const).map(([k, l]) => (
                  <label key={k}><Label>{l}</Label><input className={inputCls} onChange={(e) => setDraft({ ...draft, profile: { ...draft.profile, [k]: Number(e.target.value), filxyStatsVerified: false } })} step={k === "filxyRating" ? "0.1" : "1"} type="number" value={draft.profile[k]} /></label>
                ))}
              </div>
            </Card>
          </div>
        );
      case "clients":
        return (
          <div className="grid gap-6">
            <Card title="Clients & collaborations">
              <p className="mb-2 text-sm leading-relaxed text-white/70">Add real clients, collaborators, organizations or communities you have worked with. Use logos only when you have permission or an appropriate right to display them.</p>
              <p className="mb-5 text-sm text-white/50">New entries are hidden by default. Turn on visibility when the details are ready. The public section stays hidden until at least one named entry is visible. Edit its heading, order and visibility in Sections &amp; text.</p>
              <ListEditor<Collaboration> {...tk} items={draft.collaborations} onChange={p("collaborations")} noun="collaboration" titleOf={(x) => x.name} make={() => ({ name: "", relationship: "Client project", description: "", logo: "", logoBackground: "transparent", website: "", visible: false })} fields={[
                { key: "name", label: "Brand / organization name" },
                { key: "relationship", label: "Relationship", hint: "e.g. Client project, Creative collaboration, Community contribution" },
                { key: "description", label: "Project / contribution", type: "textarea", hint: "Briefly describe your actual work together (optional)." },
                { key: "logo", label: "Official logo (optional)", type: "image", hint: "Transparent PNG or WebP recommended." },
                { key: "logoBackground", label: "Logo background", type: "select", choices: [{ value: "transparent", label: "Transparent" }, { value: "light", label: "White" }, { value: "dark", label: "Black" }] },
                { key: "website", label: "Official website (optional)", hint: "https://example.com" },
                { key: "visible", label: "Show on website", type: "bool" },
              ]} />
            </Card>
          </div>
        );
      case "lab":
        return <div className="grid gap-6">
          <Card title="Creative Lab / 3D assets">
            <p className="mb-4 text-sm leading-relaxed text-white/65">Upload a GLB model or paste its direct URL, add a thumbnail, then enable visibility and publish. Gallery cards load images first; the 3D renderer opens only when a visitor selects a model. Only upload models you can distribute publicly.</p>
            <p className="mb-4 rounded-xl border border-white/10 p-3 text-xs leading-relaxed text-white/65">Hero walker: upload a character-only rigged GLB with an in-place Walk animation, select Animated character, enable visibility, leave Exclude from Hero unchecked and publish. The first eligible character is used; Hero style must be Particles. Keep the character under 100k vertices / 200k triangles. No floor, cameras or lights.</p>
            <ListEditor<LabModel> {...tk} items={draft.labModels} itemKey={x=>x.id} onFieldChange={(item,key,value)=>setDraft(prev=>({...prev,labModels:prev.labModels.map(x=>x.id===item.id?{...x,[key]:value}:x)}))} onChange={p("labModels")} noun="model" titleOf={x=>x.name} make={()=>({id:crypto.randomUUID(),name:"",category:"3D model",description:"",url:"",poster:"",visible:false})} fields={[
              { key:"name", label:"Model name" },
              { key:"category", label:"Category", hint:"e.g. Product CGI, hard surface, character" },
              { key:"description", label:"Short description", type:"textarea" },
              {key:"tools",label:"Tools / technique (optional)"},{key:"notes",label:"Technical breakdown",type:"textarea"},{key:"gallery",label:"Additional output images",type:"textarea",hint:"One public HTTPS or site-relative image URL per line, up to 12."},
              { key:"url", label:"GLB model file", type:"model", wide:true },
              { key:"poster", label:"Preview image (recommended)", type:"image", hint:"Use a poster matching the card aspect ratio" },
              { key:"labLayout",label:"Gallery card shape",type:"select",choices:[{value:"auto",label:"Auto / mixed"},{value:"wide",label:"Wide"},{value:"square",label:"Square"},{value:"portrait",label:"Portrait"}] },
              { key:"topologyUrl",label:"Authored topology GLB (optional)",type:"model",hint:"Use the included Blender edge exporter. Line-only GLB; do not upload as a separate Hero model." },
              { key:"visible", label:"Show on website", type:"bool" },
              { key:"assetType", label:"Asset type", type:"select", choices:[{value:"auto",label:"Auto / legacy"},{value:"model",label:"Individual model"},{value:"scene",label:"Full scene"},{value:"character",label:"Animated character"},{value:"configurator",label:"Product configurator"}] },
              { key:"disableHero", label:"Exclude from Hero particle morphing / walker", type:"bool" },
              { key:"disableMaterials", label:"Hide material controls for this model", type:"bool" },
              { key:"configuratorColors", label:"Configurator colour palette (optional)", hint:"Product configurator only. Comma-separated hex colours, e.g. #222222, #ffffff, #c6ff3d. Up to 12." },
              { key:"disableParts", label:"Hide part inspection for this model", type:"bool" },
            ]} />
          </Card>
          <Card title="Creative Lab / Media & node experiments">
            <p className="mb-3 text-sm text-white/65">Publish image studies, motion clips, or node experiments without a GLB. A node entry can include an original Blender graph screenshot and a recorded output, or a compatible editable browser graph. New entries start hidden.</p>
            <div className="mb-4 flex flex-wrap gap-2"><button type="button" className={btnGhost} onClick={()=>{setDraft(old=>({...old,labMedia:[...old.labMedia,{id:crypto.randomUUID(),name:"Radial node study",category:"Procedural motion",description:"Browser-authored example; replace with your own experiment.",kind:"nodes",image:"",video:"",poster:"",graphImage:"",graph:exampleGraph,layout:"wide",visible:false}]}));}}>Add draft live graph example</button>{geometryShapes.map(shape=><button key={shape} type="button" className={btnGhost} onClick={()=>setDraft(old=>({...old,labMedia:[...old.labMedia,{id:crypto.randomUUID(),name:geometryShapeNames[shape],category:"Procedural geometry",description:"Browser-authored 3D example; edit the graph and add your own reference media.",kind:"nodes",image:"",video:"",poster:"",graphImage:"",graph:geometryExample(shape),layout:"wide",visible:false}]}))}>Add {geometryShapeNames[shape]} draft</button>)}{materialPatterns.map(pattern=><button key={pattern} type="button" className={btnGhost} onClick={()=>setDraft(old=>({...old,labMedia:[...old.labMedia,{id:crypto.randomUUID(),name:materialPatternNames[pattern],category:"Procedural material",description:"Browser-authored animated material study; customize the graph, ramp and scalar inputs.",kind:"nodes",image:"",video:"",poster:"",graphImage:"",graph:materialExample(pattern),layout:"wide",visible:false}]}))}>Add {materialPatternNames[pattern]} draft</button>)}</div>
            <div className="mb-4 flex flex-wrap gap-2">{(['image','video'] as const).map(source=><button key={source} type="button" className={btnGhost} onClick={()=>setDraft(old=>({...old,labMedia:[...old.labMedia,{id:crypto.randomUUID(),name:`Compositing / ${source}`,category:"Compositing",description:"Editable browser post-processing study. Upload a source and optional overlay before publishing.",kind:"nodes",image:"",video:"",poster:"",graphImage:"",graph:compositeExample(source),layout:"wide",visible:false}]}))}>Add {source} compositor draft</button>)}</div>
            <div className="mb-4 flex flex-wrap gap-2">{(['point','ring','plane'] as const).map(emitter=><button key={emitter} type="button" className={btnGhost} onClick={()=>setDraft(old=>({...old,labMedia:[...old.labMedia,{id:crypto.randomUUID(),name:`Particle study / ${emitter}`,category:"Particle simulation",description:"Deterministic browser particle experiment. Customize emitter and forces in the visual graph.",kind:"nodes",image:"",video:"",poster:"",graphImage:"",graph:particleExample(emitter),layout:"wide",visible:false}]}))}>Add {emitter} particle draft</button>)}</div>
            <ListEditor<LabMedia> {...tk} items={draft.labMedia} itemKey={x=>x.id} onFieldChange={(item,key,value)=>setDraft(prev=>({...prev,labMedia:prev.labMedia.map(x=>x.id===item.id?{...x,[key]:value}:x)}))} onChange={p("labMedia")} noun="experiment" titleOf={x=>x.name||"New experiment"} make={()=>({id:crypto.randomUUID(),name:"",category:"",description:"",kind:"image",image:"",video:"",poster:"",graphImage:"",graph:"",layout:"auto",visible:false})} fields={[
              {key:"name",label:"Title"},{key:"category",label:"Category / technique"},{key:"description",label:"Experiment description",type:"textarea"},{key:"tools",label:"Tools / technique (optional)"},{key:"notes",label:"Technical breakdown",type:"textarea"},{key:"gallery",label:"Additional output images",type:"textarea",hint:"One public HTTPS or site-relative image URL per line, up to 12."},
              {key:"kind",label:"Content type",type:"select",choices:[{value:"image",label:"Image / render"},{value:"video",label:"Video / motion"},{value:"nodes",label:"Node experiment"}]},
              {key:"layout",label:"Gallery card shape",type:"select",choices:[{value:"auto",label:"Auto / mixed"},{value:"wide",label:"Wide"},{value:"square",label:"Square"},{value:"portrait",label:"Portrait"}]},
              {key:"poster",label:"Gallery poster",type:"image"},{key:"image",label:"Still output / image",type:"image"},{key:"video",label:"Animation / video output",type:"video"},{key:"compositeOverlay",label:"Compositor overlay image (optional)",type:"image"},{key:"graphImage",label:"Original node graph screenshot",type:"image"},{key:"blenderSource",label:"Blender source JSON (optional)",type:"textarea",hint:"Use Blender-to-web import below. Clear to remove the reference snapshot."},{key:"graph",label:"Editable browser graph JSON (optional)",type:"textarea",hint:"Use the draft example to get started. Supported nodes: value, time, add, multiply, sine, clamp. Inputs must reference earlier nodes. Optional geometry generator: torus, wave, ribbon; resolution 12–64. Optional material pattern: noise, voronoi, wave with colour ramp and scalar bindings. Not a Blender execution engine."},{key:"visible",label:"Show on website",type:"bool"}
            ]}/>
            {draft.labMedia.filter(m=>m.kind==="nodes"&&m.graph.trim()&&!parseGraph(m.graph)).map(m=><p key={m.id} role="alert" className="mt-2 text-xs text-amber-300">{m.name||"Untitled experiment"}: invalid browser graph; only recorded media will be available.</p>)}
            {draft.labMedia.filter(m=>{const c=parseGraph(m.graph)?.compositor;return m.kind==='nodes'&&c&&!m[c.source];}).map(m=><p key={m.id} role="alert" className="mt-2 text-xs text-amber-300">{m.name||'Untitled experiment'}: upload the selected compositor input before publishing a live preview.</p>)}
            <details className="my-4 rounded-xl border border-white/10 p-3"><summary className="cursor-pointer text-sm text-acid">Experiment page links</summary><p className="my-2 text-xs text-white/60">Links become available after publishing visible entries and deploying the SEO build.</p>{[...draft.labModels.map(m=>({name:m.name,path:labEntryPath("model",`custom:${m.id}`)})),...draft.labMedia.map(m=>({name:m.name,path:labEntryPath("media",m.id)}))].map((m,i)=><div key={i} className="flex flex-wrap justify-between gap-2 border-t border-white/10 py-2 text-xs"><span>{m.name||"Untitled"}</span><code className="break-all">{m.path}</code></div>)}</details>
            <BlenderImport onAdd={item=>setDraft(old=>({...old,labMedia:[...old.labMedia,item]}))}/>
            <LabGraphAuthor media={draft.labMedia} onSave={(id,graph)=>setDraft(old=>({...old,labMedia:old.labMedia.map(m=>m.id===id?{...m,graph}:m)}))}/>
          </Card>
          <Card title="Bundled models">
            <div className="flex items-center justify-between gap-4"><div><p className="text-sm font-semibold">Include models from src/assets/models</p><p className="mt-1 text-xs text-white/50">Keep the original automatic detection, or disable it to show only the models managed above. This setting also affects the bundled models offered to the Hero.</p></div><button type="button" aria-pressed={draft.labIncludeBundled} className={btnGhost} onClick={()=>p("labIncludeBundled")(!draft.labIncludeBundled)}>{draft.labIncludeBundled?"Included":"Excluded"}</button></div>
          </Card>
        </div>;
      case "testimonials":
        return (
          <Card title="Client testimonials">
            <p className="mb-2 text-sm leading-relaxed text-white/70">Add authentic client feedback with permission to publish. Copy the original wording accurately. Use an agreed display name; avoid publishing private client details or photos without consent.</p>
            <p className="mb-5 text-sm text-white/50">New entries start hidden. Ratings are optional: enter only a rating actually given by the client. Source links are optional and do not imply independent verification. Publish when the review is ready. Section order and headings are controlled in Sections &amp; text.</p>
            <div className="mb-6 rounded-xl border border-acid/25 bg-white/[0.025] p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-acid">Review import / PRESTIGE</p>
              <p className="mt-2 text-sm leading-relaxed text-white/70">Add the supplied Fiverr review as an editable, hidden draft. Confirm permission and display name, then enable Show on website and publish. The linked case study and homepage use the same saved review.</p>
              <button type="button" disabled={hasPrestigeReview(draft.testimonials)} onClick={()=>setDraft(previous=>hasPrestigeReview(previous.testimonials)?previous:{...previous,testimonials:[{...prestigeReviewDraft},...previous.testimonials]})} className="mt-4 rounded-full border border-acid/40 px-4 py-2.5 text-sm font-semibold text-acid hover:bg-acid hover:text-black disabled:cursor-not-allowed disabled:opacity-50">{hasPrestigeReview(draft.testimonials)?"PRESTIGE review already added":"Add PRESTIGE Fiverr review to draft"}</button>
            </div>
            <ListEditor<Testimonial> {...tk} items={draft.testimonials} onChange={p("testimonials")} noun="review" titleOf={(entry) => entry.name || "New review"} make={() => ({ name: "", role: "", country: "", project: "", quote: "", rating: "", photo: "", sourceLabel: "", sourceUrl: "", visible: false })} fields={[
              { key: "name", label: "Client display name", hint: "Use the name or public handle approved for display" },
              { key: "role", label: "Role / company (optional)" },
              { key: "country", label: "Country (optional)" },
              { key: "project", label: "Project / service (optional)" },
              { key: "projectSlug", label: "Link to project (optional)", type: "select", choices: [{value:"",label:"General testimonial"},...draft.works.filter(w=>!!w.slug&&w.category!=="academic").map(w=>({value:w.slug!,label:w.title}))], hint: "The review will also appear on this project’s case study." },
              { key: "quote", label: "Original client feedback", type: "textarea", wide: true },
              { key: "rating", label: "Rating (optional)", type: "select", choices: [{ value: "", label: "No rating" }, ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} / 5` }))] },
              { key: "photo", label: "Client avatar (optional)", type: "image", hint: "Only upload with permission", wide: true },
              { key: "sourceLabel", label: "Source (optional)", hint: "e.g. Fiverr, Direct client, LinkedIn" },
              { key: "sourceUrl", label: "Original review URL (optional)", hint: "Public https:// link" },
              { key: "visible", label: "Show on website", type: "bool" },
            ]} />
          </Card>
        );
      case "capabilities":
        return <ListEditor {...tk} fields={[{ key: "title", label: "Title" }, { key: "description", label: "Description", type: "textarea" }, { key: "link", label: "Card link (optional)", hint: "empty = opens the contact form with this service filled in", wide: true }, { key: "linkLabel", label: "Button text", hint: "default: Request a quote" }, { key: "video", label: "Glass card background video (optional)", type: "video" }]} items={draft.capabilities} make={() => ({ title: "", description: "" })} noun="capability" onChange={p("capabilities")} titleOf={(x) => x.title} />;
      case "process":
        return <ListEditor {...tk} fields={[{ key: "title", label: "Step title" }, { key: "description", label: "Description", type: "textarea" }]} items={draft.process} make={() => ({ title: "", description: "" })} noun="step" onChange={p("process")} titleOf={(x) => x.title} />;
      case "services":
        return (
          <div className="grid gap-6">
            <ListEditor {...tk} fields={[{ key: "name", label: "Service name", wide: true }, { key: "price", label: "Starting price", hint: "e.g. $100" }, { key: "turnaround", label: "Turnaround", hint: "e.g. 4 days" }, { key: "link", label: "Card link (optional)", hint: "e.g. your Fiverr gig. Empty = opens the contact form with this service filled in", wide: true }, { key: "linkLabel", label: "Button text", hint: "default: Get a quote / View offer" }, { key: "video", label: "Glass card background video (optional)", type: "video" }]} items={draft.services} make={() => ({ name: "", price: "$", turnaround: "" })} noun="service" onChange={p("services")} titleOf={(x) => `${x.name} · ${x.price}`} />
            <Card title="Pricing note"><textarea className={`${inputCls} min-h-28`} onChange={(e) => setDraft({ ...draft, servicesNote: e.target.value })} value={draft.servicesNote} /></Card>
          </div>
        );
      case "faqs":
        return <ListEditor {...tk} fields={[{ key: "question", label: "Question", wide: true }, { key: "answer", label: "Answer", type: "textarea" }]} items={draft.faqs} make={() => ({ question: "", answer: "" })} noun="question" onChange={p("faqs")} titleOf={(x) => x.question} />;
      case "articles":
        return <ListEditor {...tk} fields={[{ key: "title", label: "Title", wide: true }, { key: "date", label: "Date" }, { key: "readTime", label: "Read time" }, { key: "url", label: "Link URL", wide: true }]} items={draft.articles} make={() => ({ date: "", title: "", readTime: "5 min", url: "" })} noun="article" onChange={p("articles")} titleOf={(x) => x.title} />;
      case "journey":
        return <ListEditor {...tk} fields={[{ key: "period", label: "Period" }, { key: "role", label: "Role" }, { key: "org", label: "Organization" }, { key: "details", label: "Milestone details", type: "textarea", wide: true }, { key: "url", label: "Organization link (optional)", wide: true }, { key: "logo", label: "Organization logo (optional)", type: "image", wide: true }, { key: "logoBackground", label: "Logo background", type: "select", options: ["transparent", "light", "dark"] }]} items={draft.journey} make={() => ({ period: "", role: "", org: "" })} noun="entry" onChange={p("journey")} titleOf={(x) => `${x.role} · ${x.org}`} />;
      case "tools":
        return (
          <div className="grid gap-6">
            <Card title="Creative toolkit">
              <p className="mb-4 text-sm leading-relaxed text-white/60">Manage software, production uses and brand logos. Tools are grouped on the public site by category; skill scores are no longer displayed.</p>
              <ListEditor<StudioTool> {...tk} fields={[
                { key: "name", label: "Software / technology" },
                { key: "category", label: "Category", type: "select", options: [...TOOL_GROUPS] },
                { key: "use", label: "Production use", type: "textarea", wide: true },
                { key: "logo", label: "Software logo", type: "image", wide: true, hint: "Transparent PNG / WebP recommended; local image path or upload" },
                { key: "logoBackground", label: "Logo background", type: "select", choices: [
                  { value: "transparent", label: "Transparent" },
                  { value: "light", label: "White (for dark logos)" },
                  { value: "dark", label: "Black (for light logos)" },
                ] },
              ]} items={draft.tools.map((tool) => ({ ...tool, category: toolGroup(tool), logo: tool.logo ?? "", logoBackground: tool.logoBackground ?? "transparent" }))} make={() => ({ name: "New tool", category: "3D & CGI", use: "", logo: "", logoBackground: "transparent" })} noun="tool" onChange={p("tools")} titleOf={(x) => x.name} />
            </Card>
            <Card title="Academic & professional foundations">
              <p className="mb-4 text-sm text-white/60">Add education and training entries, an institution name and an authorized institution logo. Use separate entries for individual custom logos. Existing training text remains supported.</p>
              <ListEditor<Content["education"][number]> {...tk} fields={[{ key: "label", label: "Type / status" }, { key: "institution", label: "Institution / organization" }, { key: "text", label: "Credential details", type: "textarea", wide: true }, { key: "logo", label: "Institution logo", type: "image", wide: true, hint: "Upload an authorized transparent PNG/WebP or provide an image URL" }, { key: "logoBackground", label: "Logo background", type: "select", options: ["transparent", "light", "dark"] }]} items={draft.education} make={() => ({ label: "Education", text: "", institution: "", logo: "", logoBackground: "transparent" })} noun="entry" onChange={p("education")} titleOf={(x) => `${x.institution || x.label}: ${x.text}`} />
            </Card>
          </div>
        );
      case "resources": {
        const r = draft.resources;
        return <div className="grid gap-6">
          <Card title="Resource placement">
            <p className="mb-4 text-sm text-white/60">Publish only documents intended for public distribution. Empty or invalid PDF links are hidden automatically.</p>
            <div className="grid gap-3">
              {([ ["showAbout", "Show resource cards in About"], ["showFooter", "Show links in footer"] ] as const).map(([key, label]) => <label className="flex items-center gap-3 text-sm" key={key}><FieldInput f={{ key, label, type: "bool" }} token={token} notify={notify} value={r[key]} onChange={(value) => setDraft((prev) => ({ ...prev, resources: { ...prev.resources, [key]: value } }))} />{label}</label>)}
            </div>
          </Card>
          {([ ["cv", "Curriculum vitae"], ["mediaKit", "Media kit"] ] as const).map(([key, title]) => {
            const doc = r[key];
            const update = <K extends keyof typeof doc,>(field: K, value: (typeof doc)[K]) => setDraft((prev) => ({ ...prev, resources: { ...prev.resources, [key]: { ...prev.resources[key], [field]: value } } }));
            return <Card key={key} title={title}>
              <div className="grid gap-4">
                <label className="flex items-center gap-3 text-sm"><FieldInput f={{ key: "enabled", label: "Show document", type: "bool" }} token={token} notify={notify} value={doc.enabled} onChange={(v) => update("enabled", v)} />Show on website</label>
                <div><Label>Public PDF file</Label><PdfInput value={doc.url} onChange={(v) => update("url", v)} token={token} notify={notify} /></div>
                <label><Label>Short description</Label><textarea className={`${inputCls} min-h-24 resize-y`} value={doc.description} onChange={(e) => update("description", e.target.value)} /></label>
                <label><Label hint="optional, e.g. December 2026">Last updated / edition</Label><input className={inputCls} value={doc.updated} onChange={(e) => update("updated", e.target.value)} /></label>
              </div>
            </Card>;
          })}
        </div>;
      }
      case "profile": {
        const pr = draft.profile;
        const portrait = pr.aboutPortrait ?? normalizeAboutPortrait(undefined);
        const updatePortrait = (changes: Partial<AboutPortraitSettings>) => setDraft(prev => ({ ...prev, profile: { ...prev.profile, aboutPortrait: { ...normalizeAboutPortrait(prev.profile.aboutPortrait), ...changes } } }));
        const u = (k: keyof Content["profile"], v: any) => setDraft({ ...draft, profile: { ...pr, [k]: v } });
        const text = (k: keyof Content["profile"], label: string, type: "text" | "textarea" = "text") => (
          <label className={type === "textarea" ? "sm:col-span-2" : ""}><Label>{label}</Label><FieldInput f={{ key: k, label, type }} notify={notify} onChange={(v) => u(k, v)} token={token} value={pr[k]} /></label>
        );
        return (
          <div className="grid gap-6">
            <Card title="Profile & contact">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="flex items-center gap-3 sm:col-span-2"><FieldInput f={{ key: "a", label: "", type: "bool" }} notify={notify} onChange={(v) => u("available", v)} token={token} value={pr.available} /><span className="text-sm">Show “available for commissions” badge</span></label>
                {text("availability", "Availability text")}{text("role", "Role / headline")}
                {text("intro", "Hero introduction", "textarea")}{text("about", "About statement", "textarea")}
                {text("bio", "Biography (third person, shown in About and used by search engines)", "textarea")}
                <label className="sm:col-span-2"><Label hint="one per line: name spellings, handles, domains people may search">Also searched as</Label><textarea className={`${inputCls} min-h-28`} onBlur={() => u("aliases", pr.aliases.map((x) => x.trim()).filter(Boolean))} onChange={(e) => u("aliases", e.target.value.split("\n"))} value={pr.aliases.join("\n")} /></label>
                {text("email", "Email")}{text("whatsapp", "WhatsApp")}{text("location", "Location & timezone")}
              </div>
            </Card>
            <Card title="About image / portrait">
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
                <div className="grid min-w-0 gap-4">
                  <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={portrait.enabled} onChange={e => updatePortrait({ enabled: e.target.checked })} /> Show image in About</label>
                  <div><Label hint="Upload a public portrait or workspace photo; 4:5 recommended">Image</Label><ImageInput value={portrait.src} onChange={src => updatePortrait({ src })} token={token} notify={notify} /></div>
                  {portrait.src.trim() && !aboutImageUrl(portrait.src) && <p role="alert" className="text-xs text-red-400">Use a direct HTTPS image URL or a local /image.webp path.</p>}
                  <label><Label>Image alt text (describe the actual photo)</Label><input className={inputCls} maxLength={300} value={portrait.alt} onChange={e => updatePortrait({ alt: e.target.value })} placeholder="Portrait of Pethum Kashmira in his creative workspace" /></label>
                  <label><Label>Caption (optional)</Label><input className={inputCls} maxLength={400} value={portrait.caption} onChange={e => updatePortrait({ caption: e.target.value })} /></label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label><Label>Image treatment</Label><select className={inputCls} value={portrait.style} onChange={e => updatePortrait({ style: e.target.value as AboutPortraitSettings["style"] })}><option value="clean">Clean</option><option value="framed">Framed</option><option value="glow">Soft glow</option><option value="glass">Glass frame</option></select></label>
                    <label><Label>Image fit</Label><select className={inputCls} value={portrait.fit} onChange={e => updatePortrait({ fit: e.target.value as AboutPortraitSettings["fit"] })}><option value="cover">Fill frame (crop)</option><option value="contain">Show entire image</option></select></label>
                  </div>
                  {portrait.fit === "cover" && <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-2 text-sm">Horizontal crop focus: {portrait.positionX}%<input className="w-full accent-acid" type="range" min={0} max={100} value={portrait.positionX} onChange={e => updatePortrait({ positionX: Number(e.target.value) })} /></label>
                    <label className="grid gap-2 text-sm">Vertical crop focus: {portrait.positionY}%<input className="w-full accent-acid" type="range" min={0} max={100} value={portrait.positionY} onChange={e => updatePortrait({ positionY: Number(e.target.value) })} /></label>
                  </div>}
                  <p className="text-xs leading-relaxed text-white/50">Upload a real photo you are comfortable making public. Use Publish changes to apply the layout. Hiding the image does not delete the public file.</p>
                </div>
                <div className="mx-auto w-full max-w-[240px]">
                  <p className="mb-3 text-xs uppercase tracking-wider text-white/50">Crop preview</p>
                  {aboutImageUrl(portrait.src) ? <AboutPortraitFigure key={portrait.src} settings={portrait} name={`${draft.hero.first} ${draft.hero.last}`} /> : <div className="grid aspect-[4/5] place-items-center rounded-xl border border-dashed border-white/20 text-center text-sm text-white/45">No image selected</div>}
                  {!portrait.enabled && <p className="mt-2 text-xs text-white/50">Hidden on the public website</p>}
                </div>
              </div>
            </Card>
            <Card title="About facts"><ListEditor {...tk} fields={[{ key: "label", label: "Label" }, { key: "value", label: "Value" }]} items={draft.aboutFacts} make={() => ({ label: "", value: "" })} noun="fact" onChange={p("aboutFacts")} titleOf={(x) => `${x.label}: ${x.value}`} /></Card>
            <Card title="Education & training lines (toolkit section)"><ListEditor {...tk} fields={[{ key: "label", label: "Label", hint: "e.g. Education" }, { key: "text", label: "Text", wide: true }]} items={draft.education} make={() => ({ label: "Education", text: "" })} noun="line" onChange={p("education")} titleOf={(x) => `${x.label} · ${x.text}`} /></Card>
            <Card title="Contact section & footer">
              <div className="grid gap-5 sm:grid-cols-2">
                {([["kicker", "Small heading"], ["headline1", "Headline start"], ["headlineOutline", "Headline outlined word"], ["headline2", "Headline end"]] as const).map(([k, l]) => (
                  <label key={k}><Label>{l}</Label><input className={inputCls} onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, [k]: e.target.value } })} value={draft.contact[k]} /></label>
                ))}
                <label className="sm:col-span-2"><Label>Footer note (optional)</Label><input className={inputCls} onChange={(e) => setDraft({ ...draft, footerNote: e.target.value })} value={draft.footerNote} /></label>
              </div>
            </Card>
            <Card title="Scrolling keywords"><label><Label hint="one per line">Marquee words</Label><textarea className={`${inputCls} min-h-32`} onChange={(e) => setDraft({ ...draft, keywords: e.target.value.split("\n") })} onBlur={() => setDraft({ ...draft, keywords: draft.keywords.map((k) => k.trim()).filter(Boolean) })} value={draft.keywords.join("\n")} /></label></Card>
            <Card title="Social & portfolio links">
              <ListEditor {...tk} fields={[{ key: "label", label: "Label" }, { key: "handle", label: "Handle", hint: "e.g. @pathumkashmira1" }, { key: "url", label: "URL", hint: "https://...", wide: true }]} items={draft.links} make={() => ({ label: "", url: "" })} noun="link" onChange={p("links")} titleOf={(x) => `${x.label}${x.url ? "" : " (no URL yet)"}`} />
            </Card>
          </div>
        );
      }
      case "seo": return <SeoPanel draft={draft} notify={notify} set={setDraft} token={token} />;
      case "messages": return <InquiryCRM notify={notify} onChange={loadStats} token={token} />;
      case "security": return <Security notify={notify} onLogout={onLogout} token={token} />;
    }
  };

  const label = NAV.find(([k]) => k === tab)?.[1] ?? "Overview";
  const group = ADMIN_NAV_GROUPS.find(g => g.items.some(([id]) => id === tab))?.label ?? "Workspace";
  const status = loadError ? "Content load failed" : !ready ? "Loading content" : saving ? "Publishing…" : dirty ? "Unpublished changes" : "No unpublished changes";

  return (
    <div className="min-h-screen bg-ink text-white">
      {menu && <div aria-hidden="true" className="fixed inset-0 z-40 bg-black/65 lg:hidden" onClick={closeMenu} />}
      <aside id="admin-sidebar" aria-label="Dashboard navigation" className={`fixed inset-y-0 left-0 z-50 w-[min(18rem,90vw)] overflow-y-auto overscroll-contain border-r border-white/10 bg-panel p-4 lg:visible lg:w-72 lg:translate-x-0 ${menu ? "visible translate-x-0" : "invisible -translate-x-full"}`}>
        <AdminSidebar close={closeMenu} go={go} query={moduleSearch} searchRef={moduleSearchRef} setQuery={setModuleSearch} tab={tab} unread={unread} />
        <a className="mt-6 block rounded-lg border border-white/15 px-3 py-2.5 text-center text-sm text-white/70 hover:border-acid hover:text-acid" href="#top" onClick={(e) => { if (dirty && !confirm("You have unpublished changes. They are saved as a draft on this device, but the live website will not show them until you press Publish. Leave anyway?")) { e.preventDefault(); return; } location.hash = ""; }} target="_self">View website ↗</a>
      </aside>

      <div className="min-w-0 lg:pl-72" inert={menu}>
        <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/95 px-4 py-3 backdrop-blur md:px-8">
          <div className="mx-auto flex max-w-[1300px] flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button aria-controls="admin-sidebar" aria-expanded={menu} aria-label="Open admin menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/20 lg:hidden" onClick={() => setMenu(true)} ref={mobileMenuRef} type="button">☰</button>
              <div className="min-w-0"><p className="text-[10px] uppercase tracking-widest text-white/45">{group}</p><h1 className="break-words text-lg font-semibold md:text-xl">{label}</h1></div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {dirty && <button className={btnGhost} disabled={saving || loadError} onClick={() => { if (confirm("Discard all unpublished changes and restore the last loaded published content?")) { setDraft(JSON.parse(saved)); setRecovered(null); } }} type="button">Discard</button>}
              <button className={btnPrimary} disabled={!ready || !dirty || saving || loadError} onClick={save} type="button">{saving ? "Publishing…" : "Publish changes"}</button>
            </div>
          </div>
          <div className="mx-auto mt-2 flex max-w-[1300px] flex-wrap items-center gap-x-3 gap-y-1 text-xs" role="status">
            <span className={`inline-flex items-center gap-2 ${loadError ? "text-red-300" : dirty ? "text-acid" : "text-white/65"}`}><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />{status}</span>
            {dirty && !loadError && ready && <button type="button" className="text-acid underline" onClick={()=>go("revisions")}>{changedSections(draft, JSON.parse(saved)).length} changed sections</button>}
            {publishedAt && !loadError && <span className="text-white/45">Last published: {new Date(publishedAt).toLocaleString()}</span>}
          </div>
        </header>
        <main className="mx-auto max-w-[1300px] p-4 pb-16 md:p-8" id="admin-main">
          {loadError ? <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-200" role="alert"><p>Saved content could not be loaded. Editing is locked to protect your live website.</p><button className={`${btnGhost} mt-4`} onClick={() => window.location.reload()} type="button">Reload dashboard</button></div> : ready ? <fieldset className="min-w-0 border-0 p-0" disabled={saving} key={tab}>{panel()}</fieldset> : <p className="text-white/50">Loading content...</p>}
        </main>
      </div>
      {recovered && (
        <div className="fixed left-1/2 top-20 z-[150] w-[min(92vw,640px)] -translate-x-1/2 rounded-xl border border-acid/50 bg-panel p-4 text-sm shadow-2xl lg:left-[calc(50%+9rem)]" role="status">
          <p className="font-semibold text-acid">Unpublished changes recovered</p>
          <p className="mt-1 text-white/65">These edits from {new Date(recovered).toLocaleString()} were never published, so your website does not show them yet. Press Publish to make them live.</p>
          <button className="mt-3 text-xs text-white/60 underline hover:text-white" onClick={() => setRecovered(null)} type="button">Dismiss</button>
        </div>
      )}
      {toast && <Toast kind={toast.k} msg={toast.m} />}
    </div>
  );
}

export default function Admin() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const logout = useCallback(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    if (t) api("/admin/logout", { method: "POST", body: {}, token: t }).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
  }, []);
  useEffect(() => { document.title = "Dashboard · Pethum Kashmira"; }, []);
  return (
    <div className="admin-root">
      <meta content="noindex, nofollow" name="robots" />
      {token ? <Dashboard onLogout={logout} token={token} /> : <AuthScreen onAuth={(t) => { localStorage.setItem(TOKEN_KEY, t); setToken(t); }} />}
    </div>
  );
}
