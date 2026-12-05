import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
const table = "kv_store_49d7236d";
export const events = ["page", "project", "showreel", "resource", "outbound", "inquiry"] as const;
export type EventName = typeof events[number];
const pages = ["Home", "Blog", "Article", "Case study", "Service", "Industry", "Film", "Career", "Product studio", "Other"];
const sources = ["Direct / unknown", "Internal", "Search", "Social", "Other referral"];
const devices = ["Small screen", "Medium screen", "Large screen"];
const resources = ["CV", "Media kit"];
export type Daily = { day: string; events: Record<string, number>; pages: Record<string, number>; projects: Record<string, number>; sources: Record<string, number>; devices: Record<string, number>; resources: Record<string, number> };
export const emptyDay = (day: string): Daily => ({day, events: {}, pages: {}, projects: {}, sources: {}, devices: {}, resources: {}});
const allowed = (value: unknown, choices: string[]) => typeof value === "string" && choices.includes(value) ? value : "Other";
const bump = (map: Record<string, number>, key: string) => { if (!Object.hasOwn(map, key) && Object.keys(map).length >= 80) key = "Other"; map[key] = (Object.hasOwn(map,key) ? map[key] : 0) + 1; };
export function addEvent(current: Daily, e: EventName, input: Record<string, unknown>): Daily {
  const d = structuredClone(current);
  bump(d.events, e);
  if (e === "page") { bump(d.pages, allowed(input.label, pages)); bump(d.sources, allowed(input.source, sources)); bump(d.devices, allowed(input.device, devices)); }
  if (e === "project") { const slug = typeof input.label === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.label) && input.label.length <= 90 && !["constructor","prototype"].includes(input.label) ? input.label : "Other"; bump(d.projects, slug); }
  if (e === "resource") bump(d.resources, allowed(input.label, resources));
  return d;
}
const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// One bounded aggregate row per UTC day. Compare-and-swap avoids losing simultaneous updates.
export async function recordAnalytics(e: EventName, input: Record<string, unknown> = {}) {
  const day = new Date().toISOString().slice(0,10), key = `analytics:v1:day:${day}`, client = db();
  for (let attempt = 0; attempt < 5; attempt++) {
    const {data, error} = await client.from(table).select("value").eq("key",key).maybeSingle();
    if (error) throw error;
    const old = data?.value as Daily | undefined;
    const current = old ?? emptyDay(day);
    if (e !== "inquiry" && Object.values(current.events).reduce((a,b)=>a+b,0) >= 50000) return false;
    const next = addEvent(current, e, input);
    const result = old
      ? await client.from(table).update({value:next}).eq("key",key).eq("value",JSON.stringify(old)).select("key")
      : await client.from(table).upsert({key,value:next},{onConflict:"key",ignoreDuplicates:true}).select("key");
    if (result.error) throw result.error;
    if (result.data?.length) return true;
  }
  return false;
}
export async function analyticsDays(days: number): Promise<Daily[]> {
  const start = new Date(); start.setUTCDate(start.getUTCDate() - (days - 1));
  const dates = Array.from({length:days},(_,i)=>{const d=new Date(start);d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10);});
  const {data,error} = await db().from(table).select("value").in("key",dates.map(d=>`analytics:v1:day:${d}`));
  if (error) throw error;
  const rows = new Map((data??[]).map(r=>[r.value.day,r.value as Daily]));
  return dates.map(d=>rows.get(d) ?? emptyDay(d));
}
