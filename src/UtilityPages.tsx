import {ProjectGallery} from "./ProjectGallery";
import { publicUrl } from "./creativeConfig";
import { isAcademicWork } from "./workClassification";
import { coverImageProps } from "./coverImages";
import { useEffect } from "react";
import { useContent, useContentCtx, projectHref } from "./content";
import { robotsPolicy, setCanonical } from "./seoPolicy";
import { absoluteUrl, siteOrigin } from "./seoUrls";
import { AnalyticsPrivacy } from "./AnalyticsTracker";
export function usePageMeta(title: string, noindex: boolean, description: string) {
  const { seo } = useContent();
  useEffect(() => {
    document.title = title;
    const site = siteOrigin(seo.siteUrl, location.origin);
    const canonical = absoluteUrl(location.pathname.replace(/\/+$/, "") || "/", site);
    setCanonical(noindex ? "" : canonical);
    const set = (attribute: "name" | "property", key: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      if (!el) { el = document.createElement("meta"); el.setAttribute(attribute, key); document.head.appendChild(el); }
      el.content = value;
    };
    set("name", "robots", robotsPolicy(noindex));
    set("name", "description", description);
    set("property", "og:title", title);
    set("property", "og:description", description);
    set("property", "og:type", "website");
    set("property", "og:url", canonical);
    set("name", "twitter:title", title);
    set("name", "twitter:description", description);
    const image = absoluteUrl(seo.ogImage, site) || absoluteUrl("/works/1.png", site);
    set("property", "og:image", image);
    set("name", "twitter:image", image);
    set("property", "og:image:alt", title);
    const schema = document.head.querySelector('script[type="application/ld+json"]');
    if (schema) schema.textContent = "{}";
  }, [title, noindex, description, seo.siteUrl, seo.ogImage]);
}
export function NotFound(){usePageMeta("Page not found · pethum.dev",true,"This portfolio page could not be found.");return <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-20"><p className="font-mono text-sm tracking-widest text-acid">ERROR / 404</p><h1 className="mt-4 text-[clamp(4rem,18vw,12rem)] font-extrabold leading-none tracking-tight text-acid">404.</h1><h2 className="mt-6 text-3xl font-semibold md:text-5xl">Lost in the render.</h2><p className="mt-4 max-w-lg text-white/60">The page you requested is not available. Explore the portfolio or return to the homepage.</p><div className="mt-8 flex flex-wrap gap-3"><a href="/" className="rounded-full bg-acid px-6 py-3 font-semibold text-black">Back home ↗</a><a href="/#archive" className="rounded-full border border-white/25 px-6 py-3">Explore projects</a></div></main>;}
export function PrivacyPage(){const c=useContent();usePageMeta("Privacy · pethum.dev",false,"Information about portfolio inquiries, analytics and third-party content.");return <main className="mx-auto max-w-3xl px-6 py-20"><a href="/" className="text-sm text-acid">← Portfolio</a><h1 className="mt-8 text-5xl font-extrabold tracking-tight md:text-7xl">Privacy.</h1><p className="mt-5 text-white/65">This notice describes how this portfolio handles information submitted through its features.</p><div className="mt-10 grid gap-8 text-sm leading-relaxed text-white/70"><section><h2 className="mb-2 text-xl font-semibold text-white">Project inquiries</h2><p>When you send an inquiry, your contact details and project brief are stored in the portfolio's Supabase backend so the site operator can respond and manage the request. Please do not submit passwords, payment details or sensitive documents. If email alerts are enabled, an email provider may process a notification containing an inquiry reference.</p></section><section><h2 className="mb-2 text-xl font-semibold text-white">Analytics &amp; device preferences</h2><p>The site records aggregate engagement counts, such as page views, project opens, viewport categories and resource link clicks. It does not store visitor IDs or raw referrer URLs in these analytics aggregates. Operational server logs may include request metadata. Optional browser analytics respect Do Not Track, Global Privacy Control and the preference below. Saved inquiries are counted for operational purposes. Local storage also remembers motion, visual theme and analytics preferences.</p><div className="mt-4 inline-flex rounded-lg border border-white/20 p-3"><AnalyticsPrivacy /></div></section><section><h2 className="mb-2 text-xl font-semibold text-white">External content &amp; links</h2><p>External sites, hosted images, embedded video providers and linked resources may handle information according to their own policies. Media hosted in public storage may be accessible by direct URL.</p></section><section><h2 className="mb-2 text-xl font-semibold text-white">Client portal</h2><p>Project information and uploaded deliverables are stored separately from public portfolio content. Access requires a confidential project code, and download links expire. Do not share access credentials. Contact the site operator to request revocation or deletion.</p></section><section><h2 className="mb-2 text-xl font-semibold text-white">Questions &amp; data requests</h2><p>Contact the portfolio operator to ask about information you submitted or request correction or deletion. {c.profile.email&&<a className="break-all text-acid underline" href={`mailto:${c.profile.email}`}>{c.profile.email}</a>}</p></section></div></main>;}
