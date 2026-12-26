import { useEffect, useRef } from "react";
import { nextShape, morphProgress } from "./particleMotion";
import * as THREE from "three";
import { loadModel } from "./modelLoader";
import { makeWalker, makeWalkerTrail, type WalkerShape } from "./ParticleWalker";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type HeroVariant = "liquid" | "particles" | "knot" | "particle-cinema";
type PointerState = { x: number; y: number; speed: number; active: boolean; pulse?: { x: number; y: number; id: number } };
type Rig = { update: (t: number, scroll: number, m: PointerState) => void; dispose: () => void; setDensity?: (ratio: number) => void };

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

function stars(scene: THREE.Scene, color: number) {
  const n = 800, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = 5 + Math.random() * 8, t = Math.random() * 6.283, p = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t), r * Math.cos(p)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color, size: 0.03, transparent: true, opacity: 0.7 });
  const pts = new THREE.Points(g, m);
  scene.add(pts);
  return pts;
}

/** Liquid iridescent blob: noise-displaced sphere shaded per-fragment, with orbiting shards */
function liquid(scene: THREE.Scene, accent: number): Rig {
  const uniforms = { uTime: { value: 0 }, uStrength: { value: 0.4 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uStrength; varying vec3 vPos; varying float vN;
      ${NOISE}
      void main(){
        float n = snoise(normal*1.25 + uTime*0.28);
        float n2 = snoise(position*2.4 - uTime*0.45);
        float d = (n*0.42 + n2*0.1) * (0.55 + uStrength);
        vN = d;
        vec3 p = position + normal*d;
        vec4 mv = modelViewMatrix*vec4(p,1.0);
        vPos = mv.xyz;
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec3 vPos; varying float vN;
      vec3 pal(float t){ return 0.5+0.5*cos(6.28318*(vec3(1.0,1.0,1.0)*t+vec3(0.0,0.33,0.67))); }
      void main(){
        vec3 nrm = normalize(cross(dFdx(vPos), dFdy(vPos)));
        vec3 V = normalize(-vPos);
        float fres = pow(1.0 - max(dot(nrm,V),0.0), 2.2);
        vec3 L = normalize(vec3(-0.5,0.8,0.7));
        float diff = max(dot(nrm,L),0.0);
        float spec = pow(max(dot(reflect(-L,nrm),V),0.0), 48.0);
        vec3 base = pal(vN*1.6 + fres*0.9 + uTime*0.06);
        vec3 col = base*(0.25+0.75*diff) + fres*pal(fres+uTime*0.1+0.4)*0.9 + spec;
        gl_FragColor = vec4(col,1.0);
      }`,
  });
  uniforms.uTime.value = 0;
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 48), mat);
  const group = new THREE.Group();
  group.add(blob);

  const ringMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.55 });
  const rings = [3.0, 3.6].map((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 8, 220), ringMat);
    m.rotation.x = 1.1 + i * 0.5;
    m.rotation.y = i * 0.7;
    group.add(m);
    return m;
  });
  const shardGeo = new THREE.OctahedronGeometry(0.16, 0);
  const shardMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.8 });
  const shards = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(shardGeo, shardMat);
    group.add(m);
    return { m, a: (i / 9) * 6.283, r: 2.6 + (i % 3) * 0.45, s: 0.25 + (i % 4) * 0.08, y: (i % 5) - 2 };
  });
  scene.add(group);
  const st = stars(scene, 0x3df0ff);

  return {
    update(t, scroll, m) {
      uniforms.uTime.value = t;
      uniforms.uStrength.value += (Math.min(m.speed * 6, 1) - uniforms.uStrength.value + 0.15) * 0.06;
      blob.rotation.y = t * 0.12;
      rings.forEach((r, i) => (r.rotation.z = t * (0.2 + i * 0.15)));
      shards.forEach((s) => {
        const a = s.a + t * s.s;
        s.m.position.set(Math.cos(a) * s.r, s.y * 0.35 + Math.sin(t + s.a) * 0.2, Math.sin(a) * s.r);
        s.m.rotation.set(t * s.s, t * 0.6, 0);
      });
      group.rotation.y += (m.x * 0.5 - group.rotation.y) * 0.04;
      group.rotation.x += (m.y * 0.35 - group.rotation.x) * 0.04;
      group.position.y = Math.sin(t * 0.7) * 0.12 + scroll * 1.5;
      group.scale.setScalar(1 - scroll * 0.25);
      st.rotation.y = t * 0.015;
    },
    dispose() { blob.geometry.dispose(); mat.dispose(); ringMat.dispose(); shardGeo.dispose(); shardMat.dispose(); st.geometry.dispose(); },
  };
}

/** Automatic Vite asset discovery. Put GLB files in src/assets/models/. */
const bundledModels = import.meta.glob<string>("./assets/models/**/*.glb", {
  eager: true, query: "?url", import: "default",
});

/** Optional: list exact filenames here if models are in public/models/ instead. */
const PUBLIC_MODELS: { file: string; yaw?: number; pitch?: number; roll?: number }[] = [
  // { file: "cam.glb", yaw: -25 },
  // { file: "headset.glb", yaw: 15 },
  // { file: "bottle.glb" },
  // { file: "cute angel pendant.glb" },
  // { file: "car.glb", yaw: 35 },
];

/** Optional per-file orientation corrections for bundled models (degrees). */
const MODEL_ROTATIONS: Record<string, { yaw?: number; pitch?: number; roll?: number }> = {
  // "car.glb": { yaw: 35 },
};

type ModelShape = { pos: Float32Array; normal: Float32Array; shell: THREE.Group; angle: number; walker?: WalkerShape; release?: () => void };

/** Sample actual GLB mesh surfaces and morph between models, not approximations. */
function particles(scene: THREE.Scene, accent: number, renderer: THREE.WebGLRenderer, mobile: boolean, onReady: () => void, modelUrls?: readonly string[], walkerUrl?: string): Rig {
  const N = mobile ? 24000 : 80000;
  let seed = 7189, disposed = false;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const group = new THREE.Group(); scene.add(group);
  const shapes: ModelShape[] = [], loaded: ModelShape[] = [];
  const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, depthTest: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
  const na = new THREE.Vector3(), nb = new THREE.Vector3(), nc = new THREE.Vector3();
  function lowerBound(cdf: Float64Array | number[], value: number) {
    let lo = 0, hi = cdf.length - 1;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (cdf[mid] <= value) lo = mid + 1; else hi = mid; }
    return lo;
  }
  function makeShape(parts: THREE.BufferGeometry[], angle = 0): ModelShape {
    const bounds = new THREE.Box3();
    const entries: { geo: THREE.BufferGeometry; cdf: Float64Array }[] = [];
    const totals: number[] = []; let total = 0;
    for (const geo of parts) {
      const p = geo.getAttribute("position"), ix = geo.getIndex();
      if (!p || p.count < 3) continue;
      if (!geo.getAttribute("normal")) geo.computeVertexNormals();
      geo.computeBoundingBox(); if (geo.boundingBox) bounds.union(geo.boundingBox);
      const count = Math.floor((ix ? ix.count : p.count) / 3), cdf = new Float64Array(count);
      let area = 0;
      for (let i = 0; i < count; i++) {
        const j = i * 3;
        a.fromBufferAttribute(p, ix ? ix.getX(j) : j);
        b.fromBufferAttribute(p, ix ? ix.getX(j + 1) : j + 1);
        c.fromBufferAttribute(p, ix ? ix.getX(j + 2) : j + 2);
        const ar = ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() * .5;
        if (Number.isFinite(ar)) area += ar;
        cdf[i] = area;
      }
      if (area > 0) { total += area; totals.push(total); entries.push({ geo, cdf }); }
    }
    if (!entries.length || bounds.isEmpty()) throw new Error("No sampleable mesh surfaces");
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const scale = 4.4 / Math.max(size.x, size.y, size.z, .001);
    if (!Number.isFinite(scale)) throw new Error("Invalid model bounds");
    const pos = new Float32Array(N * 3), normal = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const pick = (i + rand()) / N * total;
      const e = lowerBound(totals, pick), { geo, cdf } = entries[e];
      const p = geo.getAttribute("position"), n = geo.getAttribute("normal"), ix = geo.getIndex();
      const j = lowerBound(cdf, pick - (e ? totals[e - 1] : 0)) * 3;
      const ia = ix ? ix.getX(j) : j, ib = ix ? ix.getX(j + 1) : j + 1, ic = ix ? ix.getX(j + 2) : j + 2;
      a.fromBufferAttribute(p, ia); b.fromBufferAttribute(p, ib); c.fromBufferAttribute(p, ic);
      na.fromBufferAttribute(n, ia); nb.fromBufferAttribute(n, ib); nc.fromBufferAttribute(n, ic);
      const u = Math.sqrt(rand()), v = rand(), wa = 1-u, wb = u*(1-v), wc = u*v;
      na.multiplyScalar(wa).addScaledVector(nb, wb).addScaledVector(nc, wc).normalize();
      a.multiplyScalar(wa).addScaledVector(b, wb).addScaledVector(c, wc).sub(center).multiplyScalar(scale).addScaledVector(na, .009);
      a.toArray(pos, i*3); na.toArray(normal, i*3);
    }
    for (let i=N-1;i>0;i--) { const j=Math.floor(rand()*(i+1)); for(let k=0;k<3;k++){const x=i*3+k,y=j*3+k; [pos[x],pos[y]]=[pos[y],pos[x]]; [normal[x],normal[y]]=[normal[y],normal[x]];} }
    const shell = new THREE.Group(); shell.position.copy(center).multiplyScalar(-scale); shell.scale.setScalar(scale);
    for (const geo of parts) { const m = new THREE.Mesh(geo, depthMat); m.renderOrder=-10; shell.add(m); }
    shell.visible = false; group.add(shell);
    const shape = { pos, normal, shell, angle }; shapes.push(shape); return shape;
  }
  // Temporary, clean geometric placeholders only while real files load.
  const fallback = [makeShape([new THREE.SphereGeometry(2,64,48)]),makeShape([new THREE.TorusKnotGeometry(1.3,.45,160,24)],.2)];
  let current = fallback[0], next = fallback[1];
  const bundledSources = Object.entries(bundledModels).sort(([a],[b]) => a.localeCompare(b)).map(([path,url]) => ({ url, ...(MODEL_ROTATIONS[path.split("/").pop() || ""] || {}) }));
  const candidates: { url: string; yaw?: number; pitch?: number; roll?: number; walk?: boolean }[] = [
    ...(modelUrls ? modelUrls.map(url => bundledSources.find(source => source.url === url) ?? { url }) : bundledSources),
    ...PUBLIC_MODELS.map(({file,...rotation}) => ({ url: `${import.meta.env.BASE_URL}models/${file.split("/").map(encodeURIComponent).join("/")}`, ...rotation })),
  ];
  const modelSources = [...new Map(candidates.filter(source => source.url !== walkerUrl).map(source => [source.url, source])).values()];
  // Put the walker after the first product, then continue through the other products.
  if (walkerUrl) modelSources.splice(Math.min(1, modelSources.length), 0, {url:walkerUrl,walk:true});
  function releaseSource(root: THREE.Object3D) {
    const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
    root.traverse(o => { if (o instanceof THREE.Mesh) { geometries.add(o.geometry); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m=>materials.add(m)); } });
    for (const m of materials) { for (const value of Object.values(m)) if(value instanceof THREE.Texture) textures.add(value); m.dispose(); }
    textures.forEach(t=>t.dispose()); geometries.forEach(g=>g.dispose());
  }
  // A failed or stalled remote model must not permanently block the rest of the queue.
  function loadWithDeadline(url: string) {
    return new Promise<Awaited<ReturnType<typeof loadModel>>>((resolve, reject) => {
      let expired = false;
      const timer = window.setTimeout(() => { expired = true; reject(new Error("Model load timed out")); }, 45000);
      loadModel(url).then(gltf => {
        window.clearTimeout(timer);
        if (expired) releaseSource(gltf.scene); else resolve(gltf);
      }, error => { window.clearTimeout(timer); if (!expired) reject(error); });
    });
  }
  async function loadModels() {
    for (const source of modelSources) {
      if (disposed) return;
      let root: THREE.Object3D | undefined;
      const parts: THREE.BufferGeometry[] = [];
      let retained = false;
      try {
        // Avoid downloading a queue of decorative models while the visitor is elsewhere.
        while (!disposed && (document.hidden || renderer.domElement.getBoundingClientRect().bottom <= 0 || renderer.domElement.getBoundingClientRect().top >= window.innerHeight)) await new Promise<void>(resolve => setTimeout(resolve, 750));
        if (disposed) return;
        const gltf = await loadWithDeadline(source.url); root = gltf.scene;
        if (disposed) continue;
        if (source.walk) {
          const walker = makeWalker(root, gltf.animations, N, depthMat, rand);
          const ownedRoot = root;
          const shape: ModelShape = {...walker, walker, release:()=>{walker.dispose();releaseSource(ownedRoot);}};
          group.add(shape.shell); shapes.push(shape); loaded.push(shape); root = undefined;
          onReady(); continue;
        }
        // A complete scene or animated character is not a static product silhouette.
        // Exclude even legacy/auto assets if they contain authored cameras/lights/animation.
        let fullScene = gltf.cameras.length > 0 || gltf.animations.length > 0;
        root.traverse(o => { if (o instanceof THREE.Light || o instanceof THREE.Camera) fullScene = true; });
        if (fullScene) continue;
        root.updateMatrixWorld(true);
        const correction = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(source.pitch ?? 0), THREE.MathUtils.degToRad(source.yaw ?? 0), THREE.MathUtils.degToRad(source.roll ?? 0)));
        root.traverse(o => {
          if (!(o instanceof THREE.Mesh) || !o.geometry.getAttribute("position")) return;
          // Bake each mesh's world transform, preserving GLB component placement.
          if (o instanceof THREE.InstancedMesh) {
            const instance = new THREE.Matrix4();
            for(let i=0;i<o.count;i++){o.getMatrixAt(i,instance);parts.push(o.geometry.clone().applyMatrix4(correction.clone().multiply(o.matrixWorld).multiply(instance)));}
          } else parts.push(o.geometry.clone().applyMatrix4(correction.clone().multiply(o.matrixWorld)));
        });
        loaded.push(makeShape(parts)); retained = true;
        onReady();
      } catch (error) { console.warn("Particle model skipped:", source.url, error); }
      finally { if (!retained) parts.forEach(g=>g.dispose()); if(root) releaseSource(root); }
      // Yield between models so the UI can paint.
      await new Promise<void>(resolve=>setTimeout(resolve,1250));
    }
    if (!disposed && !loaded.length) console.warn("No GLB particle models loaded. Check src/assets/models or PUBLIC_MODELS in Hero3D.tsx.");
  }
  const g=new THREE.BufferGeometry(),fromAttr=new THREE.BufferAttribute(new Float32Array(current.pos),3),toAttr=new THREE.BufferAttribute(new Float32Array(next.pos),3),fromNormal=new THREE.BufferAttribute(new Float32Array(current.normal),3),toNormal=new THREE.BufferAttribute(new Float32Array(next.normal),3);
  g.setAttribute('position',fromAttr);g.setAttribute('aNext',toAttr);g.setAttribute('aNormal',fromNormal);g.setAttribute('aNextNormal',toNormal);
  const noise=new Float32Array(N);for(let i=0;i<N;i++)noise[i]=rand();g.setAttribute('aSeed',new THREE.BufferAttribute(noise,1));
  const uniforms={uMix:{value:0},uDpr:{value:renderer.getPixelRatio()},uAccent:{value:new THREE.Color(accent)}};
  const mat=new THREE.ShaderMaterial({uniforms,transparent:true,depthTest:true,depthWrite:true,blending:THREE.NormalBlending,toneMapped:false,
    vertexShader:`attribute vec3 aNext,aNormal,aNextNormal;attribute float aSeed;uniform float uMix,uDpr;varying float vLight,vSeed,vMorph,vFacing;
    void main(){vec3 p=mix(position,aNext,uMix);float burst=sin(uMix*3.14159265);p+=normalize(p+vec3(.001))*burst*(.055+aSeed*.11);vec3 n=normalize(normalMatrix*normalize(mix(aNormal,aNextNormal,uMix)+vec3(.00001)));vec4 mv=modelViewMatrix*vec4(p,1.0);vec3 view=normalize(-mv.xyz);vFacing=dot(n,view);vLight=.24+.76*max(0.0,dot(n,normalize(vec3(-.5,.7,1.0))));vSeed=aSeed;vMorph=burst;gl_Position=projectionMatrix*mv;gl_PointSize=clamp((1.65+aSeed*.80)*8.0/max(-mv.z,1.0),1.1,3.4)*uDpr;}`,
    fragmentShader:`uniform vec3 uAccent;varying float vLight,vSeed,vMorph,vFacing;void main(){float r=length(gl_PointCoord-.5)*2.0;if(r>.91)discard;float facing=smoothstep(-.30,.10,vFacing);if(facing<.02 && vMorph<.03)discard;float alpha=(1.0-smoothstep(.50,.91,r))*mix(.15+.80*facing,.85,vMorph);if(alpha<.10)discard;vec3 col=mix(uAccent,vec3(1.0),.15+vSeed*.22)*mix(.48,1.0,vLight);gl_FragColor=vec4(col,alpha);
    #include <colorspace_fragment>
    }`});
  const pts=new THREE.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=1;group.add(pts);
  const dust=stars(scene,accent);(dust.material as THREE.PointsMaterial).opacity=.22;

  let holdStart = 0, morphStart: number | null = null;
  const hold = 3.3, transition = 1.2, walkHold = 5.2;
  const trail = walkerUrl ? makeWalkerTrail(group, accent, mobile, rand) : undefined;
  let lastPose = -1;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function syncAttributes() {
    fromAttr.array.set(current.pos); toAttr.array.set(next.pos);
    fromNormal.array.set(current.normal); toNormal.array.set(next.normal);
    fromAttr.needsUpdate=toAttr.needsUpdate=fromNormal.needsUpdate=toNormal.needsUpdate=true;
  }
  void loadModels();
  return {update(t,scroll,m){
    if (reduced) {
      if (loaded.length && current !== loaded[0]) { current.shell.visible = false; current = next = loaded[0]; syncAttributes(); }
      morphStart = null;
    } else if (morphStart !== null && t - morphStart >= transition) {
      current.shell.visible = false; current = next; morphStart = null; holdStart = t; lastPose = -1; syncAttributes();
    }
    if (!reduced && morphStart === null && (t - holdStart >= (current.walker ? walkHold : hold) || (loaded.length > 0 && !loaded.includes(current)))) {
      const candidate = nextShape(current, loaded, fallback);
      if (candidate !== current) {
        next = candidate;
        // Reset incoming character to the exact entry pose before morphing.
        next.walker?.pose(0, -.45);
        morphStart = t; syncAttributes();
      }
    }
    const walking = !reduced && !!current.walker && morphStart === null;
    if (walking && (lastPose < 0 || t-lastPose >= 1/(mobile?15:24))) {
      const walkTime = Math.max(0,t-holdStart);
      // Small travel keeps the complete silhouette inside the hero viewport.
      current.walker!.pose(walkTime, loaded.length === 1 ? -.45 : -.45 + .9 * Math.min(1,walkTime/walkHold));
      fromAttr.array.set(current.pos);fromNormal.array.set(current.normal);
      fromAttr.needsUpdate=fromNormal.needsUpdate=true;
      lastPose=t;
    }
    trail?.update(t, walking ? current.pos : undefined);
    const ease = morphStart === null ? 0 : morphProgress(t - morphStart, transition);
    uniforms.uMix.value = ease;
    current.shell.visible = morphStart === null || ease < .015;
    group.rotation.y=THREE.MathUtils.lerp(current.angle,next.angle,ease)+Math.sin(t*.8)*.14+m.x*.12;
    group.rotation.x=-.04+Math.sin(t*.6)*.06+m.y*.07;group.rotation.z=Math.sin(t*.3)*.02;
    group.position.y=.12+Math.sin(t*.8)*.06+scroll*.35;group.scale.setScalar(1-Math.min(scroll,1)*.12);dust.rotation.y=t*.02;
  },dispose(){disposed=true;scene.remove(group,dust);trail?.dispose();for(const s of shapes){if(s.release)s.release();else s.shell.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});}depthMat.dispose();g.dispose();mat.dispose();dust.geometry.dispose();(dust.material as THREE.Material).dispose();}};
}

/** Full-bleed GPU choreography: eight ambient patterns, five hero patterns. */
function particleCinema(scene: THREE.Scene, accent: number, renderer: THREE.WebGLRenderer, mobile: boolean, ambient = false): Rig {
  // Ambient field only: keep hero GLB sampling and non-ambient cinema unchanged.
  const count = ambient ? (mobile ? 22000 : 72000) : (mobile ? 5500 : 16000);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  // Stable random seeds; particles keep their identity during transitions.
  let state = 0x6d2b79f5;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const u = random(), v = random(), w = random(), q = random();
    positions.set([u * 2 - 1, v * 2 - 1, 0], i * 3);
    seeds.set([u, v, w, q], i * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2() },
    uPointerActive: { value: 0 },
    uPointerSpeed: { value: 0 },
    uTrail: { value: new THREE.Vector2() },
    uWake: { value: new THREE.Vector2() },
    uPulse: { value: new THREE.Vector2() },
    uPulseAge: { value: 10 },
    uScrollFlow: { value: 0 },
    uViewport: { value: new THREE.Vector2(1, 1) },
    uScroll: { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uAspect: { value: 1 },
    uAmbient: { value: ambient ? 1 : 0 },
    uAccent: { value: new THREE.Color(accent) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    // Normal alpha blending prevents thousands of overlapping points from
    // adding up to a saturated colour veil across the page.
    blending: ambient ? THREE.NormalBlending : THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime, uScroll, uPixelRatio, uAspect, uAmbient;
      uniform vec2 uMouse, uViewport, uTrail, uWake, uPulse;
      uniform float uPointerActive, uPointerSpeed, uPulseAge, uScrollFlow;
      varying float vAlpha, vWhite, vStreak, vAngle;
      const float TAU = 6.28318530718;
      vec2 field(float mode, vec4 s, float t) {
        float u = s.x, v = s.y, w = s.z;
        vec2 p = vec2(u, v) * 2.0 - 1.0;
        if (mode < 0.5) {
          // Layered horizontal ribbons, spread across the full screen.
          float row = floor(v * 54.0) / 53.0;
          float x = u * 2.2 - 1.1;
          float y = row * 2.12 - 1.06;
          y += sin(x * 6.0 + row * 8.0 + t * 0.55) * 0.12;
          y += cos(x * 3.5 - t * 0.38 + row * 4.0) * 0.07;
          return vec2(x, y + (w - 0.5) * 0.015);
        }
        if (mode < 1.5) {
          // Broad, tilted five-arm galaxy with sparse dust between arms.
          float r = sqrt(u);
          float a = floor(v * 5.0) * TAU / 5.0 + r * 5.5 + t * 0.12;
          a += (w - 0.5) * (0.22 + r * 0.7);
          return vec2(cos(a) * r * 1.28, sin(a) * r * 0.95) + vec2(0.10, 0.03);
        }
        if (mode < 2.5) {
          // Layered digital terrain, with a receding vanishing point.
          float row = floor(v * 60.0) / 59.0;
          float x = (u * 2.0 - 1.0) * (0.42 + row * 1.12);
          float y = 0.85 - row * 2.0;
          y += sin(x * 8.0 + row * 12.0 - t * 0.65) * (0.035 + row * 0.12);
          y += cos(x * 4.0 - t * 0.35 + row * 6.0) * 0.065;
          return vec2(x, y);
        }
        if (mode < 3.5) {
          // Elliptical energy vortex, not a small isolated sphere.
          float r = 0.13 + sqrt(u) * 1.12;
          float a = v * TAU + r * 4.0 + t * (0.25 + 0.15 / (r + 0.2));
          r += sin(a * 6.0 + t * 0.6) * 0.045;
          float yScale = clamp(uAspect * 0.55, 0.72, 1.15);
          return vec2(cos(a) * r, sin(a) * r * yScale) + vec2(0.12, 0.0);
        }
        if (mode < 4.5) {
          // Sparse drifting constellation-like star field.
          return p * 1.10 + vec2(sin(t * 0.22 + v * 14.0), cos(t * 0.18 + u * 12.0)) * 0.035;
        }
        if (mode < 5.5) {
          // Aurora: layered sweeping diagonal silk ribbons.
          float x = u * 2.5 - 1.25;
          float band = floor(v * 38.0) / 37.0;
          return vec2(x, band * 2.1 - 1.05 + 0.30 * sin(x * 3.8 + band * 4.0 + t * 0.48)
            + 0.16 * cos(x * 7.0 - t * 0.32 + band * 2.0) + (w - 0.5) * 0.04);
        }
        if (mode < 6.5) {
          // Radial hyperspace lanes, with continuously moving sparks.
          float a = floor(v * 112.0) / 112.0 * TAU + (w - 0.5) * 0.045;
          float r = sqrt(fract(u + t * (0.035 + w * 0.025))) * 1.46;
          return vec2(cos(a) * r, sin(a) * r * clamp(uAspect, 0.72, 1.45));
        }
        // Two interwoven energy currents, covering the viewport.
        float x = u * 2.4 - 1.2;
        float band = floor(v * 46.0) / 45.0;
        float y = band * 2.1 - 1.05;
        y += sin(x * 5.0 + t * 0.6 + band * 7.0) * 0.18;
        x += cos(y * 5.0 - t * 0.35 + w * 2.0) * 0.17;
        return vec2(x, y);
      }
      void main() {
        float modeCount = mix(5.0, 8.0, uAmbient);
        float duration = mix(6.0, 8.0, uAmbient);
        float cycle = mod(uTime, modeCount * duration);
        float mode = floor(cycle / duration);
        float nextMode = mod(mode + 1.0, modeCount);
        float morph = smoothstep(duration * 0.7, duration, mod(cycle, duration));
        vec2 p = mix(field(mode, aSeed, uTime), field(nextMode, aSeed, uTime), morph);
        // Permanent background dust preserves full-screen coverage in every pattern.
        float dust = step(mix(0.75, 0.56, uAmbient), aSeed.w);
        vec2 drift = position.xy * 1.08 + vec2(sin(uTime * 0.18 + aSeed.y * 19.0), cos(uTime * 0.2 + aSeed.x * 17.0)) * 0.035;
        p = mix(p, drift, dust);
        float interaction = 0.0;
        float shock = 0.0;
        float depth = aSeed.z;
        vStreak = 0.0;
        vAngle = 0.0;
        if (uAmbient > 0.5) {
          // Depth-dependent drift and scroll parallax remain in clip space.
          p += vec2(sin(uTime * 0.23 + aSeed.x * 16.0), cos(uTime * 0.19 + aSeed.y * 17.0)) * (0.008 + depth * 0.035);
          p.y += sin(uScrollFlow * 0.42 + aSeed.x * 3.0) * (0.025 + depth * 0.08);
          p += uMouse * (0.012 + depth * 0.035) * uPointerActive;
          // Use CSS-pixel distances so the interaction stays circular on wide screens.
          vec2 halfViewport = max(uViewport * 0.5, vec2(1.0));
          vec2 deltaPx = (p - uMouse) * halfViewport;
          float d = length(deltaPx);
          float radius = clamp(min(uViewport.x, uViewport.y) * 0.115, 48.0, 90.0);
          float falloff = 1.0 - smoothstep(0.0, radius, d);
          vec2 dir = deltaPx / max(d, 1.0);
          vec2 tangent = vec2(-dir.y, dir.x);
          float ripple = sin(d / radius * TAU * 1.5 - uTime * 5.0 + aSeed.z * 0.45);
          float push = radius * (0.27 + uPointerSpeed * 0.18);
          vec2 offset = (dir * push + tangent * (ripple * 0.10 + 0.08) * radius) * falloff * uPointerActive;
          // Two delayed cursor samples create a trailing wake, not extra draw calls.
          vec2 tail = (p - uTrail) * halfViewport;
          vec2 wake = (p - uWake) * halfViewport;
          float tailD = length(tail), wakeD = length(wake);
          float tailF = (1.0 - smoothstep(0.0, radius * 0.85, tailD)) * uPointerActive;
          float wakeF = (1.0 - smoothstep(0.0, radius * 0.65, wakeD)) * uPointerActive;
          offset += tail / max(tailD, 1.0) * tailF * radius * 0.12;
          offset += wake / max(wakeD, 1.0) * wakeF * radius * 0.07;
          // Click pulse expands across the screen and decays to zero.
          vec2 pulseDelta = (p - uPulse) * halfViewport;
          float pulseD = length(pulseDelta);
          float ringRadius = uPulseAge * 210.0;
          float ringWidth = 10.0 + uPulseAge * 7.0;
          shock = (1.0 - smoothstep(0.0, ringWidth, abs(pulseD - ringRadius))) * (1.0 - smoothstep(0.0, 0.8, uPulseAge));
          offset += pulseDelta / max(pulseD, 1.0) * shock * 16.0;
          p += offset / halfViewport;
          interaction = min(1.0, falloff * uPointerActive + tailF * 0.40 + wakeF * 0.25);
          vStreak = step(0.93, depth) * (0.35 + interaction * 0.5 + shock * 0.15);
          vAngle = atan(dir.y, dir.x + 0.00001);
        } else {
          // Keep the existing non-ambient cinema interaction.
          vec2 delta = p - uMouse;
          p += delta * exp(-dot(delta, delta) * 9.0) * 0.13;
        }
        p.y += min(uScroll, 1.0) * 0.13;
        float leftDim = mix(mix(0.30, 0.85, smoothstep(-1.0, 0.85, p.x)), 0.72, uAmbient);
        float twinkle = 0.72 + 0.28 * sin(uTime * 1.1 + aSeed.z * 57.0);
        float sparkle = step(0.965, aSeed.z);
        vAlpha = (0.20 + aSeed.z * 0.40 + sparkle * 0.22) * leftDim * twinkle * mix(1.0, 0.6, dust) * (1.0 - min(uScroll, 1.0) * 0.35);
        vWhite = smoothstep(0.72, 1.0, aSeed.z);
        vAlpha = min(1.0, vAlpha * (1.0 + interaction * 0.85 + shock * 1.4) * mix(1.0, 1.08, uAmbient));
        gl_Position = vec4(p, 0.0, 1.0);
        gl_PointSize = (1.15 + aSeed.z * 1.15 + sparkle * 1.2 + interaction * 0.85 + uAmbient * (0.65 + depth * 0.7 + vStreak * 3.0 + shock * 1.5)) * uPixelRatio;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent;
      uniform float uAmbient;
      varying float vAlpha, vWhite, vStreak, vAngle;
      void main() {
        vec2 q = gl_PointCoord - vec2(0.5);
        float c = cos(vAngle), s = sin(vAngle);
        vec2 rotated = mat2(c, -s, s, c) * q;
        rotated.y *= 1.0 + vStreak * 2.4;
        float r = length(rotated) * 2.0;
        if (r > 1.0) discard;
        float glow = 1.0 - smoothstep(0.12, 1.0, r);
        vec3 col = mix(uAccent, vec3(1.0), vWhite * 0.8);
        gl_FragColor = vec4(col, vAlpha * glow * mix(1.0, 0.72, uAmbient));
        #include <colorspace_fragment>
      }
    `,
  });
  const points = new THREE.Points(geometry, material);
  // Vertex shader positions are in clip space, not world space.
  points.frustumCulled = false;
  scene.add(points);
  const size = new THREE.Vector2();
  const target = new THREE.Vector2();
  let lastTime = 0;
  let pointerInitialized = false;
  let pulseId = 0;
  let smoothScroll = 0;
  let previousAccent: string | number = "";
  const colourTarget = new THREE.Color();
  return {
    update(t, scroll, mouse) {
      const dt = Math.max(0, Math.min(0.1, t - lastTime));
      lastTime = t;
      uniforms.uTime.value = t;
      uniforms.uScroll.value = ambient ? 0 : scroll;
      target.set(mouse.x, -mouse.y);
      if (ambient) {
        // Smooth strength and position, with no fictitious cursor at the screen center.
        if (mouse.active && (!pointerInitialized || uniforms.uPointerActive.value < 0.02)) {
          uniforms.uMouse.value.copy(target);
          uniforms.uTrail.value.copy(target);
          uniforms.uWake.value.copy(target);
          pointerInitialized = true;
        }
        if (mouse.active) {
          uniforms.uMouse.value.lerp(target, 1 - Math.exp(-dt * 24));
          uniforms.uTrail.value.lerp(uniforms.uMouse.value, 1 - Math.exp(-dt * 9));
          uniforms.uWake.value.lerp(uniforms.uTrail.value, 1 - Math.exp(-dt * 4));
        }
        if (mouse.pulse && mouse.pulse.id !== pulseId) {
          pulseId = mouse.pulse.id;
          uniforms.uPulse.value.set(mouse.pulse.x, -mouse.pulse.y);
          uniforms.uPulseAge.value = 0;
        } else uniforms.uPulseAge.value = Math.min(10, uniforms.uPulseAge.value + dt);
        smoothScroll += (scroll - smoothScroll) * (1 - Math.exp(-dt * 5));
        uniforms.uScrollFlow.value = smoothScroll;
        // A single CSS theme drives both UI and ambient particles. No second palette cycle.
        const liveAccent = document.documentElement.style.getPropertyValue("--color-acid").trim() || document.documentElement.style.getPropertyValue("--site-base-accent").trim() || accent;
        if (liveAccent !== previousAccent) { colourTarget.set(liveAccent); previousAccent = liveAccent; }
        uniforms.uAccent.value.lerp(colourTarget, 1 - Math.exp(-dt * 12));
        const response = 1 - Math.exp(-dt * (mouse.active ? 12 : 5));
        uniforms.uPointerActive.value += ((mouse.active ? 1 : 0) - uniforms.uPointerActive.value) * response;
        uniforms.uPointerSpeed.value += (mouse.speed - uniforms.uPointerSpeed.value) * (1 - Math.exp(-dt * 10));
      } else uniforms.uMouse.value.lerp(target, 0.045);
      renderer.getSize(size);
      uniforms.uViewport.value.copy(size);
      uniforms.uAspect.value = size.x / Math.max(size.y, 1);
    },
    setDensity: ambient ? (ratio) => geometry.setDrawRange(0, Math.max(1, Math.floor(count * ratio))) : undefined,
    dispose() {
      scene.remove(points);
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Original chrome iridescent knot */
function knot(scene: THREE.Scene, accent: number, renderer: THREE.WebGLRenderer): Rig {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 800, clearcoat: 1 });
  const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(1.5, 0.48, 360, 48, 2, 3), mat);
  const wireMat = new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.12 });
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(3.1, 2), wireMat);
  group.add(mesh, wire);
  scene.add(group);
  const l1 = new THREE.PointLight(0xff3d9a, 40, 20); l1.position.set(-4, 2, 4);
  const l2 = new THREE.PointLight(0x3df0ff, 40, 20); l2.position.set(4, -2, 3);
  scene.add(l1, l2);
  const st = stars(scene, 0x3df0ff);
  return {
    update(t, scroll, m) {
      mesh.rotation.set(t * 0.25 + scroll * 2, t * 0.35, 0);
      wire.rotation.set(t * 0.08, -t * 0.12, 0);
      group.rotation.y += (m.x * 0.7 - group.rotation.y) * 0.05;
      group.rotation.x += (m.y * 0.5 - group.rotation.x) * 0.05;
      group.position.y = Math.sin(t * 0.8) * 0.15 + scroll * 1.5;
      group.scale.setScalar(1 - scroll * 0.25);
      st.rotation.y = t * 0.02;
    },
    dispose() { mesh.geometry.dispose(); mat.dispose(); wire.geometry.dispose(); wireMat.dispose(); pmrem.dispose(); st.geometry.dispose(); },
  };
}

export default function Hero3D({ variant = "liquid", accent = "#c6ff3d", ambient = false, modelUrls, walkerUrl }: { variant?: HeroVariant; accent?: string; ambient?: boolean; modelUrls?: readonly string[]; walkerUrl?: string }) {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    const compact = el.clientWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4;
    try { renderer = new THREE.WebGLRenderer({ antialias: !ambient && !compact, alpha: true }); }
    catch { return; } // The rest of the site still works without WebGL.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ambient ? (compact ? 0.85 : 1.15) : compact ? 1 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.z = 8;
    const col = new THREE.Color(accent).getHex();
    const mobile = compact;
    const rig = variant === "particle-cinema" ? particleCinema(scene,col,renderer,mobile,ambient)
      : variant === "particles" ? particles(scene,col,renderer,mobile,()=>{if(reduce)draw();},modelUrls,walkerUrl)
      : variant === "knot" ? knot(scene,col,renderer) : liquid(scene,col);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse: PointerState = { x:0, y:0, speed:0, active:false };
    let elapsed=0, prev=0, raf=0, visible=true;
    const draw = () => {
      const scroll=ambient?window.scrollY/Math.max(window.innerHeight,1):Math.min(window.scrollY/Math.max(window.innerHeight,1),1.5);
      mouse.speed*=0.92;
      rig.update(reduce?0:elapsed,reduce?0:scroll,mouse);
      renderer.render(scene,camera);
    };
    const resize = () => {
      const w=Math.max(el.clientWidth,1),h=Math.max(el.clientHeight,1);
      renderer.setSize(w,h);
      camera.aspect=w/h;
      camera.position.z=w<700?11:8;
      if(variant==="particles") camera.position.z=Math.max(camera.position.z,2.65/(Math.tan(THREE.MathUtils.degToRad(20))*camera.aspect));
      const halfWidth=Math.tan(THREE.MathUtils.degToRad(20))*camera.position.z*camera.aspect;
      scene.position.x=variant!=="particle-cinema"&&w>=900?Math.min(2.6,halfWidth*0.48):0;
      camera.updateProjectionMatrix();draw();
    };
    // Cap decorative render work; elapsed time still drives the original morph timing.
    const interval = 1000 / (ambient ? (compact ? 24 : 40) : compact ? 30 : 60);
    let samples = 0, frameTotal = 0, density = 1, goodWindows = 0;
    let pulseSequence = 0;
    const clearPointer = () => { mouse.active = false; mouse.speed = 0; };
    const tick=(now:number)=>{
      raf=0;
      if(!visible||document.hidden||reduce)return;
      const dt=prev?now-prev:0;
      if(dt>=interval-1||!prev){
        // Reduce the ambient draw range on sustained slow frames, without reallocating buffers.
        if (ambient && dt > 0) {
          samples++; frameTotal += Math.min(dt, 250);
          if (samples >= 30) {
            const average = frameTotal / samples;
            if (average > (compact ? 65 : 48)) {
              density = Math.max(0.25, density * 0.75); goodWindows = 0;
            } else if (average < interval * 1.4) {
              if (++goodWindows >= 4) { density = Math.min(1, density + 0.10); goodWindows = 0; }
            } else goodWindows = 0;
            rig.setDensity?.(density); samples = 0; frameTotal = 0;
          }
        }
        elapsed+=Math.min(dt,100)/1000;prev=now;draw();
      }
      raf=requestAnimationFrame(tick);
    };
    const sync=()=>{if(raf)cancelAnimationFrame(raf);raf=0;prev=0;samples=0;frameTotal=0;goodWindows=0;if(!visible||document.hidden||reduce)clearPointer();if(visible&&!document.hidden&&!reduce)raf=requestAnimationFrame(tick);};
    const onMove=(e:PointerEvent)=>{
      if(reduce||!visible||document.hidden)return;
      // Do not intercept touch scrolling or create a persistent touch hotspot.
      if (ambient && e.pointerType === "touch") { clearPointer(); return; }
      const r=el.getBoundingClientRect();
      const x=(e.clientX-r.left)/Math.max(r.width,1)*2-1,y=(e.clientY-r.top)/Math.max(r.height,1)*2-1;
      if (ambient && (Math.abs(x)>1 || Math.abs(y)>1)) { clearPointer(); return; }
      const distance = ambient ? Math.hypot((x-mouse.x)*r.width/2,(y-mouse.y)*r.height/2)/80 : Math.hypot(x-mouse.x,y-mouse.y)*2;
      mouse.speed=ambient && !mouse.active ? 0 : Math.min(distance,1);
      mouse.x=Math.max(-1,Math.min(1,x));mouse.y=Math.max(-1,Math.min(1,y));mouse.active=true;
    };
    const onPulse = (e: PointerEvent) => {
      if (!ambient || reduce || !visible || document.hidden || e.button !== 0 || !e.isPrimary || e.pointerType === "touch") return;
      // Decorative only: never intercept navigation, forms, or text editing.
      if (e.target instanceof Element && e.target.closest('a, button, input, select, textarea, label, [role="button"], [contenteditable="true"]')) return;
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      mouse.pulse = { x: (e.clientX-r.left)/Math.max(r.width,1)*2-1, y: (e.clientY-r.top)/Math.max(r.height,1)*2-1, id: ++pulseSequence };
    };
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
    observer.observe(el);
    const ro=new ResizeObserver(resize);ro.observe(el);
    window.addEventListener("pointermove",onMove,{passive:true});
    if (ambient) {
      window.addEventListener("pointerdown",onPulse,{passive:true});
      document.documentElement.addEventListener("pointerleave",clearPointer);
      window.addEventListener("pointercancel",clearPointer);
      window.addEventListener("blur",clearPointer);
    }
    document.addEventListener("visibilitychange",sync);
    resize();sync();
    return()=>{cancelAnimationFrame(raf);observer.disconnect();ro.disconnect();window.removeEventListener("pointermove",onMove);window.removeEventListener("pointerdown",onPulse);document.documentElement.removeEventListener("pointerleave",clearPointer);window.removeEventListener("pointercancel",clearPointer);window.removeEventListener("blur",clearPointer);document.removeEventListener("visibilitychange",sync);rig.dispose();renderer.dispose();renderer.domElement.remove();};
  },[variant,accent,ambient,modelUrls,walkerUrl]);
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0" ref={mount}/>;
}
