import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeHref, cleanCards, mergeCards, cleanSteps, skipList, pendingSteps, meShared } from '../../public/today.js';

test('lenker fra delene holdes inne i delen', () => {
  assert.equal(safeHref('vaeret', 'stasjon/12'), 'vaeret/stasjon/12');
  assert.equal(safeHref('vaeret', '#favoritter'), 'vaeret/#favoritter');
  for (const bad of ['https://example.invalid/', '//example.invalid', '/flylogg/', 'javascript:alert(1)', '../flylogg/', 'a/../../b', '\\\\x', 'a/..\\..\\api/konto/x', 'a/%2e%2e/%2E%2e/b', 'a/.\t./b']) {
    assert.equal(safeHref('vaeret', bad), '', bad);
  }
});

test('kort vaskes: kjente typer, høyst 4, tekst og tall', () => {
  const cards = cleanCards('vaeret', { v: 1, cards: [
    { id: 'a', title: 'A', kind: 'list', priority: 150, rows: [{ label: 'x', value: 1, href: 'https://example.invalid' }] },
    { id: 'b', title: 'B', kind: 'html' },
    { id: 'c', title: { x: 1 }, kind: 'stat' },
    { id: 'd', title: 'D', kind: 'stat', value: '3', tone: 'rød' },
    { id: 'e', title: 'E', kind: 'status' },
    { id: 'f', title: 'F', kind: 'status' },
    { id: 'g', title: 'G', kind: 'status' },
  ] });
  assert.deepEqual(cards.map((c) => c.id), ['a', 'd', 'e', 'f']);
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

test('forsiden med widgeter: standard, eget oppsett, nye kort og flytting', async () => {
  const { cardKey, layoutPref, arrange, moveKey, layoutOf, START } = await import('../../public/today.js');
  assert.equal(cardKey({ part: 'vaeret', id: 'fav', title: 'Favoritter' }), 'vaeret:fav');
  assert.equal(cardKey({ part: 'flylogg', id: '', title: 'Mine siste turer' }), 'flylogg:mine-siste-turer');
  const w = [
    { key: 'vaeret:dag', part: 'vaeret', priority: 90, hero: true }, { key: 'vaeret:fav', part: 'vaeret', priority: 80 },
    { key: 'flylogg:turer', priority: 50 }, { key: START, priority: 0 },
  ];
  const std = arrange(w);
  assert.deepEqual(std.shown.map((x) => x.key), ['vaeret:dag', START, 'vaeret:fav', 'flylogg:turer'], 'været først, så Kom i gang');
  assert.equal(std.hero, 'vaeret:dag');
  const cam = arrange([...w, { key: 'vaeret:fav-kamera', part: 'vaeret', priority: 101 }, { key: 'vaeret:fav2', part: 'vaeret', priority: 100.5 }]);
  assert.deepEqual(cam.shown.slice(0, 3).map((x) => x.key), ['vaeret:fav-kamera', START, 'vaeret:fav2'], 'webkamera øverst');
  assert.equal(cam.hero, null);
  const lay = layoutPref({ v: { order: ['vaeret:fav', 'vaeret:dag', 'X:y', 'vaeret:fav'], hide: ['flylogg:turer'] } });
  assert.deepEqual(lay, { order: ['vaeret:fav', 'vaeret:dag'], hide: ['flylogg:turer'] });
  const own = arrange(w, lay);
  assert.deepEqual(own.shown.map((x) => x.key), ['vaeret:fav', 'vaeret:dag', START], 'eget oppsett, nye kort etter');
  assert.deepEqual(own.hidden.map((x) => x.key), ['flylogg:turer']);
  assert.equal(own.hero, null, 'hero stort bare øverst');
  assert.equal(layoutPref(null), null);
  assert.equal(layoutPref({ v: [] }), null);
  assert.deepEqual(moveKey(['a', 'b', 'c'], 'c', { delta: -1 }), ['a', 'c', 'b']);
  assert.deepEqual(moveKey(['a', 'b', 'c'], 'a', { delta: -1 }), ['a', 'b', 'c']);
  assert.deepEqual(moveKey(['a', 'b', 'c'], 'a', { to: 2 }), ['b', 'c', 'a']);
  assert.deepEqual(layoutOf(['vaeret:fav', 'bad key'], ['flylogg:turer', 'flylogg:turer']), { order: ['vaeret:fav'], hide: ['flylogg:turer'] });
});

test('forsiden: oppsettet fra flere steder, kort som mangler, tomme kort og standard', async () => {
  const { arrange, newestLayout, keepMissing, emptyCard, layoutPref, STANDARD, START } = await import('../../public/today.js');
  const a = { forside: { v: { order: ['vaeret:fav'], hide: [] }, at: '2026-12-30T10:00:00Z' } };
  const b = { forside: { v: { order: ['flylogg:turer'], hide: ['vaeret:fav'] }, at: '2026-12-31T10:00:00Z' } };
  assert.deepEqual(newestLayout([a, null, b]), { layout: { order: ['flylogg:turer'], hide: ['vaeret:fav'] }, known: true }, 'nyeste vinner');
  assert.deepEqual(newestLayout([null, null]), { layout: null, known: false }, 'ingen svar er ikke det samme som ingenting lagret');
  assert.deepEqual(newestLayout([{}]), { layout: null, known: true });
  const std = { forside: { v: STANDARD, at: '2027-01-01T00:00:00Z' } };
  assert.equal(newestLayout([a, std]).layout, null, 'Tilbake til standard vinner over eldre kopier');
  assert.equal(layoutPref({ v: STANDARD }), null);
  // Flylogg svarte ikke: kortet derfra skal stå igjen der det sto, og det skjulte forblir skjult
  const old = { order: ['vaeret:kam', 'flylogg:turer', 'vaeret:fav'], hide: ['flylogg:stats'] };
  assert.deepEqual(keepMissing(old, ['vaeret:fav', 'vaeret:kam'], []), { order: ['vaeret:fav', 'vaeret:kam', 'flylogg:turer'], hide: ['flylogg:stats'] });
  assert.deepEqual(keepMissing(null, ['a:b'], ['c:d']), { order: ['a:b'], hide: ['c:d'] });
  assert.ok(emptyCard({ kind: 'status', tone: 'calm', value: '', rows: [], stations: [], images: [], action: null, note: 'Ingen favoritter ennå' }));
  assert.ok(!emptyCard({ kind: 'status', tone: 'calm', value: '', rows: [{ label: 'x', value: 'y' }], stations: [], images: [] }));
  assert.ok(!emptyCard({ kind: 'status', tone: 'calm', value: '', rows: [], stations: [], images: [], action: { label: 'Legg til', href: 'x' } }));
  // Ny pilot: været først, så Kom i gang, uten tomme kort
  const w = [{ key: 'vaeret:dag', part: 'vaeret', priority: 90 }, { key: 'vaeret:fav', part: 'vaeret', priority: 80, empty: true }, { key: 'flylogg:turer', priority: 50, empty: true }, { key: START, priority: 0 }];
  const n = arrange(w);
  assert.deepEqual(n.shown.map((x) => x.key), ['vaeret:dag', START]);
  assert.deepEqual(n.hidden.map((x) => x.key), ['vaeret:fav', 'flylogg:turer']);
  assert.deepEqual(arrange(w.filter((x) => x.key !== 'vaeret:dag')).shown.map((x) => x.key), [START], 'bare Kom i gang når alt er tomt');
  // Erfaren pilot uten Kom i gang: tomme kort vises som før
  assert.equal(arrange(w.filter((x) => x.key !== START)).shown.length, 3);
});

test('forsiden: ferdige oppsett', async () => {
  const { presetLayout, arrange, layoutPref, layoutOf, START } = await import('../../public/today.js');
  const w = [
    { key: 'vaeret:dag', part: 'vaeret', priority: 90 }, { key: 'vaeret:fav', part: 'vaeret', priority: 180, places: true },
    { key: 'vaeret:fav-kamera', part: 'vaeret', priority: 181, cam: true }, { key: 'flylogg:turer', part: 'flylogg', priority: 50 },
    { key: 'status:drift', part: 'status', priority: 20 },
  ];
  assert.deepEqual(presetLayout('vaer', w).order, ['vaeret:fav-kamera', 'vaeret:fav', 'vaeret:dag', 'flylogg:turer', 'status:drift']);
  assert.deepEqual(presetLayout('flylogg', w).order.slice(0, 2), ['flylogg:turer', 'vaeret:fav-kamera']);
  const st = presetLayout('steder', w);
  assert.deepEqual(st.order, ['vaeret:fav-kamera', 'vaeret:fav']);
  assert.deepEqual(st.hide.sort(), ['flylogg:turer', 'status:drift', 'vaeret:dag']);
  assert.deepEqual(presetLayout('enkel', [...w, { key: START }]).order, ['vaeret:fav-kamera', START, 'flylogg:turer']);
  assert.equal(presetLayout('tull', w), null);
  // Lagret som preset: regnes ut på nytt, så et nytt kort havner riktig
  const saved = layoutPref({ v: layoutOf(['vaeret:fav'], [], 'steder') });
  assert.equal(saved.preset, 'steder');
  const more = [...w, { key: 'vaeret:fav2-kamera', part: 'vaeret', priority: 150, cam: true }];
  assert.ok(arrange(more, saved).shown.some((x) => x.key === 'vaeret:fav2-kamera'));
  assert.equal(layoutPref({ v: { order: [], hide: [], preset: 'x' } }).preset, undefined);
});

test('forsiden: kartet som kort og «Kart først»', async () => {
  const { cleanCards, presetLayout, MAX_CARDS } = await import('../../public/today.js');
  const body = { v: 1, cards: [
    { id: 'kart', title: 'Kart', priority: 70, kind: 'map', href: '#/kart', map: { module: 'mapcard.js', ids: ['st-a', 'BAD', 'st-a', 'st-b'] } },
    { id: 'kart2', title: 'Kart', priority: 70, kind: 'map', map: { module: '../ut.js', ids: [] } },
    { id: 'a', title: 'A', priority: 1, kind: 'stat' }, { id: 'b', title: 'B', priority: 1, kind: 'stat' }, { id: 'c', title: 'C', priority: 1, kind: 'stat' },
  ] };
  const out = cleanCards('vaeret', body);
  assert.equal(out.length, MAX_CARDS);
  assert.deepEqual(out[0].map, { module: 'vaeret/mapcard.js', ids: ['st-a', 'st-b'] });
  assert.ok(!out.some((c) => c.id === 'kart2'), 'modul utenfor delen gir ikke noe kort');
  const w = [
    { key: 'vaeret:fav', part: 'vaeret', priority: 180, places: true }, { key: 'vaeret:fav-kamera', part: 'vaeret', priority: 181, cam: true },
    { key: 'vaeret:kart', part: 'vaeret', priority: 70, map: true }, { key: 'flylogg:turer', part: 'flylogg', priority: 50 },
  ];
  assert.deepEqual(presetLayout('kart', w).order, ['vaeret:kart', 'vaeret:fav-kamera', 'vaeret:fav', 'flylogg:turer']);
  assert.deepEqual(presetLayout('vaer', w).order, ['vaeret:fav-kamera', 'vaeret:fav', 'vaeret:kart', 'flylogg:turer']);
  assert.ok(presetLayout('steder', w).order.includes('vaeret:kart'));
});
