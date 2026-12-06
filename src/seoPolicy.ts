const initialRobots = Array.from(document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"]')).map(m => m.content).join(",");
const blockedAtBuild = !document.head.querySelector('meta[name="pk-route-noindex"]') && /(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test(initialRobots);
export function robotsPolicy(noindex = false) {
  return blockedAtBuild || noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
}

// The static SPA shell serves every route. Set one canonical from the actual route.
export function setCanonical(href: string) {
  const links = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]'));
  links.slice(1).forEach(link => link.remove());
  if (!href) { links[0]?.remove(); return; }
  const link = links[0] ?? document.createElement("link");
  link.rel = "canonical";
  link.href = href;
  if (!link.parentNode) document.head.appendChild(link);
}
export const indexingBlockedAtBuild = blockedAtBuild;
