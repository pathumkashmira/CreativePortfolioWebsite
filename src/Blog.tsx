import { analyticsAllowed } from "./analytics";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, useContent } from "./content";
import { Cursor, ScrollBar } from "./Fx";
import Markdown, { headingsOf } from "./Markdown";
import { fmtDate, usePosts, type Post } from "./posts";
import { SplitTitle } from "./Text";

import { Link } from "./router";
import { robotsPolicy, setCanonical } from "./seoPolicy";
import { absoluteUrl, canonicalUrl, siteOrigin } from "./seoUrls";
export { Link, navigate, usePath } from "./router";

/* ---------------- page meta ---------------- */
type Meta = { title: string; description: string; canonical: string; image?: string; type?: "website" | "article"; noindex?: boolean; published?: string; modified?: string; ld?: object };

function usePageMeta(m: Meta | null) {
  useEffect(() => {
    if (!m) return;
    const set = (sel: string, attr: string, val: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(sel);
      if (!el) {
        el = document.createElement("meta");
        const mm = sel.match(/\[(\w+(?::\w+)?)="([^"]+)"\]/);
        if (mm) el.setAttribute(mm[1], mm[2]);
        document.head.appendChild(el);
      }
      el.setAttribute(attr, val);
      return el;
    };
    document.title = m.title;
    set('meta[name="description"]', "content", m.description);
    set('meta[property="og:title"]', "content", m.title);
    set('meta[property="og:description"]', "content", m.description);
    set('meta[property="og:type"]', "content", m.type ?? "website");
    set('meta[property="og:url"]', "content", m.canonical);
    set('meta[name="twitter:title"]', "content", m.title);
    set('meta[name="twitter:description"]', "content", m.description);
    if (m.image) { set('meta[property="og:image"]', "content", m.image); set('meta[name="twitter:image"]', "content", m.image); set('meta[property="og:image:alt"]', "content", m.title); }
    set('meta[name="robots"]', "content", robotsPolicy(!!m.noindex));
    const extra: HTMLElement[] = [];
    if (m.published) extra.push(set('meta[property="article:published_time"]', "content", m.published));
    if (m.modified) extra.push(set('meta[property="article:modified_time"]', "content", m.modified));
    setCanonical(m.canonical);
    const ld = document.head.querySelector('script[type="application/ld+json"]');
    const previousLd = ld?.textContent;
    if (ld) ld.textContent = m.ld ? JSON.stringify(m.ld) : "";
    return () => {
      extra.forEach((e) => e.remove());
      if (ld) ld.textContent = previousLd ?? "";
      set('meta[property="og:type"]', "content", "website");
      set('meta[name="robots"]', "content", robotsPolicy());
    };
  }, [m && JSON.stringify(m)]);
}

const abs = (site: string, u: string) => absoluteUrl(u, site);

/* ---------------- shell ---------------- */
function Shell({ children }: { children: ReactNode }) {
  const c = useContent();
  return (
    <div className="min-h-screen bg-ink text-white">
      <Cursor />
      <ScrollBar />
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-ink/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1300px] items-center justify-between px-5 md:px-10">
          <Link className="flex items-center gap-3 text-sm font-semibold" to="/">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-acid text-xs font-bold text-black">{(c.hero.first[0] ?? "P") + (c.hero.last[0] ?? "K")}</span>
            <span className="hidden sm:block">{c.hero.first} {c.hero.last}</span>
          </Link>
          <div className="flex items-center gap-5 font-mono text-[11px] uppercase tracking-widest text-white/70 md:gap-8">
            <a className="hover:text-acid" href="/">Home</a>
            <a className="hidden hover:text-acid sm:block" href="/#work">Work</a>
            <Link className="text-acid" to="/blog">Blog</Link>
            <a className="rounded-full bg-white px-4 py-2 text-black transition hover:bg-acid" href="/#contact">Hire me</a>
          </div>
        </div>
      </nav>
      <div className="pt-16">{children}</div>
      <footer className="mt-24 border-t border-white/10 bg-black px-5 py-12 md:px-10">
        <div className="mx-auto flex max-w-[1300px] flex-col justify-between gap-6 md:flex-row md:items-center">
          <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">© {new Date().getFullYear()} {c.hero.first} {c.hero.last} · {c.profile.location}</p>
          <div className="flex gap-6 font-mono text-[11px] uppercase tracking-widest text-white/60">
            <a className="hover:text-acid" href="/">Home</a><Link className="hover:text-acid" to="/blog">Blog</Link><a className="hover:text-acid" href={`mailto:${c.profile.email}`}>Contact</a><a className="hover:text-acid" href="/privacy">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ---------------- cards ---------------- */
export function PostCard({ p, big = false }: { p: Post; big?: boolean }) {
  return (
    <article className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-panel transition-colors hover:border-acid/50 ${big ? "md:grid md:grid-cols-[1.2fr_1fr]" : ""}`}>
      <Link aria-label={p.title} className={`block overflow-hidden ${big ? "aspect-[16/10] md:aspect-auto" : "aspect-[16/10]"}`} to={`/blog/${p.slug}`}>
        {p.cover ? <img alt={p.coverAlt || p.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" src={p.cover} /> : <div className="h-full w-full bg-gradient-to-br from-panel to-ink" />}
      </Link>
      <div className={`flex flex-col p-6 ${big ? "md:p-10" : ""}`}>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-widest">
          <span className="text-acid">{p.category}</span><span className="text-white/40">{fmtDate(p.publishedAt)} · {p.readMinutes ?? 1} min</span>
        </div>
        <h3 className={`mt-3 font-semibold leading-tight tracking-tight ${big ? "text-3xl md:text-5xl" : "text-xl md:text-2xl"}`}>
          <Link className="after:absolute after:inset-0 hover:text-acid" to={`/blog/${p.slug}`}>{p.title}</Link>
        </h3>
        <p className={`mt-3 text-white/60 ${big ? "md:text-lg" : "line-clamp-3 text-sm"}`}>{p.excerpt}</p>
        <span className="mt-auto pt-6 font-mono text-[11px] uppercase tracking-widest text-white/70 transition group-hover:text-acid">Read article →</span>
      </div>
    </article>
  );
}

/* ---------------- home section ---------------- */
export function LatestPosts({ n, label, title, accent, intro }: { n: string; label: string; title: string; accent: string; intro: string }) {
  const posts = usePosts();
  const ready = !!posts?.length;
  return (
    <section className="mx-auto max-w-[1500px] px-5 py-28 md:px-10 md:py-40" id="blog">
      <p className="mb-5 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-acid"><span>{n}</span><span className="h-px w-10 bg-acid/60" /><span>{label}</span></p>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SplitTitle accent={accent} className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl" title={title} />
        <Link className="rounded-full border border-white/25 px-6 py-3 font-mono text-xs uppercase tracking-widest transition hover:border-acid hover:text-acid" to="/blog">All articles →</Link>
      </div>
      {intro && <p className="mt-6 max-w-2xl text-white/60">{intro}</p>}
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {ready ? posts!.slice(0, 3).map((p) => <PostCard key={p.id} p={p} />) : [0, 1, 2].map((i) => (
          <div className="relative overflow-hidden rounded-3xl border border-dashed border-white/20 p-8" key={i}>
            <div aria-hidden="true" className="soon-shimmer absolute inset-0" />
            <div className="relative aspect-[16/10] rounded-2xl bg-white/[0.04]" />
            <p className="relative mt-5 font-mono text-[11px] uppercase tracking-widest text-acid">{posts === null ? "Loading" : "Coming soon"}</p>
            <p className="relative mt-2 text-lg font-semibold">{posts === null ? "Fetching articles..." : "Article on the way"}</p>
            <p className="relative mt-1 text-sm text-white/45">New guides and breakdowns are being written.</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- /blog ---------------- */
export function BlogIndex() {
  const c = useContent();
  const posts = usePosts();
  const [cat, setCat] = useState(() => new URLSearchParams(location.search).get("cat") ?? "all");
  const [tag, setTag] = useState(() => new URLSearchParams(location.search).get("tag") ?? "");
  const [q, setQ] = useState("");
  const site = siteOrigin(c.seo.siteUrl, location.origin);

  usePageMeta({
    title: `Blog | ${c.hero.first} ${c.hero.last}`,
    description: c.blog.intro,
    canonical: `${site}/blog`,
    image: abs(site, c.seo.ogImage) || abs(site, "/works/1.png"),
    ld: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "Blog", "@id": `${site}/blog#blog`, url: `${site}/blog`, name: `${c.hero.first} ${c.hero.last} Blog`, description: c.blog.intro, publisher: { "@type": "Person", name: `${c.hero.first} ${c.hero.last}`, url: `${site}/` }, blogPost: (posts ?? []).map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${site}/blog/${p.slug}`, datePublished: p.publishedAt, image: p.cover ? abs(site, p.cover) : undefined })) },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${site}/` }, { "@type": "ListItem", position: 2, name: "Blog", item: `${site}/blog` }] },
      ],
    },
  });

  const cats = useMemo(() => [...new Set((posts ?? []).map((p) => p.category))], [posts]);
  const tags = useMemo(() => [...new Set((posts ?? []).flatMap((p) => p.tags))].slice(0, 24), [posts]);
  const list = (posts ?? []).filter((p) => (cat === "all" || p.category === cat) && (!tag || p.tags.includes(tag)) && (!q || `${p.title} ${p.excerpt} ${p.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  const filtering = cat !== "all" || !!tag || !!q;

  return (
    <Shell>
      <header className="mx-auto max-w-[1300px] px-5 pb-10 pt-16 md:px-10 md:pt-24">
        <p className="mb-5 font-mono text-xs uppercase tracking-[0.25em] text-acid">Journal</p>
        <h1 className="max-w-4xl text-5xl font-extrabold leading-[0.98] tracking-tight md:text-8xl">
          {c.blog.title} <span className="text-acid">{c.blog.accent}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-white/65">{c.blog.intro}</p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <input aria-label="Search articles" className="w-full rounded-full border border-white/20 bg-white/[0.04] px-6 py-3 outline-none transition placeholder:text-white/35 focus:border-acid sm:w-80" onChange={(e) => setQ(e.target.value)} placeholder="Search articles..." type="search" value={q} />
          {["all", ...cats].map((x) => (
            <button className={`rounded-full border px-5 py-2.5 text-sm transition ${cat === x ? "border-acid bg-acid font-semibold text-black" : "border-white/20 text-white/80 hover:border-acid hover:text-acid"}`} key={x} onClick={() => setCat(x)} type="button">{x === "all" ? "All" : x}</button>
          ))}
        </div>
        {tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {tags.map((t) => <button className={`rounded-full px-3 py-1 text-xs transition ${tag === t ? "bg-acid text-black" : "bg-white/10 text-white/70 hover:bg-white/20"}`} key={t} onClick={() => setTag(tag === t ? "" : t)} type="button">#{t}</button>)}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[1300px] px-5 md:px-10">
        {posts === null ? (
          <p className="py-20 text-white/50">Loading articles...</p>
        ) : list.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/20 p-12 text-center">
            <p className="text-xl font-semibold">{posts.length ? "No articles match your search." : "Articles are coming soon."}</p>
            <p className="mt-2 text-white/55">{posts.length ? "Try a different category or keyword." : "Check back shortly for new posts."}</p>
          </div>
        ) : (
          <>
            {!filtering && <div className="mb-6"><PostCard big p={list[0]} /></div>}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{(filtering ? list : list.slice(1)).map((p) => <PostCard key={p.id} p={p} />)}</div>
          </>
        )}
      </main>
    </Shell>
  );
}

/* ---------------- /blog/:slug ---------------- */
export function BlogPost({ slug }: { slug: string }) {
  const c = useContent();
  const all = usePosts();
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const site = siteOrigin(c.seo.siteUrl, location.origin);

  useEffect(() => {
    setPost(undefined);
    api<{ post: Post }>(`/posts/${slug}`).then((r) => setPost(r.post)).catch(() => setPost(null));
    const k = `pk_view_${slug}`;
    if (analyticsAllowed() && !sessionStorage.getItem(k)) { sessionStorage.setItem(k, "1"); api(`/posts/${slug}/view`, { body: {} }).catch(() => {}); }
  }, [slug]);

  const url = `${site}/blog/${encodeURIComponent(slug)}`;
  const img = post ? abs(site, post.ogImage || post.cover) || abs(site, c.seo.ogImage) || abs(site, "/works/1.png") : undefined;
  usePageMeta(
    post
      ? {
          title: post.seoTitle || post.title, description: post.seoDescription || post.excerpt, canonical: canonicalUrl(post.canonical, site) || url, image: img,
          type: "article", noindex: post.noindex, published: post.publishedAt, modified: post.updatedAt,
          ld: {
            "@context": "https://schema.org",
            "@graph": [
              { "@type": "BlogPosting", "@id": `${url}#article`, mainEntityOfPage: url, headline: post.title, description: post.seoDescription || post.excerpt, image: img ? [img] : undefined, datePublished: post.publishedAt, dateModified: post.updatedAt, author: { "@type": "Person", name: post.author, url: `${site}/` }, publisher: { "@type": "Person", name: `${c.hero.first} ${c.hero.last}`, url: `${site}/` }, articleSection: post.category, keywords: [post.focusKeyword, ...post.tags].filter(Boolean).join(", "), wordCount: post.content.split(/\s+/).length, inLanguage: "en" },
              { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${site}/` }, { "@type": "ListItem", position: 2, name: "Blog", item: `${site}/blog` }, { "@type": "ListItem", position: 3, name: post.title, item: url }] },
            ],
          },
        }
      : post === null ? { title: `Article not found | ${c.hero.first} ${c.hero.last}`, description: "This article could not be found.", canonical: url, image: abs(site, c.seo.ogImage) || abs(site, "/works/1.png"), noindex: true } : null,
  );

  const toc = useMemo(() => (post ? headingsOf(post.content) : []), [post]);
  const idx = all && post ? all.findIndex((p) => p.id === post.id) : -1;
  const related = (all ?? []).filter((p) => post && p.id !== post.id && (p.category === post.category || p.tags.some((t) => post.tags.includes(t)))).slice(0, 3);
  const newer = idx > 0 ? all![idx - 1] : null;
  const older = idx >= 0 && all && idx < all.length - 1 ? all[idx + 1] : null;
  const share = useCallback((kind: string) => {
    const u = encodeURIComponent(url), t = encodeURIComponent(post?.title ?? "");
    const href = kind === "x" ? `https://twitter.com/intent/tweet?url=${u}&text=${t}` : kind === "in" ? `https://www.linkedin.com/sharing/share-offsite/?url=${u}` : `https://www.facebook.com/sharer/sharer.php?u=${u}`;
    window.open(href, "_blank", "noopener,noreferrer,width=640,height=560");
  }, [url, post]);

  if (post === undefined) return <Shell><p className="mx-auto max-w-3xl px-5 py-40 text-white/50">Loading article...</p></Shell>;
  if (post === null) {
    return (
      <Shell>
        <div className="mx-auto max-w-2xl px-5 py-40 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-acid">404</p>
          <h1 className="mt-4 text-5xl font-extrabold tracking-tight">Article not found</h1>
          <p className="mt-4 text-white/60">It may have been moved, unpublished or scheduled for later.</p>
          <Link className="mt-8 inline-block rounded-full bg-acid px-7 py-4 font-mono text-xs font-medium uppercase tracking-widest text-black" to="/blog">Back to the blog</Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <ProgressBar />
      <article>
        <header className="mx-auto max-w-[1100px] px-5 pb-10 pt-14 md:px-10 md:pt-20">
          <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-white/50">
            <a className="hover:text-acid" href="/">Home</a>/<Link className="hover:text-acid" to="/blog">Blog</Link>/<span className="text-acid">{post.category}</span>
          </nav>
          <h1 className="text-4xl font-extrabold leading-[1.02] tracking-tight md:text-7xl">{post.title}</h1>
          <p className="mt-6 max-w-3xl text-xl leading-relaxed text-white/70">{post.excerpt}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-white/10 py-4 font-mono text-[11px] uppercase tracking-widest text-white/55">
            <span>By <span className="text-white">{post.author}</span></span>
            <time dateTime={post.publishedAt}>{fmtDate(post.publishedAt)}</time>
            {post.updatedAt.slice(0, 10) !== post.publishedAt.slice(0, 10) && <span>Updated {fmtDate(post.updatedAt)}</span>}
            <span>{post.readMinutes ?? 1} min read</span>
          </div>
        </header>

        {post.cover && (
          <div className="mx-auto max-w-[1300px] px-5 md:px-10">
            <img alt={post.coverAlt} className="aspect-[16/8] w-full rounded-3xl border border-white/10 object-cover" src={post.cover} />
          </div>
        )}

        <div className="mx-auto grid max-w-[1100px] gap-12 px-5 py-14 md:px-10 lg:grid-cols-[1fr_220px]">
          <div className="min-w-0 max-w-3xl">
            <Markdown source={post.content} />
            {post.tags.length > 0 && (
              <div className="mt-12 flex flex-wrap gap-2 border-t border-white/10 pt-8">
                {post.tags.map((t) => <Link className="rounded-full bg-white/10 px-3 py-1 text-sm text-white/70 transition hover:bg-acid hover:text-black" key={t} to={`/blog?tag=${encodeURIComponent(t)}`}>#{t}</Link>)}
              </div>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs uppercase tracking-widest text-white/50">Share</span>
              {[["x", "X"], ["in", "LinkedIn"], ["fb", "Facebook"]].map(([k, l]) => <button className="rounded-full border border-white/25 px-4 py-2 text-sm transition hover:border-acid hover:text-acid" key={k} onClick={() => share(k)} type="button">{l}</button>)}
              <button className="rounded-full border border-white/25 px-4 py-2 text-sm transition hover:border-acid hover:text-acid" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); }} type="button">{copied ? "Link copied" : "Copy link"}</button>
            </div>

            <aside className="mt-12 flex gap-5 rounded-3xl border border-white/10 bg-panel p-6">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-acid font-bold text-black">{(c.hero.first[0] ?? "P") + (c.hero.last[0] ?? "K")}</span>
              <div>
                <p className="font-semibold">{post.author}</p>
                <p className="mt-1 text-sm text-white/60">{c.profile.role}. {c.profile.intro}</p>
                <a className="mt-3 inline-block font-mono text-[11px] uppercase tracking-widest text-acid hover:text-white" href="/#contact">Work with me →</a>
              </div>
            </aside>
          </div>

          {toc.length > 1 && (
            <aside className="hidden lg:block">
              <div className="sticky top-24">
                <p className="font-mono text-[11px] uppercase tracking-widest text-acid">On this page</p>
                <ul className="mt-4 grid gap-3 border-l border-white/15 pl-4 text-sm">
                  {toc.map((h) => <li className={h.level === 3 ? "pl-3" : ""} key={h.id}><a className="text-white/60 transition hover:text-acid" href={`#${h.id}`}>{h.text}</a></li>)}
                </ul>
              </div>
            </aside>
          )}
        </div>
      </article>

      {(newer || older) && (
        <div className="mx-auto grid max-w-[1100px] gap-4 px-5 md:grid-cols-2 md:px-10">
          {older ? <Link className="rounded-2xl border border-white/10 p-5 transition hover:border-acid" to={`/blog/${older.slug}`}><p className="font-mono text-[11px] uppercase tracking-widest text-white/45">← Previous</p><p className="mt-2 font-semibold">{older.title}</p></Link> : <span />}
          {newer && <Link className="rounded-2xl border border-white/10 p-5 text-right transition hover:border-acid" to={`/blog/${newer.slug}`}><p className="font-mono text-[11px] uppercase tracking-widest text-white/45">Next →</p><p className="mt-2 font-semibold">{newer.title}</p></Link>}
        </div>
      )}

      {related.length > 0 && (
        <section className="mx-auto mt-20 max-w-[1300px] px-5 md:px-10" aria-labelledby="related">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl" id="related">Keep reading</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">{related.map((p) => <PostCard key={p.id} p={p} />)}</div>
        </section>
      )}
    </Shell>
  );
}

function ProgressBar() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const f = () => setP(Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)));
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return <div aria-hidden="true" className="fixed left-0 top-16 z-40 h-0.5 bg-acid" style={{ width: `${p * 100}%` }} />;
}
