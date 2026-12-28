import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kontoRoute, emptyShell } from '../../src/konto.js';

test('fellespakken og Konto-svaret går gjennom, resten av Konto ikke', () => {
  for (const p of ['/konto/shell/v1/shell.js', '/konto/shell/v1/tokens.css', '/konto/shell/badges.css', '/konto/shell/v1/fonts/fonts.css', '/konto/shell/v1/fonts/inter-latin-400.woff2']) assert.equal(kontoRoute(p)?.kind, 'shell', p);
  assert.equal(kontoRoute('/api/konto/me').kind, 'me');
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

test('skallet sender fellespakken til Været og søket til forsiden', async () => {
  const { default: worker } = await import('../../src/index.js');
  const seen = [];
  const env = { WX: { fetch: async (r) => { seen.push(new URL(r.url).pathname); return new Response('x'); } }, ASSETS: { fetch: async () => new Response('a') } };
  await worker.fetch(new Request('https://app.example.invalid/konto/shell/v1/shell.js'), env);
  await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), env);
  assert.deepEqual(seen, ['/konto/shell/v1/shell.js', '/api/konto/me']);
  const s = await worker.fetch(new Request('https://app.example.invalid/sok?q=Heia%20topp'), env);
  assert.equal(s.headers.get('Location'), '/?q=Heia%20topp');
  const k = await worker.fetch(new Request('https://app.example.invalid/konto/'), env);
  assert.equal(k.headers.get('Location'), '/api/konto/side?sti=%2Fkonto%2F');
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/tokens'), env)).status, 404);
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/konto/shell/v1/shell.js'), { ASSETS: env.ASSETS })).status, 200);
});

// En del som svarer på /api/konto/me med status, og husker hva den fikk
const part = (status, seen, id) => ({ fetch: async (r) => { seen.push(`${id} ${new URL(r.url).pathname}`); return new Response(JSON.stringify({ ok: status === 200, sites: ['flylogg'] }), { status }); } });

test('hvem man er: første del som sier ja, også når man bare har Flylogg', async () => {
  const { default: worker } = await import('../../src/index.js');
  const seen = [];
  const env = { WX: part(403, seen, 'wx'), FLIGHTS: part(200, seen, 'flights'), STATUS: part(403, seen, 'status'), ASSETS: { fetch: async () => new Response('a') } };
  const r = await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), env);
  assert.equal(r.status, 200);
  assert.deepEqual((await r.json()).sites, ['flylogg']);
  assert.deepEqual(seen, ['wx /api/konto/me', 'flights /api/konto/me'], 'Været først, så stopper det ved første ja');
  // Konto-siden går til en del man har
  const k = await worker.fetch(new Request('https://app.example.invalid/api/konto/side?sti=%2Fkonto%2Fadmin'), env);
  assert.equal(k.headers.get('Location'), '/flylogg/konto/admin');
  // Ukjent sti gir forsiden av Konto
  const x = await worker.fetch(new Request('https://app.example.invalid/api/konto/side?sti=https%3A%2F%2Fannet.example.invalid%2F'), env);
  assert.equal(x.headers.get('Location'), '/flylogg/konto/');
});

test('hvem man er: 403 uten tilgang noe sted, 401 uten innlogging, 503 når ingen svarer', async () => {
  const { default: worker } = await import('../../src/index.js');
  const { meStatus } = await import('../../src/konto.js');
  const seen = [];
  const all = (s) => ({ WX: part(s, seen, 'wx'), FLIGHTS: part(s, seen, 'flights'), STATUS: part(s, seen, 'status'), ASSETS: { fetch: async () => new Response('a') } });
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), all(403))).status, 403);
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), all(401))).status, 401);
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), all(429))).status, 503);
  // Været nede: Flylogg svarer likevel
  const down = { WX: { fetch: async () => { throw new Error('nede'); } }, FLIGHTS: part(200, seen, 'flights'), ASSETS: { fetch: async () => new Response('a') } };
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/me'), down)).status, 200);
  assert.equal(meStatus([403, 401]), 403);
  assert.equal(meStatus([0, 429]), 503);
  // En del med feil kan være den personen har: ukjent, ikke «Ingen tilgang»
  assert.equal(meStatus([403, 503, 403]), 503);
  assert.equal(meStatus([403, 0]), 503);
  assert.equal(meStatus([401, 503]), 401);
  assert.equal(meStatus([]), 503);
  // Uten ja noe sted vises Konto-siden under Været, som selv sier hva som mangler
  const k = await worker.fetch(new Request('https://app.example.invalid/api/konto/side'), all(401));
  assert.equal(k.headers.get('Location'), '/vaeret/konto/');
});

test('«Logg inn» i toppfeltet på forsiden går samme vei som knappen', async () => {
  const { default: worker } = await import('../../src/index.js');
  const r = await worker.fetch(new Request('https://app.example.invalid/api/login'), { ASSETS: { fetch: async () => new Response('a') } });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('Location'), '/vaeret/api/login?forsiden=1');
});
