export type SeoDeployStatus = "disabled" | "queued" | "failed" | "not-needed";
export async function requestSeoDeploy(): Promise<SeoDeployStatus> {
  const secret = Deno.env.get("SEO_VERCEL_DEPLOY_HOOK");
  if (!secret) return "disabled";
  try {
    const url = new URL(secret);
    if (url.origin !== "https://api.vercel.com" || url.username || url.password || url.search || url.hash || !/^\/v1\/integrations\/deploy\/[^/]+\/[^/]+$/.test(url.pathname)) return "failed";
    const response = await fetch(url, { method: "POST", redirect: "error", signal: AbortSignal.timeout(5000) });
    return response.ok ? "queued" : "failed";
  } catch { return "failed"; }
}
