import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as TEKST from '../../src/personvern-tekst.js';

const { NB } = TEKST;
import { PRIVACY, privacyRedirect, privacyHtml, privacyPage } from '../../src/personvern.js';
import worker from '../../src/index.js';

const tpl = readFileSync(new URL('../../public/personvern.html', import.meta.url), 'utf8');
const env = { ASSETS: { fetch: async (r) => (new URL(r.url).pathname === '/personvern.html' ? new Response(tpl, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : new Response('nei', { status: 404 })) } };

test('siden har ankrene delene lenker til, og bare norsk tekst til appen får engelsk', () => {
  const ids = ['felles', 'flylogg', 'vaeret', 'luftrom', 'status', 'kunnskap'];
  assert.deepEqual(NB.sites.map((s) => s.id), ids);
  assert.deepEqual(Object.keys(TEKST), ['NB']);
  for (const s of NB.sites) for (const x of s.sections) assert.ok(x.heading && x.text.length > 40, x.heading);
});

test('bloggen har sin egen side: ingen avsnitt om hofstad.net her, og ingen kildenavn uten åpent API', () => {
  for (const t of [NB]) {
    assert.ok(!t.sites.some((s) => s.id === 'hofstad-net'));
    const all = JSON.stringify(t);
    for (const bad of ['flysteder.', 'hpgt', 'LiveTrack', 'Web Analytics']) assert.ok(!all.includes(bad), bad);
  }
});

test('siden er åpen, escapet og uten innebygd kode eller stil', async () => {
  for (const path of Object.keys(PRIVACY)) {
    const res = await worker.fetch(new Request(`https://app.example.invalid${path}`), env);
    assert.equal(res.status, 200, path);
    const html = await res.text();
    assert.match(html, /<h2 id="flylogg">/);
    assert.match(html, /<h2 id="felles">/);
    // Bare de to skriptfilene fra malen, uten innhold, og ingen stil- eller hendelsesattributter
    const rest = html.replace('<script src="/theme.js"></script>', '').replace('<script type="module" src="/nf.js"></script>', '');
    assert.ok(!rest.toLowerCase().includes('<script'), path);
    assert.ok(!/\sstyle=|\son[a-z]+=/i.test(html), path);
    assert.ok(!html.includes('<!-- personvern -->') && !html.includes('{title}'), path);
  }
  assert.match(await (await worker.fetch(new Request('https://app.example.invalid/personvern/'), env)).text(), /<html lang="nb"/);
  const h = privacyHtml({ text: { ...NB, title: '<b>x</b>' }, blog: 'https://hofstad.net/personvern/' });
  assert.ok(h.includes('&lt;b&gt;x&lt;/b&gt;'));
});

test('gamle skrivemåter og den engelske adressen sendes til /personvern/', async () => {
  assert.equal(privacyRedirect('/personvern'), '/personvern/');
  assert.equal(privacyRedirect('/personvern.html'), '/personvern/');
  assert.equal(privacyRedirect('/privacy'), '/personvern/');
  assert.equal(privacyRedirect('/privacy/'), '/personvern/');
  assert.equal(privacyRedirect('/personvern/'), null);
  const r = await worker.fetch(new Request('https://app.example.invalid/personvern'), env);
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('Location'), '/personvern/');
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/personvern/', { method: 'POST' }), env)).status, 405);
  assert.equal((await privacyPage(env, new Request('https://app.example.invalid/personvern/', { method: 'HEAD' }), '/personvern/')).body, null);
});

test('bunnteksten på skallets sider lenker til appens egen personvernside', () => {
  for (const f of ['index.html', '404.html', '503.html', 'personvern.html']) {
    const html = readFileSync(new URL(`../../public/${f}`, import.meta.url), 'utf8');
    assert.match(html, /href="\/personvern\/">Personvern</, f);
    assert.ok(!html.includes('hofstad.net/personvern'), f);
  }
});

test('siden har det GDPR artikkel 13 krever: grunnlag, underleverandører med land, rettigheter og klage', () => {
  const all = JSON.stringify(NB);
  for (const need of ['artikkel 6 nr. 1 b', 'artikkel 6 nr. 1 f', 'Anthropic i USA', 'standardavtaler', 'Datatilsynet', 'innsyn', 'protestere', 'Backblaze i Nederland', 'personvern@hofstad.net']) assert.ok(all.includes(need), need);
  assert.deepEqual(NB.sites.find((s) => s.id === 'felles').sections.map((x) => x.heading).slice(-3), ['Underleverandører', 'Hvor lenge', 'Rettighetene dine']);
});
