import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMove, applyMove, b64urlEncode, PREFIXES, DEST } from '../../public/move.js';
import { PARTS } from '../../src/parts.js';

const enc = (part, obj) => `#v1.${part}.${b64urlEncode(JSON.stringify(obj))}`;

test('hver del kan flytte sine egne nøkler, og bare dem', () => {
  for (const p of PARTS) {
    assert.ok(PREFIXES[p.id]?.includes(`${p.store}.`), p.id);
    assert.equal(DEST[p.id], `/${p.id}/`);
  }
  const got = parseMove(enc('vaeret', { 'wx.favorites': '["1","2"]', 'flylogg.theme': 'x', 'wx.ø': 'x', 'wx.tall': 5 }));
  assert.deepEqual(got, { part: 'vaeret', entries: [['wx.favorites', '["1","2"]']] });
});

test('ugyldig innhold avvises', () => {
  for (const h of ['', '#v1.ukjent.e30', '#v2.vaeret.e30', '#v1.vaeret.!!', '#v1.vaeret.' + b64urlEncode('[1]'), '#v1.vaeret.' + b64urlEncode('ikke json')]) {
    assert.equal(parseMove(h), null, h);
  }
});

test('æøå og lange verdier tåles', () => {
  const got = parseMove(enc('flylogg', { 'flylogg.next': 'Blåbærtoppen' }));
  assert.equal(got.entries[0][1], 'Blåbærtoppen');
});

test('valg som alt finnes på den nye adressen, overskrives ikke', () => {
  const m = new Map([['wx.filter', 'ny']]);
  const storage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(applyMove(storage, [['wx.filter', 'gammel'], ['wx.favorites', '["1"]']]), 1);
  assert.equal(m.get('wx.filter'), 'ny');
  assert.equal(m.get('wx.favorites'), '["1"]');
});
