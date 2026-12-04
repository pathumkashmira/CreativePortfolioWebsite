import { api } from "./content";

export const ANALYTICS_KEY = "pk_analytics_optout";
export function analyticsAllowed() {
  try {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    return !location.hash.startsWith("#/admin") && !sessionStorage.getItem("pk_admin_token") && !localStorage.getItem("pk_admin_token") && localStorage.getItem(ANALYTICS_KEY) !== "1" && nav.doNotTrack !== "1" && nav.globalPrivacyControl !== true;
  } catch { return false; }
}
export function trackEvent(event: "page" | "project" | "showreel" | "resource" | "outbound", label = "") {
  if (!analyticsAllowed()) return;
  let source = "Direct / unknown";
  try {
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.toLowerCase();
      source = host === location.hostname ? "Internal" : /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host) ? "Search" : /(^|\.)(facebook\.com|instagram\.com|linkedin\.com|tiktok\.com|youtube\.com|x\.com|twitter\.com|t\.co)$/.test(host) ? "Social" : "Other referral";
    }
  } catch { /* unknown source */ }
  const device = matchMedia("(max-width: 767px)").matches ? "Small screen" : matchMedia("(max-width: 1023px)").matches ? "Medium screen" : "Large screen";
  void api("/analytics/event", { body: { event, label, source, device } }).catch(() => {});
}
