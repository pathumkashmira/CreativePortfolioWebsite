import { useEffect, useRef, useState } from "react";
import {
  compositePixels,
  previewSize,
  type CompositeSettings,
  type CompositeValues,
} from "./compositing";
import { labMediaUrl, type LabMedia } from "./labExperiments";
const btn =
  "rounded border border-white/15 px-3 py-2 text-xs hover:border-acid disabled:opacity-40";
export default function CompositorViewport({
  media,
  settings,
  values,
}: {
  media?: LabMedia;
  settings: CompositeSettings;
  values: CompositeValues;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    image = useRef<HTMLImageElement>(null),
    video = useRef<HTMLVideoElement>(null),
    overlay = useRef<HTMLImageElement>(null);
  const current = useRef(values),
    dirty = useRef(true),
    [status, setStatus] = useState("Waiting for source media…"),
    [ready, setReady] = useState(false),
    [original, setOriginal] = useState(false);
  const src = labMediaUrl(media?.[settings.source]),
    overlaySrc = labMediaUrl(media?.compositeOverlay);
  useEffect(() => {
    current.current = values;
    dirty.current = true;
  }, [values]);
  useEffect(() => {
    dirty.current = true;
  }, [original]);
  useEffect(() => {
    const target = canvas.current;
    if (!target || !src) return;
    const ctx = target.getContext("2d");
    if (!ctx) {
      setStatus("Canvas preview is unavailable.");
      return;
    }
    const scratch = document.createElement("canvas"),
      layer = document.createElement("canvas"),
      sc = scratch.getContext("2d", { willReadFrequently: true }),
      lc = layer.getContext("2d", { willReadFrequently: true });
    if (!sc || !lc) {
      setStatus("Canvas preview is unavailable.");
      return;
    }
    let frame = 0,
      last = 0,
      prevTime = -1,
      disposed = false,
      visible = true;
    dirty.current = true;
    setReady(false);
    setStatus("Waiting for source media…");
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) dirty.current = true;
          })
        : null;
    observer?.observe(target);
    const draw = () => {
      const input = settings.source === "video" ? video.current : image.current;
      if (!input) return;
      const w = input instanceof HTMLVideoElement ? input.videoWidth : input.naturalWidth,
        h = input instanceof HTMLVideoElement ? input.videoHeight : input.naturalHeight;
      if (!w || !h || (input instanceof HTMLVideoElement && input.readyState < 2)) return;
      const [pw, ph] = previewSize(w, h);
      if (!pw || !ph) return;
      if (target.width !== pw || target.height !== ph) {
        target.width = pw;
        target.height = ph;
      }
      if (scratch.width !== pw || scratch.height !== ph) {
        scratch.width = layer.width = pw;
        scratch.height = layer.height = ph;
      }
      try {
        sc.clearRect(0, 0, pw, ph);
        sc.drawImage(input, 0, 0, pw, ph);
        const pixels = sc.getImageData(0, 0, pw, ph);
        let second: Uint8ClampedArray | undefined;
        if (
          overlaySrc &&
          overlay.current?.complete &&
          overlay.current.naturalWidth &&
          current.current.mix > 0
        ) {
          const o = overlay.current;
          lc.clearRect(0, 0, pw, ph);
          const f = Math.min(pw / o.naturalWidth, ph / o.naturalHeight),
            ow = o.naturalWidth * f,
            oh = o.naturalHeight * f;
          lc.drawImage(o, (pw - ow) / 2, (ph - oh) / 2, ow, oh);
          second = lc.getImageData(0, 0, pw, ph).data;
        }
        if (!original)
          pixels.data.set(compositePixels(pixels.data, pw, ph, current.current, second));
        ctx.putImageData(pixels, 0, 0);
        setReady(true);
        setStatus(
          overlaySrc && current.current.mix > 0 && !second
            ? "Overlay not loaded; showing primary input."
            : `${pw} × ${ph} preview`,
        );
      } catch {
        setReady(false);
        setStatus(
          "Cannot process this media. Check the URL, browser format support and cross-origin (CORS) permission.",
        );
      }
    };
    const tick = (now: number) => {
      if (disposed) return;
      const t = video.current?.currentTime ?? -1;
      if (
        visible &&
        !document.hidden &&
        now - last >= 1000 / 15 &&
        (dirty.current || t !== prevTime)
      ) {
        dirty.current = false;
        prevTime = t;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [src, overlaySrc, settings.source, original]);
  const changed = () => {
    dirty.current = true;
  };
  const failed = () => {
    setReady(false);
    setStatus(
      "Source could not load. Use a public HTTPS or same-origin file with CORS permission.",
    );
  };
  const download = () => {
    if (!canvas.current || !ready) return;
    canvas.current.toBlob((blob) => {
      if (!blob) return;
      const u = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = u;
      a.download = "compositor-preview.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    }, "image/png");
  };
  if (!src)
    return (
      <p className="rounded border border-white/15 p-4 text-sm text-white/70">
        Add a {settings.source} input in Creative Lab media settings before previewing.
      </p>
    );
  return (
    <section className="space-y-3" aria-label="Compositing output">
      <div className="flex flex-wrap gap-2">
        <button className={btn} aria-pressed={original} onClick={() => setOriginal((v) => !v)}>
          {original ? "Show processed" : "Show original"}
        </button>
        <button className={btn} disabled={!ready} onClick={download}>
          Save preview PNG
        </button>
      </div>
      <canvas
        ref={canvas}
        width={640}
        height={360}
        className="max-h-[65vh] w-full rounded-lg bg-black object-contain"
        aria-label="Processed media preview"
      />
      <p role="status" className="text-xs text-white/65">
        {status}
      </p>
      {settings.source === "image" ? (
        <img
          ref={image}
          key={src}
          crossOrigin="anonymous"
          src={src}
          className="hidden"
          alt=""
          onLoad={changed}
          onError={failed}
        />
      ) : (
        <div>
          <p className="mb-1 text-xs text-white/60">
            Source video controls (independent of effect animation time)
          </p>
          <video
            ref={video}
            key={src}
            crossOrigin="anonymous"
            src={src}
            controls
            playsInline
            preload="metadata"
            className="max-h-36 w-full rounded bg-black"
            onLoadedData={changed}
            onSeeked={changed}
            onError={failed}
          />
        </div>
      )}
      {overlaySrc && (
        <img
          ref={overlay}
          key={overlaySrc}
          crossOrigin="anonymous"
          src={overlaySrc}
          alt=""
          className="hidden"
          onLoad={changed}
          onError={() => {
            dirty.current = true;
          }}
        />
      )}
      <p className="text-xs text-white/55">
        Fixed effect pipeline · up to 640px / 15 fps preview · no audio processing or video export.
        Original media remains unchanged.
      </p>
    </section>
  );
}

