import * as THREE from "three";

// Fixed barycentric surface samples follow the *deformed* mesh, not random limb blobs.
export type WalkerShape = {
  pos: Float32Array; normal: Float32Array; shell: THREE.Group; angle: number;
  pose: (seconds: number, travel: number) => void; dispose: () => void;
};
export function selectWalkClip(clips: readonly THREE.AnimationClip[]) {
  const usable = clips.filter(c => Number.isFinite(c.duration) && c.duration > .05 && c.tracks.length > 0);
  return usable.find(c => /walk/i.test(c.name)) ?? (usable.length === 1 ? usable[0] : undefined);
}
export function makeWalker(root: THREE.Object3D, clips: readonly THREE.AnimationClip[], count: number, depth: THREE.Material, random: () => number): WalkerShape {
  const clip = selectWalkClip(clips);
  if (!clip) throw new Error("Export a named Walk clip (or a single walk animation)");
  const meshes: THREE.Mesh[] = [];
  let skinned = false, vertices = 0, triangles = 0, unsupported = false;
  root.traverseVisible(o => {
    if (o instanceof THREE.Light || o instanceof THREE.Camera || o instanceof THREE.InstancedMesh) unsupported = true;
    if (!(o instanceof THREE.Mesh) || !o.geometry.getAttribute("position")) return;
    const p = o.geometry.getAttribute("position"); vertices += p.count;
    triangles += Math.floor((o.geometry.index?.count ?? p.count) / 3);
    skinned ||= o instanceof THREE.SkinnedMesh;
    meshes.push(o);
  });
  if (unsupported || !skinned || !vertices || vertices > 100000 || triangles > 200000)
    throw new Error("Use a character-only skinned GLB, no scene lights/cameras, <=100k vertices and <=200k triangles");
  const mixer = new THREE.AnimationMixer(root);
  const action = mixer.clipAction(clip).setLoop(THREE.LoopRepeat, Infinity).play();
  const shell = new THREE.Group(); shell.visible = false;
  const temp = new THREE.Vector3();
  const parts = meshes.map(mesh => {
    const n = mesh.geometry.getAttribute("position").count;
    const raw = new Float32Array(n * 3), baked = new Float32Array(n * 3);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(baked, 3).setUsage(THREE.DynamicDrawUsage));
    if (mesh.geometry.index) geom.setIndex(mesh.geometry.index.clone());
    const surface = new THREE.Mesh(geom, depth); surface.frustumCulled = false; surface.renderOrder = -10; shell.add(surface);
    return { mesh, raw, baked, geom };
  });
  const pos = new Float32Array(count * 3), normal = new Float32Array(count * 3);
  const ids = new Uint32Array(count), weightA = new Float32Array(count), weightB = new Float32Array(count);
  const faces: { part: number; a: number; b: number; c: number; cumulative: number }[] = [];
  const bounds = new THREE.Box3(), center = new THREE.Vector3();
  let scale = 1, area = 0;
  function readPose(seconds: number) {
    mixer.setTime(((seconds % clip!.duration) + clip!.duration) % clip!.duration);
    root.updateMatrixWorld(true);
    // getVertexPosition includes morph targets and skeletal deformation in Three.js.
    for (const {mesh, raw} of parts) {
      for (let i = 0; i < raw.length / 3; i++) mesh.getVertexPosition(i, temp).applyMatrix4(mesh.matrixWorld).toArray(raw, i * 3);
    }
  }
  try {
    readPose(0);
    for (const {raw} of parts) for (let i=0;i<raw.length;i+=3) bounds.expandByPoint(temp.fromArray(raw,i));
    bounds.getCenter(center); const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.length()) || size.y < .0001) throw new Error("Invalid character bounds");
    scale = 3.9 / Math.max(size.x, size.y, size.z);
    for (let p=0;p<parts.length;p++) {
      const {mesh,raw}=parts[p], ix=mesh.geometry.index;
      for (let j=0;j+2<(ix?.count ?? raw.length/3);j+=3) {
        const a=(ix?ix.getX(j):j)*3,b=(ix?ix.getX(j+1):j+1)*3,c=(ix?ix.getX(j+2):j+2)*3;
        const x=raw[b]-raw[a],y=raw[b+1]-raw[a+1],z=raw[b+2]-raw[a+2];
        const u=raw[c]-raw[a],v=raw[c+1]-raw[a+1],w=raw[c+2]-raw[a+2];
        const ar=Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)*.5;
        if (ar>0 && Number.isFinite(ar)) { area+=ar; faces.push({part:p,a,b,c,cumulative:area}); }
      }
    }
    if (!faces.length) throw new Error("No character surface");
    for(let i=0;i<count;i++) {
      const pick=(i+random())/count*area; let lo=0,hi=faces.length-1;
      while(lo<hi){const m=(lo+hi)>>>1;if(faces[m].cumulative<=pick)lo=m+1;else hi=m;}
      ids[i]=lo; const u=Math.sqrt(random());weightA[i]=1-u;weightB[i]=u*(1-random());
    }
    // Shuffle once, preserving correspondence across animation frames and morphs.
    for(let i=count-1;i>0;i--){const j=Math.floor(random()*(i+1));for(const a of [ids,weightA,weightB]){const tmp=a[i];a[i]=a[j];a[j]=tmp;}}
  } catch(error) { action.stop(); mixer.uncacheRoot(root); parts.forEach(p=>p.geom.dispose()); throw error; }
  function pose(seconds: number, travel: number) {
    readPose(seconds);
    // Recenter horizontal root motion, retaining vertical body movement and stable scale.
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    for(const {raw} of parts)for(let i=0;i<raw.length;i+=3){minX=Math.min(minX,raw[i]);maxX=Math.max(maxX,raw[i]);minZ=Math.min(minZ,raw[i+2]);maxZ=Math.max(maxZ,raw[i+2]);}
    const cx=(minX+maxX)*.5,cz=(minZ+maxZ)*.5;
    for(const {raw,baked,geom} of parts){for(let i=0;i<raw.length;i+=3){baked[i]=(raw[i]-cx)*scale;baked[i+1]=(raw[i+1]-center.y)*scale;baked[i+2]=(raw[i+2]-cz)*scale+travel;}geom.getAttribute("position").needsUpdate=true;}
    for(let i=0;i<count;i++) {
      const {part,a,b,c}=faces[ids[i]], p=parts[part].baked, wa=weightA[i],wb=weightB[i],wc=1-wa-wb;
      const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
      let nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u; const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      const j=i*3;normal[j]=nx;normal[j+1]=ny;normal[j+2]=nz;
      pos[j]=p[a]*wa+p[b]*wb+p[c]*wc+nx*.012;pos[j+1]=p[a+1]*wa+p[b+1]*wb+p[c+1]*wc+ny*.012;pos[j+2]=p[a+2]*wa+p[b+2]*wb+p[c+2]*wc+nz*.012;
    }
  }
  try { pose(0,-.45); } catch(error) { action.stop();mixer.uncacheRoot(root);parts.forEach(p=>p.geom.dispose());throw error; }
  return {pos,normal,shell,angle:.92,pose,dispose(){action.stop();mixer.uncacheRoot(root);parts.forEach(p=>p.geom.dispose());}};
}

// A bounded wake of released points; never removes particles from the character surface.
export function makeWalkerTrail(parent: THREE.Group, accent: number, compact: boolean, random:()=>number) {
  const count=compact?1100:2600,positions=new Float32Array(count*3),life=new Float32Array(count),velocity=new Float32Array(count*3),ages=new Float32Array(count);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute("aLife",new THREE.BufferAttribute(life,1).setUsage(THREE.DynamicDrawUsage));
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uAccent:{value:new THREE.Color(accent)}},vertexShader:`attribute float aLife; varying float vLife;void main(){vLife=aLife;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(11./max(-mv.z,1.),1.,3.)*aLife+1.;}`,fragmentShader:`uniform vec3 uAccent;varying float vLife;void main(){float r=length(gl_PointCoord-.5)*2.;float alpha=(1.-smoothstep(.2,1.,r))*vLife*.62;if(alpha<.01)discard;gl_FragColor=vec4(uAccent,alpha);\n#include <colorspace_fragment>\n}`});
  const points=new THREE.Points(geometry,material);points.frustumCulled=false;parent.add(points);let cursor=0,carry=0,last:number|null=null;
  return {update(t:number,source?:Float32Array){const dt=last===null?0:Math.max(0,Math.min(.1,t-last));last=t;for(let i=0;i<count;i++){if(life[i]<=0)continue;const j=i*3;ages[i]+=dt;life[i]=Math.max(0,1-ages[i]/1.6);positions[j]+=velocity[j]*dt;positions[j+1]+=velocity[j+1]*dt;positions[j+2]+=velocity[j+2]*dt;}
    if(source){carry+=dt*(compact?560:1400);const n=Math.floor(carry);carry-=n;for(let k=0;k<n;k++){const i=cursor++%count,j=i*3,s=Math.floor(random()*source.length/3)*3;positions[j]=source[s];positions[j+1]=source[s+1];positions[j+2]=source[s+2];velocity[j]=(random()-.5)*.65;velocity[j+1]=(random()-.25)*.42;velocity[j+2]=-.8-random()*1.1;ages[i]=0;life[i]=1;}}else carry=0;
    geometry.getAttribute("position").needsUpdate=true;geometry.getAttribute("aLife").needsUpdate=true;},dispose(){parent.remove(points);geometry.dispose();material.dispose();}};
}
