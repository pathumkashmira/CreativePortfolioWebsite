import type { Content } from "./content";
import { visibleNavigation, NAV_TARGETS } from "./navConfig";
import { publicNavigationTargets } from "./publicNavigation";
export function FeatureReadiness({ draft }: { draft: Content }) {
  const targets = publicNavigationTargets(draft);
  const visible = new Set(visibleNavigation(draft.navigation, targets).map((l) => l.target));
  return (
    <section className="rounded-xl border border-white/15 bg-panel p-4">
      <h3>Navigation in this draft</h3>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {NAV_TARGETS.map(({ target, label }) => (
          <li key={target}>
            {label} —{" "}
            {visible.has(target) ? "Visible" : targets.includes(target) ? "Hidden" : "Unavailable"}
          </li>
        ))}
      </ul>
    </section>
  );
}
