/** Canonical and media URLs must resolve to public HTTP(S) addresses. */
export function siteOrigin(value: string, fallback = ""): string {
  for (const candidate of [value, fallback]) {
    try {
      const url = new URL(candidate.trim());
      if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return url.origin;
    } catch { /* invalid setting; try fallback */ }
  }
  return "";
}
export function absoluteUrl(value: string, origin: string): string {
  if (!value?.trim() || !origin) return "";
  try {
    const url = new URL(value.trim(), origin + "/");
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return "";
    return url.href;
  } catch { return ""; }
}
export function canonicalUrl(value: string, origin: string): string {
  const absolute = absoluteUrl(value, origin);
  if (!absolute) return "";
  const url = new URL(absolute);
  url.hash = "";
  return url.href;
}
export function validCanonicalOrigin(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash;
  } catch { return false; }
}
