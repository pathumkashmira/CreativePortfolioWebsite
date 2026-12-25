import { movedSection } from "./legacyRoutes";
import type { Content } from './content';
import { visibleCollaborations } from './Clients';
import { visibleTestimonials } from './Testimonials';
import { normalizeCreative } from './creativeConfig';
import { publicPages } from './commercialConfig';
import { isAcademicWork } from './workClassification';
import { showreelSource } from './Showreel';

export const discoveryTargets = ['work-index','about-page','commercial-services','commercial-industries','commercial-films','commercial-careers','blog','si','client-portal'] as const;
export function publicNavigationTargets(c: Content): string[] {
  const works = c.works.filter(w => w.visible && !isAcademicWork(w));
  const { sinhala, portalEnabled } = normalizeCreative(c.creative);
  const sections = c.sections.filter(s => s.show &&
    (s.id !== 'featured' || works.some(w => w.featured)) &&
    (s.id !== 'clients' || visibleCollaborations(c.collaborations).length > 0) &&
    (s.id !== 'testimonials' || visibleTestimonials(c.testimonials).length > 0) &&
    s.id !== 'playground');
  const targets = [...sections.map(s => s.id), ...(sinhala ? ['si'] : []), ...(portalEnabled ? ['client-portal'] : []),
    ...new Set(publicPages(c.commercial).map(p => `commercial-${p.kind}`))];
  if (works.length) targets.push('work-index');
  if (sections.some(s => s.id === 'about')) targets.push('about-page');
  if (c.showreel.enabled && c.showreel.showSection && showreelSource(c.showreel.video)) targets.push('showreel');
  return [...new Set(targets)];
}
export const publicHref = (href: string, home: boolean) => movedSection(href) ?? (!home && href.startsWith('#') ? `/${href}` : href);
export function activePage(href: string, pathname: string) {
  if (!href.startsWith('/') || href.includes('#') || href === '/') return false;
  const path = pathname.replace(/\/+$/, '') || '/';
  return path === href || path.startsWith(`${href}/`);
}
export const discoveryDescriptions: Record<string,string> = {
  'work-index':'Browse published creative case studies and production details.',
  'about-page':'Professional biography, background and qualifications.',
  'commercial-services':'Explore published creative services and deliverables.',
  'commercial-industries':'Discover relevant work for different business sectors.',
  'commercial-films':'Watch published commercial films and breakdowns.',
  'commercial-careers':'Explore professional roles and relevant work.',
  blog:'Read published articles and creative insights.',
  si:'Read the Sinhala introduction.',
  'client-portal':'Open the separate client access page. Private content requires credentials.',
};
