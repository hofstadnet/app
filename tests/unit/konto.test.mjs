import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kontoRoute, emptyShell } from '../../src/konto.js';

test('fellespakken og Konto-svaret går gjennom, resten av Konto ikke', () => {
  for (const p of ['/konto/shell/v1/shell.js', '/konto/shell/v1/tokens.css', '/konto/shell/badges.css', '/konto/shell/v1/fonts/fonts.css', '/konto/shell/v1/fonts/inter-latin-400.woff2']) assert.equal(kontoRoute(p)?.kind, 'shell', p);
  assert.equal(kontoRoute('/api/konto/me').kind, 'me');
  assert.equal(kontoRoute('/api/konto/login').kind, 'login');
  assert.equal(kontoRoute('/api/konto/meld').kind, 'meld');
  assert.equal(kontoRoute('/api/konto/meld/x').kind, 'blocked');
  for (const p of ['/api/konto/prefs', '/api/konto/prefs/forside']) assert.equal(kontoRoute(p).kind, 'prefs', p);
  for (const p of ['/api/konto/admin/users', '/api/konto/tokens', '/api/konto/me/x']) assert.equal(kontoRoute(p).kind, 'blocked', p);
  assert.deepEqual(kontoRoute('/konto'), { kind: 'page', to: '/api/konto/side?sti=%2Fkonto%2F' });
  assert.deepEqual(kontoRoute('/konto/admin'), { kind: 'page', to: '/api/konto/side?sti=%2Fkonto%2Fadmin' });
  assert.equal(kontoRoute('/api/konto/side').kind, 'side');
  for (const p of ['/konto/shell/../x.js', '/konto/shell/v1/a.html', '/kontoer', '/vaeret/konto/']) assert.notEqual(kontoRoute(p)?.kind, 'shell', p);
  assert.equal(kontoRoute('/kontoer'), null);
});

test('tom fellespakke når Konto ikke svarer', async () => {
  assert.match(await emptyShell('/konto/shell/v1/shell.js').text(), /mountShell/);
  assert.equal(await emptyShell('/konto/shell/v1/tokens.css').text(), '');
});

// Konto over bindingen: husker stien og hvem skallet sa, og svarer med status og sidene
const account = (seen, { status = 200, sites = ['flylogg'], fail = false } = {}) => ({
  handle: async (r, who) => {
    seen.push([new URL(r.url).pathname, r.method, who]);
    if (fail) throw new Error('nede');
    return new Response(JSON.stringify({ ok: status === 200, sites }), { status });
  },
});
const ASSETS = { fetch: async () => new Response('a') };

test('fellespakken, hvem man er og innstillingene går rett til Konto med site app, uten e-post', async () => {
  const { default: worker } = await import('../../src/index.js');
  const seen = [], wx = [];
  const env = { ACCOUNT: account(seen), WX: { fetch: async (r) => { wx.push(r.url); return new Response('x'); } }, ASSETS };
  await worker.fetch(new Request('https://app.example.invalid/konto/shell/v1/shell.js'), env);
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), env)).status, 200);
  await worker.fetch(new Request('https://app.example.invalid/api/konto/prefs'), env);
  await worker.fetch(new Request('https://app.example.invalid/api/konto/prefs/forside', { method: 'PUT', body: '{"v":1}', headers: { 'Content-Type': 'application/json' } }), env);
  await worker.fetch(new Request('https://app.example.invalid/api/konto/prefs/forside', { method: 'DELETE' }), env);
  assert.deepEqual(seen.map(([p, m]) => `${m} ${p}`), ['GET /konto/shell/v1/shell.js', 'GET /api/konto/me', 'GET /api/konto/prefs', 'PUT /api/konto/prefs/forside', 'DELETE /api/konto/prefs/forside']);
  for (const [, , who] of seen) assert.deepEqual(who, { site: 'app' });
  assert.deepEqual(wx, [], 'delene spørres ikke');
  // Konto svarer selv 401/403: det går rett ut
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), { ACCOUNT: account([], { status: 403 }), ASSETS })).status, 403);
  // Annet enn lesing og innstillinger, og tokener og admin, slippes ikke gjennom
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/me', { method: 'POST' }), env)).status, 405);
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/prefs/a/b', { method: 'PUT' }), env)).status, 404);
  for (const p of ['/api/konto/tokens', '/api/konto/admin/people', '/api/konto/eksport']) assert.equal((await worker.fetch(new Request('https://app.example.invalid' + p), env)).status, 404, p);
  assert.equal(seen.length, 5);
});

test('Konto nede eller uten binding: tom fellespakke og 503, aldri tilgang', async () => {
  const { default: worker } = await import('../../src/index.js');
  const down = { ACCOUNT: account([], { fail: true }), ASSETS };
  assert.match(await (await worker.fetch(new Request('https://app.example.invalid/konto/shell/v1/shell.js'), down)).text(), /mountShell/);
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), down)).status, 503);
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/konto/shell/v1/shell.js'), { ASSETS })).status, 200);
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), { ASSETS })).status, 503);
  // En feil fra Konto på en fil gir også den tomme
  assert.equal(await (await worker.fetch(new Request('https://app.example.invalid/konto/shell/v1/tokens.css'), { ACCOUNT: account([], { status: 404 }), ASSETS })).text(), '');
});

test('Konto-siden vises under første del personen har', async () => {
  const { default: worker } = await import('../../src/index.js');
  const { sidePart } = await import('../../src/konto.js');
  const k = await worker.fetch(new Request('https://app.example.invalid/konto/'), { ASSETS });
  assert.equal(k.headers.get('Location'), '/api/konto/side?sti=%2Fkonto%2F');
  const side = (env, sti = '%2Fkonto%2Fadmin') => worker.fetch(new Request(`https://app.example.invalid/api/konto/side?sti=${sti}`), env);
  assert.equal((await side({ ACCOUNT: account([], { sites: ['status', 'flylogg'] }), ASSETS })).headers.get('Location'), '/flylogg/konto/admin');
  assert.equal((await side({ ACCOUNT: account([], { sites: ['vaeret'] }), ASSETS }, 'https%3A%2F%2Fannet.example.invalid%2F')).headers.get('Location'), '/vaeret/konto/');
  // Ukjent innlogging eller Konto nede: under Været, der siden selv sier hva som mangler
  assert.equal((await side({ ACCOUNT: account([], { status: 401 }), ASSETS })).headers.get('Location'), '/vaeret/konto/admin');
  assert.equal((await side({ ACCOUNT: account([], { fail: true }), ASSETS })).headers.get('Location'), '/vaeret/konto/admin');
  assert.equal(sidePart([{ id: 'vaeret' }, { id: 'flylogg' }], null), 'vaeret');
});

test('«Logg inn» går gjennom Access på den samlede siden og tilbake til forsiden, ikke via en del', async () => {
  const { default: worker } = await import('../../src/index.js');
  const r = await worker.fetch(new Request('https://app.example.invalid/api/login'), { ASSETS });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('Location'), '/api/konto/login');
  const back = await worker.fetch(new Request('https://app.example.invalid/api/konto/login'), { ASSETS });
  assert.equal(back.headers.get('Location'), '/');
});

test('søket sender til forsiden', async () => {
  const { default: worker } = await import('../../src/index.js');
  const s = await worker.fetch(new Request('https://app.example.invalid/sok?q=Heia%20topp'), { ASSETS });
  assert.equal(s.headers.get('Location'), '/?q=Heia%20topp');
});
