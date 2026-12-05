/** One canonical path for each published case study; legacy query links still resolve. */
export function projectPath(slug: string): string {
  return `/work/${encodeURIComponent(slug)}`;
}

export function projectSlugFromPath(path: string): string | null {
  const question = path.indexOf("?");
  const pathname = (question === -1 ? path : path.slice(0, question)).replace(/\/+$/, "");
  if (!pathname) return new URLSearchParams(question === -1 ? "" : path.slice(question + 1)).get("project");
  const match = /^\/work\/([^/]+)$/.exec(pathname);
  if (!match) return null;
  try { return decodeURIComponent(match[1]); } catch { return ""; }
}
