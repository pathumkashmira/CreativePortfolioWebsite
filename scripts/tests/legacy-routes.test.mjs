import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveRoute} from '../../src/legacyRoutes.ts';

const redirect = path => resolveRoute(new URL(path,'https://pethum.dev'));

test('old public pages resolve identically on Vercel and in-app', () => {
  const {redirects} = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf-8'));
  for (const {source,destination,permanent} of redirects) {
    const base = source.replace('/:path*','');
    assert.equal(permanent,true);
    assert.equal(redirect(base),destination);
    assert.equal(redirect(base + '/slug?ref=test'),destination+'?ref=test');
  }
});

test('preserve moved homepage links and ignore editor or project URLs', () => {
  assert.equal(redirect('/?ref=test#archive'),'/work?ref=test#archive');
  assert.equal(redirect('/#films'),'/work#films');
  assert.equal(redirect('/#pricing'),'/about#pricing');
  assert.equal(redirect('/#toolkit'),'/about#tools');
  assert.equal(redirect('/#lab-media-demo'),'/work');
  assert.equal(redirect('/#playground'),'/work');
  assert.equal(redirect('/#contact'),'/contact#contact');
  assert.equal(redirect('/#project-inquiry'),'/contact#project-inquiry');
  assert.equal(redirect('/#blog'),'/blog');
  assert.equal(redirect('/#testimonials'),'/about#testimonials');
  for (const path of ['/#/admin','/work/lab','/?project=lab#archive','/blog/experiences','/client-portal','/labour']) {
    assert.equal(redirect(path),undefined);
  }
});
