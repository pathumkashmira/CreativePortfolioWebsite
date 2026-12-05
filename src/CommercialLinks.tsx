import {useContent} from './content';
import {kindLabels,normalizeCommercial,pageKinds,publicPages} from './commercialConfig';
const button='inline-flex items-center justify-center rounded-full border border-white/20 px-5 py-3 text-sm font-medium hover:border-acid hover:text-acid focus-visible:outline-acid';
export default function CommercialLinks(){const c=useContent(),pages=publicPages(c.commercial),cfg=normalizeCommercial(c.commercial);if(!pages.length&&!cfg.productStudio)return null;return <nav aria-label="Commercial portfolio" className="flex flex-wrap gap-2">{pageKinds.filter(k=>pages.some(p=>p.kind===k)).map(k=><a key={k} href={`/${k}`} className={button}>{kindLabels[k]} ↗</a>)}{cfg.productStudio&&<a className={button} href="/product-studio">Product studio ↗</a>}</nav>;}
