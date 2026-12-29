import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {GeometrySettings,MaterialValues} from './labExperiments';
import {applyMaterialShader} from './proceduralMaterial';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createSurface,fillSurface,type GeometryValues} from './proceduralGeometry';

type Props={settings:GeometrySettings;values:GeometryValues;shading:"solid"|"quads"|"triangles";grid:boolean;frame:number;material?:MaterialValues};
export default function GeometryViewport(props:Props){
  const host=useRef<HTMLDivElement>(null),latest=useRef(props),request=useRef<()=>void>(()=>{}),[error,setError]=useState('');
  useEffect(()=>{latest.current=props;request.current();},[props.settings,props.values,props.shading,props.grid,props.frame,props.material]);
  useEffect(()=>{
    const el=host.current;if(!el)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{setError('WebGL is unavailable on this device. The graph and recorded output remain accessible.');return;}
    let disposed=false,lost=false,visible=true,raf=0,layoutKey='',frame=-1,geometry:THREE.BufferGeometry|undefined,surface:ReturnType<typeof createSurface>|undefined,lastValues:GeometryValues|undefined;
    const scene=new THREE.Scene();scene.background=new THREE.Color('#101416');
    const camera=new THREE.PerspectiveCamera(43,1,.05,80);
    const canvas=renderer.domElement;canvas.className='block h-full w-full touch-none';canvas.style.touchAction='none';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Interactive procedural 3D surface; drag to orbit, scroll to zoom');el.appendChild(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
    const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.minDistance=1.2;controls.maxDistance=16;
    function resetCamera(){camera.position.set(4.8,3.5,5.5);controls.target.set(0,0,0);controls.update();}
    resetCamera();
    const mat=new THREE.MeshStandardMaterial({color:0x9ad45a,roughness:.38,metalness:.26,side:THREE.DoubleSide});
    // Shader is shared across presets; uniform changes do not recompile it.
    const uniforms={labEnabled:{value:0},labPattern:{value:0},labScale:{value:5},labPhase:{value:0},labThreshold:{value:.5},labEmission:{value:0},labLow:{value:new THREE.Color('#192333')},labHigh:{value:new THREE.Color('#b9ef62')}};
    if(latest.current.material){
      mat.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);Object.assign(shader,applyMaterialShader(shader.vertexShader,shader.fragmentShader));};
      mat.customProgramCacheKey=()=> 'creative-lab-material-v1';
    }
    let environment:THREE.WebGLRenderTarget|undefined,environmentAttempted=false;
    // Only allocate a studio reflection environment for shader studies, not legacy geometry.
    function ensureEnvironment(){if(environment)return;const pmrem=new THREE.PMREMGenerator(renderer);const room=new RoomEnvironment();try{environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;}finally{room.dispose();pmrem.dispose();}}
    const mesh=new THREE.Mesh(new THREE.BufferGeometry(),mat);geometry=mesh.geometry;scene.add(mesh);
    const edgeMat=new THREE.LineBasicMaterial({color:0xc6ff8a});
    const edgeMesh=new THREE.LineSegments(new THREE.BufferGeometry(),edgeMat);scene.add(edgeMesh);
    const floor=new THREE.GridHelper(8,16,0x45534f,0x273030);floor.position.y=-1.2;scene.add(floor);
    scene.add(new THREE.HemisphereLight(0xffffff,0x495662,2));
    const key=new THREE.DirectionalLight(0xfff2df,3);key.position.set(4,6,3);scene.add(key);
    const rim=new THREE.DirectionalLight(0xa5c7ff,2);rim.position.set(-4,2,-3);scene.add(rim);
    function draw(){raf=0;if(disposed||lost||!visible||document.hidden)return;
      const p=latest.current,k=`${p.settings.shape}:${p.settings.resolution}`;
      if(k!==layoutKey){layoutKey=k;surface=createSurface(p.settings);geometry?.dispose();geometry=new THREE.BufferGeometry();geometry.setIndex(new THREE.BufferAttribute(surface.indices,1));geometry.setAttribute('position',new THREE.BufferAttribute(surface.positions,3).setUsage(THREE.DynamicDrawUsage));mesh.geometry=geometry;edgeMesh.geometry.dispose();edgeMesh.geometry=new THREE.BufferGeometry();edgeMesh.geometry.setAttribute('position',geometry.attributes.position);edgeMesh.geometry.setIndex(new THREE.BufferAttribute(surface.edges,1));lastValues=undefined;}
      if(surface&&geometry&&(!lastValues||lastValues.radius!==p.values.radius||lastValues.amplitude!==p.values.amplitude||lastValues.frequency!==p.values.frequency||lastValues.rotation!==p.values.rotation)){fillSurface(surface,p.values);geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();edgeMesh.geometry.computeBoundingSphere();lastValues=p.values;}
      mat.color.setHSL(p.values.hue/360,.72,.48);
      const m=p.material;uniforms.labEnabled.value=m&&p.shading==='solid'?1:0;
      if(m&&p.shading==='solid'){
        if(!environmentAttempted){environmentAttempted=true;try{ensureEnvironment();}catch{/* direct studio lights remain available */}}
        scene.environment=environment?.texture??null;
        uniforms.labPattern.value=m.pattern==='noise'?0:m.pattern==='voronoi'?1:2;uniforms.labScale.value=m.scale;uniforms.labPhase.value=m.phase;uniforms.labThreshold.value=m.threshold;uniforms.labEmission.value=m.emission;uniforms.labLow.value.set(m.low);uniforms.labHigh.value.set(m.high);mat.metalness=m.metallic;mat.roughness=m.roughness;
      }else{scene.environment=null;mat.metalness=.26;mat.roughness=.38;}
      mat.wireframe=p.shading==='triangles';mat.polygonOffset=p.shading==='quads';mat.polygonOffsetFactor=1;mat.polygonOffsetUnits=1;edgeMesh.visible=p.shading==='quads';floor.visible=p.grid;
      if(frame!==p.frame){frame=p.frame;resetCamera();}
      renderer.render(scene,camera);
    }
    function schedule(){if(!disposed&&!lost&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(draw);}
    function resize(){if(disposed||lost)return;const w=Math.max(1,el!.clientWidth),h=Math.max(1,el!.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();schedule();}
    const ro=new ResizeObserver(resize);ro.observe(el);
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();});io.observe(el);
    const onLost=(e:Event)=>{e.preventDefault();lost=true;cancelAnimationFrame(raf);raf=0;setError('Graphics context interrupted. Waiting for browser recovery.');};
    const onRestore=()=>{lost=false;setError('');resize();schedule();};
    canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestore);controls.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);request.current=schedule;resize();
    return()=>{disposed=true;request.current=()=>{};cancelAnimationFrame(raf);ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',schedule);controls.removeEventListener('change',schedule);controls.dispose();canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestore);geometry?.dispose();mat.dispose();edgeMesh.geometry.dispose();edgeMat.dispose();floor.geometry.dispose();for(const m of Array.isArray(floor.material)?floor.material:[floor.material])m.dispose();environment?.dispose();renderer.dispose();canvas.remove();};
  },[]);
  return <div className="relative aspect-[4/3] min-h-56 overflow-hidden rounded-lg bg-[#101416]"><div ref={host} className="absolute inset-0"/>{error&&<p role="status" className="absolute inset-x-3 bottom-3 rounded bg-black/90 p-3 text-xs text-white/80">{error}</p>}<p className="pointer-events-none absolute left-3 top-3 rounded bg-black/60 px-2 py-1 font-mono text-[10px] text-white/80">ORBIT / PROCEDURAL MESH</p></div>;
}

