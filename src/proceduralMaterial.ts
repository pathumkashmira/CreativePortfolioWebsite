// Fixed, trusted GLSL. CMS data can only update bounded uniforms, never shader source.
export const materialVertexHeader='varying vec3 labObjectPosition;';
export const materialFragmentHeader=`
varying vec3 labObjectPosition;
uniform float labEnabled, labPattern, labScale, labPhase, labThreshold, labEmission;
uniform vec3 labLow, labHigh;
float labHash(vec3 p){p=fract(p*0.3183099+vec3(.13,.27,.39));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float labNoise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(labHash(i),labHash(i+vec3(1,0,0)),f.x),mix(labHash(i+vec3(0,1,0)),labHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(labHash(i+vec3(0,0,1)),labHash(i+vec3(1,0,1)),f.x),mix(labHash(i+vec3(0,1,1)),labHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float labCells(vec3 p){
  vec3 cell=floor(p),f=fract(p);float nearest=4.;
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec3 o=vec3(float(x),float(y),float(z)),q=cell+o;
    vec3 r=o+vec3(labHash(q),labHash(q+vec3(9,17,3)),labHash(q+vec3(5,2,29)))-f;
    nearest=min(nearest,dot(r,r));
  }
  return clamp(sqrt(nearest),0.,1.);
}
float labFactor(vec3 p){
  p=p*labScale+vec3(labPhase*.23,labPhase*.11,-labPhase*.17);
  float f=0.;
  if(labPattern<.5)f=labNoise(p)*.7+labNoise(p*2.13)*.3;
  else if(labPattern<1.5)f=labCells(p);
  else f=.5+.5*sin(p.x+p.y*.72+sin(p.z)*.65);
  return smoothstep(labThreshold-.18,labThreshold+.18,f);
}
`;
export const materialMapCode=`
#include <map_fragment>
float labMask=0.;
if(labEnabled>.5){labMask=labFactor(labObjectPosition);diffuseColor.rgb=mix(labLow,labHigh,labMask); }
`;
export const materialEmissionCode=`
#include <emissivemap_fragment>
if(labEnabled>.5){totalEmissiveRadiance+=labHigh*labMask*labEmission;}
`;
export function applyMaterialShader(vertex:string,fragment:string){
  return {vertexShader:vertex.replace('#include <common>','#include <common>\n'+materialVertexHeader).replace('#include <begin_vertex>','#include <begin_vertex>\nlabObjectPosition=position;'),fragmentShader:fragment.replace('#include <common>','#include <common>\n'+materialFragmentHeader).replace('#include <map_fragment>',materialMapCode).replace('#include <emissivemap_fragment>',materialEmissionCode)};
}

