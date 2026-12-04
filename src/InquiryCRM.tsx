import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./content";

const statuses = { new: "New", contacted: "Contacted", proposal: "Proposal sent", won: "Won", lost: "Lost" } as const;
const priorities = { low: "Low", normal: "Normal", high: "High" } as const;
type Status = keyof typeof statuses;
type Priority = keyof typeof priorities;
type LeadFields = { status: Status; priority: Priority; notes: string; followUp: string };
type Message = { id: string; name: string; email: string; service: string; message: string; createdAt: string; updatedAt?: string; read: boolean; inquiry?: { budget?: string; timeline?: string; details?: string; deliverables?: string; reference?: string; company?: string } } & Partial<LeadFields>;
type Notify = (message: string, kind?: "ok" | "err") => void;
const field = "w-full min-w-0 rounded-lg border border-white/15 bg-ink px-3 py-2.5 text-sm text-white outline-none focus:border-acid";
const button = "rounded-lg border border-white/20 px-3 py-2.5 text-sm font-medium transition hover:border-acid hover:text-acid disabled:opacity-40";
const primary = "rounded-lg bg-acid px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-white disabled:opacity-40";
const statusOf = (m: Message): Status => m.status && Object.prototype.hasOwnProperty.call(statuses, m.status) ? m.status : "new";
const priorityOf = (m: Message): Priority => m.priority && Object.prototype.hasOwnProperty.call(priorities, m.priority) ? m.priority : "normal";
function dateKey() { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`; }
const due = (m: Message) => Boolean(m.followUp && m.followUp <= dateKey() && !["won", "lost"].includes(statusOf(m)));
const safeReference = (v?: string) => { try { const u = new URL(v ?? ""); return ["https:","http:"].includes(u.protocol) && !u.username && !u.password ? u.href : ""; } catch { return ""; } };
const leadFields = (m: Message): LeadFields => ({ status: statusOf(m), priority: priorityOf(m), notes: m.notes ?? "", followUp: m.followUp ?? "" });

function LeadEditor({ message: m, busy, save, mark, remove }: { message: Message; busy: boolean; save: (v: LeadFields) => Promise<boolean>; mark: () => void; remove: () => void }) {
  const [draft, setDraft] = useState<LeadFields>(() => leadFields(m));
  const current = JSON.stringify(leadFields(m));
  const baseline = useRef(current);
  const dirty = JSON.stringify(draft) !== baseline.current;
  const conflict = current !== baseline.current;
  const ref = safeReference(m.inquiry?.reference);
  const set = <K extends keyof LeadFields,>(key: K, value: LeadFields[K]) => setDraft(old => ({ ...old, [key]: value }));
  const reset = () => { baseline.current = current; setDraft(leadFields(m)); };
  return <div className="grid gap-5 border-t border-white/10 p-4 sm:p-5">
    {m.inquiry && <dl className="grid gap-3 sm:grid-cols-2">{[["Company",m.inquiry.company],["Budget",m.inquiry.budget],["Timeline",m.inquiry.timeline],["Deliverables",m.inquiry.deliverables]].map(([label,value]) => <div className="min-w-0 rounded-lg bg-white/[0.035] p-3" key={label}><dt className="text-xs text-white/50">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm">{value || "Not specified"}</dd></div>)}</dl>}
    <div><p className="font-mono text-xs uppercase tracking-wider text-acid">Project brief</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-white/80">{m.inquiry?.details || m.message}</p>{m.inquiry && <details className="mt-3 text-xs text-white/55"><summary className="cursor-pointer">Original submission</summary><p className="mt-2 whitespace-pre-wrap break-words text-white/70">{m.message}</p></details>}{ref && <a className="mt-3 inline-block max-w-full break-all text-sm text-acid underline" href={ref} target="_blank" rel="noopener noreferrer">Open client reference ↗</a>}</div>
    <p className="break-all text-xs text-white/55">{m.email} · {new Date(m.createdAt).toLocaleString()}</p>
    <form className="grid gap-4 rounded-xl border border-white/10 bg-black/20 p-4" onSubmit={async e => { e.preventDefault(); if (busy || conflict || !dirty) return; const payload = {...draft}; if(await save(payload)) { baseline.current = JSON.stringify(payload); setDraft(payload); } }}>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-xs text-white/65">Lead status<select className={field} value={draft.status} disabled={busy} onChange={e=>set("status",e.target.value as Status)}>{Object.entries(statuses).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-white/65">Priority<select className={field} value={draft.priority} disabled={busy} onChange={e=>set("priority",e.target.value as Priority)}>{Object.entries(priorities).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-white/65">Follow-up date<input className={field} type="date" value={draft.followUp} disabled={busy} onChange={e=>set("followUp",e.target.value)}/></label>
      </div>
      <label className="grid gap-1 text-xs text-white/65">Private notes<textarea className={`${field} min-h-28 resize-y`} maxLength={5000} value={draft.notes} disabled={busy} onChange={e=>set("notes",e.target.value)} placeholder="Quotation details, client feedback and next steps..."/></label>
      {conflict && <p role="alert" className="text-sm text-amber-300">This lead changed on the server. Reload its saved values before editing again.</p>}
      <div className="flex flex-wrap gap-2"><button className={primary} type="submit" disabled={busy || !dirty || conflict}>{busy ? "Saving…" : "Save lead"}</button><button className={button} type="button" disabled={busy || (!dirty && !conflict)} onClick={reset}>Reload saved values</button>{dirty && <span className="self-center text-xs text-white/45">Unsaved lead edits</span>}</div>
    </form>
    <div className="flex flex-wrap gap-2"><a className={primary} href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Re: " + m.service)}`}>Reply by email ↗</a><button type="button" className={button} disabled={busy} onClick={mark}>{m.read ? "Mark unread" : "Mark read"}</button><button className={`${button} text-red-300`} type="button" disabled={busy} onClick={remove}>Delete inquiry</button></div>
  </div>;
}

type MailResult = { status: "accepted" | "failed" | "skipped"; at: string; reason?: string; reference?: string };
type MailStatus = { enabled: boolean; configured: boolean; missing: string[]; last: MailResult | null; lastTest: MailResult | null };
function NotificationPanel({ token }: { token: string }) {
  const [data, setData] = useState<MailStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const refresh = useCallback(async () => {
    try {
      const value = await api<MailStatus>("/admin/inquiry-notifications", { token });
      if (typeof value.configured !== "boolean" || !Array.isArray(value.missing)) throw new Error("Deploy the updated Edge Function first.");
      setData(value); setError("");
    } catch (e) { setError((e as Error).message); }
  }, [token]);
  useEffect(() => { void refresh(); }, [refresh]);
  async function test() {
    if (lock.current || !data?.enabled || !data.configured) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const r = await api<{ result: MailResult }>("/admin/inquiry-notifications/test", { token, body: {} });
      if (!r.result) throw new Error("Test response not confirmed.");
      setData(old => old ? { ...old, lastTest: r.result } : old);
    } catch (e) { setError((e as Error).message); }
    finally { lock.current = false; setBusy(false); }
  }
  const statusText = (r: MailResult | null) => !r ? "No attempts recorded" : `${r.status === "accepted" ? "Accepted by email provider" : r.status === "skipped" ? "Skipped" : "Failed"} · ${new Date(r.at).toLocaleString()}${r.reason ? ` · ${r.reason}` : ""}`;
  return <section className="grid gap-3 rounded-xl border border-white/10 bg-panel p-4 sm:p-5" aria-label="Email notifications">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">Email notifications</h3><p className="mt-1 text-sm text-white/55">Receive an alert when a new inquiry is saved.</p></div><span className={`rounded-full border border-white/15 px-3 py-1 text-xs ${data?.enabled && data.configured ? "text-acid" : "text-white/60"}`}>{!data ? "Unknown" : !data.configured ? "Setup required" : data.enabled ? "Enabled" : "Disabled"}</span></div>
    {data && !data.configured && <p className="break-words text-xs text-amber-300">Configure Edge Function secrets: {data.missing.join(", ")}</p>}
    {data && !data.enabled && <p className="text-xs text-white/60">Set INQUIRY_EMAIL_ENABLED to true in Supabase Secrets to enable sending.</p>}
    {data && <div className="grid gap-2 sm:grid-cols-2">{[["Last inquiry alert",data.last],["Last test email",data.lastTest]].map(([title,value])=><div className="min-w-0 rounded-lg bg-white/[0.035] p-3" key={String(title)}><p className="text-xs text-white/50">{String(title)}</p><p className="mt-1 break-words text-sm">{statusText(value as MailResult | null)}</p></div>)}</div>}
    {error && <p role="alert" className="break-words text-sm text-red-300">{error}</p>}
    <div className="flex flex-wrap gap-2"><button className={button} type="button" disabled={busy} onClick={()=>void refresh()}>↻ Check status</button><button className={primary} type="button" disabled={busy || !data?.enabled || !data.configured} onClick={()=>void test()}>{busy ? "Sending test…" : "Send test email"}</button></div>
    <p className="text-xs leading-relaxed text-white/45" role="status">Provider acceptance is not a delivery receipt. All inquiries remain in the CRM even if email fails. Client details are not included in emails.</p>
  </section>;
}

export default function InquiryCRM({ token, notify, onChange }: { token: string; notify: Notify; onChange: () => void }) {
  const [list, setList] = useState<Message[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [priority, setPriority] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState("");
  const lock = useRef(false), request = useRef(0);
  const load = useCallback(async () => {
    if (lock.current) return;
    const seq = ++request.current;
    try { const r = await api<{messages: Message[]}>("/admin/messages", {token}); if (seq !== request.current) return; if (!Array.isArray(r.messages)) throw new Error("Invalid inbox response"); setList(r.messages); setError(""); setChecked(new Date().toLocaleTimeString()); onChange(); }
    catch(e) { if (seq === request.current) setError((e as Error).message); }
  }, [token,onChange]);
  useEffect(()=>{ void load(); const t = setInterval(()=>{if(!document.hidden)void load();},20000); const visible=()=>{if(!document.hidden)void load();}; document.addEventListener("visibilitychange",visible); return()=>{clearInterval(t);document.removeEventListener("visibilitychange",visible);request.current++;}; },[load]);
  async function act(fn:()=>Promise<unknown>, success:string) {
    if(lock.current)return false;
    lock.current=true;request.current++;setBusy(true);
    let ok=false;
    try { await fn(); notify(success); ok=true; } catch(e) {notify((e as Error).message,"err");}
    finally {lock.current=false;setBusy(false);await load();}
    return ok;
  }
  const patch = (m:Message, body:Partial<LeadFields>&{read?:boolean})=> act(async()=>{
    const r=await api<{ok:boolean;message?:Message}>(`/admin/messages/${encodeURIComponent(m.id)}`,{method:"PATCH",body,token});
    if(!r.ok || !r.message)throw new Error("CRM update not confirmed. Deploy the updated server first.");
    setList(old=>old?.map(x=>x.id===m.id?r.message!:x)??null);
  },"Inquiry updated");
  const rows=list??[];
  const matched=rows.filter(m=> (filter==="all" || (filter==="unread"?!m.read:filter==="due"?due(m):statusOf(m)===filter)) && (priority==="all" || priorityOf(m)===priority) && [m.name,m.email,m.service,m.message,m.inquiry?.company,m.notes].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const metrics=[...Object.entries(statuses).map(([k,v])=>({key:k,label:v,count:rows.filter(m=>statusOf(m)===k).length})),{key:"due",label:"Follow-ups due",count:rows.filter(due).length}];
  return <div className="grid min-w-0 gap-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-2xl font-semibold">Client inquiries</h2><p className="mt-1 text-sm text-white/55">Track opportunities, quotations and follow-ups.</p></div><button className={button} disabled={busy} type="button" onClick={()=>void load()}>↻ Refresh</button></div>
    <NotificationPanel token={token} />
    <p className="text-xs text-white/45">{checked?`Checked ${checked} · refreshes every 20 seconds while open`:"Loading inbox…"} · {rows.filter(m=>!m.read).length} unread</p>
    {error && <p role="alert" className="rounded-lg border border-red-500/40 p-3 text-sm text-red-300">Could not refresh: {error}</p>}
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{metrics.map(x=><button key={x.key} type="button" aria-pressed={filter===x.key} className={`rounded-xl border p-3 text-left ${filter===x.key?"border-acid bg-acid/10":"border-white/10 bg-panel hover:border-white/30"}`} onClick={()=>setFilter(filter===x.key?"all":x.key)}><span className="block text-xs text-white/55">{x.label}</span><strong className={`mt-1 block text-2xl ${x.key==="due"&&x.count?"text-acid":""}`}>{list?x.count:"—"}</strong></button>)}</div>
    <div className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr]"><input aria-label="Search inquiries" className={field} placeholder="Search clients, companies, services…" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter status" className={field} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option><option value="unread">Unread</option><option value="due">Follow-ups due</option>{Object.entries(statuses).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select><select aria-label="Filter priority" className={field} value={priority} onChange={e=>setPriority(e.target.value)}><option value="all">All priorities</option>{Object.entries(priorities).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></div>
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-white/55">{list?`${matched.length} of ${rows.length} inquiries`:"Loading…"}</span><button className={button} type="button" disabled={busy} onClick={()=>{if(confirm("Send a test inquiry through the public contact form?"))void act(()=>api("/contact",{body:{name:"Test inquiry",email:"test@example.com",service:"Inbox check",message:"Test inquiry from the dashboard. Delete after testing.",inquiry:{details:"CRM connection test."}}}),"Test inquiry submitted");}}>Send test inquiry</button></div>
    {list && !matched.length && <p className="rounded-xl border border-white/10 bg-panel p-5 text-sm text-white/60">{rows.length?"No matching inquiries.":"No inquiries yet."}</p>}
    {matched.map(m=><article key={m.id} className={`min-w-0 rounded-xl border bg-panel ${m.read?"border-white/10":"border-acid/40"}`}><button className="flex w-full flex-wrap items-start justify-between gap-3 p-4 text-left" type="button" aria-expanded={open===m.id} onClick={()=>setOpen(open===m.id?null:m.id)}><div className="min-w-0 flex-1"><p className="break-words font-semibold">{!m.read&&<span className="mr-2 inline-block h-2 w-2 rounded-full bg-acid"/>}{m.name}</p><p className="mt-1 break-words text-xs text-white/50">{[m.inquiry?.company,m.service].filter(Boolean).join(" · ")}</p><p className="mt-2 truncate text-sm text-white/60">{m.inquiry?.details||m.message}</p></div><div className="flex shrink-0 flex-col items-end gap-1"><span className="rounded-full border border-white/15 px-2 py-1 text-xs">{statuses[statusOf(m)]}</span><span className={`text-xs ${priorityOf(m)==="high"?"text-amber-300":"text-white/45"}`}>{priorities[priorityOf(m)]} priority</span>{m.followUp&&<span className={`text-xs ${due(m)?"text-acid":"text-white/50"}`}>{due(m)?"Due: ":"Follow-up: "}{m.followUp}</span>}<span className="text-[10px] text-white/40">{new Date(m.createdAt).toLocaleDateString()}</span></div></button>{open===m.id&&<LeadEditor message={m} busy={busy} save={v=>patch(m,v)} mark={()=>void patch(m,{read:!m.read})} remove={()=>{if(confirm("Permanently delete this inquiry?"))void act(async()=>{await api(`/admin/messages/${encodeURIComponent(m.id)}`,{method:"DELETE",token});setList(old=>old?.filter(x=>x.id!==m.id)??null);setOpen(null);},"Inquiry deleted");}}/>}</article>)}
    <p className="text-xs leading-relaxed text-white/45">Lead changes save directly to the inbox; no website publish is required. Follow-up dates are shown here, not sent as automatic reminders. Notes are admin-only. Close or filter an inquiry only after saving your edits.</p>
  </div>;
}
