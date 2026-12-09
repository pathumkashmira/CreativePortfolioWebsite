import {visibleLabMedia} from "./labExperiments";
import type { Content } from './content';
import { getLabModels } from './LabModels';
import { visibleCollaborations } from './Clients';
import { visibleTestimonials } from './Testimonials';
import { creativeTargets } from './CreativeExperiences';
import { publicPages } from './commercialConfig';
import { isAcademicWork } from './workClassification';
import { showreelSource } from './Showreel';
import { visibleNavigation } from './navConfig';

export const discoveryTargets = ['work-index','about-page','commercial-services','commercial-industries','commercial-films','commercial-careers','playground','product-studio','exhibition','collections','presentation','assets-library','blog','si','client-portal'] as const;
export function publicNavigationTargets(c: Content): string[] {
  const works = c.works.filter(w => w.visible && !isAcademicWork(w));
  const models = getLabModels(c);
  const sections = c.sections.filter(s => s.show &&
    (s.id !== 'featured' || works.some(w => w.featured)) &&
    (s.id !== 'clients' || visibleCollaborations(c.collaborations).length > 0) &&
    (s.id !== 'testimonials' || visibleTestimonials(c.testimonials).length > 0) &&
    (s.id !== 'playground' || models.length > 0 || visibleLabMedia(c.labMedia).length > 0));
  const targets = [...sections.map(s => s.id), ...creativeTargets(c),
    ...new Set(publicPages(c.commercial).map(p => `commercial-${p.kind}`))];
  if (works.some(w => w.caseStudyEnabled !== false)) targets.push('work-index');
  if (sections.some(s => s.id === 'about')) targets.push('about-page');
  if (c.commercial?.productStudio && models.length) targets.push('product-studio');
  if (c.showreel.enabled && c.showreel.showSection && showreelSource(c.showreel.video)) targets.push('showreel');
  if (visibleNavigation(c.navigation, targets).some(l => discoveryTargets.some(t => t === l.target))) targets.push('experiences');
  return [...new Set(targets)];
}
export const publicHref = (href: string, home: boolean) => !home && href.startsWith('#') ? `/${href}` : href;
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
  playground:'Explore 3D scenes, image studies, motion and interactive node experiments.',
  'product-studio':'Explore the standalone interactive product studio.',
  exhibition:'Explore projects in the guided exhibition.',
  collections:'Discover curated project collections.',
  presentation:'Browse featured projects in presentation mode.',
  'assets-library':'Explore published downloadable resources.',
  blog:'Read published articles and creative insights.',
  si:'Read the Sinhala introduction.',
  'client-portal':'Open the separate client access page. Private content requires credentials.',
};
