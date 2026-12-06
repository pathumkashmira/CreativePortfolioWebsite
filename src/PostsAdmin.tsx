import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { api } from "./content";
import Markdown from "./Markdown";
import { criticalFails, fmtDate, newPost, readTime, seoChecks, seoScore, slugify, wordCount, type Post } from "./posts";

type Notify = (m: string, k?: "ok" | "err") => void;
type Img = ComponentType<{ value: string; onChange: (v: string) => void; token: string; notify: Notify }>;

const inputCls = "w-full rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-acid";
const btn = "rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";
const btnPrimary = `${btn} bg-acid text-black hover:bg-white`;
const btnGhost = `${btn} border border-white/20 text-white hover:border-acid hover:text-acid`;
const btnDanger = `${btn} border border-red-500/40 text-red-400 hover:bg-red-500 hover:text-white`;

const Lbl = ({ children, hint }: { children: React.ReactNode; hint?: string }) => (
  <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-widest text-white/55">{children}{hint && <span className="ml-2 normal-case tracking-normal text-white/35">{hint}</span>}</span>
);

const status = (p: Post) => (p.status === "draft" ? "Draft" : new Date(p.publishedAt) > new Date() ? "Scheduled" : "Published");
const pill = (st: string) => (st === "Published" ? "bg-acid text-black" : st === "Scheduled" ? "bg-ice text-black" : "bg-white/15 text-white/70");
const scoreColor = (n: number) => (n >= 80 ? "text-acid" : n >= 55 ? "text-yellow-300" : "text-red-400");

const download = (name: string, text: string, type: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

/* ============ editor ============ */
function Editor({ initial, isNew, token, notify, Image, siteUrl, categories, onClose }: { initial: Post; isNew: boolean; token: string; notify: Notify; Image: Img; siteUrl: string; categories: string[]; onClose: () => void }) {
  const [p, setP] = useState<Post>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [view, setView] = useState<"write" | "preview">("write");
  const ta = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(p) !== saved;
  const up = (patch: Partial<Post>) => setP((x) => ({ ...x, ...patch }));

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const checks = useMemo(() => seoChecks(p), [p]);
  const fails = criticalFails(p);
  const score = seoScore(p);

  const wrap = (before: string, after = before, placeholder = "text") => {
    const el = ta.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const sel = value.slice(a, b) || placeholder;
    up({ content: value.slice(0, a) + before + sel + after + value.slice(b) });
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + sel.length); });
  };
  const linePrefix = (prefix: string) => {
    const el = ta.current;
    if (!el) return;
    const a = el.value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    up({ content: el.value.slice(0, a) + prefix + el.value.slice(a) });
    requestAnimationFrame(() => el.focus());
  };
  const insertImage = async (file: File) => {
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await api<{ url: string }>("/admin/upload", { form, token });
      const alt = prompt("Describe this image (alt text, required for SEO):", "") || "";
      wrap(`\n\n![${alt}](${r.url})\n\n`, "", "");
      notify("Image inserted");
    } catch (e) { notify((e as Error).message, "err"); }
  };

  const save = async (nextStatus: "draft" | "published") => {
    const body = { ...p, status: nextStatus, slug: p.slug || slugify(p.title), seoTitle: p.seoTitle || "", publishedAt: p.publishedAt };
    if (nextStatus === "published" && !p.seoTitle) body.seoTitle = p.title.slice(0, 65);
    setBusy(true);
    try {
      const r = await api<{ post: Post; seoDeploy?: string }>(`/admin/posts/${p.id}`, { method: "PUT", body, token });
      setP(r.post);
      setSaved(JSON.stringify(r.post));
      notify(nextStatus === "published" ? (new Date(r.post.publishedAt) > new Date() ? "Scheduled. It goes live automatically." : "Published with SEO.") : "Draft saved");
      if (r.seoDeploy === "failed") notify("Article saved, but SEO rebuild request failed. Rebuild manually.", "err");
    } catch (e) { notify((e as Error).message, "err"); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!confirm("Delete this article permanently?")) return;
    try { const r = await api<{seoDeploy?:string}>(`/admin/posts/${p.id}`, { method: "DELETE", token }); notify(r.seoDeploy === "failed" ? "Article deleted, but SEO rebuild request failed. Rebuild manually." : "Article deleted", r.seoDeploy === "failed" ? "err" : "ok"); onClose(); }
    catch (e) { notify((e as Error).message, "err"); }
  };
  const back = () => { if (!dirty || confirm("Discard unsaved changes?")) onClose(); };

  const pubLocal = new Date(new Date(p.publishedAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const live = p.status === "published";
  const seoTitle = p.seoTitle || p.title;

  return (
    <div className="grid gap-6">
      <div className="sticky top-[73px] z-20 -mx-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-ink/95 px-5 py-3 backdrop-blur md:-mx-8 md:px-8">
        <button className={btnGhost} onClick={back} type="button">← All articles</button>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase ${pill(status(p))}`}>{isNew && !live ? "New" : status(p)}</span>
          {dirty && <span className="text-xs text-acid">Unsaved</span>}
          <button className={btnGhost} disabled={busy || !p.title} onClick={() => save("draft")} type="button">{live ? "Unpublish (save as draft)" : "Save draft"}</button>
          <button className={btnPrimary} disabled={busy || fails.length > 0} onClick={() => save("published")} title={fails.length ? "Fix the required SEO items first" : ""} type="button">{live ? "Update article" : new Date(p.publishedAt) > new Date() ? "Schedule" : "Publish"}</button>
          {!isNew && <button className={btnDanger} onClick={remove} type="button">Delete</button>}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="grid min-w-0 content-start gap-5">
          <input aria-label="Title" className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-4 text-2xl font-semibold outline-none focus:border-acid" onChange={(e) => up({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} placeholder="Article title" value={p.title} />
          <label><Lbl hint={`${siteUrl}/blog/…`}>URL slug</Lbl>
            <div className="flex gap-2"><input className={inputCls} onChange={(e) => { setSlugTouched(true); up({ slug: slugify(e.target.value) }); }} value={p.slug} /><button className={btnGhost} onClick={() => { setSlugTouched(false); up({ slug: slugify(p.title) }); }} type="button">Auto</button></div>
          </label>
          <label><Lbl hint={`${p.excerpt.length} chars · shown on cards and as the intro`}>Excerpt</Lbl><textarea className={`${inputCls} min-h-24`} onChange={(e) => up({ excerpt: e.target.value })} value={p.excerpt} /></label>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Lbl>Cover image</Lbl><Image notify={notify} onChange={(v) => up({ cover: v })} token={token} value={p.cover} /></div>
            <label className="sm:col-span-2"><Lbl hint="describe the image: required for accessibility and SEO">Cover alt text</Lbl><input className={inputCls} onChange={(e) => up({ coverAlt: e.target.value })} value={p.coverAlt} /></label>
          </div>

          <div className="rounded-2xl border border-white/10 bg-panel">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 p-2">
              {([["H2", () => linePrefix("## ")], ["H3", () => linePrefix("### ")], ["B", () => wrap("**")], ["I", () => wrap("*")], ["Link", () => wrap("[", "](https://)", "link text")], ["• List", () => linePrefix("- ")], ["1. List", () => linePrefix("1. ")], ["Quote", () => linePrefix("> ")], ["Code", () => wrap("`")]] as [string, () => void][]).map(([l, f]) => (
                <button className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold hover:border-acid hover:text-acid" key={l} onClick={f} type="button">{l}</button>
              ))}
              <input accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && insertImage(e.target.files[0])} ref={fileRef} type="file" />
              <button className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold hover:border-acid hover:text-acid" onClick={() => fileRef.current?.click()} type="button">Image</button>
              <span className="ml-auto flex items-center gap-1">
                {(["write", "preview"] as const).map((v) => <button className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${view === v ? "bg-acid text-black" : "text-white/60 hover:text-white"}`} key={v} onClick={() => setView(v)} type="button">{v}</button>)}
              </span>
            </div>
            {view === "write" ? (
              <textarea aria-label="Article body in Markdown" className="min-h-[520px] w-full resize-y bg-transparent p-5 font-mono text-sm leading-relaxed text-white outline-none" onChange={(e) => up({ content: e.target.value })} placeholder={"Write in Markdown.\n\n## A subheading\nParagraph text with **bold**, *italic* and [links](https://example.com).\n\nPaste a YouTube or Vimeo link on its own line to embed a video."} ref={ta} value={p.content} />
            ) : (
              <div className="min-h-[520px] p-6 md:p-8">{p.content.trim() ? <Markdown source={p.content} /> : <p className="text-white/40">Nothing to preview yet.</p>}</div>
            )}
            <div className="flex justify-between border-t border-white/10 px-4 py-2 font-mono text-[11px] text-white/45"><span>{wordCount(p.content)} words</span><span>{readTime(p.content)} min read</span></div>
          </div>
        </div>

        <aside className="grid content-start gap-5">
          <div className="rounded-2xl border border-white/10 bg-panel p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">SEO score</h3>
              <span className={`text-3xl font-semibold ${scoreColor(score)}`}>{score}</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-acid transition-all" style={{ width: `${score}%` }} /></div>
            <ul className="mt-4 grid gap-2">
              {checks.map((c) => (
                <li className="flex items-start gap-2.5 text-[13px]" key={c.label}>
                  <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${c.ok ? "bg-acid text-black" : c.critical ? "bg-red-500 text-white" : "border border-white/30 text-white/40"}`}>{c.ok ? "✓" : c.critical ? "!" : ""}</span>
                  <span className={c.ok ? "text-white/70" : c.critical ? "text-red-300" : "text-white/50"}>{c.label}{c.hint && !c.ok ? ` · ${c.hint}` : ""}{c.critical && !c.ok ? " (required)" : ""}</span>
                </li>
              ))}
            </ul>
            {fails.length > 0 && <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-xs text-red-300">Publishing is locked until the {fails.length} required item{fails.length > 1 ? "s" : ""} above pass.</p>}
          </div>

          <div className="grid gap-4 rounded-2xl border border-white/10 bg-panel p-5">
            <h3 className="font-semibold">Search appearance</h3>
            <label><Lbl hint={`${seoTitle.length}/65`}>SEO title</Lbl><input className={inputCls} onChange={(e) => up({ seoTitle: e.target.value })} placeholder={p.title} value={p.seoTitle} /></label>
            <label><Lbl hint={`${p.seoDescription.length}/165`}>Meta description</Lbl><textarea className={`${inputCls} min-h-24`} onChange={(e) => up({ seoDescription: e.target.value })} value={p.seoDescription} /></label>
            <button className={`${btnGhost} w-fit !px-3 !py-1.5 text-xs`} onClick={() => up({ seoDescription: p.excerpt.slice(0, 160), seoTitle: p.seoTitle || p.title.slice(0, 65) })} type="button">Fill from excerpt</button>
            <label><Lbl>Focus keyword</Lbl><input className={inputCls} onChange={(e) => up({ focusKeyword: e.target.value })} placeholder="e.g. blender product animation" value={p.focusKeyword} /></label>
            <div className="rounded-xl bg-white p-4">
              <p className="truncate text-xs text-[#4d5156]">{siteUrl}/blog/{p.slug || "your-slug"}</p>
              <p className="mt-1 text-lg leading-snug text-[#1a0dab]">{(seoTitle || "Article title").slice(0, 66)}</p>
              <p className="mt-1 text-sm text-[#4d5156]">{(p.seoDescription || p.excerpt || "Meta description appears here.").slice(0, 165)}</p>
            </div>
          </div>

          <div className="grid gap-4 rounded-2xl border border-white/10 bg-panel p-5">
            <h3 className="font-semibold">Publishing</h3>
            <label><Lbl hint="a future date schedules the article">Publish date</Lbl><input className={inputCls} onChange={(e) => e.target.value && up({ publishedAt: new Date(e.target.value).toISOString() })} type="datetime-local" value={pubLocal} /></label>
            <label><Lbl>Category</Lbl><input className={inputCls} list="cats" onChange={(e) => up({ category: e.target.value })} value={p.category} /><datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist></label>
            <label><Lbl hint="comma separated">Tags</Lbl><input className={inputCls} onChange={(e) => up({ tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} value={p.tags.join(", ")} /></label>
            <label><Lbl>Author</Lbl><input className={inputCls} onChange={(e) => up({ author: e.target.value })} value={p.author} /></label>
            <div><Lbl hint="optional, defaults to the cover">Social share image</Lbl><Image notify={notify} onChange={(v) => up({ ogImage: v })} token={token} value={p.ogImage} /></div>
            <label><Lbl hint="optional, if republishing elsewhere">Canonical URL</Lbl><input className={inputCls} onChange={(e) => up({ canonical: e.target.value })} placeholder={`${siteUrl}/blog/${p.slug}`} value={p.canonical} /></label>
            <label className="flex items-center gap-3 text-sm"><input checked={p.noindex} className="h-4 w-4 accent-[var(--color-acid)]" onChange={(e) => up({ noindex: e.target.checked })} type="checkbox" />Hide from search engines (noindex)</label>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ============ list ============ */
export default function PostsAdmin({ token, notify, Image, siteUrl }: { token: string; notify: Notify; Image: Img; siteUrl: string }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [editing, setEditing] = useState<{ post: Post; isNew: boolean } | null>(null);
  const [q, setQ] = useState("");
  const [f, setF] = useState("all");

  const load = useCallback(() => api<{ posts: Post[] }>("/admin/posts", { token }).then((r) => setPosts(r.posts)).catch((e) => { notify(e.message, "err"); setPosts([]); }), [token, notify]);
  useEffect(() => { load(); }, [load]);

  const open = async (id: string) => {
    try { const r = await api<{ post: Post }>(`/admin/posts/${id}`, { token }); setEditing({ post: r.post, isNew: false }); }
    catch (e) { notify((e as Error).message, "err"); }
  };
  const cats = useMemo(() => [...new Set((posts ?? []).map((p) => p.category))], [posts]);

  const exportSitemap = async () => {
    const live = (posts ?? []).filter((p) => status(p) === "Published" && !p.noindex);
    const urls = [{ loc: `${siteUrl}/`, mod: "" }, { loc: `${siteUrl}/blog`, mod: "" }, ...live.map((p) => ({ loc: `${siteUrl}/blog/${p.slug}`, mod: p.updatedAt.slice(0, 10) }))];
    download("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.mod ? `<lastmod>${u.mod}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`, "application/xml");
  };
  const exportRss = () => {
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const live = (posts ?? []).filter((p) => status(p) === "Published" && !p.noindex).sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
    download("rss.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc("Pethum Kashmira Blog")}</title><link>${siteUrl}/blog</link><description>Articles</description>\n${live.map((p) => `<item><title>${esc(p.title)}</title><link>${siteUrl}/blog/${p.slug}</link><guid>${siteUrl}/blog/${p.slug}</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`).join("\n")}\n</channel></rss>\n`, "application/rss+xml");
  };

  if (editing) return <Editor Image={Image} categories={cats} initial={editing.post} isNew={editing.isNew} key={editing.post.id} notify={notify} onClose={() => { setEditing(null); load(); }} siteUrl={siteUrl} token={token} />;

  const list = (posts ?? []).filter((p) => (f === "all" || status(p).toLowerCase() === f) && (!q || `${p.title} ${p.category} ${p.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <input aria-label="Search articles" className={`${inputCls} max-w-xs`} onChange={(e) => setQ(e.target.value)} placeholder="Search articles..." value={q} />
        {["all", "published", "scheduled", "draft"].map((x) => <button className={`rounded-full border px-4 py-2 text-sm capitalize transition ${f === x ? "border-acid bg-acid font-semibold text-black" : "border-white/20 text-white/70 hover:border-acid hover:text-acid"}`} key={x} onClick={() => setF(x)} type="button">{x}</button>)}
        <button className={`${btnPrimary} ml-auto`} onClick={() => setEditing({ post: newPost(), isNew: true })} type="button">+ New article</button>
      </div>

      {posts === null ? <p className="text-white/50">Loading...</p> : list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/20 p-10 text-center">
          <p className="text-lg font-semibold">{posts.length ? "No articles match." : "No articles yet."}</p>
          <p className="mt-1 text-sm text-white/50">Write your first article. Every article is published with full SEO.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/10">
          {list.map((p) => {
            const st = status(p), sc = seoScore(p);
            return (
              <div className="flex flex-wrap items-center gap-4 border-b border-white/10 bg-panel p-4 last:border-0" key={p.id}>
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-black">{p.cover && <img alt="" className="h-full w-full object-cover" src={p.cover} />}</div>
                <button className="min-w-0 flex-1 text-left" onClick={() => open(p.id)} type="button">
                  <p className="truncate font-semibold hover:text-acid">{p.title || "Untitled"}</p>
                  <p className="mt-1 truncate font-mono text-[11px] text-white/45">/{p.slug || "no-slug"} · {p.category} · {fmtDate(p.publishedAt)}</p>
                </button>
                <span className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase ${pill(st)}`}>{st}</span>
                <span className={`w-14 text-right font-mono text-sm ${scoreColor(sc)}`} title="SEO score">SEO {sc}</span>
                <span className="w-16 text-right font-mono text-xs text-white/50">{p.views ?? 0} views</span>
                <div className="flex gap-2">
                  <button className={`${btnGhost} !px-3 !py-1.5 text-xs`} onClick={() => open(p.id)} type="button">Edit</button>
                  {st === "Published" && <a className={`${btnGhost} !px-3 !py-1.5 text-xs`} href={`/blog/${p.slug}`} rel="noopener noreferrer" target="_blank">View</a>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-panel p-5">
        <h3 className="font-semibold">SEO tools</h3>
        <p className="mt-1 max-w-2xl text-sm text-white/55">Every published article gets its own URL, title, description, canonical link, social card and Article structured data automatically. Export a fresh sitemap or RSS feed whenever you publish.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button className={btnGhost} onClick={exportSitemap} type="button">Download sitemap.xml</button>
          <button className={btnGhost} onClick={exportRss} type="button">Download rss.xml</button>
        </div>
      </div>
    </div>
  );
}
