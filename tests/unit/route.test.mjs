import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { match, inner, outerLocation, isLocal } from '../../src/route.js';
import { PARTS } from '../../src/parts.js';

const wx = PARTS.find((p) => p.id === 'vaeret');

test('stien velger delen, og resten går videre uten stien', () => {
  assert.deepEqual(match('/vaeret/api/v1/stations', PARTS), { part: wx, rest: '/api/v1/stations' });
  assert.deepEqual(match('/vaeret/', PARTS), { part: wx, rest: '/' });
  assert.deepEqual(match('/vaeret', PARTS), { part: wx, rest: null });
  assert.equal(match('/', PARTS), null);
  assert.equal(match('/style.css', PARTS), null);
  assert.equal(match('/ukjent/x', PARTS), null);
});

test('tjenesten ser sin egen vert og samme spørring', () => {
  const u = inner('https://app.example.invalid/vaeret/termikk.html?lat=1', wx, '/termikk.html');
  assert.equal(u.href, 'https://wx.hofstad.net/termikk.html?lat=1');
  assert.equal(inner('http://localhost:4350/vaeret/', wx, '/', { keepHost: true }).href, 'http://localhost:4350/');
});

test('lokalt på app.localhost ser delen localhost, så testbrukeren slipper inn', () => {
  assert.equal(inner('http://app.localhost:4346/vaeret/x?y=1', wx, '/x', { keepHost: true }).href, 'http://localhost:4346/x?y=1');
  assert.ok(isLocal('localhost') && isLocal('app.localhost'));
  assert.ok(!isLocal('app.example.invalid') && !isLocal('localhost.example.invalid') && !isLocal('applocalhost'));
});

test('videresendinger fra roten får stien foran, relative og /cdn-cgi/ står urørt', () => {
  const o = { innerOrigin: 'https://wx.hofstad.net', outerOrigin: 'https://app.example.invalid' };
  assert.equal(outerLocation('/flyvaer', wx, o), '/vaeret/flyvaer');
  assert.equal(outerLocation('../?ingen-tilgang', wx, o), '../?ingen-tilgang');
  assert.equal(outerLocation('/cdn-cgi/access/login', wx, o), '/cdn-cgi/access/login');
  assert.equal(outerLocation('https://wx.hofstad.net/x?y#z', wx, o), 'https://app.example.invalid/vaeret/x?y#z');
  assert.equal(outerLocation('https://annen.example.invalid/', wx, o), 'https://annen.example.invalid/');
  assert.equal(outerLocation('//annen.example.invalid/', wx, o), '//annen.example.invalid/');
});

test('token-API, MCP og mottak slippes ikke gjennom skallet', async () => {
  const { blocked } = await import('../../src/route.js');
  const fl = PARTS.find((p) => p.id === 'flylogg'), st = PARTS.find((p) => p.id === 'status');
  assert.equal(blocked(fl, '/api/v1/flights'), true);
  assert.equal(blocked(fl, '/api/mcp'), true);
  assert.equal(blocked(fl, '/api/mcp/x'), true);
  assert.equal(blocked(fl, '/api/mcpx'), false);
  assert.equal(blocked(fl, '/api/flights'), false);
  assert.equal(blocked(fl, '/api/x/../v1/flights'), true);
  assert.equal(blocked(wx, '/api/token/v1/stations'), true);
  assert.equal(blocked(wx, '/api/v1/stations'), false);
  assert.equal(blocked(st, '/token/v1/status'), true);
  assert.equal(blocked(fl, '/api/admin/users'), true);
  assert.equal(blocked(fl, '/api/tokens'), true);
  assert.equal(blocked(wx, '/api/admin/feeds'), true);
  assert.equal(blocked(wx, '/api/me/tokens'), true);
  assert.equal(blocked(wx, '/api/me'), false);
  assert.equal(blocked(st, '/api/v1/tokens/x'), true);
  assert.equal(blocked(st, '/api/v1/services'), false);
});

test('forsiden lister delene fra PARTS, og navnene escapes', async () => {
  const { partsHtml } = await import('../../src/home.js');
  const html = partsHtml(PARTS);
  for (const p of PARTS) assert.ok(html.includes(`href="${p.id}/"`) && html.includes(p.name));
  const one = partsHtml([{ id: 'x', name: '<b>', about: '"' }]);
  assert.ok(one.includes('data-name="&lt;b&gt;"') && one.includes('<strong>&lt;b&gt;</strong><span>&quot;</span>'));
  assert.ok(!one.includes('<b>'));
});

test('hver del har en binding i wrangler.jsonc, og id-ene er gyldige stier', async () => {
  const { readFileSync } = await import('node:fs');
  const conf = readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8');
  for (const p of PARTS) {
    assert.match(p.id, /^[a-z][a-z0-9-]{0,30}$/);
    assert.ok(conf.includes(`"binding": "${p.binding}"`), p.binding);
  }
  assert.equal(new Set(PARTS.map((p) => p.id)).size, PARTS.length);
});

test('svar fra delens innlogging går ut som de er, også med ?forsiden=1 (gamle lenker)', async () => {
  const { default: worker } = await import('../../src/index.js');
  const env = {
    FLIGHTS: { fetch: async () => new Response(null, { status: 302, headers: { Location: '../' } }) },
    ASSETS: { fetch: async () => new Response('x') },
  };
  for (const q of ['?forsiden=1', '']) assert.equal((await worker.fetch(new Request(`https://app.example.invalid/flylogg/api/login${q}`), env)).headers.get('Location'), '../');
});

test('andre skrivemåter av en stoppet sti slipper ikke gjennom', async () => {
  const { blocked, canonical } = await import('../../src/route.js');
  const fl = PARTS.find((p) => p.id === 'flylogg'), st = PARTS.find((p) => p.id === 'status');
  for (const [part, rest] of [
    [wx, '//api/me/tokens'], [st, '//api/v1/tokens'], [fl, '/api//v1/health'], [fl, '/api//mcp'],
    [fl, '/api/./v1/flights'], [fl, '/api/%2e%2e/api/v1/x'], [fl, '/api%2fv1/flights'], [fl, '/api\\v1/flights'],
    [fl, '/API/V1/flights'], [wx, '/Api/Me/Tokens'], [st, '/MCP'],
  ]) assert.equal(blocked(part, rest), true, rest);
  assert.equal(canonical('/api/me'), true);
  assert.equal(canonical('/api//me'), false);
  assert.equal(canonical('/a/../b'), false);
  assert.equal(canonical('/a/%2E/b'), false);
});

test('administrasjon og tokener i Konto stoppes under alle delene', async () => {
  const { blocked } = await import('../../src/route.js');
  for (const part of PARTS) {
    assert.equal(blocked(part, '/api/konto/admin'), true, part.id);
    assert.equal(blocked(part, '/api/konto/admin/users/1'), true, part.id);
    assert.equal(blocked(part, '/api/konto/tokens'), true, part.id);
    assert.equal(blocked(part, '/api/konto/tokens/abc'), true, part.id);
    assert.equal(blocked(part, '/api/konto/me'), false, part.id);
  }
});

test('Workeren svarer 404 på dobbel skråstrek og Konto-administrasjon, uansett metode', async () => {
  const { default: worker } = await import('../../src/index.js');
  let reached = 0;
  const svc = { fetch: async () => { reached += 1; return new Response('ok'); } };
  const env = { FLIGHTS: svc, WX: svc, STATUS: svc, ASSETS: { fetch: async () => new Response('a') } };
  for (const [method, path] of [['GET', '/vaeret//api/me/tokens'], ['GET', '/status//api/v1/tokens'], ['GET', '/flylogg/api//v1/health'],
    ['POST', '/vaeret/api/konto/admin/users'], ['PATCH', '/flylogg/api/konto/tokens/x'], ['DELETE', '/status/api/konto/tokens/x']]) {
    const r = await worker.fetch(new Request(`https://app.example.invalid${path}`, { method }), env, {});
    assert.equal(r.status, 404, `${method} ${path}`);
  }
  assert.equal(reached, 0);
});

test('en side i delen som ikke finnes, gir skallets 404-side i nettleseren', async () => {
  const { default: worker } = await import('../../src/index.js');
  const svc = { fetch: async () => new Response('', { status: 404 }) };
  let asked = null;
  const env = { FLIGHTS: svc, WX: svc, STATUS: svc, ASSETS: { fetch: async (r) => { asked = new URL(r.url).pathname; return new Response('<h1>Fant ikke siden</h1>', { headers: { 'Content-Type': 'text/html' } }); } } };
  const html = { Accept: 'text/html,*/*' };
  let r = await worker.fetch(new Request('https://app.example.invalid/flylogg/finnesikke', { headers: html }), env, {});
  assert.equal(r.status, 404);
  assert.equal(asked, '/404.html');
  assert.match(await r.text(), /Fant ikke siden/);
  asked = null;
  r = await worker.fetch(new Request('https://app.example.invalid/flylogg/api/finnesikke', { headers: html }), env, {});
  assert.equal(asked, null);
  r = await worker.fetch(new Request('https://app.example.invalid/flylogg/finnesikke'), env, {});
  assert.equal(asked, null);
});

test('en del som ikke svarer eller feiler, gir en side med Prøv igjen, og 503 til API-et', async () => {
  const { default: worker } = await import('../../src/index.js');
  let asked = null;
  const assets = { fetch: async (r) => { asked = new URL(r.url).pathname; return new Response('<h1>Svarer ikke</h1>', { headers: { 'Content-Type': 'text/html' } }); } };
  const html = { Accept: 'text/html,*/*' };
  const down = { fetch: async () => { throw new Error('Worker finnes ikke'); } };
  let r = await worker.fetch(new Request('https://app.example.invalid/vaeret/', { headers: html }), { WX: down, ASSETS: assets }, {});
  assert.equal(r.status, 503);
  assert.equal(asked, '/503.html');
  assert.equal(r.headers.get('Cache-Control'), 'no-store');
  asked = null;
  r = await worker.fetch(new Request('https://app.example.invalid/vaeret/api/v1/stations', { headers: html }), { WX: down, ASSETS: assets }, {});
  assert.equal(r.status, 503);
  assert.equal(asked, null);
  // Feil i delen: en side uten egen HTML gir samme side, men delens egen feilside og API-svar går gjennom
  const fail = (type) => ({ fetch: async () => new Response('feil', { status: 500, headers: { 'Content-Type': type } }) });
  r = await worker.fetch(new Request('https://app.example.invalid/vaeret/', { headers: html }), { WX: fail('text/plain'), ASSETS: assets }, {});
  assert.equal(r.status, 503);
  asked = null;
  r = await worker.fetch(new Request('https://app.example.invalid/vaeret/', { headers: html }), { WX: fail('text/html'), ASSETS: assets }, {});
  assert.equal(r.status, 500);
  assert.equal(asked, null);
  r = await worker.fetch(new Request('https://app.example.invalid/vaeret/api/x', { headers: html }), { WX: fail('application/json'), ASSETS: assets }, {});
  assert.equal(r.status, 500);
});

test('forespørselen til delen sier at den kommer fra den samlede siden', async () => {
  const { default: worker } = await import('../../src/index.js');
  let seen = null;
  const svc = { fetch: async (r) => { seen = r.headers.get('X-HN-App'); return new Response('ok'); } };
  const env = { FLIGHTS: svc, WX: svc, STATUS: svc, ASSETS: { fetch: async () => new Response('a') } };
  await worker.fetch(new Request('https://app.example.invalid/vaeret/stasjon'), env, {});
  assert.equal(seen, '1');
});

test('kortene på I dag får plass på 320 px (stor tekst og zoom gir ikke vannrett rulling)', () => {
  const css = readFileSync(new URL('../../public/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.cards \{[^}]*minmax\(min\(20rem, 100%\), 1fr\)/);
});
