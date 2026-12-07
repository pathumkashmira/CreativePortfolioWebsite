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
function remove(key: string) { const item = cache.get(key); if (item) cachedBytes -= item.bytes.byteLength; cache.delete(key); }
function remember(key: string, bytes: ArrayBuffer, base: string) {
  if (bytes.byteLength > LIMIT) return;
  remove(key);
  while (cachedBytes + bytes.byteLength > LIMIT && cache.size) remove(cache.keys().next().value!);
  cache.set(key, { bytes, base, expires: Date.now() + TTL }); cachedBytes += bytes.byteLength;
}
async function downloadBytes(response: Response, notify: (event: Progress)=>void) {
  const total=Number(response.headers.get("content-length"));
  // Only buffer progress chunks for moderate, known-length unencoded responses.
  // Large or unknown responses use the browser's native buffer path.
  if (!response.body || !Number.isSafeInteger(total) || total<=0 || total>LIMIT || response.headers.get("content-encoding")) return response.arrayBuffer();
  const reader=response.body.getReader(), chunks: Uint8Array[]=[];
  let loaded=0;
  try { for(;;){const {done,value}=await reader.read();if(done)break;chunks.push(value);loaded+=value.byteLength;notify({loaded,total:Math.max(total,loaded)});} }
  finally {reader.releaseLock();}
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
      job = (async () => {
        const response = await fetch(key, { signal: AbortSignal.timeout(40_000) });
        if (!response.ok) throw new Error(`Model request failed (${response.status})`);
        const bytes = await downloadBytes(response,event=>{for(const listener of listeners.get(key)??[]) listener(event);});
        const source = response.url || key;
        const base = /^https?:/i.test(source) ? new URL(".", source).href : document.baseURI;
        // No private or explicitly non-cacheable responses are retained in memory.
        if (!/no-store|private/i.test(response.headers.get("cache-control") || "")) remember(key, bytes, base);
        return { bytes, base };
      })();
      pending.set(key, job);
    }
    try { data = await job; } finally { if (onProgress) callbacks.delete(onProgress); if (pending.get(key) === job) { pending.delete(key); listeners.delete(key); } }
  }
  onProgress?.({ loaded: data.bytes.byteLength, total: data.bytes.byteLength });
  // Current Three.js includes local decoder URLs. No third-party decoder CDN.
  draco ??= new DRACOLoader().setWorkerLimit(2);
  const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  // The parser may transfer buffers to a worker; copy retained bytes for isolation.
  return loader.parseAsync(data.bytes.slice(0), data.base);
}
