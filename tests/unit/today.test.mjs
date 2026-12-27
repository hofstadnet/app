import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeHref, favParam, cleanCards, mergeCards, mergeHits } from '../../public/today.js';

test('lenker fra delene holdes inne i delen', () => {
  assert.equal(safeHref('vaeret', 'stasjon/12'), 'vaeret/stasjon/12');
  assert.equal(safeHref('vaeret', '#favoritter'), 'vaeret/#favoritter');
  for (const bad of ['https://example.invalid/', '//example.invalid', '/flylogg/', 'javascript:alert(1)', '../flylogg/', 'a/../../b', '\\\\x']) {
    assert.equal(safeHref('vaeret', bad), '', bad);
  }
});

test('favoritter: JSON-liste, enkle id-er, høyst 20', () => {
  assert.equal(favParam('["a1","b-2",3]'), 'a1,b-2,3');
  assert.equal(favParam('["a,b","<x>"]'), '');
  assert.equal(favParam('ikke json'), '');
  assert.equal(favParam(JSON.stringify(Array.from({ length: 30 }, (_, i) => `s${i}`))).split(',').length, 20);
});

test('kort vaskes: kjente typer, høyst 3, tekst og tall', () => {
  const cards = cleanCards('vaeret', { v: 1, cards: [
    { id: 'a', title: 'A', kind: 'list', priority: 150, rows: [{ label: 'x', value: 1, href: 'https://example.invalid' }] },
    { id: 'b', title: 'B', kind: 'html' },
    { id: 'c', title: { x: 1 }, kind: 'stat' },
    { id: 'd', title: 'D', kind: 'stat', value: '3', tone: 'rød' },
    { id: 'e', title: 'E', kind: 'status' },
    { id: 'f', title: 'F', kind: 'status' },
  ] });
  assert.deepEqual(cards.map((c) => c.id), ['a', 'd', 'e']);
  assert.equal(cards[0].priority, 100);
  assert.equal(cards[0].rows[0].href, '');
  assert.equal(cards[1].tone, 'calm');
  assert.deepEqual(cleanCards('x', { v: 2, cards: [{ title: 'A', kind: 'stat' }] }), []);
});

test('sammenslåing: høyest prioritet først, ett hero-kort', () => {
  const a = cleanCards('vaeret', { v: 1, cards: [{ title: 'A', kind: 'stat', priority: 10, hero: true }, { title: 'B', kind: 'stat', priority: 90 }] });
  const b = cleanCards('flylogg', { v: 1, cards: [{ title: 'C', kind: 'stat', priority: 50, hero: true }] });
  const { hero, cards } = mergeCards([a, b]);
  assert.equal(hero.title, 'C');
  assert.deepEqual(cards.map((c) => c.title), ['B', 'A']);
});

test('søketreff slås sammen og vaskes', () => {
  const hits = mergeHits([
    { part: 'vaeret', name: 'Været', body: { v: 1, hits: [{ label: 'Heia', href: 'stasjon/1' }, { label: 'Ut', href: 'https://example.invalid' }] } },
    { part: 'flylogg', name: 'Flylogg', body: null },
  ]);
  assert.deepEqual(hits.map((h) => h.href), ['vaeret/stasjon/1']);
});
