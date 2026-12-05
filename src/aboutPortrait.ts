export const ABOUT_IMAGE_STYLES = ["clean", "framed", "glow", "glass"] as const;
export const ABOUT_IMAGE_CROPS = ["cover", "contain"] as const;
export type AboutPortraitSettings = {
  enabled: boolean;
  src: string;
  alt: string;
  caption: string;
  style: (typeof ABOUT_IMAGE_STYLES)[number];
  fit: (typeof ABOUT_IMAGE_CROPS)[number];
  positionX: number;
  positionY: number;
};
export const defaultAboutPortrait: AboutPortraitSettings = {
  enabled: true, src: "", alt: "", caption: "", style: "framed", fit: "cover", positionX: 50, positionY: 35,
};

export function aboutImageUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const url = value.trim();
  if (!url || /[\\\u0000-\u001f\u007f]/.test(url)) return "";
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password ? url : "";
  } catch { return ""; }
}
const coordinate = (v: unknown, fallback: number) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : fallback;
export function normalizeAboutPortrait(value: unknown): AboutPortraitSettings {
  const v = value && typeof value === "object" ? value as Partial<AboutPortraitSettings> : {};
  return {
    enabled: typeof v.enabled === "boolean" ? v.enabled : true,
    src: typeof v.src === "string" ? v.src.trim().slice(0, 4096) : "",
    alt: typeof v.alt === "string" ? v.alt.slice(0, 300) : "",
    caption: typeof v.caption === "string" ? v.caption.slice(0, 400) : "",
    style: ABOUT_IMAGE_STYLES.includes(v.style as AboutPortraitSettings["style"]) ? v.style! : "framed",
    fit: ABOUT_IMAGE_CROPS.includes(v.fit as AboutPortraitSettings["fit"]) ? v.fit! : "cover",
    positionX: coordinate(v.positionX, 50),
    positionY: coordinate(v.positionY, 35),
  };
}
