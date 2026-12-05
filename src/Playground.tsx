import { useReducedMotion } from "./Motion";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { LabModel } from "./content";
import { modes, cameraViews, defaultViewerSettings, defaultMaterialSettings, type MaterialSettings, type MaterialChoice, type LabStats, type Mode, type ViewerActions } from "./LabModes";
import MaterialStudio from "./MaterialStudio";
import { LoadBoundary } from "./Deferred";
const Viewer = lazy(() => import("./LabViewer"));

function ModelPoster({ model, className = "" }: { model: LabModel; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [model.poster]);
  return <div className={`relative isolate overflow-hidden bg-[#14191a] ${className}`} style={{backgroundImage:"radial-gradient(ellipse at 50% 45%, #28352c, transparent 70%), linear-gradient(90deg, #ffffff09 1px, transparent 1px), linear-gradient(#ffffff09 1px, transparent 1px)", backgroundSize:"100% 100%, 32px 32px, 32px 32px"}}>
    {model.poster && !failed ? <img alt={`${model.name} — model preview`} className="absolute inset-0 h-full w-full object-cover" src={model.poster} loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
      <svg aria-hidden="true" viewBox="0 0 100 100" className="h-20 w-20 text-acid sm:h-24 sm:w-24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M50 8 90 29 90 72 50 93 10 72 10 29Z M50 50V93 M10 29 50 50 90 29 M50 8V50 M10 72 90 29 M90 72 10 29"/><circle cx="50" cy="50" r="47" strokeDasharray="1 5" opacity=".5"/></svg>
      <span className="font-mono text-[10px] uppercase tracking-widest text-white/55">GLB / interactive asset</span>
    </div>}
    <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-white/80">GLB · 3D</span>
  </div>;
}

export default function Playground({ accent, models }: { accent: string; models: LabModel[] }) {
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("Solid");
  const [status, setStatus] = useState("");
  const [stats, setStats] = useState<LabStats | null>(null);
  const [materials, setMaterials] = useState<MaterialChoice[]>([]);
  const [materialSettings, setMaterialSettings] = useState<MaterialSettings>({ ...defaultMaterialSettings });
  const [rotating, setRotating] = useState(false);
  const [exposure, setExposure] = useState(1);
  const [grid, setGrid] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const settings = useMemo(() => ({ rotating: rotating && !reduced, exposure, grid }), [rotating, reduced, exposure, grid]);
  const actions = useRef<ViewerActions | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);
  const model = models.find(m => m.id === selected);
  useEffect(() => { if (reduced) setRotating(false); }, [reduced]);
  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === viewport.current && !!viewport.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggleFullscreen = async () => {
    setFullscreenError("");
    try {
      if (document.fullscreenElement === viewport.current) await document.exitFullscreen();
      else if (viewport.current?.requestFullscreen) await viewport.current.requestFullscreen();
      else setFullscreenError("Fullscreen is not available in this browser.");
    } catch { setFullscreenError("Fullscreen is not available in this browser or preview."); }
  };
  const resetStudio = () => {
    setMode("Solid"); setRotating(defaultViewerSettings.rotating); setExposure(defaultViewerSettings.exposure); setGrid(defaultViewerSettings.grid);
    setMaterialSettings({ ...defaultMaterialSettings });
    actions.current?.reset();
  };
  useEffect(() => {
    if (selected && model) {
      viewport.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      viewport.current?.focus({ preventScroll: true });
    }
  }, [selected, model?.id]);
  const open = (m: LabModel, e: React.MouseEvent<HTMLButtonElement>) => {
    lastTrigger.current = e.currentTarget;
    if (selected !== m.id) { setStatus("Loading 3D model…"); setStats(null); setMaterials([]); setFullscreenError(""); setSelected(m.id); resetStudio(); }
    else viewport.current?.scrollIntoView({ block: "start" });
  };
  const close = () => {
    if (document.fullscreenElement === viewport.current && viewport.current) void document.exitFullscreen().catch(() => {});
    setSelected(null); setStatus(""); setStats(null); setMaterials([]); setMaterialSettings({ ...defaultMaterialSettings }); setRotating(false); setFullscreenError(""); lastTrigger.current?.focus();
  };
  if (!models.length) return null;
  const control = "min-h-11 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/80 transition hover:border-acid hover:text-acid focus-visible:outline-2 focus-visible:outline-acid disabled:opacity-35";
  const single = models.length === 1;
  return <div className="mt-8 md:mt-12">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
      <p className="font-mono text-[11px] uppercase tracking-widest text-acid">Model collection / {String(models.length).padStart(2,"0")}</p>
      <p className="text-xs text-white/50">Choose a model to explore in real time</p>
    </div>
    <div className={`grid gap-4 ${single ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
      {models.map((m, i) => <article key={m.id} className={`group overflow-hidden rounded-2xl border bg-panel/90 transition hover:border-acid/60 ${selected===m.id ? "border-acid/60" : "border-white/10"} ${single ? "grid sm:grid-cols-[1fr_1.1fr]" : "flex flex-col"}`}>
        <ModelPoster model={m} className={single ? "min-h-44 aspect-[16/10] sm:aspect-auto sm:min-h-56 lg:min-h-60" : "aspect-[16/10]"} />
        <div className={`flex min-w-0 flex-col p-5 ${single ? "justify-center sm:p-7" : "flex-1"}`}>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-acid"><span>{String(i+1).padStart(2,"0")}</span><span className="h-px w-5 bg-acid/50"/><span>{m.category || "3D model"}</span></div>
          <h3 className={`mt-2 break-words font-semibold tracking-tight ${single ? "text-2xl sm:text-3xl" : "text-xl"}`}>{m.name}</h3>
          <p className="mt-2 text-sm leading-relaxed text-white/60">{m.description || "Explore the model from every angle and switch between rendering modes."}</p>
          <div className="mt-auto pt-5"><button type="button" aria-label={`Explore ${m.name} in 3D`} aria-expanded={selected===m.id} onClick={e=>open(m,e)} className="inline-flex min-h-11 items-center gap-3 rounded-full border border-acid/45 bg-acid/10 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-acid transition hover:bg-acid hover:text-black focus-visible:outline-2 focus-visible:outline-acid">{selected===m.id ? "Viewer open" : "Explore in 3D"}<span aria-hidden="true">↗</span></button></div>
        </div>
      </article>)}
    </div>
    {model && <div ref={viewport} tabIndex={-1} aria-label={`${model.name} interactive viewer`} className={`mt-5 scroll-mt-24 rounded-2xl border border-acid/30 bg-panel/95 focus:outline-none ${fullscreen ? "overflow-y-auto bg-ink" : "overflow-hidden"}`} onKeyDown={e=>{if(e.key==="Escape" && !document.fullscreenElement && !fullscreen)close();}}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <div><p className="font-mono text-[10px] uppercase tracking-widest text-acid">Interactive viewport</p><h3 className="mt-1 break-words text-lg font-semibold">{model.name}</h3></div>
        <div className="flex flex-wrap gap-2">
          {typeof document !== "undefined" && document.fullscreenEnabled && <button className={control} type="button" onClick={toggleFullscreen}>{fullscreen ? "Exit fullscreen" : "Fullscreen ↗"}</button>}
          <button className={control} type="button" onClick={close}>Close viewer ×</button>
        </div>
      </div>
      {fullscreenError && <p role="status" className="px-4 pt-3 text-xs text-white/70">{fullscreenError}</p>}
      <div className={`relative overflow-hidden bg-[#101416] ${fullscreen ? "h-[58dvh] min-h-48" : "h-[300px] sm:h-[400px] lg:h-[500px]"}`} style={{backgroundImage:"radial-gradient(ellipse at 50% 48%, rgba(160,180,170,.12), transparent 65%)"}}>
        {status && <ModelPoster model={model} className="absolute inset-0 opacity-35" />}
        <LoadBoundary key={model.id} fallback={<p role="alert" className="absolute inset-x-4 top-16 rounded-lg bg-black/85 p-3 text-center text-sm">The viewer module could not load. Refresh this page and try again.</p>}>
          <Suspense fallback={null}><Viewer key={model.id} url={model.url} accent={accent} mode={mode} settings={settings} materialSettings={materialSettings} actions={actions} onStatus={setStatus} onStats={setStats} onMaterials={setMaterials} /></Suspense>
        </LoadBoundary>
        {status && <p role="status" className="pointer-events-none absolute inset-x-4 top-4 rounded-lg border border-white/15 bg-black/80 p-3 text-center text-sm text-white">{status}</p>}
        <span className="pointer-events-none absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-widest text-white/60">Drag to orbit · Pinch / scroll to zoom</span>
      </div>
      {stats && <div className="grid grid-cols-2 gap-3 border-t border-white/10 px-4 py-4 sm:grid-cols-4 sm:px-5" aria-label="Model geometry statistics">
        {([["Mesh objects", stats.meshes], ["Vertex entries", stats.vertices], ["Triangles", stats.triangles], ["Materials", stats.materials]] as const).map(([label, value]) => <div key={label}><p className="font-mono text-[10px] uppercase tracking-wider text-white/50">{label}</p><p className="mt-1 text-lg font-semibold tabular-nums text-acid">{value.toLocaleString()}</p></div>)}
        <p className="col-span-full text-[11px] text-white/45">Geometry totals for visible meshes, including instances; not unique welded vertices or GPU draw calls.</p>
      </div>}
      <div className="grid gap-3 border-t border-white/10 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" aria-label="Rendering mode">{modes.map(m=><button key={m} type="button" disabled={!stats} aria-pressed={mode===m} className={`${control} ${mode===m?"border-acid bg-acid/10 text-acid":""}`} onClick={()=>setMode(m)}>{m}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2" aria-label="Camera presets"><span className="mr-1 font-mono text-[10px] uppercase text-white/55">View</span>{cameraViews.map(preset => <button key={preset} type="button" disabled={!stats} className={control} onClick={() => { setRotating(false); actions.current?.view(preset); }}>{preset}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.orbit(-1)}>← Rotate</button><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.orbit(1)}>Rotate →</button><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.zoom(1.2)} aria-label="Zoom out">−</button><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.zoom(.8)} aria-label="Zoom in">+</button><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.reset()}>Reset view</button></div>
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
          <button type="button" disabled={!stats || reduced} aria-pressed={rotating && !reduced} className={`${control} ${rotating && !reduced ? "border-acid text-acid" : ""}`} onClick={() => setRotating(v => !v)}>{rotating && !reduced ? "Pause turntable" : "Auto rotate"}</button>
          <button type="button" disabled={!stats} aria-pressed={grid} className={`${control} ${grid ? "border-acid text-acid" : ""}`} onClick={() => setGrid(v => !v)}>{grid ? "Hide grid" : "Show grid"}</button>
          <button type="button" disabled={!stats} className={control} onClick={resetStudio}>Reset studio</button>
          <label className="flex min-h-11 flex-1 items-center gap-3 text-xs text-white/75 sm:min-w-48">Exposure <input disabled={!stats} className="min-w-0 flex-1 accent-[var(--color-acid)]" type="range" min="0.4" max="2" step="0.1" value={exposure} onChange={e => setExposure(Number(e.target.value))} /><span className="w-8 tabular-nums">{exposure.toFixed(1)}</span></label>
        </div>
        <MaterialStudio materials={materials} settings={materialSettings} onChange={setMaterialSettings} enabled={mode === "Solid" && !!stats} />
        {reduced && <p className="text-xs text-white/50">Auto rotation is disabled by your motion preference. Manual controls are available.</p>}
      </div>
    </div>}
    <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-white/40">Real-time GLB visualization · Viewer loads on demand</p>
  </div>;
}
