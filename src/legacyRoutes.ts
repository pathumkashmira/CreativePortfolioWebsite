// Keep these paths aligned with vercel.json. Hashes never reach the server.
export function movedSection(hash: string): string | undefined {
  if (/^#(?:archive|films)$/.test(hash)) return "/work" + hash;
  if (/^#(?:pricing|faq|process|tools|journey|ventures|services|clients|testimonials|capabilities)$/.test(hash)) return "/about" + hash;
  if (hash === "#contact" || hash === "#project-inquiry") return "/contact" + hash;
  if (hash === "#blog") return "/blog";
  if (hash === "#toolkit") return "/about#tools";
  if (hash === "#playground" || hash.startsWith("#lab-media-")) return "/work";
}

export function resolveRoute({ pathname, search, hash }: Pick<Location, "pathname" | "search" | "hash">) {
  // Never rewrite the private editor or legacy case-study query links.
  if (hash.startsWith("#/admin")) return;
  if (/^\/(?:lab|product-studio|studio|3d-studio|playground|experiences|exhibition|presentation|collections)(?:\/|$)/.test(pathname)) return "/work" + search;
  if (/^\/assets-library(?:\/|$)/.test(pathname)) return "/about" + search;
  if (pathname !== "/" || new URLSearchParams(search).has("project")) return;
  const moved = movedSection(hash);
  if (moved) return moved.replace(/^\/\w+/, page => page + search);
}
