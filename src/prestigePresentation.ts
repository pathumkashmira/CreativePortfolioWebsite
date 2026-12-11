// Public presentation only. Preserve original CMS uploads and settings.
export const PRESTIGE_POSTER="/campaigns/prestige/brand-poster.svg";
export const isPrestigeProject=(work:{slug?:string})=>work.slug==="prestige-eau-de-parfum";
export function isRejectedPrestigeFrame(src:unknown):boolean{
  if(typeof src!=="string")return false;
  let pathname=src.split(/[?#]/)[0];
  try{pathname=decodeURIComponent(pathname);}catch{/* keep encoded path */}
  return /(?:^|[/_-])prestige-(?:hero|reveal|liquid|cap|detail|label|share)\.(?:webp|png|jpe?g)$/i.test(pathname);
}
export function prestigeIndependentMedia(urls:string[]|undefined):string[]{
  return (urls??[]).filter(url=>!!url&&!isRejectedPrestigeFrame(url));
}
export function publicProjectPresentation<T extends {slug?:string;image?:string;shareImage?:string;gallery?:string[];caseProcessImages?:string[];caseProcess?:string;caseDeliverables?:string}>(work:T):T{
  if(!isPrestigeProject(work))return work;
  return {...work,image:work.image&&!isRejectedPrestigeFrame(work.image)?work.image:PRESTIGE_POSTER,shareImage:work.shareImage&&!isRejectedPrestigeFrame(work.shareImage)?work.shareImage:PRESTIGE_POSTER,
    gallery:prestigeIndependentMedia(work.gallery),caseProcessImages:prestigeIndependentMedia(work.caseProcessImages),
    caseProcess:work.caseProcess?.replace(/\s*All gallery stills come from the supplied film\.?/i,""),
    caseDeliverables:work.caseDeliverables?.replace(/\s+and selected campaign stills/i,"")};
}
