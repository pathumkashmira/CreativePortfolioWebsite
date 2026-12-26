export type NavItem = { target: string; label: string; visible: boolean };
export type NavigationSettings = { cta: string; items: NavItem[] };

export const NAV_TARGETS: readonly { target: string; label: string; anchor: string; href?: string }[] = [
  { target: "work", label: "Work", anchor: "work", href: "/work" },
  { target: "about", label: "About", anchor: "about", href: "/about" },
  { target: "blog", label: "Journal", anchor: "blog", href: "/blog" },
  { target: "contact", label: "Contact", anchor: "contact" },
];
export const defaultNavigation = (): NavigationSettings => ({
  cta: "Let's talk",
  items: NAV_TARGETS.map(({ target, label }) => ({ target, label, visible: true })),
});

/** Preserve existing choices and order, while making newly supported sections available. */
export function normalizeNavigation(raw: unknown): NavigationSettings {
  const fallback = defaultNavigation();
  if (!raw || typeof raw !== "object") return fallback;
  const settings = raw as Partial<NavigationSettings>;
  const items: NavItem[] = [];
  const used = new Set<string>();
  if (Array.isArray(settings.items)) {
    for (const item of settings.items) {
      if (!item || typeof item !== "object" || used.has(item.target)) continue;
      const base = fallback.items.find((x) => x.target === item.target);
      if (!base) continue;
      used.add(base.target);
      items.push({
        target: base.target,
        label: typeof item.label === "string" && item.label.trim() ? item.label.trim().slice(0, 48) : base.label,
        visible: typeof item.visible === "boolean" ? item.visible : true,
      });
    }
  }
  for (const item of fallback.items) if (!used.has(item.target)) items.push(item);
  return {
    cta: typeof settings.cta === "string" ? settings.cta.trim().slice(0, 24) || fallback.cta : fallback.cta,
    items,
  };
}

export type NavLink = NavItem & { anchor: string; href: string };
export function visibleNavigation(settings: NavigationSettings, available: readonly string[]): NavLink[] {
  const enabled = new Set(available);
  return normalizeNavigation(settings).items.flatMap((item) => {
    const target = NAV_TARGETS.find((t) => t.target === item.target);
    return target && item.visible && enabled.has(item.target)
      ? [{ ...item, anchor: target.anchor, href: target.href ?? `#${target.anchor}` }]
      : [];
  });
}
