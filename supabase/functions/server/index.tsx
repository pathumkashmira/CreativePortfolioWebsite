import { appendRevision, revisionHistory, revisionSummaries } from "./revisions.ts";
import { requestSeoDeploy } from "./seoDeploy.ts";
import { registerPortal } from "./portal.ts";
import { analyticsDays, recordAnalytics, events, type EventName } from "./analytics.ts";
import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { bodyLimit } from "npm:hono/body-limit";
import { passwordOK, sessionOK, mediaType } from "./security.ts";
import * as kv from "./kv_store.tsx";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization", "X-Admin-Token"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

const P = "/make-server-49d7236d";
const BUCKET = "make-49d7236d-portfolio";
const MiB = 1024 * 1024;
const limit = (maxSize: number) => bodyLimit({ maxSize, onError: (c) => c.json({ error: "Request too large" }, 413) });
app.use(`${P}/*`, async (c, next) => {
  c.header("X-Content-Type-Options", "nosniff");
  if (new URL(c.req.url).pathname.startsWith(`${P}/admin/`)) c.header("Cache-Control", "no-store");
  await next();
});

// ---------- helpers ----------
const enc = new TextEncoder();
const toHex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const hash = async (pw: string, salt: string) => {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return toHex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256));
};
const rand = (n = 24) => toHex(crypto.getRandomValues(new Uint8Array(n)));
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const today = () => new Date().toISOString().slice(0, 10);

async function newSession(version: string) {
  const token = rand(32);
  await kv.set(`session:${token}`, { exp: Date.now() + 1000 * 60 * 60 * 24 * 7, version });
  return token;
}

async function throttled(ip: string) {
  const rec = await kv.get(`login:${ip}`);
  return !!rec && rec.count >= 5 && Date.now() - rec.first < 10 * 60 * 1000;
}
async function recordFail(ip: string) {
  const rec = await kv.get(`login:${ip}`);
  if (rec && Date.now() - rec.first < 10 * 60 * 1000) await kv.set(`login:${ip}`, { ...rec, count: rec.count + 1 });
  else await kv.set(`login:${ip}`, { count: 1, first: Date.now() });
}
const ipOf = (c: any) => c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

// ---------- inquiry email notifications (server secrets only) ----------
const NOTIFY_LAST = "notification:inquiry:last";
const NOTIFY_TEST = "notification:inquiry:test-last";
const mailAddress = (value: string) => /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(value);
function notificationConfig() {
  const key = Deno.env.get("RESEND_API_KEY")?.trim() ?? "";
  const from = Deno.env.get("INQUIRY_EMAIL_FROM")?.trim() ?? "";
  const to = Deno.env.get("INQUIRY_EMAIL_TO")?.trim() ?? "";
  const enabled = Deno.env.get("INQUIRY_EMAIL_ENABLED") === "true";
  const missing = [!key && "RESEND_API_KEY", !mailAddress(from) && "INQUIRY_EMAIL_FROM", !mailAddress(to) && "INQUIRY_EMAIL_TO"].filter(Boolean) as string[];
  const configured = missing.length === 0;
  const fallback = "https://side-closed-62151242.figma.site/#/admin";
  let adminUrl = fallback;
  try {
    const u = new URL(Deno.env.get("INQUIRY_ADMIN_URL") || fallback);
    if (u.protocol === "https:" && !u.username && !u.password) adminUrl = u.href;
  } catch { /* use the published admin URL */ }
  return { key, from, to, enabled, configured, missing, adminUrl };
}
type NotificationResult = { status: "accepted" | "failed" | "skipped"; at: string; reason?: string; reference?: string };
async function sendInquiryNotification(id: string, test = false): Promise<NotificationResult> {
  const at = new Date().toISOString();
  const cfg = notificationConfig();
  const result = (status: NotificationResult["status"], reason?: string): NotificationResult => ({ status, at, ...(reason ? { reason } : {}), ...(test ? {} : { reference: id }) });
  if (!cfg.enabled || !cfg.configured) return result("skipped", !cfg.enabled ? "Notifications disabled" : "Missing or invalid server secrets");
  // Keep client names, addresses and project briefs in the authenticated CRM.
  // Resend receives only the admin recipient, a reference and a dashboard link.
  try {
    const subject = test ? "pethum.dev — email notification test" : "pethum.dev — new project inquiry";
    const text = [test ? "Your inquiry notification integration is working." : "A new project inquiry has been saved to your private CRM.", ...(test ? [] : [`Inquiry reference: ${id}`]), `Time (UTC): ${at}`, `Open Client inquiries: ${cfg.adminUrl}`, "Client details are available only in the authenticated dashboard."].join("\n\n");
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json", "Idempotency-Key": `${test ? "portfolio-test" : "portfolio-inquiry"}/${id}` },
      body: JSON.stringify({ from: `pethum.dev <${cfg.from}>`, to: [cfg.to], subject, text }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return result("failed", `Email provider returned HTTP ${res.status}`);
    const body = await res.json().catch(() => null);
    if (!body || typeof body.id !== "string" || !body.id) return result("failed", "Provider did not confirm acceptance");
    return result("accepted");
  } catch { return result("failed", "Email request failed or timed out"); }
}
async function recordInquiryNotification(id: string, test = false): Promise<NotificationResult> {
  // A mail or logging failure must never change a saved inquiry into a submission error.
  let result: NotificationResult;
  try { result = await sendInquiryNotification(id, test); }
  catch { result = { status: "failed", at: new Date().toISOString(), reason: "Notification configuration unavailable" }; }
  try { await kv.set(test ? NOTIFY_TEST : NOTIFY_LAST, result); }
  catch { console.log("Inquiry notification status could not be saved"); }
  if (result.status === "failed") console.log("Inquiry email notification failed", result.reason);
  return result;
}

// ---------- public ----------
app.get(`${P}/health`, (c) => c.json({ status: "ok" }));

app.get(`${P}/content`, async (c) => {
  try {
    const content = await kv.get("site:content");
    c.header("Cache-Control", "no-store");
    return c.json({ content: content ?? null });
  } catch (e) {
    console.log("content read error", e);
    return c.json({ error: "Could not load content" }, 500);
  }
});

app.post(`${P}/contact`, limit(64 * 1024), async (c) => {
  try {
    const b = await c.req.json().catch(() => null);
    if (!b || typeof b !== "object" || Array.isArray(b)) return c.json({ error: "Invalid request" }, 400);
    if (b.hp_check) return c.json({ ok: true }); // honeypot (a field real visitors never see or fill)
    if ([b.name, b.email, b.message, b.service].some(v => v !== undefined && typeof v !== "string")) return c.json({ error: "Invalid contact fields" }, 400);
    const name = clip(b.name, 120), email = clip(b.email, 200), message = clip(b.message, 5000);
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || message.length < 5) return c.json({ error: "Please fill in name, a valid email and a message." }, 400);
    const day = `rate:contact:${today()}`;
    const used = (await kv.get(day)) ?? 0;
    if (used >= 100) return c.json({ error: "Too many messages today. Please email directly." }, 429);
    const id = `${Date.now()}-${rand(3)}`;
    // Only accept visitor-owned fields. CRM fields are set server-side.
    const raw = b.inquiry;
    let inquiry;
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const reference = clip(raw.reference, 600);
      if (reference) {
        try { const u = new URL(reference); if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) throw new Error(); }
        catch { return c.json({ error: "Invalid reference URL" }, 400); }
      }
      inquiry = { budget: clip(raw.budget, 120), timeline: clip(raw.timeline, 120), details: clip(raw.details, 3000), deliverables: clip(raw.deliverables, 400), reference, company: clip(raw.company, 120) };
    }
    await kv.set(day, used + 1);
    const now = new Date().toISOString();
    await kv.set(`msg:${id}`, { id, name, email, service: clip(b.service, 120), message, ...(inquiry ? { inquiry } : {}), createdAt: now, updatedAt: now, read: false, status: "new", priority: "normal", notes: "", followUp: "" });
    // Operational aggregate: no client details are included. Never fail a saved inquiry.
    try { await recordAnalytics("inquiry"); } catch { console.log("Inquiry analytics unavailable"); }
    await recordInquiryNotification(id);
    return c.json({ ok: true });
  } catch (e) {
    console.log("contact error", e);
    return c.json({ error: "Could not send message" }, 500);
  }
});

app.post(`${P}/track`, limit(1024), async (c) => {
  try {
    const b = await c.req.json().catch(() => ({}));
    const k = `stat:day:${today()}`;
    const cur = (await kv.get(k)) ?? { day: today(), views: 0, clicks: 0 };
    if (b.type === "click") cur.clicks += 1; else cur.views += 1;
    await kv.set(k, cur);
    return c.json({ ok: true });
  } catch { return c.json({ ok: false }); }
});

// Public aggregate analytics. No caller-controlled dates, raw URLs or visitor identifiers.
app.post(`${P}/analytics/event`, limit(1024), async (c) => {
  if (c.req.header("DNT") === "1" || c.req.header("Sec-GPC") === "1") return c.json({ok:true});
  try {
    const raw = await c.req.text();
    if (raw.length > 1024) return c.json({error:"Event too large"},413);
    const b = JSON.parse(raw);
    if (!b || typeof b !== "object" || !events.includes(b.event) || b.event === "inquiry") return c.json({error:"Invalid event"},400);
    const ok = await recordAnalytics(b.event as EventName,b);
    return c.json({ok});
  } catch { return c.json({error:"Analytics unavailable"},503); }
});

// ---------- admin auth ----------
app.get(`${P}/admin/status`, async (c) => c.json({ configured: !!(await kv.get("admin:cred")) }));

app.post(`${P}/admin/setup`, limit(4096), async (c) => {
  try {
    if (await kv.get("admin:cred")) return c.json({ error: "Admin is already set up." }, 403);
    const secret = Deno.env.get("ADMIN_SETUP_SECRET") ?? "";
    if (secret.length < 32 || secret.length > 256) return c.json({ error: "First-time setup is disabled. Configure ADMIN_SETUP_SECRET on the server." }, 403);
    const b = await c.req.json().catch(() => null);
    if (!b || typeof b.setupSecret !== "string" || b.setupSecret !== secret) return c.json({ error: "Invalid setup secret." }, 403);
    if (!passwordOK(b.password)) return c.json({ error: "Password must contain 12–256 characters." }, 400);
    const salt = rand(16), sessionVersion = rand(16);
    const cred = { salt, hash: await hash(b.password, salt), sessionVersion };
    // Insert rather than upsert: concurrent first-time requests cannot overwrite the owner.
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { error } = await db.from("kv_store_49d7236d").insert({ key: "admin:cred", value: cred });
    if (error?.code === "23505") return c.json({ error: "Admin is already set up." }, 403);
    if (error) throw error;
    return c.json({ token: await newSession(sessionVersion) });
  } catch (e) { console.log("setup error", e); return c.json({ error: "Setup failed" }, 500); }
});

app.post(`${P}/admin/login`, limit(8192), async (c) => {
  try {
    const ip = ipOf(c);
    if (await throttled(ip)) return c.json({ error: "Too many attempts. Try again in 10 minutes." }, 429);
    const cred = await kv.get("admin:cred");
    if (!cred) return c.json({ error: "Admin is not set up yet." }, 400);
    const b = await c.req.json().catch(() => null);
    const password = b?.password;
    // Permit legacy passwords on login; the stronger policy applies when creating/changing one.
    if (typeof password !== "string" || password.length > 1024 || (await hash(password, cred.salt)) !== cred.hash) {
      await recordFail(ip);
      return c.json({ error: "Incorrect password." }, 401);
    }
    await kv.del(`login:${ip}`);
    return c.json({ token: await newSession(cred.sessionVersion ?? "legacy") });
  } catch (e) { console.log("login error", e); return c.json({ error: "Login failed" }, 500); }
});

// everything below requires a valid admin session
app.use(`${P}/admin/*`, async (c, next) => {
  const path = new URL(c.req.url).pathname;
  if ([`${P}/admin/status`, `${P}/admin/setup`, `${P}/admin/login`].includes(path)) return next();
  const token = c.req.header("X-Admin-Token");
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return c.json({ error: "Unauthorized" }, 401);
  const [sess, cred] = await Promise.all([kv.get(`session:${token}`), kv.get("admin:cred")]);
  if (!sessionOK(sess, cred, Date.now())) {
    if (sess) await kv.del(`session:${token}`);
    return c.json({ error: "Session expired. Please sign in again." }, 401);
  }
  return next();
});

app.post(`${P}/admin/logout`, async (c) => {
  await kv.del(`session:${c.req.header("X-Admin-Token")}`);
  return c.json({ ok: true });
});

app.post(`${P}/admin/password`, limit(8192), async (c) => {
  try {
    const b = await c.req.json().catch(() => null);
    const cred = await kv.get("admin:cred");
    if (!cred || typeof b?.current !== "string" || b.current.length > 1024 || (await hash(b.current, cred.salt)) !== cred.hash) return c.json({ error: "Current password is incorrect." }, 400);
    if (!passwordOK(b.next)) return c.json({ error: "New password must contain 12–256 characters." }, 400);
    if (b.next === b.current) return c.json({ error: "Choose a different password." }, 400);
    const salt = rand(16);
    // All previous sessions become invalid immediately on their next authenticated request.
    await kv.set("admin:cred", { salt, hash: await hash(b.next, salt), sessionVersion: rand(16) });
    return c.json({ ok: true, note: "All previous sessions revoked. Sign in again." });
  } catch (e) { console.log("password error", e); return c.json({ error: "Could not change password" }, 500); }
});

// ---------- admin content ----------
// Private workspace: public /content continues to read only the published key.
const validSiteContent = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v) && JSON.stringify(v).length <= 600_000;
app.get(`${P}/admin/content-state`, async (c) => {
  const [content, updatedAt] = await Promise.all([kv.get("site:content"),kv.get("site:content:updatedAt")]);
  c.header("Cache-Control","no-store"); return c.json({content:content??null,updatedAt:updatedAt??null});
});
app.get(`${P}/admin/workspace`, async (c) => {
  const [draft, previous] = await Promise.all([kv.get("site:workspace:draft"),kv.get("site:workspace:previous")]);
  c.header("Cache-Control","no-store");return c.json({draft:draft??null,previous:previous??null});
});
app.put(`${P}/admin/workspace/draft`, limit(3 * MiB), async (c) => {
  const {content,base}=await c.req.json();
  if(!validSiteContent(content)||!(base===null||typeof base==="string"))return c.json({error:"Invalid draft or content exceeds size limit"},400);
  await kv.set("site:workspace:draft",{content,base,at:new Date().toISOString()});return c.json({ok:true});
});
app.delete(`${P}/admin/workspace/draft`, async (c) => {await kv.del("site:workspace:draft");return c.json({ok:true});});
app.get(`${P}/admin/revisions`, async (c) => {
  return c.json({ revisions: revisionSummaries(await kv.get("site:workspace:revisions")) });
});
app.get(`${P}/admin/revisions/:id`, async (c) => {
  const revision = revisionHistory(await kv.get("site:workspace:revisions")).find(r => r.id === c.req.param("id"));
  if (!revision) return c.json({ error: "Revision no longer available. Refresh the history." }, 404);
  return c.json({ revision });
});
app.put(`${P}/admin/content`, limit(3 * MiB), async (c) => {
  try {
    const { content, expectedUpdatedAt } = await c.req.json();
    if (!validSiteContent(content)) return c.json({ error: "Invalid content or content exceeds size limit" }, 400);
    const [previous, oldAt, history] = await Promise.all([kv.get("site:content"),kv.get("site:content:updatedAt"),kv.get("site:workspace:revisions")]);
    if(expectedUpdatedAt !== undefined && expectedUpdatedAt !== (oldAt??null)) return c.json({error:"Published content changed in another session. Export your draft, reload and review before publishing again."},409);
    const updatedAt=new Date().toISOString();
    const revisions = appendRevision(history, previous, updatedAt, oldAt??null, rand(16));
    await kv.mset(["site:content","site:content:updatedAt","site:workspace:previous","site:workspace:revisions"],[content,updatedAt,{content:previous??null,at:updatedAt,base:oldAt??null},revisions]);
    return c.json({ ok: true, updatedAt, seoDeploy: await requestSeoDeploy() });
  } catch (e) { console.log("save error", e); return c.json({ error: "Could not save" }, 500); }
});

// Protected by the existing admin-session middleware above.
app.get(`${P}/admin/inquiry-notifications`, async (c) => {
  const cfg = notificationConfig();
  const [last, lastTest] = await Promise.all([kv.get(NOTIFY_LAST), kv.get(NOTIFY_TEST)]);
  c.header("Cache-Control", "no-store");
  return c.json({ enabled: cfg.enabled, configured: cfg.configured, missing: cfg.missing, last: last ?? null, lastTest: lastTest ?? null });
});
app.post(`${P}/admin/inquiry-notifications/test`, async (c) => {
  const cfg = notificationConfig();
  if (!cfg.enabled || !cfg.configured) return c.json({ error: "Enable notifications and configure the server secrets first." }, 400);
  const lockKey = "rate:notification:test";
  const previous = Number(await kv.get(lockKey) ?? 0);
  if (Date.now() - previous < 60000) return c.json({ error: "Please allow one minute between test emails." }, 429);
  await kv.set(lockKey, Date.now());
  const result = await recordInquiryNotification(`test-${Date.now()}-${rand(6)}`, true);
  return c.json({ result });
});

app.get(`${P}/admin/messages`, async (c) => {
  const list = await kv.getByPrefix("msg:");
  list.sort((a: any, b: any) => (a.createdAt < b.createdAt ? 1 : -1));
  return c.json({ messages: list });
});
app.patch(`${P}/admin/messages/:id`, limit(64 * 1024), async (c) => {
  const id = c.req.param("id");
  const m = await kv.get(`msg:${id}`);
  if (!m) return c.json({ error: "Not found" }, 404);
  const b = await c.req.json().catch(() => null);
  if (!b || typeof b !== "object" || Array.isArray(b)) return c.json({ error: "Invalid update" }, 400);
  const updates: Record<string, unknown> = {};
  if ("read" in b) {
    if (typeof b.read !== "boolean") return c.json({ error: "Invalid read flag" }, 400);
    updates.read = b.read;
  }
  if ("status" in b) {
    if (!["new", "contacted", "proposal", "won", "lost"].includes(b.status)) return c.json({ error: "Invalid status" }, 400);
    updates.status = b.status;
  }
  if ("priority" in b) {
    if (!["low", "normal", "high"].includes(b.priority)) return c.json({ error: "Invalid priority" }, 400);
    updates.priority = b.priority;
  }
  if ("notes" in b) {
    if (typeof b.notes !== "string" || b.notes.length > 5000) return c.json({ error: "Notes must be at most 5000 characters" }, 400);
    updates.notes = b.notes;
  }
  if ("followUp" in b) {
    const d = b.followUp;
    if (typeof d !== "string" || (d !== "" && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(Date.parse(d)) || new Date(d).toISOString().slice(0, 10) !== d))) return c.json({ error: "Invalid follow-up date" }, 400);
    updates.followUp = d;
  }
  if (!Object.keys(updates).length) return c.json({ error: "No valid fields supplied" }, 400);
  const updated = { ...m, ...updates, updatedAt: new Date().toISOString() };
  await kv.set(`msg:${id}`, updated);
  return c.json({ ok: true, message: updated });
});
app.delete(`${P}/admin/messages/:id`, async (c) => {
  await kv.del(`msg:${c.req.param("id")}`);
  return c.json({ ok: true });
});

app.get(`${P}/admin/analytics`, async (c) => {
  const requested = Number(c.req.query("days") ?? 30);
  const days = [7,30,90].includes(requested) ? requested : 30;
  try { return c.json({days: await analyticsDays(days)}); }
  catch { return c.json({error:"Could not load analytics"},503); }
});

app.get(`${P}/admin/stats`, async (c) => {
  const days = (await kv.getByPrefix("stat:day:")) as { day: string; views: number; clicks: number }[];
  days.sort((a, b) => (a.day < b.day ? -1 : 1));
  const msgs = (await kv.getByPrefix("msg:")) as any[];
  return c.json({
    days: days.slice(-30),
    totalViews: days.reduce((n, d) => n + d.views, 0),
    messages: msgs.length,
    unread: msgs.filter((m) => !m.read).length,
    updatedAt: await kv.get("site:content:updatedAt"),
  });
});

// ---------- blog posts ----------
type Post = {
  id: string; slug: string; title: string; excerpt: string; content: string; cover: string; coverAlt: string;
  category: string; tags: string[]; author: string; status: "draft" | "published";
  publishedAt: string; createdAt: string; updatedAt: string;
  seoTitle: string; seoDescription: string; focusKeyword: string; canonical: string; ogImage: string; noindex: boolean; views: number;
};
const isLive = (p: Post) => p.status === "published" && new Date(p.publishedAt).getTime() <= Date.now();
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const words = (t: string) => (t.match(/\S+/g) || []).length;

// server-side SEO gate: an article cannot go live unless these pass
function seoErrors(p: Post): string[] {
  const e: string[] = [];
  if (!SLUG.test(p.slug) || p.slug.length > 90) e.push("URL slug must be lowercase letters, numbers and hyphens (max 90).");
  if (!p.title || p.title.length > 110) e.push("Title is required (max 110 characters).");
  const st = p.seoTitle || p.title;
  if (st.length < 20 || st.length > 65) e.push("SEO title must be 20–65 characters.");
  if (p.seoDescription.length < 70 || p.seoDescription.length > 165) e.push("Meta description must be 70–165 characters.");
  if (p.excerpt.length < 40) e.push("Excerpt must be at least 40 characters.");
  if (!p.cover) e.push("A cover image is required.");
  if (p.cover && p.coverAlt.length < 5) e.push("Cover image alt text is required.");
  if (words(p.content) < 150) e.push("Article body must be at least 150 words.");
  if (/!\[\s*\]\(/.test(p.content)) e.push("Every image in the body needs alt text.");
  return e;
}

function cleanPost(b: any, prev?: Post): Post {
  const now = new Date().toISOString();
  const tags = Array.isArray(b.tags) ? b.tags.map((t: unknown) => clip(t, 40)).filter(Boolean).slice(0, 12) : [];
  return {
    id: prev?.id ?? clip(b.id, 40),
    slug: clip(b.slug, 120).toLowerCase(),
    title: clip(b.title, 200), excerpt: clip(b.excerpt, 400),
    content: String(b.content ?? "").slice(0, 200_000),
    cover: clip(b.cover, 600), coverAlt: clip(b.coverAlt, 200),
    category: clip(b.category, 60) || "General", tags, author: clip(b.author, 80) || "Pethum Kashmira",
    status: b.status === "published" ? "published" : "draft",
    publishedAt: b.publishedAt && !isNaN(Date.parse(b.publishedAt)) ? new Date(b.publishedAt).toISOString() : (prev?.publishedAt || now),
    createdAt: prev?.createdAt ?? now, updatedAt: now,
    seoTitle: clip(b.seoTitle, 120), seoDescription: clip(b.seoDescription, 300),
    focusKeyword: clip(b.focusKeyword, 80), canonical: clip(b.canonical, 400), ogImage: clip(b.ogImage, 600),
    noindex: !!b.noindex, views: prev?.views ?? 0,
  };
}

const summary = (p: Post) => ({ ...p, content: undefined, readMinutes: Math.max(1, Math.round(words(p.content) / 200)) });
const allPosts = async () => (await kv.getByPrefix("post:")) as Post[];

app.get(`${P}/posts`, async (c) => {
  try {
    const list = (await allPosts()).filter(isLive).sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
    c.header("Cache-Control", "public, max-age=30");
    return c.json({ posts: list.map(summary) });
  } catch (e) { console.log("posts list error", e); return c.json({ error: "Could not load posts" }, 500); }
});

app.get(`${P}/posts/:slug`, async (c) => {
  try {
    const post = (await allPosts()).find((p) => p.slug === c.req.param("slug") && isLive(p));
    if (!post) return c.json({ error: "Not found" }, 404);
    return c.json({ post: { ...post, readMinutes: Math.max(1, Math.round(words(post.content) / 200)) } });
  } catch (e) { console.log("post read error", e); return c.json({ error: "Could not load post" }, 500); }
});

app.post(`${P}/posts/:slug/view`, async (c) => {
  try {
    const post = (await allPosts()).find((p) => p.slug === c.req.param("slug") && isLive(p));
    if (post) await kv.set(`post:${post.id}`, { ...post, views: (post.views || 0) + 1 });
    return c.json({ ok: true });
  } catch { return c.json({ ok: false }); }
});

app.get(`${P}/admin/posts`, async (c) => {
  const list = (await allPosts()).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return c.json({ posts: list.map(summary) });
});
app.get(`${P}/admin/posts/:id`, async (c) => {
  const post = await kv.get(`post:${c.req.param("id")}`);
  return post ? c.json({ post }) : c.json({ error: "Not found" }, 404);
});
app.put(`${P}/admin/posts/:id`, limit(2 * MiB), async (c) => {
  try {
    const id = c.req.param("id");
    if (!/^[a-z0-9-]{6,40}$/.test(id)) return c.json({ error: "Invalid id" }, 400);
    const prev = (await kv.get(`post:${id}`)) as Post | undefined;
    const post = cleanPost({ ...(await c.req.json()), id }, prev);
    post.id = id;
    if (!post.title) return c.json({ error: "Title is required." }, 400);
    if (!SLUG.test(post.slug)) return c.json({ error: "URL slug must be lowercase letters, numbers and hyphens." }, 400);
    if ((await allPosts()).some((p) => p.slug === post.slug && p.id !== id)) return c.json({ error: "Another post already uses this URL slug." }, 409);
    if (post.status === "published") {
      const errs = seoErrors(post);
      if (errs.length) return c.json({ error: "SEO requirements not met: " + errs.join(" ") , errors: errs }, 422);
    }
    await kv.set(`post:${id}`, post);
    return c.json({ post, seoDeploy: isLive(post) || (prev && isLive(prev)) ? await requestSeoDeploy() : "not-needed" });
  } catch (e) { console.log("post save error", e); return c.json({ error: "Could not save post" }, 500); }
});
app.delete(`${P}/admin/posts/:id`, async (c) => {
  const key = `post:${c.req.param("id")}`;
  const previous = await kv.get(key) as Post | undefined;
  await kv.del(key);
  return c.json({ ok: true, seoDeploy: previous && isLive(previous) ? await requestSeoDeploy() : "not-needed" });
});

// ---------- image upload (public bucket so the site can display images) ----------
app.post(`${P}/admin/upload`, limit(51 * MiB), async (c) => {
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.some((b) => b.name === BUCKET)) await supabase.storage.createBucket(BUCKET, { public: true, fileSizeLimit: 52428800 });
    const form = await c.req.parseBody();
    const file = form["file"];
    if (!(file instanceof File)) return c.json({ error: "Choose a file to upload." }, 400);
    if (!file.size) return c.json({ error: "Empty file." }, 400);
    const isModel = /\.glb$/i.test(file.name);
    const isPdf = /\.pdf$/i.test(file.name);
    const isVideo = !isModel && !isPdf && file.type.startsWith("video/");
    if (!isModel && !isPdf && !isVideo && !file.type.startsWith("image/")) return c.json({ error: "Please upload an image, video, GLB model or PDF." }, 400);
    if (isPdf && (file.size < 5 || file.size > 10 * 1024 * 1024)) return c.json({ error: "PDF must be up to 10 MB." }, 400);
    if (isModel && (file.size < 20 || file.size > 20 * 1024 * 1024)) return c.json({ error: "GLB must be between 20 bytes and 20 MB." }, 400);
    if (!isModel && !isPdf && !isVideo && file.size > 8 * 1024 * 1024) return c.json({ error: "Image must be under 8 MB." }, 400);
    if (isVideo && file.size > 50 * 1024 * 1024) return c.json({ error: "Video must be under 50 MB. Compress it or paste a YouTube/Vimeo link." }, 400);
    const bytes = await file.arrayBuffer();
    if (isPdf && new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return c.json({ error: "Invalid PDF header." }, 400);
    if (isModel) {
      const header = new DataView(bytes);
      if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== bytes.byteLength || header.getUint32(16,true)!==0x4e4f534a || header.getUint32(12,true)>bytes.byteLength-20) return c.json({ error: "Invalid GLB 2.0 file." }, 400);
    }
    const detected = isModel ? "model/gltf-binary" : isPdf ? "application/pdf" : mediaType(new Uint8Array(bytes), file.type);
    if (!detected) return c.json({ error: "Unsupported or invalid media. Use PNG, JPEG, WebP, GIF, AVIF, MP4, MOV or WebM. SVG uploads are disabled." }, 400);
    const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);
    const path = isModel ? `models/${Date.now()}-${crypto.randomUUID()}-${safe}` : isPdf ? `documents/${Date.now()}-${crypto.randomUUID()}-${safe}` : `${Date.now()}-${safe}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: detected, cacheControl: "31536000" });
    if (error) { console.log("upload error", error); return c.json({ error: "Upload failed" }, 500); }
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return c.json({ url: data.publicUrl });
  } catch (e) { console.log("upload exception", e); return c.json({ error: "Upload failed" }, 500); }
});

registerPortal(app, P);
Deno.serve(app.fetch);
