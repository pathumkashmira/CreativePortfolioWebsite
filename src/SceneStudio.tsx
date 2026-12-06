import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

type SceneCamera = THREE.PerspectiveCamera | THREE.OrthographicCamera;
type SceneLight = THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight;
type Entry = { id: string; name: string; kind: "Camera" | "Light" | "Mesh" | "Group"; depth: number };
type LightInfo = { color: string; intensity: number; originalIntensity: number };
type Settings = { exposure: number; environment: number; bloom: boolean; shadows: boolean; lighting: "scene" | "studio"; background: string };
const initial: Settings = { exposure: 1, environment: .35, bloom: false, shadows: false, lighting: "scene", background: "#24262a" };
type Engine = { camera: (id: string) => void; select: (id: string) => void; frame: (id?: string) => void; configure: (s: Settings) => void; light: (id: string, color: string, multiplier: number) => void; visibility: (id: string, visible: boolean) => void; reset: () => void };
function disposeScene(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  root.traverse(o => { if (o instanceof THREE.Mesh) { geometries.add(o.geometry); for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m); if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose(); } });
  for (const m of materials) { for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v); m.dispose(); }
  for (const g of geometries) g.dispose(); for (const t of textures) t.dispose();
}
const button = "min-h-10 rounded border border-white/15 bg-[#303237] px-3 py-2 text-xs text-white/85 hover:border-acid focus-visible:outline-2 focus-visible:outline-acid disabled:opacity-35";
export default function SceneStudio({ url, name, poster }: { url: string; name: string; poster?: string }) {
  const host = useRef<HTMLDivElement>(null), engine = useRef<Engine | null>(null);
  const [status, setStatus] = useState("Loading scene…"), [entries, setEntries] = useState<Entry[]>([]), [cameraId, setCameraId] = useState("orbit"), [selected, setSelected] = useState("");
  const [settings, setSettings] = useState<Settings>(initial), [lightInfo, setLightInfo] = useState<LightInfo | null>(null), [lightMultiplier, setLightMultiplier] = useState(1), [hidden, setHidden] = useState<string[]>([]), [search, setSearch] = useState("");
  const [counts, setCounts] = useState({ meshes: 0, lights: 0, cameras: 0 });
  useEffect(() => { engine.current?.configure(settings); }, [settings]);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { setStatus("WebGL is unavailable. Use the scene preview or Model Inspector on a supported device."); return; }
    let disposed = false, lost = false, root: THREE.Object3D | null = null, frameId = 0, ready = false;
    let active: SceneCamera, composer: EffectComposer | null = null, renderPass: RenderPass | null = null, bloomPass: UnrealBloomPass | null = null, outputPass: OutputPass | null = null;
    let env: THREE.WebGLRenderTarget | null = null, config = { ...initial };
    const scene = new THREE.Scene(), orbit = new THREE.PerspectiveCamera(40, 1, .01, 1000);
    active = orbit; scene.background = new THREE.Color(initial.background);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement; canvas.style.cssText = "display:block;touch-action:none;max-width:100%;max-height:100%;"; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", `${name} scene viewport`); el.appendChild(canvas);
    const controls = new OrbitControls(orbit, canvas); controls.enableDamping = false;
    const studio = new THREE.Group(); studio.add(new THREE.HemisphereLight(0xffffff, 0x777788, 1.8));
    const key = new THREE.DirectionalLight(0xffffff, 2.5); key.position.set(4, 6, 5); studio.add(key);
    const rim = new THREE.DirectionalLight(0xdbe7ff, 1.5); rim.position.set(-4, 3, -4); studio.add(rim); scene.add(studio);
    const objects = new Map<string, THREE.Object3D>(), cameras = new Map<string, SceneCamera>(), lights = new Map<string, SceneLight>(), originalLights = new Map<string, { color: THREE.Color; intensity: number; visible: boolean }>();
    const aspects = new Map<SceneCamera, number>();
    const bounds = new THREE.Box3();
    function draw() { frameId = 0; if (disposed || lost || document.hidden || !ready) return; if (config.bloom) { if (!composer) { composer = new EffectComposer(renderer); renderPass = new RenderPass(scene, active); bloomPass = new UnrealBloomPass(new THREE.Vector2(1,1), .65, .35, .85); outputPass = new OutputPass(); composer.addPass(renderPass); composer.addPass(bloomPass); composer.addPass(outputPass); composer.setSize(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight)); } if (renderPass) renderPass.camera = active; composer.render(); } else renderer.render(scene, active); }
    function requestDraw() { if (!disposed && !lost && !frameId) frameId = requestAnimationFrame(draw); }
    function resize() {
      if (disposed || lost) return;
      const w = Math.max(1, el!.clientWidth), h = Math.max(1, el!.clientHeight), ratio = active === orbit ? w / h : aspects.get(active) || w / h;
      const width = Math.max(1, Math.floor(Math.min(w, h * ratio))), height = Math.max(1, Math.floor(Math.min(h, w / ratio)));
      renderer.setSize(width, height, false); canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      if (active instanceof THREE.PerspectiveCamera) { active.aspect = width / height; active.updateProjectionMatrix(); }
      composer?.setSize(width, height); requestDraw();
    }
    function chooseCamera(id: string) { active = cameras.get(id) ?? orbit; controls.enabled = active === orbit; setCameraId(cameras.has(id) ? id : "orbit"); resize(); }
    function frameObject(id?: string) {
      const obj = id ? objects.get(id) : root;
      const box = obj ? new THREE.Box3().setFromObject(obj) : bounds;
      if (box.isEmpty()) return;
      const center = box.getCenter(new THREE.Vector3()), radius = Math.max(box.getSize(new THREE.Vector3()).length() / 2, .001);
      chooseCamera("orbit"); const half = Math.min(Math.PI / 9, Math.atan(Math.tan(Math.PI / 9) * orbit.aspect));
      const distance = radius * 1.12 / Math.max(.01, Math.sin(half));
      orbit.near = Math.max(radius / 10000, .00001); orbit.far = Math.max(distance * 30, radius * 100); orbit.updateProjectionMatrix();
      controls.minDistance = radius * .015; controls.maxDistance = distance * 12; controls.target.copy(center); orbit.position.copy(center).addScaledVector(new THREE.Vector3(3, 2, 5).normalize(), distance); controls.update(); requestDraw();
    }
    function configure(next: Settings) {
      const shadowChanged=config.shadows!==next.shadows; config = next; renderer.toneMappingExposure = next.exposure; renderer.shadowMap.enabled = next.shadows; scene.background = new THREE.Color(next.background);
      scene.environmentIntensity = next.environment; studio.visible = next.lighting === "studio" || lights.size === 0;
      for (const [id, light] of lights) light.visible = next.lighting === "scene" && (originalLights.get(id)?.visible ?? true);
      // Shadow maps are optional; limit to one visible key light to avoid expensive multi-light passes.
      const shadowLight = studio.visible ? key : [...lights.values()].find(l=>l.visible && !(l instanceof THREE.PointLight));
      for(const l of [key,rim,...lights.values()]) l.castShadow = next.shadows && l === shadowLight;
      root?.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=next.shadows;o.receiveShadow=next.shadows;if(shadowChanged)for(const m of Array.isArray(o.material)?o.material:[o.material])m.needsUpdate=true;}});
      requestDraw();
    }
    function select(id: string) { setSelected(id); const light = lights.get(id), original = originalLights.get(id); setLightInfo(light && original ? { color: `#${light.color.getHexString()}`, intensity: light.intensity, originalIntensity: original.intensity } : null); setLightMultiplier(light && original && original.intensity > 0 ? light.intensity / original.intensity : 1); }
    engine.current = { camera: chooseCamera, select, frame: frameObject, configure, light: (id, color, multiplier) => { const l=lights.get(id), o=originalLights.get(id); if (!l || !o) return; l.color.set(color); l.intensity = o.intensity * multiplier; setLightInfo({ color, intensity: l.intensity, originalIntensity: o.intensity }); setLightMultiplier(multiplier); requestDraw(); }, visibility: (id, visible) => { const o=objects.get(id); if(o && !(o instanceof THREE.Camera) && !(o instanceof THREE.Light)) { o.visible=visible; requestDraw(); } }, reset: () => { for (const [id,l] of lights) { const o=originalLights.get(id)!; l.color.copy(o.color); l.intensity=o.intensity; } for (const [id,o] of objects) if (initialVisible.has(id)) o.visible=initialVisible.get(id)!; setHidden([]); select(""); setSettings(initial); configure(initial); frameObject(); if (cameras.size) chooseCamera(defaultCamera()); } };
    const initialVisible = new Map<string, boolean>();
    function defaultCamera() { return [...cameras].find(([,c]) => c.name.toLowerCase() === "camera")?.[0] ?? cameras.keys().next().value ?? "orbit"; }
    controls.addEventListener("change", requestDraw); const ro = new ResizeObserver(resize); ro.observe(el); resize();
    const onLost = (e: Event) => { e.preventDefault(); lost = true; if(frameId) cancelAnimationFrame(frameId); setStatus("Graphics context lost. Switch studio tabs to retry."); };
    canvas.addEventListener("webglcontextlost", onLost); document.addEventListener("visibilitychange", requestDraw);
    new GLTFLoader().loadAsync(url, e => { if (!disposed && !lost && e.total > 0) setStatus(`Loading scene… ${Math.min(99,Math.round(e.loaded/e.total*100))}%`); }).then(gltf => {
      if(disposed || lost) { disposeScene(gltf.scene); return; }
      root = gltf.scene; scene.add(root); root.updateMatrixWorld(true); bounds.setFromObject(root); if(bounds.isEmpty()) throw new Error("No scene geometry");
      const rows: Entry[] = []; let meshes=0;
      function visit(o: THREE.Object3D, depth: number) {
        const isCamera = o instanceof THREE.PerspectiveCamera || o instanceof THREE.OrthographicCamera;
        const isLight = o instanceof THREE.DirectionalLight || o instanceof THREE.PointLight || o instanceof THREE.SpotLight;
        const isMesh = o instanceof THREE.Mesh;
        // Skip generated light targets and skeleton helper nodes; retain actual authored groups.
        const include = isCamera || isLight || isMesh || (o.children.length > 0 && !(o instanceof THREE.Bone));
        if(include) { const id=o.uuid; objects.set(id,o); initialVisible.set(id,o.visible); const kind=isCamera?"Camera":isLight?"Light":isMesh?"Mesh":"Group"; rows.push({id,name:o.name || `${kind} ${rows.length+1}`,kind,depth});
          if(isCamera) { const c=o as SceneCamera; cameras.set(id,c); const ratio = c instanceof THREE.PerspectiveCamera ? c.aspect : Math.abs((c.right-c.left)/(c.top-c.bottom)); if(Number.isFinite(ratio)&&ratio>0) aspects.set(c,ratio); }
          if(isLight) { const l=o as SceneLight; lights.set(id,l); originalLights.set(id,{color:l.color.clone(),intensity:l.intensity,visible:l.visible}); }
          if(isMesh) meshes++;
        }
        for(const child of o.children) visit(child,depth+(include?1:0));
      }
      for(const o of root.children) visit(o,0);
      if(!meshes) throw new Error("No mesh geometry");
      // Preserve authored transforms and units: never normalize scene scale or move imported lights.
      const pmrem=new THREE.PMREMGenerator(renderer), room=new RoomEnvironment(); try { env=pmrem.fromScene(room,.04); scene.environment=env.texture; } finally { room.dispose(); pmrem.dispose(); }
      // Fit a directional shadow frustum to the scene without moving imported cameras or lights.
      const extent=Math.max(bounds.getSize(new THREE.Vector3()).length(), .01);
      const center=bounds.getCenter(new THREE.Vector3());
      key.position.copy(center).addScaledVector(new THREE.Vector3(4,6,5).normalize(),extent); key.target.position.copy(center); scene.add(key.target);
      for(const l of [key,...lights.values()]) if(l instanceof THREE.DirectionalLight){const c=l.shadow.camera; const d=l.getWorldPosition(new THREE.Vector3()).distanceTo(center); c.left=-extent;c.right=extent;c.top=extent;c.bottom=-extent;c.near=Math.max(.0001,extent/10000);c.far=Math.max(extent*4,d+extent*2);c.updateProjectionMatrix();l.shadow.mapSize.set(1024,1024);l.shadow.normalBias=extent*.0005;}
      setEntries(rows); setCounts({ meshes, lights:lights.size, cameras:cameras.size }); ready=true; configure(config); frameObject(); if(cameras.size) chooseCamera(defaultCamera()); setStatus(""); requestDraw();
    }).catch(e=>{ if(!disposed&&!lost){console.warn("Scene Studio",e);setStatus("Could not open this scene. Try a self-contained, uncompressed GLB or switch to Model Inspector.");} });
    return () => { disposed=true; engine.current=null; if(frameId)cancelAnimationFrame(frameId); ro.disconnect(); controls.removeEventListener("change",requestDraw); controls.dispose(); canvas.removeEventListener("webglcontextlost",onLost); document.removeEventListener("visibilitychange",requestDraw); bloomPass?.dispose(); outputPass?.dispose(); composer?.dispose(); for(const l of [key,rim,...lights.values()]) l.shadow.dispose(); if(root)disposeScene(root); env?.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); };
  }, [url, name]);
  const chosen = entries.find(e=>e.id===selected), cameras=entries.filter(e=>e.kind==="Camera"), visibleEntries=entries.filter(e=>e.name.toLowerCase().includes(search.toLowerCase()));
  const edit = (next: Partial<Settings>) => setSettings(old=>({...old,...next}));
  return <div className="bg-[#202226] text-white/90" aria-label="Scene studio">
    <div className="flex flex-wrap items-center gap-2 border-y border-white/10 bg-[#303237] p-2">
      <span className="px-2 text-xs font-semibold">Scene Studio</span>
      <label className="flex items-center gap-2 text-xs">View <select aria-label="Scene camera" className="min-h-10 rounded border border-white/15 bg-[#202226] px-2" value={cameraId} disabled={!!status} onChange={e=>engine.current?.camera(e.target.value)}><option value="orbit">User Perspective</option>{cameras.map(c=><option key={c.id} value={c.id}>{c.name} · Camera</option>)}</select></label>
      <button className={button} disabled={!!status} onClick={()=>engine.current?.frame()}>Frame scene</button><button className={button} disabled={!!status} onClick={()=>engine.current?.reset()}>Reset scene</button>
      <span className="ml-auto px-2 text-xs text-white/60">{cameraId==="orbit"?"Orbit / Pan / Zoom":"Authored camera · locked framing"}</span>
    </div>
    <div className="grid lg:grid-cols-[minmax(0,1fr)_290px]">
      <div className="relative flex min-h-[330px] items-center justify-center overflow-hidden bg-[#141518] sm:min-h-[480px] lg:h-[min(68vh,760px)]">
        {status&&poster&&<img src={poster} alt={`${name} preview`} className="absolute inset-0 h-full w-full object-contain opacity-40"/>}
        <div ref={host} className="absolute inset-0 flex items-center justify-center"/>
        {status&&<p role="status" className="absolute inset-x-4 top-4 rounded bg-black/85 p-3 text-center text-sm">{status}</p>}
        <span className="pointer-events-none absolute left-3 top-3 rounded bg-black/60 px-2 py-1 text-[11px]">{cameraId==="orbit"?"User Perspective":"Camera Perspective"}</span>
      </div>
      <aside className="min-w-0 border-l border-white/10 bg-[#292b30]">
        <div className="border-b border-white/10 p-3"><h4 className="text-xs font-semibold">Scene Collection / Outliner</h4><p className="mt-1 text-[11px] text-white/55">{counts.meshes} mesh primitives · {counts.cameras} cameras · {counts.lights} lights</p><input className="mt-3 w-full rounded border border-white/15 bg-[#202226] px-2 py-2 text-xs" placeholder="Find scene object…" aria-label="Find scene object" value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <div className="max-h-52 overflow-auto border-b border-white/10">{visibleEntries.map(e=><button key={e.id} type="button" aria-pressed={selected===e.id} onClick={()=>{engine.current?.select(e.id);if(e.kind==="Camera")engine.current?.camera(e.id);}} className={`flex w-full items-center gap-2 py-2 pr-2 text-left text-xs ${selected===e.id?"bg-[#405875]":"hover:bg-white/5"}`} style={{paddingLeft:10+Math.min(e.depth,8)*10}}><span className="shrink-0 text-[10px] text-amber-300">{e.kind==="Camera"?"CAM":e.kind==="Light"?"LGT":e.kind==="Mesh"?"MSH":"GRP"}</span><span className="min-w-0 flex-1 truncate">{e.name}</span>{hidden.includes(e.id)&&<span className="text-white/50">Hidden</span>}</button>)}</div>
        <div className="grid gap-3 p-3 text-xs"><h4 className="font-semibold">Scene properties</h4>{chosen&&<div className="grid gap-2 rounded border border-white/10 p-2"><p className="break-words text-white/80">{chosen.kind}: {chosen.name}</p>{(chosen.kind==="Mesh"||chosen.kind==="Group")&&<div className="flex flex-wrap gap-2"><button className={button} onClick={()=>engine.current?.frame(chosen.id)}>Frame</button><button className={button} onClick={()=>{const show=hidden.includes(chosen.id);engine.current?.visibility(chosen.id,show);setHidden(v=>show?v.filter(x=>x!==chosen.id):[...v,chosen.id]);}}>{hidden.includes(chosen.id)?"Show":"Hide"}</button></div>}{lightInfo&&<><label className="flex items-center justify-between">Light colour <input aria-label="Light colour" type="color" value={lightInfo.color} onChange={e=>engine.current?.light(chosen.id,e.target.value,lightMultiplier)}/></label><label>Intensity multiplier · {lightMultiplier.toFixed(1)}×<input className="w-full accent-acid" type="range" min="0" max="3" step=".05" value={lightMultiplier} onChange={e=>engine.current?.light(chosen.id,lightInfo.color,Number(e.target.value))}/></label></>}</div>}
        {counts.lights>0&&<label className="grid gap-1">Lighting<select className="rounded border border-white/15 bg-[#202226] p-2" value={settings.lighting} onChange={e=>edit({lighting:e.target.value==="studio"?"studio":"scene"})}><option value="scene">Exported scene lights</option><option value="studio">Studio lighting</option></select></label>}
        {!status&&counts.lights===0&&<p className="text-white/60">No exported lights. Using a neutral studio lighting rig.</p>}
        <label>Exposure · {settings.exposure.toFixed(1)}<input className="w-full accent-acid" type="range" min=".2" max="3" step=".1" value={settings.exposure} onChange={e=>edit({exposure:Number(e.target.value)})}/></label>
        <label>Environment reflections · {settings.environment.toFixed(2)}<input className="w-full accent-acid" type="range" min="0" max="2" step=".05" value={settings.environment} onChange={e=>edit({environment:Number(e.target.value)})}/></label>
        <label className="flex items-center justify-between">World background <input type="color" value={settings.background} onChange={e=>edit({background:e.target.value})}/></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={settings.shadows} onChange={e=>edit({shadows:e.target.checked})}/> Real-time key-light shadows</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={settings.bloom} onChange={e=>edit({bloom:e.target.checked})}/> Emissive bloom (extra GPU cost)</label>
        </div>
      </aside>
    </div>
    <p className="border-t border-white/10 bg-[#303237] px-3 py-2 text-[11px] text-white/55">Real-time glTF scene preview · Original transforms and exported PBR materials · Scene edits are local to this session, not saved to the GLB.</p>
  </div>;
}
