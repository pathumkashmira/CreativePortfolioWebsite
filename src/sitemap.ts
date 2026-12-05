import { absoluteUrl, canonicalUrl, siteOrigin, validCanonicalOrigin } from "./seoUrls";

export type SitemapContent = {
  seo: { siteUrl: string };
  works: { visible: boolean; caseStudyEnabled?: boolean; slug?: string; image?: string }[];
};
export type SitemapPost = { slug: string; status: string; publishedAt: string; updatedAt?: string; noindex?: boolean; canonical?: string; cover?: string };
const slugOk = (value: string | undefined): value is string => !!value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const xml = (value: string) => value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!));

/** Input must be the published content and the public posts endpoint, never the editor draft. */
export function buildSitemap(content: SitemapContent, posts: SitemapPost[], now = Date.now()) {
  if (!validCanonicalOrigin(content.seo.siteUrl)) throw new Error("Set and publish a valid HTTPS site origin before exporting the sitemap.");
  const origin = siteOrigin(content.seo.siteUrl);
  const entries = new Map<string, { image?: string; lastmod?: string }>();
  const add = (path: string, image?: string, lastmod?: string) => {
    const loc = canonicalUrl(path, origin);
    if (!loc || new URL(loc).origin !== origin || entries.has(loc)) return;
    const parsed = lastmod ? Date.parse(lastmod) : NaN;
    entries.set(loc, { image: image ? absoluteUrl(image, origin) : undefined, lastmod: Number.isFinite(parsed) && parsed <= now ? new Date(parsed).toISOString() : undefined });
  };
  add("/"); add("/blog"); add("/privacy");
  for (const work of content.works) {
    if (work.visible && work.caseStudyEnabled !== false && slugOk(work.slug)) add(`/?project=${encodeURIComponent(work.slug)}`, work.image);
  }
  for (const post of posts) {
    const published = Date.parse(post.publishedAt);
    if (post.status !== "published" || !Number.isFinite(published) || published > now || post.noindex || !slugOk(post.slug)) continue;
    const path = `/blog/${encodeURIComponent(post.slug)}`;
    const self = canonicalUrl(path, origin);
    // Do not list articles that declare another URL as canonical.
    if (post.canonical?.trim() && canonicalUrl(post.canonical, origin) !== self) continue;
    add(path, post.cover, post.updatedAt || post.publishedAt);
  }
  if (entries.size > 50000) throw new Error("Sitemap exceeds the 50,000 URL limit.");
  const body = [...entries].map(([loc, item]) => `  <url>\n    <loc>${xml(loc)}</loc>${item.lastmod ? `\n    <lastmod>${xml(item.lastmod)}</lastmod>` : ""}${item.image ? `\n    <image:image><image:loc>${xml(item.image)}</image:loc></image:image>` : ""}\n  </url>`).join("\n");
  const output = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`;
  if (new TextEncoder().encode(output).length > 50 * 1024 * 1024) throw new Error("Sitemap exceeds the 50 MB size limit.");
  return { xml: output, count: entries.size, robots: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n` };
}
