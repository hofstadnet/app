import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kontoRoute, emptyShell } from '../../src/konto.js';

test('fellespakken og Konto-svaret går gjennom, resten av Konto ikke', () => {
  for (const p of ['/konto/shell/v1/shell.js', '/konto/shell/v1/tokens.css', '/konto/shell/badges.css', '/konto/shell/v1/fonts/fonts.css', '/konto/shell/v1/fonts/inter-latin-400.woff2']) assert.equal(kontoRoute(p)?.kind, 'shell', p);
  assert.equal(kontoRoute('/api/konto/me').kind, 'me');
  for (const p of ['/api/konto/admin/users', '/api/konto/tokens', '/api/konto/me/x']) assert.equal(kontoRoute(p).kind, 'blocked', p);
  assert.deepEqual(kontoRoute('/konto'), { kind: 'page', to: '/vaeret/konto/' });
  assert.deepEqual(kontoRoute('/konto/'), { kind: 'page', to: '/vaeret/konto/' });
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
  assert.equal(k.headers.get('Location'), '/vaeret/konto/');
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/api/konto/tokens'), env)).status, 404);
  assert.equal((await worker.fetch(new Request('https://app.example.invalid/konto/shell/v1/shell.js'), { ASSETS: env.ASSETS })).status, 200);
});
