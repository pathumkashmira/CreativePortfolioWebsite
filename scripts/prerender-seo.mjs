import {projectTestimonials} from "../src/testimonialProjects.ts";
import {publicProjectPresentation,isPrestigeProject} from "../src/prestigePresentation.ts";
import {mediaKind} from "../src/mediaPolicy.ts";
import {parseBlenderSource} from '../src/blenderSource.ts';
import {labPageEntries,customLabPageModels,bundledLabName,labKindLabels,parseGraph,geometryShapeNames,materialPatternNames} from "../src/labExperiments.ts";
import { isAcademicWork } from "../src/workClassification.ts";
// Optional production build step, Node 22+. Uses public published data only.
// Run after vite build. For offline testing: --snapshot path/to/public-snapshot.json
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {publicPages,commercialPath,pageKinds,kindLabels,publicMedia,validSlug,splitSlugs} from '../src/commercialConfig.ts';
const out=process.env.SEO_OUT_DIR||'dist';
const shell=await readFile(join(out,'index.html'),'utf8');
if(!/<div\s+id=["']root["']\s*>\s*<\/div>/i.test(shell))throw Error('Expected a fresh Vite SPA build. Run pnpm build before generating SEO files.');
// Check launch approval before making network requests or reading a snapshot.
const blocked=/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(shell)||JSON.parse(await readFile('.figma/make/site.json','utf8')).robots?.index===false;
if(blocked)throw Error('SEO build indexing is disabled (.figma/make/site.json robots.index or HTML robots meta). Use pnpm build for preview. Enable indexing only after approving the public production launch, then rebuild.');
const snapshotIndex=process.argv.indexOf('--snapshot');let c,posts;
if(snapshotIndex>=0){({content:c,posts}=JSON.parse(await readFile(process.argv[snapshotIndex+1],'utf8')));}else{
 const info=await readFile('utils/supabase/info.tsx','utf8');const id=info.match(/projectId\s*=\s*["']([a-z0-9]+)["']/)?.[1],key=info.match(/publicAnonKey\s*=\s*["']([^"']+)["']/)?.[1];if(!id||!key)throw Error('Public Supabase configuration missing');
 const api=`https://${id}.supabase.co/functions/v1/make-server-49d7236d`;
 // Use the platform's trusted CA store (see package.json). Never bypass TLS checks.
 if(process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw Error('Unsafe TLS configuration: unset NODE_TLS_REJECT_UNAUTHORIZED before the live SEO build.');
 const fetchPublic=async path=>{
  let response;
  try{response=await fetch(api+path,{headers:{Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(15000),redirect:'error'});}
  catch(error){
   const code=error?.cause?.code;
   const certificateError=['SELF_SIGNED_CERT_IN_CHAIN','DEPTH_ZERO_SELF_SIGNED_CERT','UNABLE_TO_VERIFY_LEAF_SIGNATURE','UNABLE_TO_GET_ISSUER_CERT_LOCALLY','CERT_HAS_EXPIRED','CERT_NOT_YET_VALID','ERR_TLS_CERT_ALTNAME_INVALID'].includes(code);
   const advice=certificateError?'Check the trusted CA store in the build environment. If needed, use NODE_EXTRA_CA_CERTS with a PEM bundle provided by your platform administrator. Do not disable TLS validation. Alternatively use an explicitly supplied public snapshot or build in a trusted network environment.':'Check Supabase availability, network/proxy configuration and outbound HTTPS access.';
   throw new Error(`SEO fetch failed for ${path} (${code||error?.name||'network error'}). ${advice} No SEO pages were generated.`,{cause:error});
  }
  if(!response.ok)throw Error(`Public endpoint ${path} returned ${response.status}`);
  return response.json();
 };
 const [data,articles]=await Promise.all([fetchPublic('/content'),fetchPublic('/posts')]);c=data.content;posts=articles.posts;
 if(!Array.isArray(posts))throw Error('Invalid public article list');
 // The list endpoint intentionally omits the body. Fetch each public article, not admin data.
 const summaries=posts;posts=[];
 for(let i=0;i<summaries.length;i+=5){const batch=summaries.slice(i,i+5);posts.push(...await Promise.all(batch.map(async summary=>{
  if(!validSlug(summary.slug))throw Error('Invalid article slug');
  const {post}=await fetchPublic('/posts/'+summary.slug);
  if(!post||post.slug!==summary.slug||post.status!=='published'||typeof post.content!=='string')throw Error('Public article changed during build: '+summary.slug);
  return post;
 })));}
}
if(!c||!c.seo||!c.hero||!Array.isArray(c.works)||!Array.isArray(posts))throw Error('Publish CMS content first; public snapshot is incomplete.');
c={...c,works:c.works.map(publicProjectPresentation)};
const origin=new URL(c.seo.siteUrl);if(origin.protocol!=='https:'||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash)throw Error('Publish a valid HTTPS canonical site origin first.');
const absolute=x=>{const s=publicMedia(x);return s?new URL(s,origin).href:'';};
const name=`${c.hero.first} ${c.hero.last}`, pages=publicPages(c.commercial), works=c.works.filter(w=>w?.visible===true&&!isAcademicWork(w)&&w.caseStudyEnabled!==false&&typeof w.slug==='string'&&validSlug(w.slug));
const live=posts.filter(p=>p?.status==='published'&&validSlug(p.slug)&&Number.isFinite(Date.parse(p.publishedAt))&&Date.parse(p.publishedAt)<=Date.now());
if(live.some(p=>typeof p.content!=='string'||!p.content.trim()))throw Error('Published article body missing from snapshot');
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));const json=v=>JSON.stringify(v).replace(/</g,'\\u003c');
const para=v=>`<p>${esc(v)}</p>`;const link=(p,title)=>`<li><a href="${esc(p)}">${esc(title)}</a></li>`;const list=items=>`<ul>${items.join('')}</ul>`;
const entries=new Map();const put=(path,title,desc,body,{image='',schema,video,noindex=false,canonical="",images=[],h1=title}={})=>{if(entries.has(path))throw Error(`Duplicate route ${path}`);entries.set(path,{title,desc,body,image,schema,video,noindex,canonical,images,h1});};
const clean=v=>typeof v==='string'?v.trim():'';
const paragraphs=v=>clean(v).split(/\n\s*\n/).filter(Boolean).map(para).join('');
const imageTag=(src,alt)=>absolute(src)?`<img src="${esc(absolute(src))}" alt="${esc(alt)}" loading="lazy" decoding="async" style="max-width:100%;height:auto">`:'';
const section=(title,body)=>body?`<section><h2>${esc(title)}</h2>${body}</section>`:'';
const shown=id=>Array.isArray(c.sections)&&c.sections.some(s=>s.id===id&&s.show===true);
const personId=origin.origin+'/#person';
const person={'@type':'Person','@id':personId,name,url:origin.origin+'/',jobTitle:clean(c.profile?.role)||undefined,description:shown('about')?clean(c.profile?.bio)||clean(c.profile?.about)||undefined:undefined,sameAs:(c.links||[]).map(l=>absolute(l.url)).filter(u=>u&&new URL(u).origin!==origin.origin)};
const portrait=shown('about')&&c.profile?.aboutPortrait?.enabled!==false?absolute(c.profile?.aboutPortrait?.src):'';
if(portrait)person.image=portrait;
const graph=(...nodes)=>({'@context':'https://schema.org','@graph':[person,...nodes]});
const bread=(path,title,parent)=>({'@type':'BreadcrumbList',itemListElement:[{name:'Home',item:origin.origin+'/'},...(parent?[{name:parent[0],item:new URL(parent[1],origin).href}]:[]),{name:title,item:new URL(path,origin).href}].map((v,i)=>({'@type':'ListItem',position:i+1,...v}))});
const graphNav=list([link('/','Home'),...pageKinds.filter(k=>pages.some(p=>p.kind===k)).map(k=>link('/'+k,kindLabels[k])),...(works.length?[link('/work','Work')]:[]),link('/blog','Insights'),...(shown('about')?[link('/about','About')]:[]),...(shown('contact')?[link('/#contact','Contact')]:[])]);
const credentials=c.works.filter(w=>w?.visible===true&&isAcademicWork(w));
const education=credentials.length?`<section id="education"><h2>Education &amp; qualifications</h2>${credentials.map(w=>`<article><h3>${esc(w.title)}</h3>${para([w.subtitle,w.year].filter(Boolean).join(' · '))}${paragraphs(w.description)}${imageTag(w.image,w.title)}${w.highlight?para(w.highlight):''}</article>`).join('')}</section>`:'';
const about=shown('about')?section('About',paragraphs(c.profile?.about)+paragraphs(c.profile?.bio)+(portrait?imageTag(portrait,c.profile?.aboutPortrait?.alt||name):'')+list((c.aboutFacts||[]).map(f=>`<li>${esc(f.label)}: ${esc(f.value)}</li>`))):'';
const mediaTag=(src,title)=>mediaKind(src)==="video"&&absolute(src)?`<video controls playsinline preload="none" src="${esc(absolute(src))}" style="max-width:100%;height:auto"></video>`:imageTag(src,title);
const projectCards=items=>items.map(w=>`<article><h3>${w.caseStudyEnabled!==false&&validSlug(w.slug||'')?`<a href="/work/${esc(w.slug)}">${esc(w.title)}</a>`:esc(w.title)}</h3>${para(w.description)}${isPrestigeProject(w)&&absolute(w.video)?mediaTag(w.video,w.title):imageTag(w.image,w.title)}</article>`).join('');
const homeWorks=c.works.filter(w=>w?.visible===true&&!isAcademicWork(w)&&(shown('archive')||(shown('featured')&&w.featured)||(isPrestigeProject(w)&&w.featured&&w.caseStudyEnabled!==false&&!!w.video)));
const capabilities=shown('capabilities')?section('Capabilities',(c.capabilities||[]).map(v=>`<h3>${esc(v.title)}</h3>${para(v.description)}`).join('')):'';
const serviceLinks=pages.filter(p=>p.kind==='services');
// Bundled files use the same IDs and names as Vite's model glob. No hashed asset URL is guessed.
const bundled=[];
if(c.labIncludeBundled!==false&&shown('playground')){
  const walk=async(dir,relative='')=>{let files;try{files=await readdir(dir,{withFileTypes:true});}catch(e){if(e.code==='ENOENT')return;throw e;}for(const f of files){const rel=relative+f.name;if(f.isDirectory())await walk(join(dir,f.name),rel+'/');else if(f.isFile()&&f.name.endsWith('.glb')){const path='./assets/models/'+rel;bundled.push({id:'bundled:'+path,name:bundledLabName(path),category:'3D model',description:'Inspect the geometry, materials and surface structure in real time.'});}}};
  await walk('src/assets/models');bundled.sort((a,b)=>a.id.localeCompare(b.id));
}
const experiments=shown('playground')?labPageEntries([...customLabPageModels(c.labModels),...bundled],c.labMedia):[];
const experimentCards=items=>items.map(e=>`<article><h3><a href="${esc(e.path)}">${esc(e.name)}</a></h3>${para(e.category||labKindLabels[e.kind])}${paragraphs(e.description)}${imageTag(e.poster,e.name)}</article>`).join('');
const labSection=experiments.length?`<section id="playground"><h2>Creative Lab</h2>${list([link('/lab','All experiments')])}${experimentCards(experiments)}</section>`:'';
if(experiments.length){
  put('/lab',`Creative Lab | ${name}`,'Explore published 3D, motion, image and procedural node experiments.',experimentCards(experiments)+graphNav,{h1:'Creative Lab',images:experiments.map(e=>e.poster),schema:graph(bread('/lab','Creative Lab'))});
  for(const e of experiments){const m=e.media,g=m?.kind==='nodes'?parseGraph(m.graph):null;const images=[...new Set([e.poster,m?.kind!=='video'?m?.image:'',m?.kind==='nodes'?m.graphImage:'',...e.gallery].filter(Boolean))];
    const video=m&&m.kind!=='image'&&absolute(m.video)?`<video controls preload="none" src="${esc(absolute(m.video))}"${absolute(m.poster)?` poster="${esc(absolute(m.poster))}"`:''} style="max-width:100%;height:auto"></video>`:'';
    const source=m?.kind==='nodes'?parseBlenderSource(m.blenderSource):null;
    const tech=[source?`Blender ${source.version}: ${source.nodes.length} source nodes / ${source.links.length} links (reference only)`:'',labKindLabels[e.kind],e.category,e.tools,g?`${g.nodes.length} browser graph nodes`:'',g?.geometry?geometryShapeNames[g.geometry.shape]:'',g?.material?materialPatternNames[g.material.pattern]:'',g?.compositor?`Compositing: ${g.compositor.source} input`: '',g?.particles?`Particle simulation: ${g.particles.emitter} emitter`:''].filter(Boolean);
    const related=experiments.filter(v=>v.path!==e.path).sort((a,b)=>Number(b.category===e.category)-Number(a.category===e.category)||Number(b.kind===e.kind)-Number(a.kind===e.kind)).slice(0,4);
    put(e.path,`${e.name} | ${name}`,clean(e.description).slice(0,160)||labKindLabels[e.kind],list([link('/lab','Creative Lab')])+paragraphs(e.description)+section('Published output',images.map(src=>imageTag(src,e.name)).join('')+video)+section('Technical breakdown',list(tech.map(v=>`<li>${esc(v)}</li>`))+paragraphs(e.notes))+(g?para('Enable JavaScript to interact with the browser-authored graph and animation.'):e.kind==='model'?para('Enable JavaScript to inspect the interactive model.'): '')+section('Related experiments',list(related.map(v=>link(v.path,v.name))))+graphNav,{h1:e.name,image:e.poster,images,schema:graph({'@type':'CreativeWork',name:e.name,description:e.description,url:new URL(e.path,origin).href,image:images.map(absolute).filter(Boolean),genre:e.category||labKindLabels[e.kind],creator:{'@id':personId}},bread(e.path,e.name,['Creative Lab','/lab']))});
  }
}
const reviewMarkup=entries=>entries.filter(e=>e&&e.visible===true&&clean(e.name)&&clean(e.quote)).map(e=>`<figure><blockquote>${paragraphs(e.quote)}</blockquote><figcaption>${esc([e.name,e.sourceLabel,e.project].filter(Boolean).join(" · "))}</figcaption></figure>`).join("");
const homeBody=paragraphs(c.profile?.role)+paragraphs(c.commercial?.headline)+paragraphs(c.profile?.intro)+about+(shown('about')&&credentials.length?list([link('/about#education','Education & qualifications')]):'')+section('Selected work',projectCards(homeWorks))+capabilities+section('Services',serviceLinks.map(p=>`<h3><a href="${esc(commercialPath(p))}">${esc(p.title)}</a></h3>${para(p.description)}`).join(''))+labSection+(shown("testimonials")?section("Client feedback",reviewMarkup(c.testimonials||[])):"")+graphNav;
put('/',c.seo.title||name,c.seo.description||'',homeBody,{h1:name,image:c.seo.ogImage,images:[...homeWorks.map(w=>w.image),...experiments.map(m=>m.poster||m.image||m.graphImage)].filter(Boolean),schema:graph({'@type':'WebSite','@id':origin.origin+'/#website',name:c.seo.title||name,url:origin.origin+'/',description:c.seo.description,inLanguage:'en',publisher:{'@id':personId}})});
if(shown('about'))put('/about',`About | ${name}`,clean(c.profile?.intro).slice(0,160),about+education+graphNav,{h1:name,image:portrait,schema:graph(bread('/about','About'))});
put('/work',`Selected work | ${name}`,'Selected CGI, 3D animation and creative projects.',projectCards(works)+graphNav,{h1:'Selected work',noindex:!works.length,images:works.map(w=>w.image),schema:graph(bread('/work','Work'))});
for(const w of works){const path='/work/'+w.slug;const media=[w.image,...(Array.isArray(w.gallery)?w.gallery:[]),...(Array.isArray(w.caseProcessImages)?w.caseProcessImages:[]),w.compareBefore,w.compareAfter].filter(Boolean);const images=media.filter(src=>mediaKind(src)!=="video");const details=[['Project overview',w.description],['Brief',w.caseBrief],['Creative direction',w.caseDirection],['Production process',w.caseProcess],['Deliverables',w.caseDeliverables],['Outcome',w.caseOutcome]].map(([label,value])=>section(label,paragraphs(value))).join('');put(path,`${w.title} | ${name}`,clean(w.caseBrief||w.description).slice(0,160),details+section('Project media',media.map(src=>mediaTag(src,w.title)).join('')+(w.video&&absolute(w.video)?(mediaKind(w.video)==='video'?mediaTag(w.video,w.title):`<p><a href="${esc(absolute(w.video))}">Project video</a></p>`):''))+section("Client feedback",reviewMarkup(projectTestimonials(c.testimonials,w)))+graphNav,{h1:w.title,image:w.shareImage||w.image,images,schema:graph({'@type':'CreativeWork',name:w.title,description:w.description,url:new URL(path,origin).href,image:images.map(absolute).filter(Boolean),creator:{'@id':personId}},bread(path,w.title,['Work','/work']))});}
if(shown('about'))for(const w of credentials.filter(w=>validSlug(w.slug||''))){put('/work/'+w.slug,'Education & qualifications | '+name,'This qualification is listed on the professional profile.',list([link('/about#education','View education & qualifications')]),{h1:'Education & qualifications',noindex:true});}
for(const k of pageKinds){const items=pages.filter(p=>p.kind===k);put('/'+k,`${kindLabels[k]} | ${name}`,`Explore published ${kindLabels[k].toLowerCase()} and related work.`,list(items.map(p=>link(commercialPath(p),p.title)))+graphNav,{h1:kindLabels[k],noindex:!items.length,schema:graph(bread('/'+k,kindLabels[k]))});}
for(const p of pages){const path=commercialPath(p),related=splitSlugs(p.related),projects=splitSlugs(p.projects),schema=p.kind==='services'?{'@context':'https://schema.org','@type':'Service',name:p.title,description:p.description,provider:{'@type':'Person',name}}:undefined;let video;
 if(p.kind==='films'){const yt=p.video.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/),vm=p.video.match(/vimeo\.com\/(?:video\/)?(\d+)/);const embed=yt?`https://www.youtube.com/embed/${yt[1]}`:vm?`https://player.vimeo.com/video/${vm[1]}`:'';video={title:p.title,description:p.description.slice(0,2048),thumbnail:absolute(p.image),url:embed||absolute(p.video),embed:!!embed,uploadDate:p.uploadDate};}
 const vSchema=video?{'@context':'https://schema.org','@type':'VideoObject',name:p.title,description:p.description,thumbnailUrl:[video.thumbnail],uploadDate:p.uploadDate,[video.embed?'embedUrl':'contentUrl']:video.url}:undefined;
 const media=video?(video.embed?`<iframe title="${esc(p.title)}" src="${esc(video.url)}" loading="lazy" allowfullscreen></iframe>`:`<video controls preload="none" src="${esc(video.url)}" poster="${esc(video.thumbnail)}"></video>`):'';
 put(path,p.seoTitle||`${p.title} | ${name}`,p.seoDescription||p.description,para(p.description)+media+(!video?imageTag(p.image,p.imageAlt||p.title):'')+p.body.split(/\n\s*\n/).map(para).join('')+list(works.filter(w=>projects.has(w.slug)).map(w=>link('/work/'+w.slug,w.title)))+list(pages.filter(s=>s.kind==='services'&&related.has(s.slug)&&s.slug!==p.slug).map(s=>link(commercialPath(s),s.title)))+graphNav,{h1:p.title,image:p.image,schema:graph(...(vSchema||schema?[{...(vSchema||schema),'@context':undefined,url:new URL(path,origin).href}]:[]),bread(path,p.title,[kindLabels[p.kind],'/'+p.kind])),video});}
put('/blog',`Insights | ${name}`,'Published articles and production insights.',list(live.map(p=>link('/blog/'+p.slug,p.title)))+graphNav,{h1:'Insights'});
// Safe text/heading markup for the complete published Markdown article. No raw HTML injection.
const markdown=source=>source.replace(/\r/g,'').split(/\n\s*\n/).map(block=>{
 if(block.startsWith('```'))return `<pre><code>${esc(block.replace(/^```[^\n]*\n?/,'').replace(/\n?```$/,''))}</code></pre>`;
 return block.split('\n').map(line=>{const h=/^#{1,4}\s+(.+)$/.exec(line);return h?`<h2>${esc(h[1])}</h2>`:para(line);}).join('');
}).join('');
for(const p of live){const path='/blog/'+p.slug,url=new URL(path,origin).href,canonical=absolute(p.canonical)||url;put(path,p.seoTitle||`${p.title} | ${name}`,p.seoDescription||p.excerpt,para(p.excerpt)+imageTag(p.cover,p.coverAlt||p.title)+markdown(p.content)+graphNav,{h1:p.title,image:p.ogImage||p.cover,images:[p.cover],canonical,noindex:!!p.noindex,schema:graph({'@type':'BlogPosting',headline:p.title,description:p.excerpt,datePublished:p.publishedAt,dateModified:p.updatedAt,author:{'@type':'Person',name:p.author||name},mainEntityOfPage:url,image:absolute(p.cover)||undefined},bread(path,p.title,['Insights','/blog']))});}
// Existing PrivacyPage remains the full interactive notice; this is its plain HTML summary.
put('/privacy',`Privacy | ${name}`,'Information about portfolio inquiries, analytics and third-party content.',section("Project inquiries",para("When you send an inquiry, your contact details and project brief are stored in the portfolio's Supabase backend so the site operator can respond and manage the request. Please do not submit passwords, payment details or sensitive documents. If email alerts are enabled, an email provider may process a notification containing an inquiry reference."))+section("Analytics & device preferences",para("The site records aggregate engagement counts, such as page views, project opens, viewport categories and resource link clicks. It does not store visitor IDs or raw referrer URLs in these analytics aggregates. Operational server logs may include request metadata. Optional browser analytics respect Do Not Track, Global Privacy Control and the preference below. Saved inquiries are counted for operational purposes. Local storage also remembers motion, visual theme and analytics preferences."))+section("External content & links",para("External sites, hosted images, embedded video providers and linked resources may handle information according to their own policies. Media hosted in public storage may be accessible by direct URL."))+section("Client portal",para("Project information and uploaded deliverables are stored separately from public portfolio content. Access requires a confidential project code, and download links expire. Do not share access credentials. Contact the site operator to request revocation or deletion."))+section("Questions & data requests",para("Contact the portfolio operator to ask about information you submitted or request correction or deletion."))+graphNav,{h1:'Privacy'});
const meta=(attr,k,v)=>`<meta ${attr}="${esc(k)}" content="${esc(v)}">`;
function render(path,entry){const url=new URL(path,origin).href,img=absolute(entry.image||c.seo.ogImage);let html=shell.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi,'').replace(/<meta\b[^>]*>/gi,tag=>/\b(?:name|property)\s*=\s*["'](?:description|keywords|robots|og:(?:title|description|url|image|image:alt|type)|twitter:(?:title|description|image))["']/i.test(tag)?'':tag).replace(/<link\b[^>]*rel\s*=\s*["']canonical["'][^>]*>/gi,'').replace(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'');const head=[`<title>${esc(entry.title)}</title>`,meta('name','description',entry.desc),meta('name','robots',entry.noindex?'noindex, follow':'index, follow, max-image-preview:large'),...(entry.noindex?[meta('name','pk-route-noindex','1')]:[]),...(entry.noindex?[]:[`<link rel="canonical" href="${esc(entry.canonical||url)}">`]),meta('property','og:type','website'),meta('property','og:title',entry.title),meta('property','og:description',entry.desc),meta('property','og:url',url),meta('name','twitter:title',entry.title),meta('name','twitter:description',entry.desc),...(img?[meta('property','og:image',img),meta('property','og:image:alt',entry.h1),meta('name','twitter:image',img)]:[]),...(entry.schema?[`<script type="application/ld+json">${json(entry.schema)}</script>`]:[])].join('\n');html=html.replace(/<\/head>/i,()=>head+'\n<style>.seo-snapshot h1{font-size:2.5rem;font-weight:800;margin:1rem 0}.seo-snapshot h2{font-size:1.5rem;font-weight:700;margin:1.5rem 0 .5rem}.seo-snapshot h3{font-size:1.15rem;font-weight:600;margin:.8rem 0}.seo-snapshot p,.seo-snapshot ul{margin:.75rem 0}.seo-snapshot a{text-decoration:underline}.seo-snapshot img{max-height:420px;object-fit:contain}.seo-snapshot pre{white-space:pre-wrap;overflow-wrap:anywhere}</style>\n</head>');return html.replace(/<div\s+id=["']root["']\s*>\s*<\/div>/i,()=>`<div id="root"><main style="max-width:72rem;margin:auto;padding:2rem;line-height:1.65" class="seo-snapshot"><h1>${esc(entry.h1)}</h1>${entry.body}</main></div>`);}
for(const [path,entry] of entries){const file=join(out,path==='/'?'index.html':path.slice(1)+'.html');await mkdir(dirname(file),{recursive:true});await writeFile(file,render(path,entry));}
await writeFile(join(out,'404.html'),render('/404',{title:'Page not found',h1:'Page not found',desc:'This page is unavailable.',body:graphNav,noindex:true}));
const urls=[...entries].filter(([path,e])=>!e.noindex&&(!e.canonical||e.canonical===new URL(path,origin).href)).map(([path,e])=>{const loc=new URL(path,origin).href,img=absolute(e.image);const v=e.video;return `<url><loc>${esc(loc)}</loc>${[...new Set([img,...(e.images||[]).map(absolute)].filter(Boolean))].map(i=>`<image:image><image:loc>${esc(i)}</image:loc></image:image>`).join('')}${v?`<video:video><video:thumbnail_loc>${esc(v.thumbnail)}</video:thumbnail_loc><video:title>${esc(v.title)}</video:title><video:description>${esc(v.description)}</video:description><video:${v.embed?'player_loc':'content_loc'}>${esc(v.url)}</video:${v.embed?'player_loc':'content_loc'}></video:video>`:''}</url>`;});

await writeFile(join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${urls.join('\n')}\n</urlset>\n`);
await writeFile(join(out,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${origin.origin}/sitemap.xml\n`);console.log(`SEO snapshot: ${entries.size} HTML pages, ${urls.length} sitemap URLs. Rebuild after CMS changes.`);

const aiLines=[`# ${name.replace(/\s+/g,' ')}`,`> ${clean(c.seo.description).replace(/\s+/g,' ')}`, '', '## Published pages', ...[...entries].filter(([path,e])=>!e.noindex&&(!e.canonical||e.canonical===new URL(path,origin).href)).map(([path,e])=>`- [${e.h1.replace(/[\[\]\r\n]/g,' ')}](${new URL(path,origin).href}): ${clean(e.desc).replace(/\s+/g,' ').slice(0,220)}`)];
await writeFile(join(out,'llms.txt'),aiLines.join('\n')+'\n');
// Known interactive-only routes get a noindex shell instead of the homepage snapshot.
await writeFile(join(out,'app-shell.html'),render('/app-shell',{title:name,h1:'Interactive portfolio',desc:'Enable JavaScript to explore this experience.',body:graphNav,noindex:true}));
