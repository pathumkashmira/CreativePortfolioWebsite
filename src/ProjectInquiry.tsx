import { publicPages } from "./commercialConfig";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, useContentCtx } from "./content";

const steps = ["Scope", "Project brief", "Contact", "Review"] as const;
const other = "Something else";
const timelines = ["Flexible / to be discussed", "Within 1 week", "1–2 weeks", "2–4 weeks", "1–2 months", "More than 2 months"];
const initial = { service: "", budget: "", timeline: "", details: "", deliverables: "", reference: "", name: "", email: "", company: "" };
type Brief = typeof initial;
type Status = "idle" | "sending" | "sent" | "error";
const field = "w-full min-w-0 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-base text-white outline-none transition placeholder:text-white/35 focus:border-acid focus-visible:ring-1 focus-visible:ring-acid";
const label = "grid min-w-0 gap-2 text-sm font-medium text-white/80";
const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-3 font-mono text-[11px] font-medium uppercase tracking-widest transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-acid disabled:opacity-50";

export function formatInquiry(b: Brief) {
  return ["PROJECT INQUIRY", `Service: ${b.service.trim()}`, `Budget: ${b.budget.trim() || "To be discussed"}`, `Timeline: ${b.timeline.trim() || "Flexible / to be discussed"}`, b.company.trim() && `Company: ${b.company.trim()}`, `\nPROJECT BRIEF\n${b.details.trim()}`, b.deliverables.trim() && `\nDELIVERABLES\n${b.deliverables.trim()}`, b.reference.trim() && `\nREFERENCE LINK\n${b.reference.trim()}`].filter(Boolean).join("\n");
}

export function validReference(value: string) {
  if (!value.trim()) return true;
  try { const u = new URL(value.trim()); return ["https:", "http:"].includes(u.protocol) && !!u.hostname && !u.username && !u.password; } catch { return false; }
}

export default function ProjectInquiry({initialService="", initialBudget="", initialDetails="", allowSearchPrefill=false}: {initialService?:string; initialBudget?:string; initialDetails?:string; allowSearchPrefill?:boolean} = {}) {
  const {content:c,loaded} = useContentCtx();
  const options = [...new Set([...c.services.map(s => s.name), ...c.capabilities.map(s => s.title), ...publicPages(c.commercial).filter(p=>p.kind==="services").map(p=>p.title)].map(s => s.trim()).filter(s => s && s !== other && s.length <= 120)), other];
  const optionKey = JSON.stringify(options);
  const [brief, setBrief] = useState<Brief>(()=>({...initial, service:options.includes(initialService)?initialService:"", budget:initialBudget.slice(0,120), details:initialDetails.slice(0,3000)}));
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [networkError, setNetworkError] = useState(false);
  const busy = useRef(false);
  const moved = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const hp = useRef<HTMLInputElement>(null);
  const update = (key: keyof Brief, value: string) => setBrief(b => ({ ...b, [key]: value }));
  const go = (n: number) => { moved.current = true; setError(""); setNetworkError(false); setStatus("idle"); setStep(n); };
  useEffect(() => { if (moved.current) heading.current?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => {
    const available: string[] = JSON.parse(optionKey);
    const onPrefill = (e: Event) => {
      if (busy.current) return;
      const d = (e as CustomEvent<{ service?: string; message?: string }>).detail;
      if (!d) return;
      setBrief(b => ({ ...b, service: available.includes(d.service ?? "") ? d.service! : other, details: b.details.trim() ? b.details : (d.message ?? "").slice(0, 3000) }));
      setStatus("idle"); setError(""); setNetworkError(false); setStep(0);
    };
    window.addEventListener("pk-prefill", onPrefill);
    return () => window.removeEventListener("pk-prefill", onPrefill);
  }, [optionKey]);
  useEffect(()=>{
    if (!allowSearchPrefill || !loaded) return;
    let service = '';
    try { service = sessionStorage.getItem('pk-inquiry-service') || ''; sessionStorage.removeItem('pk-inquiry-service'); } catch { return; }
    if (!service || service.length > 120) return;
    const available: string[] = JSON.parse(optionKey);
    setBrief(b=>b.service ? b : {...b,service:available.includes(service)?service:other,details:b.details || `Hi, I'm interested in ${service}.`});
  },[allowSearchPrefill,loaded,optionKey]);
  const message = formatInquiry(brief);
  const mailto = `mailto:${c.profile.email}?subject=${encodeURIComponent(`Project inquiry: ${brief.service}`)}&body=${encodeURIComponent(`${message}\n\n${brief.name.trim()} (${brief.email.trim()})`)}`;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy.current) return;
    setError(""); setNetworkError(false);
    if (step === 0 && !options.includes(brief.service)) { setError("Please choose a service."); return; }
    if (step === 1 && (brief.details.trim().length < 5 || !validReference(brief.reference))) { setError("Please enter a brief of at least 5 characters and a valid HTTP(S) reference link, if provided."); return; }
    if (step === 2 && (!brief.name.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(brief.email.trim()))) { setError("Please enter your name and a valid email address."); return; }
    if (step < 3) { go(step + 1); return; }
    if (!options.includes(brief.service)) { go(0); setError("Please select a service again."); return; }
    if (brief.details.trim().length < 5 || !validReference(brief.reference)) { go(1); setError("Please check your project brief and reference link."); return; }
    if (!brief.name.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(brief.email.trim())) { go(2); setError("Please check your contact details."); return; }
    if (message.length > 5000) { go(1); setError("Please shorten the project brief or references."); return; }
    busy.current = true; setStatus("sending");
    try {
      const result = await api<{ok?: boolean}>("/contact", { body: { name: brief.name.trim(), email: brief.email.trim(), service: brief.service, message, inquiry: { budget: brief.budget, timeline: brief.timeline, details: brief.details, deliverables: brief.deliverables, reference: brief.reference, company: brief.company }, hp_check: hp.current?.value ?? "" } });
      if (result.ok !== true) throw new Error("The server did not confirm receipt.");
      setStatus("sent");
      setBrief(initial);
    } catch (err) {
      setStatus("error");
      setNetworkError(err instanceof TypeError);
      setError(err instanceof TypeError ? "We could not confirm delivery. Check your connection. If necessary, contact me directly by email." : "Your inquiry could not be confirmed. Please try again or contact me directly by email.");
    } finally { busy.current = false; }
  };

  if (status === "sent") return <div className="rounded-3xl border border-acid/30 bg-panel/70 p-6 sm:p-8" role="status"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-acid text-xl font-bold text-black" aria-hidden="true">✓</span><h3 className="mt-5 text-2xl font-semibold">Inquiry received.</h3><p className="mt-3 text-sm leading-relaxed text-white/65">Thank you for sharing your project. I'll review the details and reply by email.</p><button className={`${action} mt-6 border border-white/20 hover:border-acid hover:text-acid`} onClick={() => go(0)} type="button">Start another inquiry</button></div>;

  const summary = [["Service", brief.service], ["Budget", brief.budget || "To be discussed"], ["Timeline", brief.timeline || "Flexible"], ["Project brief", brief.details], ["Deliverables", brief.deliverables], ["Reference", brief.reference], ["Name", brief.name], ["Email", brief.email], ["Company", brief.company]].filter(([,v]) => v.trim());
  return <form className="min-w-0 rounded-3xl border border-white/15 bg-panel/70 p-5 sm:p-7" onSubmit={submit}>
    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-acid">Project inquiry / 0{step+1}</p>
    <h3 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl" ref={heading} tabIndex={-1}>{["What are we creating?", "Tell me about your idea.", "Let's get connected.", "Review your inquiry."][step]}</h3>
    <ol aria-label="Inquiry progress" className="my-6 grid grid-cols-4 gap-2 sm:gap-3">{steps.map((s,i) => <li aria-current={i===step?"step":undefined} className="min-w-0" key={s}><span className={`block h-1 rounded-full ${i<=step?"bg-acid":"bg-white/10"}`}/><span className={`mt-2 block break-words text-[10px] sm:text-xs ${i===step?"text-acid":"text-white/50"}`}>{i+1}. {s}</span></li>)}</ol>
    <fieldset disabled={status === "sending"} className="grid min-w-0 gap-4">
      {step === 0 && <>
        <label className={label}>Service <select className={field} value={options.includes(brief.service)?brief.service:""} onChange={e=>update("service",e.target.value)} required><option className="bg-ink" value="" disabled>Choose a service</option>{options.map(s=><option className="bg-ink" key={s}>{s}</option>)}</select></label>
        <label className={label}>Estimated budget <span className="text-xs font-normal text-white/50">Optional · include your currency</span><input className={field} maxLength={120} onChange={e=>update("budget",e.target.value)} placeholder="e.g. USD 500–1,000 or LKR 150,000" value={brief.budget}/></label>
        <label className={label}>Preferred timeline <select className={field} value={brief.timeline} onChange={e=>update("timeline",e.target.value)}><option className="bg-ink" value="">Choose a timeline (optional)</option>{timelines.map(t=><option className="bg-ink" key={t}>{t}</option>)}</select></label>
      </>}
      {step === 1 && <>
        <label className={label}>Project brief<textarea className={`${field} min-h-32 resize-y`} maxLength={3000} minLength={5} onChange={e=>update("details",e.target.value)} placeholder="What are your goals, audience and creative requirements?" required value={brief.details}/><span className="text-right text-xs font-normal text-white/40">{brief.details.length}/3000</span></label>
        <label className={label}>Deliverables (optional)<textarea className={`${field} min-h-20 resize-y`} maxLength={400} onChange={e=>update("deliverables",e.target.value)} placeholder="e.g. 30-second product film, 3 still renders, 4K exports" value={brief.deliverables}/></label>
        <label className={label}>Reference link (optional)<input className={field} maxLength={600} onChange={e=>update("reference",e.target.value)} placeholder="https://..." type="url" value={brief.reference}/><span className="text-xs font-normal text-white/50">A shareable link to a moodboard, product reference or brief. Please do not include confidential information.</span></label>
      </>}
      {step === 2 && <>
        <label className={label}>Name<input autoComplete="name" className={field} maxLength={120} onChange={e=>update("name",e.target.value)} required value={brief.name}/></label>
        <label className={label}>Email<input autoComplete="email" className={field} maxLength={200} onChange={e=>update("email",e.target.value)} required type="email" value={brief.email}/></label>
        <label className={label}>Company / brand (optional)<input autoComplete="organization" className={field} maxLength={120} onChange={e=>update("company",e.target.value)} value={brief.company}/></label>
      </>}
      {step === 3 && <>
        <dl className="grid gap-3 rounded-2xl border border-white/10 bg-black/20 p-4">{summary.map(([k,v])=><div className="min-w-0 border-b border-white/10 pb-3 last:border-0 last:pb-0" key={k}><dt className="font-mono text-[10px] uppercase tracking-widest text-white/45">{k}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm text-white/85">{v}</dd></div>)}</dl>
        <p className="text-xs leading-relaxed text-white/55">By sending this inquiry, you agree that your submitted details may be used to respond to your project request. Please share only information necessary for the inquiry.</p>
      </>}
      <div aria-hidden="true" className="hidden"><input autoComplete="off" name="hp_check" ref={hp} tabIndex={-1}/></div>
      {error && <p className="text-sm leading-relaxed text-red-300" role="alert">{error}</p>}
      {status === "error" && c.profile.email && <a className="break-words text-sm text-acid underline underline-offset-4" href={networkError ? mailto : `mailto:${c.profile.email}`}>Contact directly by email</a>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        {step>0 ? <button className={`${action} border border-white/20 hover:border-acid hover:text-acid`} onClick={()=>go(step-1)} type="button">← Back</button> : <span className="text-xs text-white/40">Step 1 of 4</span>}
        <button className={`${action} bg-acid text-black hover:bg-white`} type="submit">{status === "sending" ? "Sending…" : step===3 ? "Send inquiry ↗" : "Continue →"}</button>
      </div>
    </fieldset>
  </form>;
}
