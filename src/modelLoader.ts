import { MAX_MODEL_BYTES } from "./mediaPolicy";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

// Retain compressed/raw bytes, not mutable scene objects or GPU resources.
// Each viewer parses its own scene and owns its own disposal lifecycle.
const LIMIT = 24 * 1024 * 1024;
const TTL = 120_000;
const cache = new Map<string, { bytes: ArrayBuffer; expires: number; base: string }>();
type Progress = { loaded: number; total: number };
type Download = { bytes: ArrayBuffer; base: string };
const pending = new Map<string, Promise<Download>>();
const listeners = new Map<string, Set<(event: Progress) => void>>();
let cachedBytes = 0;
let draco: DRACOLoader | undefined;
// Two simultaneous fetches and two parses at most, shared across viewers.
export function createModelQueue(limit:number) {
  let running=0;
  const queue: Array<()=>void>=[];
  return function run<T>(task:()=>Promise<T>):Promise<T>{
    return new Promise<T>((resolve,reject)=>{
      const start=()=>{running++; Promise.resolve().then(task).then(resolve,reject).finally(()=>{running--;queue.shift()?.();});};
      if(running<limit)start();else queue.push(start);
    });
  };
}
const fetchQueue=createModelQueue(2), parseQueue=createModelQueue(2);
function remove(key: string) { const item = cache.get(key); if (item) cachedBytes -= item.bytes.byteLength; cache.delete(key); }
function remember(key: string, bytes: ArrayBuffer, base: string) {
  if (bytes.byteLength > LIMIT) return;
  remove(key);
  while (cachedBytes + bytes.byteLength > LIMIT && cache.size) remove(cache.keys().next().value!);
  cache.set(key, { bytes, base, expires: Date.now() + TTL }); cachedBytes += bytes.byteLength;
}
async function downloadBytes(response: Response, notify: (event: Progress)=>void) {
  const total=Number(response.headers.get("content-length"));
  if (Number.isFinite(total) && total>MAX_MODEL_BYTES) {await response.body?.cancel().catch(()=>{});throw new Error("Model exceeds 64 MiB; export a smaller GLB.");}
  if (!response.body) {const bytes=await response.arrayBuffer();if(bytes.byteLength>MAX_MODEL_BYTES)throw new Error("Model exceeds 64 MiB.");return bytes;}
  const reader=response.body.getReader(), chunks: Uint8Array[]=[];
  let loaded=0;
  try {
    for(;;){const {done,value}=await reader.read();if(done)break;loaded+=value.byteLength;
      if(loaded>MAX_MODEL_BYTES){await reader.cancel();throw new Error("Model exceeds 64 MiB; export a smaller GLB.");}
      chunks.push(value);if(total>0&&!response.headers.get("content-encoding"))notify({loaded,total:Math.max(total,loaded)});
    }
  } finally {reader.releaseLock();}
  const result=new Uint8Array(loaded);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.byteLength;}return result.buffer;
}
export async function loadModel(url: string, onProgress?: (event: Progress) => void) {
  const key = new URL(url, document.baseURI).href;
  const now = Date.now();
  for (const [k,v] of cache) if (v.expires <= now) remove(k);
  const hit = cache.get(key);
  let data: { bytes: ArrayBuffer; base: string };
  if (hit) { cache.delete(key); cache.set(key, hit); data = hit; }
  else {
    let callbacks=listeners.get(key);
    if(!callbacks){callbacks=new Set();listeners.set(key,callbacks);}
    if(onProgress)callbacks.add(onProgress);
    let job = pending.get(key);
    if (!job) {
      job = fetchQueue(async () => {
        const response = await fetch(key, { signal: AbortSignal.timeout(40_000) });
        if (!response.ok) throw new Error(`Model request failed (${response.status})`);
        const bytes = await downloadBytes(response,event=>{for(const listener of listeners.get(key)??[]) {try {listener(event);} catch {/* a progress observer cannot break the shared fetch */}}});
        const source = response.url || key;
        const base = /^https?:/i.test(source) ? new URL(".", source).href : document.baseURI;
        // No private or explicitly non-cacheable responses are retained in memory.
        if (!/no-store|private/i.test(response.headers.get("cache-control") || "")) remember(key, bytes, base);
        return { bytes, base };
      });
      pending.set(key, job);
    }
    try { data = await job; } finally { if (onProgress) callbacks.delete(onProgress); if (pending.get(key) === job) { pending.delete(key); listeners.delete(key); } }
  }
  onProgress?.({ loaded: data.bytes.byteLength, total: data.bytes.byteLength });
  // Current Three.js includes local decoder URLs. No third-party decoder CDN.
  draco ??= new DRACOLoader().setWorkerLimit(2);
  const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  // The parser may transfer buffers to a worker; copy retained bytes for isolation.
  return parseQueue(() => loader.parseAsync(data.bytes.slice(0), data.base));
}
