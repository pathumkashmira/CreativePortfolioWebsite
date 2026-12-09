import {labMediaUrl} from "./labExperiments";
import { useReducedMotion } from "./Motion";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { LabModel } from "./content";
import { modes, cameraViews, defaultViewerSettings, defaultMaterialSettings, type MaterialSettings, type MaterialChoice, type LabStats, type LabPart, type Mode, type ViewerActions } from "./LabModes";
import MaterialStudio from "./MaterialStudio";
import ProductConfigurator from "./ProductConfigurator";
import type {Configuration} from "./productConfiguration";
import { LoadBoundary } from "./Deferred";
const Viewer = lazy(() => import("./LabViewer"));
const SceneStudio = lazy(() => import("./SceneStudio"));
const TopologyViewer = lazy(() => import("./TopologyViewer"));

function ModelPoster({ model, className = "" }: { model: LabModel; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [model.poster]);
  return <div className={`relative isolate overflow-hidden bg-[#14191a] ${className}`} style={{backgroundImage:"radial-gradient(ellipse at 50% 45%, #28352c, transparent 70%), linear-gradient(90deg, #ffffff09 1px, transparent 1px), linear-gradient(#ffffff09 1px, transparent 1px)", backgroundSize:"100% 100%, 32px 32px, 32px 32px"}}>
    {model.poster && !failed ? <img alt={`${model.name} — model preview`} className="absolute inset-0 h-full w-full object-cover" src={model.poster} loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
      <svg aria-hidden="true" viewBox="0 0 100 100" className="h-20 w-20 text-acid sm:h-24 sm:w-24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M50 8 90 29 90 72 50 93 10 72 10 29Z M50 50V93 M10 29 50 50 90 29 M50 8V50 M10 72 90 29 M90 72 10 29"/><circle cx="50" cy="50" r="47" strokeDasharray="1 5" opacity=".5"/></svg>
      <span className="font-mono text-[10px] uppercase tracking-widest text-white/55">GLB / interactive asset</span>
    </div>}
    <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-white/80">{model.assetType === "scene" ? "GLB · Scene" : model.assetType === "character" ? "GLB · Character" : model.assetType === "configurator" ? "GLB · Configurator" : "GLB · 3D"}</span>
  </div>;
}

export default function Playground({ accent, models, embedded = false, onClose }: { accent: string; models: LabModel[]; embedded?: boolean; onClose?:()=>void }) {
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(embedded ? models[0]?.id ?? null : null);
  const [studioTab, setStudioTab] = useState<"scene" | "model" | "topology">(embedded && (models[0]?.assetType === "model" || models[0]?.assetType === "configurator") ? "model" : "scene");
  const [mode, setMode] = useState<Mode>("Solid");
  const [status, setStatus] = useState(embedded ? "Loading 3D model…" : "");
  const [stats, setStats] = useState<LabStats | null>(null);
  const [exploded, setExploded] = useState(0);
  const [parts, setParts] = useState<LabPart[]>([]);
  const [part, setPart] = useState("");
  const [isolated, setIsolated] = useState("");
  const [partSearch, setPartSearch] = useState("");
  const [materials, setMaterials] = useState<MaterialChoice[]>([]);
  const [materialSettings, setMaterialSettings] = useState<MaterialSettings>({ ...defaultMaterialSettings });
  const [configuration, setConfiguration] = useState<Configuration>({});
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
    if (!model) return;
    document.documentElement.dataset.labActive = "true";
    window.dispatchEvent(new Event("pk-lab-activity"));
    return () => { delete document.documentElement.dataset.labActive; window.dispatchEvent(new Event("pk-lab-activity")); };
  }, [!!model]);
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
    setMaterialSettings({ ...defaultMaterialSettings }); setConfiguration({});
    setExploded(0); actions.current?.explode(0); setPart(""); setIsolated(""); setPartSearch(""); actions.current?.isolatePart(""); actions.current?.selectPart("");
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
    if (selected !== m.id) { setStatus("Loading 3D model…"); setStats(null); setMaterials([]); setParts([]); setPart(""); setIsolated(""); setPartSearch(""); setFullscreenError(""); setSelected(m.id); setStudioTab(m.assetType === "model" || m.assetType === "configurator" ? "model" : "scene"); resetStudio(); }
    else viewport.current?.scrollIntoView({ block: "start" });
  };
  useEffect(()=>{if(mode==="Particles"||isolated){setExploded(0);actions.current?.explode(0);}},[mode,isolated]);
  const close = () => {
    setExploded(0);
    if (document.fullscreenElement === viewport.current && viewport.current) void document.exitFullscreen().catch(() => {});
    setSelected(null); setStatus(""); setStats(null); setMaterials([]); setParts([]); setPart(""); setIsolated(""); setPartSearch(""); setMaterialSettings({ ...defaultMaterialSettings }); setConfiguration({}); setRotating(false); setFullscreenError(""); lastTrigger.current?.focus(); onClose?.();
  };
  if (!models.length) return null;
  const control = "min-h-11 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/80 transition hover:border-acid hover:text-acid focus-visible:outline-2 focus-visible:outline-acid disabled:opacity-35";
  const single = models.length === 1;
  const topology = labMediaUrl(model?.topologyUrl);
  return <div className="mt-8 md:mt-12">
    {!embedded && <> <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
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
    </>}
    {model && <div ref={viewport} tabIndex={-1} aria-label={`${model.name} interactive viewer`} className={`mt-5 scroll-mt-24 rounded-2xl border border-acid/30 bg-panel/95 focus:outline-none ${fullscreen ? "overflow-y-auto bg-ink" : "overflow-hidden"}`} onKeyDown={e=>{if(e.key==="Escape" && !document.fullscreenElement && !fullscreen)close();}}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <div><p className="font-mono text-[10px] uppercase tracking-widest text-acid">Interactive viewport</p><h3 className="mt-1 break-words text-lg font-semibold">{model.name}</h3></div>
        <div className="flex flex-wrap gap-2">
          {typeof document !== "undefined" && document.fullscreenEnabled && <button className={control} type="button" onClick={toggleFullscreen}>{fullscreen ? "Exit fullscreen" : "Fullscreen ↗"}</button>}
          <button className={control} type="button" onClick={close}>Close viewer ×</button>
        </div>
      </div>
      {fullscreenError && <p role="status" className="px-4 pt-3 text-xs text-white/70">{fullscreenError}</p>}
      <div className="flex flex-wrap gap-2 border-b border-white/10 bg-[#222428] p-3" aria-label="Studio mode">
        {([['scene','Scene Studio'],['model','Model Inspector'],...(topology ? [['topology','Original topology']] as const : [])] as const).map(([id,label])=><button key={id} type="button" aria-pressed={studioTab===id} className={`${control} ${studioTab===id?"border-acid bg-acid/10 text-acid":""}`} onClick={()=>{if(studioTab!==id){resetStudio();setStats(null);setStatus("Loading 3D model…");setParts([]);setMaterials([]);setStudioTab(id);}}}>{label}</button>)}
      </div>
      {studioTab==="topology" && topology ? <LoadBoundary fallback={<p className="p-4">Topology viewer unavailable.</p>}><Suspense fallback={<p className="p-4">Loading topology…</p>}><TopologyViewer key={topology} url={topology} accent={accent}/></Suspense></LoadBoundary> : studioTab==="scene" ? <LoadBoundary key={`scene-${model.id}`} fallback={<p role="alert" className="p-4 text-sm">Scene Studio could not load. Try Model Inspector.</p>}><Suspense fallback={<p role="status" className="p-4">Loading Scene Studio…</p>}><SceneStudio key={model.id} url={model.url} name={model.name} poster={model.poster}/></Suspense></LoadBoundary> : <>
      <div className={`grid ${stats && !model.disableParts && parts.length > 1 ? "lg:grid-cols-[minmax(0,1fr)_290px]" : ""}`}>
      <div className={`relative min-w-0 overflow-hidden bg-[#101416] ${fullscreen ? "h-[58dvh] min-h-48" : "h-[340px] sm:h-[480px] lg:h-[min(64vh,720px)]"}`} style={{backgroundImage:"radial-gradient(ellipse at 50% 48%, rgba(160,180,170,.12), transparent 65%)"}}>
        {status && <ModelPoster model={model} className="absolute inset-0 opacity-35" />}
        <LoadBoundary key={model.id} fallback={<p role="alert" className="absolute inset-x-4 top-16 rounded-lg bg-black/85 p-3 text-center text-sm">The viewer module could not load. Refresh this page and try again.</p>}>
          <Suspense fallback={null}><Viewer key={model.id} url={model.url} accent={accent} mode={mode} settings={settings} materialSettings={materialSettings} configuration={model.assetType === "configurator" && !model.disableMaterials ? configuration : undefined} actions={actions} onStatus={setStatus} onStats={setStats} onMaterials={setMaterials} onParts={setParts} onSelection={setPart} allowParts={!model.disableParts} /></Suspense>
        </LoadBoundary>
        {status && <p role="status" className="pointer-events-none absolute inset-x-4 top-4 rounded-lg border border-white/15 bg-black/80 p-3 text-center text-sm text-white">{status}</p>}
        <span className="pointer-events-none absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-widest text-white/60">Drag: orbit · Right drag / two-finger drag: pan · Scroll: zoom</span>
      </div>
      {stats && !model.disableParts && parts.length > 1 && <section className="grid min-w-0 content-start gap-3 border-t border-white/10 bg-ink/80 p-4 lg:border-l lg:border-t-0" aria-label="Model outliner">
        <div><p className="font-mono text-[10px] uppercase tracking-widest text-acid">Scene outliner</p><h4 className="mt-1 font-semibold">{parts.length} scene objects</h4><p className="mt-2 text-xs text-white/55">Click a part in the viewport or select it from the list. Isolate or frame individual meshes.</p></div>
        <div className="min-w-0 grid gap-2"><input aria-label="Search model parts" placeholder="Find object…" className="min-h-11 rounded-lg border border-white/15 bg-ink px-3 text-sm" value={partSearch} onChange={e=>setPartSearch(e.target.value)} /><div className="max-h-44 overflow-auto rounded-lg border border-white/10 lg:max-h-72">{parts.filter(p=>p.name.toLowerCase().includes(partSearch.toLowerCase())).map(p=><button type="button" key={p.id} aria-pressed={part===p.id} className={`flex w-full items-center justify-between gap-2 border-b border-white/5 px-3 py-2.5 text-left text-xs ${part===p.id?"bg-acid/10 text-acid":"hover:bg-white/5"}`} onClick={()=>{if(isolated&&isolated!==p.id){actions.current?.isolatePart("");setIsolated("");}actions.current?.selectPart(p.id);}}><span className="min-w-0 break-words">{p.name}</span><span className="shrink-0 text-white/50">{p.triangles.toLocaleString()} tris</span></button>)}</div>
        {parts.every(p=>p.explodable)&&mode!=="Particles"&&!isolated&&<label className="grid gap-2 text-xs text-white/75">Exploded view · {Math.round(exploded*100)}%<input type="range" min="0" max="1" step="0.01" value={exploded} className="w-full accent-[var(--color-acid)]" onChange={e=>{const n=Number(e.target.value);setExploded(n);actions.current?.explode(n);}}/><span className="text-white/45">Radial separation preview; not an engineering assembly sequence.</span></label>}
        <div className="flex flex-wrap gap-2"><button type="button" className={control} disabled={!part} onClick={()=>{setRotating(false);actions.current?.focusPart(part)}}>Frame selected</button><button type="button" className={control} disabled={!part} onClick={()=>{setRotating(false);setIsolated(part);actions.current?.isolatePart(part)}}>Isolate selected</button><button type="button" className={control} disabled={!isolated} onClick={()=>{setIsolated("");actions.current?.isolatePart("")}}>Show all</button><button type="button" className={control} disabled={!part} onClick={()=>actions.current?.selectPart("")}>Deselect</button></div></div>
      </section>}
      </div>
      {stats && <div className="grid grid-cols-2 gap-3 border-t border-white/10 px-4 py-4 sm:grid-cols-4 sm:px-5" aria-label="Model geometry statistics">
        {([["Mesh objects", stats.meshes], ["Vertex entries", stats.vertices], ["Triangles", stats.triangles], ["Materials", stats.materials]] as const).map(([label, value]) => <div key={label}><p className="font-mono text-[10px] uppercase tracking-wider text-white/50">{label}</p><p className="mt-1 text-lg font-semibold tabular-nums text-acid">{value.toLocaleString()}</p></div>)}
        <p className="col-span-full text-[11px] text-white/45">Geometry totals for visible meshes, including instances; not unique welded vertices or GPU draw calls.</p>
      </div>}
      <div className="grid gap-3 border-t border-white/10 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" aria-label="Rendering mode">{modes.map(m=><button key={m} type="button" disabled={!stats} aria-pressed={mode===m} className={`${control} ${mode===m?"border-acid bg-acid/10 text-acid":""}`} onClick={()=>setMode(m)}>{m === "Wireframe" ? "Triangle wireframe" : m}</button>)}</div>
        {mode === "Feature edges" && <p className="text-xs text-white/60">Approximate boundary and crease edges. Skinned, instanced and morphing meshes keep triangle wireframe. For actual Blender quads, upload authored topology.</p>}
        <div className="flex flex-wrap items-center gap-2" aria-label="Camera presets"><span className="mr-1 font-mono text-[10px] uppercase text-white/55">View</span>{cameraViews.map(preset => <button key={preset} type="button" disabled={!stats} className={control} onClick={() => { setRotating(false); actions.current?.view(preset); }}>{preset}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.orbit(-1)}>← Rotate</button><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.orbit(1)}>Rotate →</button><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.zoom(1.2)} aria-label="Zoom out">−</button><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.zoom(.8)} aria-label="Zoom in">+</button><button type="button" disabled={!stats} className={control} onClick={()=>actions.current?.reset()}>Reset view</button></div>
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
          <button type="button" disabled={!stats || reduced} aria-pressed={rotating && !reduced} className={`${control} ${rotating && !reduced ? "border-acid text-acid" : ""}`} onClick={() => setRotating(v => !v)}>{rotating && !reduced ? "Pause turntable" : "Auto rotate"}</button>
          <button type="button" disabled={!stats} aria-pressed={grid} className={`${control} ${grid ? "border-acid text-acid" : ""}`} onClick={() => setGrid(v => !v)}>{grid ? "Hide grid" : "Show grid"}</button>
          <button type="button" disabled={!stats} className={control} onClick={resetStudio}>Reset studio</button>
          <label className="flex min-h-11 flex-1 items-center gap-3 text-xs text-white/75 sm:min-w-48">Exposure <input disabled={!stats} className="min-w-0 flex-1 accent-[var(--color-acid)]" type="range" min="0.4" max="2" step="0.1" value={exposure} onChange={e => setExposure(Number(e.target.value))} /><span className="w-8 tabular-nums">{exposure.toFixed(1)}</span></label>
        </div>
        {!model.disableMaterials && materials.length > 0 && mode === "Solid" && !!stats && model.assetType !== "configurator" && <details className="rounded-xl border border-white/10"><summary className="cursor-pointer p-4 text-sm font-medium text-acid">Material Studio · {materials.length} editable {materials.length === 1 ? "material" : "materials"}</summary><MaterialStudio materials={materials} settings={materialSettings} onChange={setMaterialSettings} enabled /></details>}
        {model.assetType === "configurator" && !model.disableMaterials && materials.length > 0 && mode === "Solid" && !!stats && <ProductConfigurator key={model.id} name={model.name} materials={materials} colors={model.configuratorColors} configuration={configuration} onChange={setConfiguration}/>}
        {reduced && <p className="text-xs text-white/50">Auto rotation is disabled by your motion preference. Manual controls are available.</p>}
      </div>
      </>}
    </div>}
    <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-white/40">Real-time GLB visualization · Viewer loads on demand</p>
  </div>;
}
