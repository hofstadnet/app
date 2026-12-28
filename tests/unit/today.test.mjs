import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeHref, cleanCards, mergeCards, cleanSteps, skipList, pendingSteps } from '../../public/today.js';

test('lenker fra delene holdes inne i delen', () => {
  assert.equal(safeHref('vaeret', 'stasjon/12'), 'vaeret/stasjon/12');
  assert.equal(safeHref('vaeret', '#favoritter'), 'vaeret/#favoritter');
  for (const bad of ['https://example.invalid/', '//example.invalid', '/flylogg/', 'javascript:alert(1)', '../flylogg/', 'a/../../b', '\\\\x']) {
    assert.equal(safeHref('vaeret', bad), '', bad);
  }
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


test('«Kom i gang»: stegene vaskes, hoppet over tas bort, og alt ferdig gir ingenting', () => {
  const v = cleanSteps('vaeret', { v: 1, steps: [
    { id: 'omrade', title: 'Velg område', href: 'flyvaer', done: false, label: 'Velg' },
    { id: 'favoritter', title: 'Favoritter', href: '#/liste', done: true },
    { id: 'ut', title: 'Ut', href: 'https://example.invalid/', done: false },
    { id: 'Stor', title: 'Ugyldig id', href: 'x', done: false },
    { id: 'tom', title: '', href: 'x', done: false },
  ] });
  assert.deepEqual(v.map((s) => [s.id, s.href, s.done]), [['omrade', 'vaeret/flyvaer', false], ['favoritter', 'vaeret/#/liste', true]]);
  assert.equal(v[1].label, 'Åpne', 'knappen har tekst uten label');
  assert.deepEqual(cleanSteps('vaeret', { v: 1, cards: [] }), [], 'eldre svar uten steps');
  const f = cleanSteps('flylogg', { v: 1, steps: [{ id: 'forste-tur', title: 'Første tur', href: '#/logg', done: false }] });
  const p = pendingSteps([v, f]);
  assert.deepEqual([p.done, p.total, p.steps.map((s) => s.id)], [1, 3, ['omrade', 'favoritter', 'forste-tur']]);
  const skipped = new Map([['vaeret', new Set(['omrade'])], ['flylogg', new Set(['forste-tur'])]]);
  assert.equal(pendingSteps([v, f], skipped), null, 'resten er ferdig: borte');
  assert.equal(pendingSteps([[], []]), null);
  assert.deepEqual(skipList({ v: ['omrade', 'omrade', 'X', 3] }), ['omrade']);
  assert.deepEqual(skipList(null), []);
});
