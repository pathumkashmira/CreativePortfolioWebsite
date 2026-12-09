import { useEffect, useRef } from "react";
import { appliesMaterialOverride, type CameraView, type LabStats, type Mode, type ViewerActions, type ViewerSettings, type MaterialChoice, type MaterialSettings, type LabPart } from "./LabModes";
import type { Configuration } from "./productConfiguration";
import * as THREE from "three";
import { loadModel } from "./modelLoader";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

function disposeSource(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    geometries.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
  });
  for (const m of materials) {
    for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v);
    m.dispose();
  }
  for (const g of geometries) g.dispose();
  for (const t of textures) t.dispose();
}

/** Sample the normalized static GLB surface, weighted by triangle area. */
function makeParticles(root: THREE.Object3D, color: string, count: number) {
  const entries: { geometry: THREE.BufferGeometry; area: number }[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3();
  const instance = new THREE.Matrix4();
  let total = 0;
  const samplingMaterial = new THREE.MeshBasicMaterial();
  root.updateMatrixWorld(true);
  function add(mesh: THREE.Mesh, matrix: THREE.Matrix4) {
    const geometry = mesh.geometry.clone().applyMatrix4(matrix);
    const pos = geometry.getAttribute("position"), ix = geometry.getIndex();
    if (!pos || pos.count < 3) { geometry.dispose(); return; }
    let area = 0;
    const n = ix ? ix.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      a.fromBufferAttribute(pos, ix ? ix.getX(i) : i);
      b.fromBufferAttribute(pos, ix ? ix.getX(i+1) : i+1);
      c.fromBufferAttribute(pos, ix ? ix.getX(i+2) : i+2);
      const value = ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() / 2;
      if (Number.isFinite(value)) area += value;
    }
    if (area > 0) { entries.push({ geometry, area }); total += area; }
    else geometry.dispose();
  }
  try {
    root.traverseVisible(o => {
      if (!(o instanceof THREE.Mesh) || !o.geometry.getAttribute("position")) return;
      if (o instanceof THREE.InstancedMesh) {
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, instance); add(o, o.matrixWorld.clone().multiply(instance)); }
      } else add(o, o.matrixWorld);
    });
    if (!total) throw new Error("No sampleable mesh surface.");
    const positions = new Float32Array(count * 3);
    const p = new THREE.Vector3(), normal = new THREE.Vector3();
    let used = 0, cumulative = 0;
    for (const entry of entries) {
      cumulative += entry.area;
      const end = Math.min(count, Math.round(cumulative / total * count));
      if (end <= used) continue;
      if (!entry.geometry.getAttribute("normal")) entry.geometry.computeVertexNormals();
      const sampler = new MeshSurfaceSampler(new THREE.Mesh(entry.geometry, samplingMaterial)).build();
      for (; used < end; used++) { sampler.sample(p, normal); p.addScaledVector(normal, .004); p.toArray(positions, used * 3); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({ color, size: .019, sizeAttenuation: true, transparent: true, opacity: .94, depthTest: true, depthWrite: true });
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <alphatest_fragment>", "if (length(gl_PointCoord - vec2(0.5)) > 0.48) discard;\n#include <alphatest_fragment>");
    };
    return new THREE.Points(geometry, material);
  } finally { for (const entry of entries) entry.geometry.dispose(); samplingMaterial.dispose(); }
}

export default function Viewer({ url, accent, mode, settings, materialSettings, configuration, actions, onStatus, onStats, onMaterials, onParts, onSelection, allowParts }: { url: string; accent: string; mode: Mode; settings: ViewerSettings; materialSettings: MaterialSettings; configuration?: Configuration; actions: React.MutableRefObject<ViewerActions | null>; onStatus: (status: string) => void; onStats: (stats: LabStats | null) => void; onMaterials: (materials: MaterialChoice[]) => void; onParts: (parts: LabPart[]) => void; onSelection: (id: string) => void; allowParts: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  const settingsRef = useRef(settings);
  const materialRef = useRef(materialSettings);
  const configurationRef = useRef(configuration);
  const refreshMaterial = useRef<(() => void) | null>(null);
  useEffect(() => { materialRef.current = materialSettings; configurationRef.current = configuration; refreshMaterial.current?.(); }, [materialSettings, configuration]);
  useEffect(() => { settingsRef.current = settings; actions.current?.settings(settings); }, [settings, actions]);
  useEffect(() => { modeRef.current = mode; actions.current?.mode(mode); }, [mode, actions]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { onStatus("WebGL is unavailable on this device. Try another browser or device."); return; }
    let disposed = false, root: THREE.Group | null = null;
    let points: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> | null = null;
    let ready = false;
    let radius = 1.95;
    let contextLost = false;
    let onscreen = true;
    let frame = 0;
    let previousTime = 0;
    let dragging = false;
    const original = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    const parts = new Map<string, { name: string; meshes: THREE.Mesh[]; triangles: number }>();
    const initialVisibility = new Map<THREE.Mesh, boolean>();
    const explosion = new Map<THREE.Mesh, { position: THREE.Vector3; offset: THREE.Vector3 }>();
    let selectedPart = "";
    let isolatedPart = "";
    let outline: THREE.Box3Helper | null = null;
    const editable = new Map<THREE.MeshStandardMaterial, { id: string; clone?: THREE.MeshStandardMaterial }>();
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .01, 100);
    const clay = new THREE.MeshStandardMaterial({ color: 0xb7bdc1, roughness: .85, metalness: 0 });
    const wire = new THREE.MeshBasicMaterial({ color: accent, wireframe: true });
    const edgeSurface = new THREE.MeshBasicMaterial({color:0x15191b,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
    const edgeMaterial = new THREE.LineBasicMaterial({color:accent});
    const edgeLines = new Map<THREE.Mesh,THREE.LineSegments>();
    const depth = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute("aria-label", "Interactive 3D model; drag to rotate, pinch or scroll to zoom");
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false; controls.enablePan = true; controls.minDistance = 1.4; controls.maxDistance = 16;
    scene.add(new THREE.HemisphereLight(0xe9f5ff, 0x4c5058, 2.3));
    const key = new THREE.DirectionalLight(0xffffff, 3); key.position.set(4, 5, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xd4e7ff, 2); rim.position.set(-4, 2, -4); scene.add(rim);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = new RoomEnvironment();
    const envTarget = pmrem.fromScene(environment, .04); environment.dispose(); pmrem.dispose();
    scene.environment = envTarget.texture;
    const grid = new THREE.GridHelper(8, 16, 0x657269, 0x303936);
    grid.visible = false;
    scene.add(grid);
    const draw = () => { if (!disposed && !contextLost && !document.hidden) renderer.render(scene, camera); };
    const view = (preset: CameraView) => {
      const vFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const half = Math.min(vFov, Math.atan(Math.tan(vFov) * camera.aspect));
      const distance = Math.max(4.6, radius * 1.08 / Math.sin(half));
      controls.target.set(0, 0, 0); controls.minDistance = 1.4; controls.maxDistance = Math.max(16, distance * 2);
      // These presets refer to the GLB world axes, not inferred product orientation.
      const direction = preset === "Front" ? [0, 0, 1] : preset === "Side" ? [1, 0, 0] : preset === "Top" ? [0, 1, .0001] : [3, 1.9, 5];
      camera.position.set(direction[0], direction[1], direction[2]).normalize().multiplyScalar(distance);
      controls.update(); draw();
    };
    const reset = () => view("Perspective");
    const clearOutline = () => { if (outline) { scene.remove(outline); outline.geometry.dispose(); (outline.material as THREE.Material).dispose(); outline = null; } };
    const partBounds = (id: string) => {
      const box = new THREE.Box3();
      for (const mesh of parts.get(id)?.meshes ?? []) if (mesh.visible) box.union(new THREE.Box3().setFromObject(mesh));
      return box;
    };
    const selectPart = (id: string) => {
      clearOutline(); selectedPart = parts.has(id) ? id : "";
      const box = partBounds(selectedPart);
      if (parts.size > 1 && !box.isEmpty() && modeRef.current !== "Particles") { outline = new THREE.Box3Helper(box, new THREE.Color(accent)); scene.add(outline); }
      onSelection(selectedPart); draw();
    };
    const focusPart = (id: string) => {
      const box = partBounds(id); if (box.isEmpty()) return;
      const center = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
      const half = Math.min(THREE.MathUtils.degToRad(camera.fov / 2), Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
      const distance = Math.max(.12, r * 1.2 / Math.sin(half));
      const direction = camera.position.clone().sub(controls.target).normalize();
      controls.minDistance = Math.min(1.4, distance * .2); controls.target.copy(center); camera.position.copy(center).addScaledVector(direction, distance); controls.update(); draw();
    };
    const resize = () => { const w = Math.max(el.clientWidth, 1), h = Math.max(el.clientHeight, 1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (!ready) reset(); else draw(); };
    const observer = new ResizeObserver(resize); observer.observe(el); resize();
    controls.addEventListener("change", draw);
    // Clone only editable material instances, never textures or geometry.
    // Original mesh assignments remain available for a lossless reset.
    const solidMaterial = (material: THREE.Material): THREE.Material => {
      if (!(material instanceof THREE.MeshStandardMaterial)) return material;
      const entry = editable.get(material);
      if (!entry) return material;
      const overrides = configurationRef.current;
      const configured = overrides?.[entry.id];
      const next = overrides ? (configured ? { target: entry.id, ...configured } : null) : materialRef.current;
      if (!next || !appliesMaterialOverride(next, entry.id)) return material;
      const copy = entry.clone ?? (entry.clone = material.clone());
      copy.color.copy(material.color);
      if (next.color !== null && /^#[0-9a-f]{6}$/i.test(next.color)) copy.color.set(next.color);
      copy.metalness = next.metalness !== null && Number.isFinite(next.metalness) ? THREE.MathUtils.clamp(next.metalness, 0, 1) : material.metalness;
      copy.roughness = next.roughness !== null && Number.isFinite(next.roughness) ? THREE.MathUtils.clamp(next.roughness, 0, 1) : material.roughness;
      return copy;
    };
    const applySolidMaterials = () => {
      if (!root || disposed || contextLost || modeRef.current !== "Solid") return;
      for (const [mesh, material] of original) mesh.material = Array.isArray(material) ? material.map(solidMaterial) : solidMaterial(material);
      draw();
    };
    refreshMaterial.current = applySolidMaterials;
    const explode = (amount: number) => {
      if (!ready || !root || disposed || contextLost || !explosion.size) return;
      const value = THREE.MathUtils.clamp(Number.isFinite(amount) ? amount : 0, 0, 1);
      for (const [mesh, info] of explosion) mesh.position.copy(info.position).addScaledVector(info.offset, value);
      root.updateMatrixWorld(true);
      if (selectedPart) selectPart(selectedPart); else draw();
    };
    const applyMode = (next: Mode) => {
      if (!root || disposed || contextLost) return;
      try {
        if (next === "Particles") explode(0);
        if (next === "Particles" && !points) { points = makeParticles(root, accent, el.clientWidth < 700 ? 30000 : 100000); points.frustumCulled = false; points.renderOrder = 1; scene.add(points); }
        for (const [mesh, material] of original) {
          const supported=!(mesh instanceof THREE.SkinnedMesh)&&!(mesh instanceof THREE.InstancedMesh)&&!mesh.morphTargetInfluences?.length;
          if(next==="Feature edges"&&supported&&!edgeLines.has(mesh)){
            const edges=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 12),edgeMaterial);mesh.add(edges);edgeLines.set(mesh,edges);
          }
          const line=edgeLines.get(mesh);if(line)line.visible=next==="Feature edges";
          mesh.material = next === "Clay" ? clay : next === "Wireframe" ? wire : next === "Feature edges" ? supported?edgeSurface:wire : next === "Particles" ? depth : material;
        }
        if (points) points.visible = next === "Particles";
        if (next === "Solid") applySolidMaterials();
        if (selectedPart) selectPart(selectedPart);
        onStatus(""); draw();
      } catch { onStatus("Particle sampling failed for this model. Try Solid, Clay or Wireframe."); }
    };
    const isolatePart = (id: string) => {
      if (!ready) return;
      const next = parts.has(id) ? id : "";
      if (next === isolatedPart) return;
      explode(0);
      isolatedPart = next;
      for (const [key, entry] of parts) for (const mesh of entry.meshes) mesh.visible = isolatedPart ? key === isolatedPart : (initialVisibility.get(mesh) ?? true);
      if (points) { scene.remove(points); points.geometry.dispose(); points.material.dispose(); points = null; }
      applyMode(modeRef.current); selectPart(isolatedPart); if (isolatedPart) focusPart(isolatedPart); else reset();
    };
    const ray = new THREE.Raycaster();
    let down: {x:number;y:number} | null = null;
    const pointerDown = (e: PointerEvent) => { down = e.isPrimary && e.button === 0 ? {x:e.clientX,y:e.clientY} : null; };
    const pointerUp = (e: PointerEvent) => {
      if (!down || !e.isPrimary || Math.hypot(e.clientX-down.x,e.clientY-down.y)>5 || !ready || !allowParts || parts.size < 2) { down=null; return; }
      down=null; const r=renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1, -(e.clientY-r.top)/r.height*2+1),camera);
      const hit=ray.intersectObjects([...parts.values()].flatMap(p=>p.meshes).filter(o=>o.visible),false)[0];
      selectPart(hit ? [...parts].find(([,p])=>p.meshes.some(o=>o===hit.object))?.[0] ?? "" : "");
    };
    renderer.domElement.addEventListener("pointerdown",pointerDown); renderer.domElement.addEventListener("pointerup",pointerUp);
    const zoom = (factor: number) => { const offset = camera.position.clone().sub(controls.target); offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance)); camera.position.copy(controls.target).add(offset); controls.update(); draw(); };
    const orbit = (direction: number) => { const offset = camera.position.clone().sub(controls.target); offset.applyAxisAngle(new THREE.Vector3(0,1,0), direction * Math.PI / 12); camera.position.copy(controls.target).add(offset); controls.update(); draw(); };
    const stopRotation = () => { if (frame) cancelAnimationFrame(frame); frame = 0; previousTime = 0; };
    const canRotate = () => ready && !disposed && !contextLost && !document.hidden && onscreen && !dragging && settingsRef.current.rotating;
    const tick = (now: number) => {
      frame = 0;
      if (!canRotate()) { previousTime = 0; return; }
      const delta = previousTime ? Math.min((now - previousTime) / 1000, .05) : 0;
      previousTime = now;
      if (delta > 0) {
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), delta * .38);
        camera.position.copy(controls.target).add(offset);
        controls.update();
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const syncRotation = () => { if (canRotate()) { if (!frame) frame = requestAnimationFrame(tick); } else stopRotation(); };
    const applySettings = (next: ViewerSettings) => {
      settingsRef.current = next;
      renderer.toneMappingExposure = Math.max(.4, Math.min(2, next.exposure));
      grid.visible = ready && next.grid;
      draw(); syncRotation();
    };
    const visibility = () => { if (!document.hidden) draw(); syncRotation(); };
    document.addEventListener("visibilitychange", visibility);
    const intersection = new IntersectionObserver(entries => { onscreen = !!entries[0]?.isIntersecting; syncRotation(); });
    intersection.observe(el);
    const startDrag = () => { dragging = true; syncRotation(); };
    const endDrag = () => { dragging = false; syncRotation(); };
    controls.addEventListener("start", startDrag); controls.addEventListener("end", endDrag);
    actions.current = { explode, mode: applyMode, reset, zoom, orbit, view, settings: applySettings, selectPart, isolatePart, focusPart };
    const lost = (e: Event) => { e.preventDefault(); contextLost = true; stopRotation(); onStats(null); onMaterials([]); onParts([]); onStatus("Graphics context lost. Close and reopen the lab to retry."); };
    renderer.domElement.addEventListener("webglcontextlost", lost);
    onStats(null);
    onMaterials([]);
    onParts([]); onSelection("");
    onStatus("Loading 3D model…");
    loadModel(url, event => { if (!disposed && !contextLost && event.total > 0) onStatus(event.loaded >= event.total ? `Decoding 3D model…` : `Loading 3D model… ${Math.min(99,Math.round(event.loaded/event.total*100))}%`); }).then(gltf => {
      if (disposed || contextLost) { disposeSource(gltf.scene); return; }
      const source = gltf.scene;
      source.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(source), size = bounds.getSize(new THREE.Vector3());
      const max = Math.max(size.x, size.y, size.z);
      if (bounds.isEmpty() || !Number.isFinite(max) || max <= 0) { disposeSource(source); throw new Error("Empty model"); }
      const center = bounds.getCenter(new THREE.Vector3());
      root = new THREE.Group(); root.scale.setScalar(3 / max); root.position.copy(center).multiplyScalar(-3 / max); root.add(source); scene.add(root);
      root.traverse(o => { if (o instanceof THREE.Mesh) original.set(o, o.material); });
      if (!original.size) throw new Error("No mesh found");
      const uniqueMaterials = new Set<THREE.Material>();
      let meshes = 0, vertices = 0, triangles = 0;
      root.traverseVisible(o => {
        if (!(o instanceof THREE.Mesh)) return;
        const count = o instanceof THREE.InstancedMesh ? o.count : 1;
        const positions = o.geometry.getAttribute("position")?.count ?? 0;
        const elements = o.geometry.getIndex()?.count ?? positions;
        meshes += 1;
        vertices += positions * count;
        const tris = Math.floor(elements / 3) * count;
        triangles += tris;
        if (allowParts) {
          // A glTF node may contain several material primitives. Treat it as one authored object.
          let owner: THREE.Object3D | null = o;
          while (owner && gltf.parser.associations.get(owner)?.nodes === undefined) owner = owner.parent;
          const nodeIndex = owner ? gltf.parser.associations.get(owner)?.nodes : undefined;
          const id = nodeIndex === undefined ? `mesh-${o.uuid}` : `node-${nodeIndex}`;
          const entry: { name: string; meshes: THREE.Mesh[]; triangles: number } = parts.get(id) ?? { name: owner?.name || o.name || `Object ${parts.size + 1}`, meshes: [], triangles: 0 };
          entry.meshes.push(o); entry.triangles += tris; parts.set(id, entry); initialVisibility.set(o, o.visible);
        }
        for (const material of Array.isArray(o.material) ? o.material : [o.material]) uniqueMaterials.add(material);
      });
      // Static independent mesh primitives only. Skip skins, instances, animations, nested mesh trees and singular parents.
      root.updateMatrixWorld(true);
      const allMeshes = [...parts.values()].flatMap(p=>p.meshes);
      const canExplode = parts.size > 1 && !gltf.animations.length && allMeshes.every(mesh=>{
        if (mesh instanceof THREE.SkinnedMesh || mesh instanceof THREE.InstancedMesh || !mesh.parent || Math.abs(mesh.parent.matrixWorld.determinant()) < 1e-14) return false;
        let parent: THREE.Object3D|null=mesh.parent; while(parent){if(parent instanceof THREE.Mesh)return false; parent=parent.parent;} return true;
      });
      if(canExplode){let i=0; for(const entry of parts.values()){
        const box=new THREE.Box3(); for(const mesh of entry.meshes)box.union(new THREE.Box3().setFromObject(mesh));
        const center=box.getCenter(new THREE.Vector3()); const direction=center.clone(); if(direction.lengthSq()<.00001)direction.set(Math.cos(i*2.4),.35,Math.sin(i*2.4));direction.normalize().multiplyScalar(1.4); i++;
        for(const mesh of entry.meshes){const parent=mesh.parent!;const delta=parent.worldToLocal(center.clone().add(direction)).sub(parent.worldToLocal(center.clone()));explosion.set(mesh,{position:mesh.position.clone(),offset:delta});}
      }}
      onParts([...parts].map(([id, entry]) => ({ id, name: entry.name, triangles: entry.triangles, explodable: canExplode })));
      // GLTFLoader synthesizes a default PBR material for unassigned primitives.
      // Offer editing only for material definitions explicitly authored in the GLB.
      const authored = new Set<THREE.Material>();
      const definitions = gltf.parser.json.materials ?? [];
      for (const material of uniqueMaterials) {
        const mapping = gltf.parser.associations.get(material);
        if (mapping?.materials !== undefined && definitions[mapping.materials]) authored.add(material);
      }
      const choices: MaterialChoice[] = [];
      for (const material of uniqueMaterials) {
        if (!(material instanceof THREE.MeshStandardMaterial) || !authored.has(material)) continue;
        const id = `material-${choices.length + 1}`;
        editable.set(material, { id });
        choices.push({ id, name: `${String(choices.length + 1).padStart(2, "0")} · ${material.name || "Unnamed material"}` });
      }
      onMaterials(choices);
      radius = size.length() * 1.5 / max;
      grid.position.y = (bounds.min.y - center.y) * 3 / max - .025;
      ready = true; reset(); applyMode(modeRef.current); applySettings(settingsRef.current);
      onStats({ meshes, vertices, triangles, materials: uniqueMaterials.size });
    }).catch(error => { if (!disposed && !contextLost) { console.warn("3D Lab model skipped", error); onStatus("Could not load this GLB. Use a static, uncompressed model and try again."); } });
    return () => {
      disposed = true; stopRotation(); clearOutline(); renderer.domElement.removeEventListener("pointerdown",pointerDown); renderer.domElement.removeEventListener("pointerup",pointerUp); actions.current = null; refreshMaterial.current = null; observer.disconnect(); intersection.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      controls.removeEventListener("start", startDrag); controls.removeEventListener("end", endDrag); controls.removeEventListener("change", draw); controls.dispose();
      grid.geometry.dispose(); for (const material of Array.isArray(grid.material) ? grid.material : [grid.material]) material.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      for (const [mesh, material] of original) mesh.material = material;
      for (const entry of editable.values()) entry.clone?.dispose();
      editable.clear();
      if (root) disposeSource(root);
      if (points) { points.geometry.dispose(); points.material.dispose(); }
      for(const line of edgeLines.values()){line.removeFromParent();line.geometry.dispose();}edgeMaterial.dispose();edgeSurface.dispose();
      clay.dispose(); wire.dispose(); depth.dispose(); envTarget.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    };
  }, [url, accent, actions, onStatus, onStats, onMaterials, onParts, onSelection, allowParts]);
  return <div className="absolute inset-0" ref={host} />;
}
