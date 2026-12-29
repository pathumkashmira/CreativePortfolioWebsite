import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createParticleBuffers,fillParticles,MAX_PARTICLES,type ParticleSettings,type ParticleValues} from './particleSimulation';
type Props={settings:ParticleSettings;values:ParticleValues;time:number;grid:boolean;frame:number};
export default function ParticleViewport(props:Props){
  const host=useRef<HTMLDivElement>(null),latest=useRef(props),request=useRef<()=>void>(()=>{}),[error,setError]=useState('');
  useEffect(()=>{latest.current=props;request.current();},[props]);
  useEffect(()=>{
    const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{setError('WebGL unavailable. Graph editing remains available.');return;}
    const canvas=renderer.domElement;canvas.className='block h-full w-full touch-none';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Interactive 3D particles. Drag to orbit and scroll to zoom.');el.appendChild(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
    const scene=new THREE.Scene();scene.background=new THREE.Color('#101416');const camera=new THREE.PerspectiveCamera(45,1,.05,1000);camera.position.set(6,4,7);
    const controls=new OrbitControls(camera,canvas);controls.target.set(0,1,0);controls.minDistance=.25;controls.maxDistance=400;controls.update();
    const buffers=createParticleBuffers(),geo=new THREE.BufferGeometry(),lines=new THREE.BufferGeometry();
    const positions=new THREE.BufferAttribute(buffers.positions,3).setUsage(THREE.DynamicDrawUsage),trailPositions=new THREE.BufferAttribute(buffers.trails,3).setUsage(THREE.DynamicDrawUsage),colors=new THREE.BufferAttribute(new Float32Array(MAX_PARTICLES*3),3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position',positions);geo.setAttribute('color',colors);lines.setAttribute('position',trailPositions);
    const sprite=document.createElement('canvas');sprite.width=sprite.height=32;const ctx=sprite.getContext('2d');if(ctx){const grad=ctx.createRadialGradient(16,16,0,16,16,16);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.4,'rgba(255,255,255,.9)');grad.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,32,32);}
    const texture=ctx?new THREE.CanvasTexture(sprite):undefined;
    const mat=new THREE.PointsMaterial({size:.055,vertexColors:true,map:texture??null,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});const lineMat=new THREE.LineBasicMaterial({color:0xaaff77,transparent:true,opacity:.25,depthWrite:false,blending:THREE.AdditiveBlending});
    const points=new THREE.Points(geo,mat),trails=new THREE.LineSegments(lines,lineMat);points.frustumCulled=false;trails.frustumCulled=false;scene.add(points,trails);
    const floor=new THREE.GridHelper(10,20,0x52645a,0x303a36);scene.add(floor);
    const color=new THREE.Color();let disposed=false,lost=false,visible=true,raf=0,framed=-1,last:Props|undefined;
    function draw(){raf=0;if(disposed||lost||!visible||document.hidden)return;const p=latest.current;
      if(last?.settings!==p.settings||last?.values!==p.values||last?.time!==p.time){fillParticles(buffers,p.settings,p.values,p.time);for(let i=0;i<buffers.count;i++){color.setHSL(p.values.hue/360,.85,.22+.45*buffers.life[i]);colors.setXYZ(i,color.r,color.g,color.b);}positions.needsUpdate=true;colors.needsUpdate=true;trailPositions.needsUpdate=true;geo.setDrawRange(0,buffers.count);lines.setDrawRange(0,buffers.trailVertices);mat.size=p.values.size;lineMat.color.setHSL(p.values.hue/360,.75,.52);last=p;}
      floor.visible=p.grid;
      if(framed!==p.frame){framed=p.frame;const box=new THREE.Box3();for(let i=0;i<buffers.count;i++)box.expandByPoint(new THREE.Vector3().fromArray(buffers.positions,i*3));const center=box.getCenter(new THREE.Vector3()),size=Math.max(2,box.getSize(new THREE.Vector3()).length());controls.target.copy(center);const d=size*.7/Math.tan(Math.min(camera.fov*Math.PI/360,Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)));camera.position.copy(center).add(new THREE.Vector3(1,.65,1).normalize().multiplyScalar(Math.min(380,d)));controls.update();}
      renderer.render(scene,camera);
    }
    function schedule(){if(!disposed&&!lost&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(draw);}
    function resize(){if(disposed||lost)return;const w=Math.max(1,el!.clientWidth),h=Math.max(1,el!.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();schedule();}
    const ro=new ResizeObserver(resize);ro.observe(el);const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();});io.observe(el);
    const onLost=(e:Event)=>{e.preventDefault();lost=true;cancelAnimationFrame(raf);raf=0;setError('Graphics context interrupted. Waiting for recovery.');};const onRestore=()=>{lost=false;last=undefined;setError('');resize();};
    canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestore);controls.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);request.current=schedule;resize();
    return()=>{disposed=true;request.current=()=>{};cancelAnimationFrame(raf);ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',schedule);canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestore);controls.removeEventListener('change',schedule);controls.dispose();geo.dispose();lines.dispose();mat.dispose();lineMat.dispose();texture?.dispose();floor.geometry.dispose();for(const m of Array.isArray(floor.material)?floor.material:[floor.material])m.dispose();renderer.dispose();canvas.remove();};
  },[]);
  return <div className="relative aspect-[4/3] min-h-56 overflow-hidden rounded-lg bg-[#101416]"><div ref={host} className="absolute inset-0"/><p className="pointer-events-none absolute left-3 top-3 rounded bg-black/60 px-2 py-1 font-mono text-[10px] text-white/80">{props.values.count} PARTICLES / ORBIT</p>{error&&<p role="status" className="absolute inset-x-3 bottom-3 rounded bg-black/90 p-3 text-xs">{error}</p>}</div>;
}

