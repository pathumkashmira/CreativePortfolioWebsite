import { useEffect, useState } from "react";
import { api } from "./content";

export type Post = {
  id: string; slug: string; title: string; excerpt: string; content: string; cover: string; coverAlt: string;
  category: string; tags: string[]; author: string; status: "draft" | "published";
  publishedAt: string; createdAt: string; updatedAt: string;
  seoTitle: string; seoDescription: string; focusKeyword: string; canonical: string; ogImage: string; noindex: boolean;
  views: number; readMinutes?: number;
};

export const newPost = (author = "Pethum Kashmira"): Post => {
  const now = new Date().toISOString();
  return {
    id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, slug: "", title: "", excerpt: "", content: "",
    cover: "", coverAlt: "", category: "General", tags: [], author, status: "draft", publishedAt: now, createdAt: now, updatedAt: now,
    seoTitle: "", seoDescription: "", focusKeyword: "", canonical: "", ogImage: "", noindex: false, views: 0,
  };
};

export const slugify = (t: string) =>
  t.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

export const wordCount = (t: string) => (t.match(/\S+/g) || []).length;
export const readTime = (t: string) => Math.max(1, Math.round(wordCount(t) / 200));

export type Check = { label: string; ok: boolean; critical: boolean; hint?: string };

/** Mirrors the server's publish gate, plus advisory checks for ranking quality */
export function seoChecks(p: Post): Check[] {
  const title = p.seoTitle || p.title;
  const kw = p.focusKeyword.trim().toLowerCase();
  const firstPara = p.content.split(/\n\s*\n/).find((x) => x.trim() && !x.startsWith("#"))?.toLowerCase() ?? "";
  const h2s = (p.content.match(/^##\s+.+$/gm) || []).length;
  const links = (p.content.match(/\[[^\]]+\]\(https?:\/\/[^)]+\)/g) || []).length;
  const imgsNoAlt = /!\[\s*\]\(/.test(p.content);
  return [
    { label: "URL slug is clean (lowercase, hyphens)", ok: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) && p.slug.length <= 90, critical: true },
    { label: "SEO title is 20–65 characters", ok: title.length >= 20 && title.length <= 65, critical: true, hint: `${title.length} now` },
    { label: "Meta description is 70–165 characters", ok: p.seoDescription.length >= 70 && p.seoDescription.length <= 165, critical: true, hint: `${p.seoDescription.length} now` },
    { label: "Excerpt is at least 40 characters", ok: p.excerpt.length >= 40, critical: true },
    { label: "Cover image added", ok: !!p.cover, critical: true },
    { label: "Cover image has alt text", ok: p.coverAlt.trim().length >= 5, critical: true },
    { label: "Body is at least 150 words", ok: wordCount(p.content) >= 150, critical: true, hint: `${wordCount(p.content)} words` },
    { label: "Every body image has alt text", ok: !imgsNoAlt, critical: true },
    { label: "Focus keyword set", ok: !!kw, critical: false },
    { label: "Focus keyword in title", ok: !!kw && title.toLowerCase().includes(kw), critical: false },
    { label: "Focus keyword in meta description", ok: !!kw && p.seoDescription.toLowerCase().includes(kw), critical: false },
    { label: "Focus keyword in first paragraph", ok: !!kw && firstPara.includes(kw), critical: false },
    { label: "Focus keyword in URL", ok: !!kw && p.slug.includes(slugify(kw)), critical: false },
    { label: "At least 2 subheadings (##)", ok: h2s >= 2, critical: false },
    { label: "At least one external link", ok: links >= 1, critical: false },
    { label: "Body is 600+ words (best for ranking)", ok: wordCount(p.content) >= 600, critical: false },
    { label: "Has tags", ok: p.tags.length > 0, critical: false },
  ];
}
export const seoScore = (p: Post) => { const c = seoChecks(p); return Math.round((c.filter((x) => x.ok).length / c.length) * 100); };
export const criticalFails = (p: Post) => seoChecks(p).filter((c) => c.critical && !c.ok);

/** Live published posts for the public site */
export function usePosts() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  useEffect(() => { api<{ posts: Post[] }>("/posts").then((r) => setPosts(r.posts)).catch(() => setPosts([])); }, []);
  return posts;
}

export const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
