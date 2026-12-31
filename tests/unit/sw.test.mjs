// Service workeren for forsiden (public/sw.js): den skal slippe alle delene og API-et rett til nettet og bare lagre
// forsiden og skallets egne filer, så ingenting fra delene eller om personen havner i mellomlageret.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PARTS } from '../../src/parts.js';
import { SHELL } from '../../src/konto.js';

const src = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
const PASS = JSON.parse(/const PASS = (\[[^\]]+\])/.exec(src)[1].replace(/'/g, '"'));
const OWN = new RegExp(/const OWN = \/(.+)\/;\n/.exec(src)[1]);

test('alle delene, API-et og innloggingen går utenom service workeren', () => {
  for (const p of PARTS) assert.ok(PASS.includes(`/${p.id}/*`), p.id);
  for (const p of ['/api/*', '/cdn-cgi/*']) assert.ok(PASS.includes(p), p);
});

test('bare skallets egne filer og fellespakken lagres', () => {
  for (const f of readdirSync(new URL('../../public/', import.meta.url)).filter((n) => /\.(js|css|svg)$/.test(n) && !['sw.js', 'flytt.js'].includes(n))) assert.ok(OWN.test('/' + f), f);
  for (const p of ['/konto/shell/v1/shell.js', '/konto/shell/badges.css', '/konto/shell/v1/fonts/inter-latin.woff2', '/vendor/fonts/fonts.css']) assert.ok(OWN.test(p), p);
  assert.ok(SHELL.test('/konto/shell/v1/shell.js'));
  for (const p of ['/api/konto/me', '/konto/', '/konto/admin', '/flylogg/', '/vaeret/app.js', '/status/', '/sw.js', '/flytt.html', '/404.html']) assert.ok(!OWN.test(p), p);
});

test('lagrer aldri en videresending eller svar fra andre', () => {
  assert.match(src, /r\.type === 'basic' && !r\.redirected/);
  assert.match(src, /url\.origin !== self\.location\.origin/);
  assert.doesNotMatch(src.replace(/\/\/.*$/gm, ''), /importScripts|import\s*\(/);
});
