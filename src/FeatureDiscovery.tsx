import type { Content } from './content';

/** Admin checklist removed with the simplified navigation; kept as a no-op stub. */
export function FeatureReadiness({ draft }: { draft: Content }) {
  return <p className="text-sm text-white/55">Navigation is simplified: Work, About, Journal and Contact. Section visibility is managed in Sections &amp; text.</p>;
}
