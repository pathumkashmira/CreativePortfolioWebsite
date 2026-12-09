import { defaultContent, merge, type Content } from "./content";
export const BACKUP_FORMAT = "pethum-portfolio-content-v1";
export function encodeBackup(content: Content) { return JSON.stringify({format:BACKUP_FORMAT, exportedAt:new Date().toISOString(), content},null,2); }
const object = (v:unknown): v is Record<string,unknown> => !!v && typeof v === "object" && !Array.isArray(v);
function validate(value:unknown, sample:unknown, path:string) {
  if (Array.isArray(sample)) {
    if (!Array.isArray(value)) throw new Error(`${path} must be a list`);
    if (sample.length) value.forEach((v,i)=>validate(v,sample[0],`${path}[${i}]`));
    else if (value.some(v=>v===null)) throw new Error(`${path} contains null entries`);
  } else if (object(sample)) {
    if (!object(value)) throw new Error(`${path} must be an object`);
    for(const [k,v] of Object.entries(sample)) if(Object.prototype.hasOwnProperty.call(value,k)) validate(value[k],v,`${path}.${k}`);
  } else if (sample !== undefined && typeof value !== typeof sample) throw new Error(`${path} has an invalid type`);
}
export function parseBackup(raw:string):Content {
  if(raw.length>2_000_000) throw new Error("Backup file too large");
  const doc:unknown=JSON.parse(raw);
  if(!object(doc)||doc.format!==BACKUP_FORMAT||!object(doc.content)) throw new Error("Choose a portfolio content backup JSON file.");
  const data=doc.content;
  for(const k of Object.keys(defaultContent)) if(k!=="labMedia"&&!Object.prototype.hasOwnProperty.call(data,k)) throw new Error(`Backup missing ${k}`);
  for(const k of ["__proto__","constructor","prototype"]) if(Object.prototype.hasOwnProperty.call(data,k)) throw new Error("Invalid backup key");
  validate(data,defaultContent,"content");
  const fields:Record<string,string[]>={works:["title","year","description","polygons","renderer","image","category","visible","featured"],categories:["id","name","description","layout"],sections:["id","label","title","accent","intro","show"],tools:["name","use"],ventures:["name","subtitle","description","period","video"],links:["label","url"],collaborations:["name","relationship","description","logo","logoBackground","website","visible"],testimonials:["name"],labModels:["name"]};
  for(const [k,keys] of Object.entries(fields)) for(const item of data[k] as unknown[]) if(!object(item)||keys.some(key=>!Object.prototype.hasOwnProperty.call(item,key)||typeof item[key]!==(["visible","featured","show"].includes(key)?"boolean":"string"))) throw new Error(`Invalid ${k} entry`);
  for(const k of ["hero","profile","theme","seo","contact","blog","showreel","resources"]) {const obj=(defaultContent as unknown as Record<string,unknown>)[k];if(object(obj)&&object(data[k]))for(const key of Object.keys(obj))if(!(k === "profile" && key === "aboutPortrait") && !Object.prototype.hasOwnProperty.call(data[k],key))throw new Error(`Backup missing ${k}.${key}`);}
  if(JSON.stringify(data).length>600_000) throw new Error("Content exceeds publishing limit");
  return merge(data as Partial<Content>);
}
