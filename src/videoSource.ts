/** Only allow ordinary HTTP(S) media URLs and same-site absolute paths. */
export function showreelSource(raw: string): { src: string; embed: boolean } | null {
  const value = raw.trim();
  if (/^\/(?![\/\\])/.test(value)) return { src: value, embed: false };
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"].includes(host)) {
      const id = host === "youtu.be" ? url.pathname.split("/")[1] : url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1];
      return id && /^[\w-]{11}$/.test(id) ? { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`, embed: true } : null;
    }
    if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
      const match = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);
      if (!match) return null;
      const hash = match[2] || url.searchParams.get("h");
      return { src: `https://player.vimeo.com/video/${match[1]}?autoplay=1${hash && /^[a-zA-Z0-9]+$/.test(hash) ? `&h=${hash}` : ""}`, embed: true };
    }
    return { src: url.href, embed: false };
  } catch { return null; }
}

