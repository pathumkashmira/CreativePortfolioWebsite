import type { Content } from './content';
import { validCanonicalOrigin } from './seoUrls';
import { isAcademicWork } from './workClassification';
import { mediaReferences } from './mediaPolicy';
import { normalizeAboutPortrait } from './aboutPortrait';
export function changedSections(draft: Record<string, unknown>, published: Record<string, unknown>) {
  return [...new Set([...Object.keys(draft), ...Object.keys(published)])].filter(key => JSON.stringify(draft[key]) !== JSON.stringify(published[key]));
}
export function studioDiagnostics(c: Content, blocked: boolean) {
  const works = c.works.filter(w => w.visible && !isAcademicWork(w));
  const portrait = normalizeAboutPortrait(c.profile.aboutPortrait);
  const media = mediaReferences(c);
  const findings: { title: string; ok: boolean; detail: string; panel: string }[] = [
    { title: 'Canonical origin', ok: validCanonicalOrigin(c.seo.siteUrl), detail: 'Use a single HTTPS domain without a path.', panel: 'seo' },
    { title: 'Build indexing', ok: !blocked, detail: 'Checks the initial robots meta policy only, not Google indexing.', panel: 'seo' },
    { title: 'Homepage metadata', ok: !!c.seo.title.trim() && !!c.seo.description.trim(), detail: 'Homepage title and description must be populated.', panel: 'seo' },
    { title: 'Social preview', ok: !!c.seo.ogImage.trim(), detail: 'Set a homepage share image. File availability is not checked.', panel: 'seo' },
    { title: 'Professional introduction', ok: !!c.profile.role.trim() && !!c.profile.about.trim() && !!c.profile.bio.trim(), detail: 'Complete your role, About statement and biography.', panel: 'profile' },
    { title: 'Visible project covers', ok: works.every(w => !!w.image.trim()), detail: `${works.filter(w => !w.image.trim()).length} of ${works.length} visible creative works lack a cover.`, panel: 'works' },
    { title: 'Visible project descriptions', ok: works.every(w => !!w.description.trim()), detail: `${works.filter(w => !w.description.trim()).length} visible creative works lack a description.`, panel: 'works' },
    { title: 'Project collection', ok: works.length > 0, detail: `${works.length} visible creative works; education is excluded.`, panel: 'works' },
    { title: 'Media URL scheme', ok: media.every(m => !/^http:\/\//i.test(m.url)), detail: `${media.filter(m => /^http:\/\//i.test(m.url)).length} HTTP media references. Prefer HTTPS.`, panel: 'media' },
    { title: 'CMS payload size', ok: JSON.stringify(c).length <= 600_000, detail: `${JSON.stringify(c).length.toLocaleString()} of 600,000 serialized characters.`, panel: 'workspace' },
  ];
  if (portrait.enabled && portrait.src) findings.push({ title: 'About image alternative text', ok: !!portrait.alt.trim(), detail: 'Describe the visible portrait for assistive technology.', panel: 'profile' });
  return findings;
}
