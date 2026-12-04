const initialRobots = Array.from(document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"]')).map(m => m.content).join(",");
const blockedAtBuild = /(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test(initialRobots);
export function robotsPolicy(noindex = false) {
  return blockedAtBuild || noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
}
