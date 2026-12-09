export const NAV_GROUPS = ["Work", "About", "Services", "Explore"] as const;
export type NavGroup = (typeof NAV_GROUPS)[number];
export type NavItem = { target: string; label: string; group: NavGroup; visible: boolean };
export type NavigationSettings = { cta: string; items: NavItem[] };

export const NAV_TARGETS: readonly { target: string; label: string; group: NavGroup; anchor: string; href?: string }[] = [
  { target: "work-index", label: "Project case studies", group: "Work", anchor: "work-index", href: "/work" },
  { target: "about-page", label: "Professional profile", group: "About", anchor: "about-page", href: "/about" },
  { target: "experiences", label: "Explore all features", group: "Explore", anchor: "experiences", href: "/experiences" },
  { target: "featured", label: "Featured work", group: "Work", anchor: "work" },
  { target: "archive", label: "All projects", group: "Work", anchor: "archive" },
  { target: "showreel", label: "Showreel", group: "Work", anchor: "showreel" },
  { target: "films", label: "Films & AI", group: "Work", anchor: "films" },
  { target: "about", label: "About me", group: "About", anchor: "about" },
  { target: "ventures", label: "Ventures", group: "About", anchor: "ventures" },
  { target: "journey", label: "My journey", group: "About", anchor: "journey" },
  { target: "clients", label: "Collaborations", group: "About", anchor: "clients" },
  { target: "capabilities", label: "Capabilities", group: "Services", anchor: "services" },
  { target: "pricing", label: "Pricing", group: "Services", anchor: "pricing" },
  { target: "process", label: "Process", group: "Services", anchor: "process" },
  { target: "testimonials", label: "Testimonials", group: "Services", anchor: "testimonials" },
  { target: "faq", label: "FAQ", group: "Services", anchor: "faq" },
  { target: "playground", label: "Creative Lab", group: "Explore", anchor: "playground", href: "/lab" },
  { target: "toolkit", label: "Creative toolkit", group: "Explore", anchor: "toolkit" },
  { target: "blog", label: "Insights & articles", group: "Explore", anchor: "blog", href: "/blog" },
  { target: "exhibition", label: "Virtual exhibition", group: "Explore", anchor: "exhibition", href: "/exhibition" },
  { target: "collections", label: "Curated collections", group: "Work", anchor: "collections", href: "/collections" },
  { target: "assets-library", label: "Asset library", group: "Explore", anchor: "assets-library", href: "/assets-library" },
  { target: "presentation", label: "Presentation mode", group: "Work", anchor: "presentation", href: "/presentation" },
  { target: "si", label: "සිංහල", group: "Explore", anchor: "si", href: "/si" },
  { target: "commercial-services", label: "Commercial services", group: "Services", anchor: "commercial-services", href: "/services" },
  { target: "commercial-industries", label: "Industries", group: "Services", anchor: "commercial-industries", href: "/industries" },
  { target: "commercial-films", label: "Commercial films", group: "Work", anchor: "commercial-films", href: "/films" },
  { target: "commercial-careers", label: "Professional roles", group: "About", anchor: "commercial-careers", href: "/careers" },
  { target: "product-studio", label: "Product studio", group: "Explore", anchor: "product-studio", href: "/product-studio" },
  { target: "client-portal", label: "Client portal", group: "Services", anchor: "client-portal", href: "/client-portal" },
];
export const defaultNavigation = (): NavigationSettings => ({
  cta: "Let's talk",
  items: NAV_TARGETS.map(({ target, label, group }) => ({ target, label, group, visible: true })),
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
      items.push({ target: base.target, label: item.target === "playground" && item.label === "3D Lab" ? base.label : typeof item.label === "string" ? item.label.trim().slice(0, 48) || base.label : base.label,
        group: NAV_GROUPS.includes(item.group) ? item.group : base.group,
        visible: typeof item.visible === "boolean" ? item.visible : true });
    }
  }
  for (const item of fallback.items) if (!used.has(item.target)) items.push(item);
  return { cta: typeof settings.cta === "string" ? settings.cta.trim().slice(0, 24) || fallback.cta : fallback.cta, items };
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
