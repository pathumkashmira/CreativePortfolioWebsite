import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const script=resolve('scripts/prerender-seo.mjs');
function run({index=true,code='SELF_SIGNED_CERT_IN_CHAIN',unsafe=false,htmlNoindex=false}={}){
 const dir=mkdtempSync(join(tmpdir(),'seo-diagnostic-'));
 try{
  mkdirSync(join(dir,'.figma/make'),{recursive:true});mkdirSync(join(dir,'utils/supabase'),{recursive:true});mkdirSync(join(dir,'dist'));
  const shell=`<!doctype html><html><head>${htmlNoindex?'<meta name="robots" content="noindex, nofollow">':''}</head><body><div id="root"></div></body></html>`;
  writeFileSync(join(dir,'dist/index.html'),shell);
  writeFileSync(join(dir,'.figma/make/site.json'),JSON.stringify({robots:{index}}));
  writeFileSync(join(dir,'utils/supabase/info.tsx'),'export const projectId = "test";\nexport const publicAnonKey = "fixture-only";');
  const mock=join(dir,'mock.mjs');
  writeFileSync(mock,`globalThis.fetch=async (_url,options)=>{ console.log('MOCK_FETCH_CALLED'); if(options.redirect!=='error')throw Error('Unsafe redirect policy'); throw new TypeError('fetch failed',{cause:Object.assign(new Error('test error'),{code:${JSON.stringify(code)}})}); };`);
  const env={...process.env};delete env.NODE_TLS_REJECT_UNAUTHORIZED;delete env.SEO_OUT_DIR;
  if(unsafe)env.NODE_TLS_REJECT_UNAUTHORIZED='0';
  const r=spawnSync(process.execPath,['--use-system-ca','--experimental-strip-types','--import',mock,script],{cwd:dir,encoding:'utf8',env});
  assert.notEqual(r.status,0);assert.equal(readFileSync(join(dir,'dist/index.html'),'utf8'),shell);assert.equal(existsSync(join(dir,'dist/sitemap.xml')),false);assert.ok(!r.stderr.includes('fixture-only'));
  return r.stdout+'\n'+r.stderr;
 }finally{rmSync(dir,{recursive:true,force:true});}
}
test('disabled indexing fails before fetch',()=>{const s=run({index:false});assert.match(s,/indexing is disabled/);assert.doesNotMatch(s,/MOCK_FETCH_CALLED/);});
test('noindex HTML fails before fetch',()=>{const s=run({htmlNoindex:true});assert.match(s,/indexing is disabled/);assert.doesNotMatch(s,/MOCK_FETCH_CALLED/);});
test('certificate failure has safe CA guidance and no generated output',()=>{const s=run();assert.match(s,/MOCK_FETCH_CALLED/);assert.match(s,/SELF_SIGNED_CERT_IN_CHAIN/);assert.match(s,/NODE_EXTRA_CA_CERTS/);assert.match(s,/Do not disable TLS validation/);});
test('network failure has distinct guidance',()=>{const s=run({code:'ECONNRESET'});assert.match(s,/ECONNRESET/);assert.match(s,/network\/proxy configuration/);});
test('unsafe TLS environment is rejected without fetch',()=>{const s=run({unsafe:true});assert.match(s,/Unsafe TLS configuration/);assert.doesNotMatch(s,/MOCK_FETCH_CALLED/);});
