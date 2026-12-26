import type { Content } from './content';
import { isAcademicWork } from './workClassification';
import { showreelSource } from './Showreel';
import { visibleNavigation } from './navConfig';

/** Public navigation shows only the essentials: work, about, blog, contact. */
export function publicNavigationTargets(c: Content): string[] {
  const works = c.works.filter(w => w.visible && !isAcademicWork(w));
  const targets = ['contact'];
  if (works.length) targets.unshift('work');
  if (works.some(w => w.caseStudyEnabled !== false)) targets.push('work-index');
  if (c.blog) targets.push('blog');
  if (c.sections.some(s => s.id === 'about' && s.show)) targets.push('about');
  if (c.showreel.enabled && showreelSource(c.showreel.video)) targets.push('showreel');
  return [...new Set(targets)];
}
export const publicHref = (href: string, home: boolean) => !home && href.startsWith('#') ? `/${href}` : href;
export function activePage(href: string, pathname: string) {
  if (!href.startsWith('/') || href.includes('#') || href === '/') return false;
  const path = pathname.replace(/\/+$/, '') || '/';
  return path === href || path.startsWith(`${href}/`);
}
