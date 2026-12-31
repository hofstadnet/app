import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeHref, cleanCards, mergeCards, cleanSteps, skipList, pendingSteps, meShared } from '../../public/today.js';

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

test('stasjonene og bildene i et kort vaskes: tall innenfor grensene, bilder bare fra delen', () => {
  const [c] = cleanCards('vaeret', { v: 1, cards: [{ id: 'favoritter', title: 'Favoritter nå', kind: 'list', priority: 80, rows: [{ label: 'A', value: '4 (6) NV' }],
    stations: [
      { label: 'A', href: '#/stasjon/a', tone: 'ok', wind: 4.2, gust: 6, dir: 315, sectors: [{ from: 280, to: 340, q: 'good' }, { from: 250, to: 280, q: 'marginal' }, { from: 'x', to: 3 }], fit: 'Rett inn', temp: 3.4, age: '6 min' },
      { label: 'B', wind: -1, gust: 500, dir: 400, tone: 'rød', temp: 'kaldt' },
      { wind: 3 },
    ],
    images: [
      { src: 'api/v1/cameras/kam-1/image', label: 'Mot nord', href: '#/stasjon/a' },
      { src: 'https://example.invalid/x.jpg', label: 'Ute' },
      { src: '//example.invalid/x.jpg', label: 'Ute' },
      { src: 'api/v1/cameras/kam-2/image' },
      { src: '#/x', label: 'Ingen fil' },
    ] }] });
  assert.equal(c.stations.length, 2);
  assert.deepEqual(c.stations[0].sectors, [{ from: 280, to: 340, q: 'good' }, { from: 250, to: 280, q: 'marginal' }]);
  assert.equal(c.stations[0].href, 'vaeret/#/stasjon/a');
  assert.deepEqual([c.stations[1].wind, c.stations[1].gust, c.stations[1].dir, c.stations[1].tone, c.stations[1].temp], [null, null, null, '', null]);
  assert.deepEqual(c.images, [{ id: '', src: 'vaeret/api/v1/cameras/kam-1/image', label: 'Mot nord', href: 'vaeret/#/stasjon/a', timeline: false }]);
  assert.equal(c.viewer, '');
  assert.equal(c.rows.length, 1);
  // Bare list har stasjoner, og kort uten dem får tomme lister
  const [s] = cleanCards('vaeret', { v: 1, cards: [{ id: 's', title: 'S', kind: 'stat', value: '1', stations: [{ label: 'A' }] }] });
  assert.deepEqual([s.stations, s.images], [[], []]);
});

test('vinduet oppå siden: bare en modul rett under delen, og id-er som delen kjenner', () => {
  const [c] = cleanCards('vaeret', { v: 1, cards: [{ id: 'f', title: 'F', kind: 'list', priority: 1, rows: [], viewer: 'overlay.js',
    stations: [{ id: 'st-1', label: 'A' }, { id: '../x', label: 'B' }], images: [{ id: 'kam-1', src: 'api/v1/cameras/kam-1/image', label: 'K', timeline: true, station: 'st-1' }, { id: 'kam-2', src: 'api/v1/cameras/kam-2/image', label: 'L', station: '../x' }] }] });
  assert.equal(c.viewer, 'vaeret/overlay.js');
  assert.deepEqual(c.stations.map((s) => s.id), ['st-1', '']);
  assert.deepEqual([c.images[0].id, c.images[0].timeline, c.images[0].station], ['kam-1', true, 'st-1']);
  assert.equal('station' in c.images[1], false, 'ugyldig stasjon tas bort');
  for (const bad of ['../konto/x.js', 'https://example.invalid/x.js', 'x.mjs', 'a/b.js', '/x.js']) {
    const [d] = cleanCards('vaeret', { v: 1, cards: [{ id: 'f', title: 'F', kind: 'list', priority: 1, rows: [], viewer: bad }] });
    assert.equal(d.viewer, '', bad);
  }
});

test('forsiden deler svaret om personen med menyen: ukjent innlogging er aldri «ikke innlogget»', () => {
  const me = { ok: true, sites: ['vaeret'] };
  assert.deepEqual(meShared({ state: 'ok', me }), { me, known: true });
  assert.deepEqual(meShared({ state: 'none' }), { me: null, known: true });
  assert.deepEqual(meShared({ state: 'noaccess' }), { me: null, known: true });
  assert.deepEqual(meShared({ state: 'error' }), { me: null, known: false });
  assert.deepEqual(meShared(null), { me: null, known: false });
});
