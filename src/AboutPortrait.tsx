import { useState, type ReactNode } from "react";
import { aboutImageUrl, normalizeAboutPortrait, type AboutPortraitSettings } from "./aboutPortrait";

const frames: Record<AboutPortraitSettings["style"], string> = {
  clean: "rounded-xl",
  framed: "rounded-2xl border border-white/15 bg-panel p-2 sm:p-3",
  glow: "rounded-2xl border border-acid/40 bg-panel p-2 shadow-[0_0_32px_color-mix(in_srgb,var(--color-acid)_12%,transparent)]",
  glass: "rounded-2xl border border-white/15 bg-white/[0.04] p-3 backdrop-blur-sm",
};

export function AboutPortraitFigure({ settings, name, onError }: { settings: AboutPortraitSettings; name: string; onError?: () => void }) {
  const src = aboutImageUrl(settings.src);
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return <figure className={`min-w-0 ${frames[settings.style]}`}>
    <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-panel">
      <img
        src={src} alt={settings.alt.trim() || `${name} — about image`}
        width={800} height={1000} loading="lazy" decoding="async"
        className="h-full w-full"
        style={{ objectFit: settings.fit, objectPosition: `${settings.positionX}% ${settings.positionY}%` }}
        onError={() => { setFailed(true); onError?.(); }}
      />
    </div>
    {settings.caption.trim() && <figcaption className="px-1 pt-3 pb-1 text-sm leading-relaxed text-white/65">{settings.caption}</figcaption>}
  </figure>;
}

export default function AboutPortrait({ settings: raw, name, children }: { settings?: AboutPortraitSettings; name: string; children: (withPortrait: boolean) => ReactNode }) {
  const settings = normalizeAboutPortrait(raw);
  const src = aboutImageUrl(settings.src);
  const [failedSrc, setFailedSrc] = useState("");
  const visible = settings.enabled && !!src && failedSrc !== src;
  if (!visible) return <>{children(false)}</>;
  return <div className="mt-6 grid min-w-0 items-center gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-14">
    <div className="mx-auto w-full max-w-[440px] lg:order-2">
      <AboutPortraitFigure key={src} settings={settings} name={name} onError={() => setFailedSrc(src)} />
    </div>
    <div className="min-w-0 lg:order-1">{children(true)}</div>
  </div>;
}
