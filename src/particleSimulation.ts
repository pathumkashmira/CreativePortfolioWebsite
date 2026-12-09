export const particleEmitters=['point','ring','plane'] as const;
export type ParticleEmitter=typeof particleEmitters[number];
export const particleFields=['count','lifetime','velocity','gravity','wind','turbulence','spread','size','hue','trail'] as const;
export type ParticleField=typeof particleFields[number];
export const particleRanges:Record<ParticleField,[number,number,number]>={count:[1,800,500],lifetime:[.2,8,3],velocity:[0,5,2],gravity:[-4,4,-.65],wind:[-3,3,.35],turbulence:[0,2,.35],spread:[0,1,.65],size:[.02,.15,.055],hue:[0,360,95],trail:[0,1,.35]};
export type ParticleSettings={emitter:ParticleEmitter;seed:number;bindings:Record<ParticleField,string>};
export type ParticleValues=Record<ParticleField,number>;
export const MAX_PARTICLES=800, TRAIL_SEGMENTS=5;
export function boundParticle(k:ParticleField,v:number){const [min,max,d]=particleRanges[k];const n=Math.max(min,Math.min(max,Number.isFinite(v)?v:d));return k==='count'?Math.round(n):n;}
export function parseParticles(raw:unknown,seen:Set<string>):ParticleSettings|null{
  if(!raw||typeof raw!=='object')return null;const p=raw as Partial<ParticleSettings>;
  if(!particleEmitters.includes(p.emitter as ParticleEmitter)||!Number.isInteger(p.seed)||p.seed!<0||p.seed!>1000000||!p.bindings||!particleFields.every(k=>typeof p.bindings![k]==='string'&&seen.has(p.bindings![k])))return null;
  return {emitter:p.emitter!,seed:p.seed!,bindings:Object.fromEntries(particleFields.map(k=>[k,p.bindings![k]])) as ParticleSettings['bindings']};
}
export function createParticleBuffers(){return {positions:new Float32Array(MAX_PARTICLES*3),life:new Float32Array(MAX_PARTICLES),trails:new Float32Array(MAX_PARTICLES*TRAIL_SEGMENTS*6),count:0,trailVertices:0};}
export type ParticleBuffers=ReturnType<typeof createParticleBuffers>;
function hash(n:number){n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;}
/** Analytic ballistic particles with bounded sinusoidal displacement. Instantaneous settings apply to the entire preview, not integrated force history. */
export function fillParticles(out:ParticleBuffers,settings:ParticleSettings,values:ParticleValues,time:number){
  const v=Object.fromEntries(particleFields.map(k=>[k,boundParticle(k,values[k])])) as ParticleValues;
  const t=Math.max(0,Math.min(60,Number.isFinite(time)?time:0));let cursor=0;
  for(let i=0;i<v.count;i++){
    // Stagger births so the first frame is populated. A cycle changes the seeded launch direction.
    const clock=t/v.lifetime+i/v.count,cycle=Math.floor(clock),age=(clock-cycle)*v.lifetime;
    const key=(Math.imul(i+1,73856093)^Math.imul(cycle+1,19349663)^settings.seed)>>>0;
    const angle=hash(key)*Math.PI*2,spread=hash(key+1)*v.spread,phase=hash(key+2)*Math.PI*2;
    const radius=settings.emitter==='ring'?1.1:0;
    const x=settings.emitter==='plane'?(hash(key+3)-.5)*3:radius*Math.cos(angle);
    const z=settings.emitter==='plane'?(hash(key+4)-.5)*3:radius*Math.sin(angle);
    const vx=Math.cos(angle)*spread*v.velocity,vz=Math.sin(angle)*spread*v.velocity,vy=Math.sqrt(Math.max(0,1-spread*spread))*v.velocity;
    const write=(buffer:Float32Array,index:number,a:number)=>{
      buffer[index]=x+vx*a+.5*v.wind*a*a+v.turbulence*(Math.sin(phase+2*a)-Math.sin(phase));
      buffer[index+1]=vy*a+.5*v.gravity*a*a+v.turbulence*.4*(Math.sin(phase+3*a)-Math.sin(phase));
      buffer[index+2]=z+vz*a+v.turbulence*(Math.cos(phase+2*a)-Math.cos(phase));
    };
    write(out.positions,i*3,age);out.life[i]=1-age/v.lifetime;
    const length=Math.min(age,v.trail*v.lifetime);
    if(length>0.00001)for(let j=0;j<TRAIL_SEGMENTS;j++){
      write(out.trails,cursor,age-length*j/TRAIL_SEGMENTS);write(out.trails,cursor+3,age-length*(j+1)/TRAIL_SEGMENTS);cursor+=6;
    }
  }
  out.count=v.count;out.trailVertices=cursor/3;return out;
}
