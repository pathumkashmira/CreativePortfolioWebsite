import type {GeometrySettings, evaluateGraph} from './labExperiments';
export type GeometryValues=ReturnType<typeof evaluateGraph>;
export type SurfaceLayout={settings:GeometrySettings;cols:number;rows:number;indices:Uint16Array;edges:Uint16Array;positions:Float32Array};
const limit=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,Number.isFinite(n)?n:lo));
// No arbitrary code or unbounded geometry allocation is accepted from a graph.
export function createSurface(settings:GeometrySettings):SurfaceLayout {
  const resolution=Math.round(limit(settings.resolution,12,64));
  const closed=settings.shape==='torus';
  const cols=resolution+(closed?0:1),rows=closed?Math.max(12,Math.round(resolution/2)):settings.shape==='ribbon'?13:resolution+1;
  const cellCols=closed?cols:cols-1,cellRows=closed?rows:rows-1;
  const indices=new Uint16Array(cellCols*cellRows*6);let k=0;
  for(let j=0;j<cellRows;j++)for(let i=0;i<cellCols;i++){
    const a=j*cols+i,b=j*cols+(i+1)%cols,c=((j+1)%rows)*cols+i,d=((j+1)%rows)*cols+(i+1)%cols;
    indices.set([a,c,b,b,c,d],k);k+=6;
  }
  const edges=new Uint16Array((rows*cellCols+cols*cellRows)*2);k=0;
  for(let j=0;j<rows;j++)for(let i=0;i<cellCols;i++){edges[k++]=j*cols+i;edges[k++]=j*cols+(i+1)%cols;}
  for(let i=0;i<cols;i++)for(let j=0;j<cellRows;j++){edges[k++]=j*cols+i;edges[k++]=((j+1)%rows)*cols+i;}
  return {settings:{...settings,resolution},cols,rows,indices,edges,positions:new Float32Array(cols*rows*3)};
}
export function fillSurface(surface:SurfaceLayout,values:GeometryValues):Float32Array {
  const {settings,cols,rows,positions}=surface,closed=settings.shape==='torus';
  const r=.65+limit(values.radius,12,100)*.012,amp=limit(values.amplitude,-50,50)/50,freq=Math.round(limit(values.frequency,1,24)),phase=limit(values.rotation,-1000,1000);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=i/(closed?cols:cols-1),v=j/(closed?rows:rows-1);let x:number,y:number,z:number;
    if(settings.shape==='torus'){
      const a=u*Math.PI*2,b=v*Math.PI*2,tube=.29*(1+.55*amp*Math.sin(a*freq+phase+b*2));
      x=(r+tube*Math.cos(b))*Math.cos(a);y=tube*Math.sin(b)+.13*amp*Math.sin(a*freq+phase);z=(r+tube*Math.cos(b))*Math.sin(a);
    }else if(settings.shape==='wave'){
      x=(u-.5)*r*2.1;z=(v-.5)*r*2.1;y=.65*amp*Math.sin(u*Math.PI*2*freq/3+phase)*Math.cos(v*Math.PI*2*freq/3-phase*.7);
    }else{
      const twist=(u-.5)*Math.PI*freq/2+phase,w=(v-.5)*(.5+r*.35);
      x=(u-.5)*r*2.4;y=w*Math.cos(twist)+.3*amp*Math.sin(u*Math.PI*2+phase);z=w*Math.sin(twist)+.3*amp*Math.cos(u*Math.PI*2+phase);
    }
    const k=(j*cols+i)*3;positions[k]=x;positions[k+1]=y;positions[k+2]=z;
  }
  return positions;
}

