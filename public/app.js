// Forsiden i nettleseren: viser landingssiden før innlogging og «I dag» etter. Alt bygges med textContent
// (Trusted Types i public/_headers). Kortene hentes fra delene under /<id>/api/produkt/v1/ (docs/produkt.md). Søket står i
// Felles i menyen og åpnes over siden av fellespakken (konto/shell/v1/search.js), også med ?q= fra /sok.
import { cleanCards, cleanSteps, skipList, pendingSteps, SKIP_KEY, meShared, LAYOUT_KEY, START, cardKey, layoutPref, arrange, moveKey, layoutOf, STANDARD, newestLayout, keepMissing, emptyCard, PRESETS, presetLayout } from './today.js';

const $ = (id) => document.getElementById(id);
const parts = [...document.querySelectorAll('#parts [data-part]')].map((li) => ({ id: li.dataset.part, store: li.dataset.store, name: li.dataset.name }));
const params = new URLSearchParams(location.search);
const demo = params.has('demo');
// Ikonene og logoflisene fra fellespakken (konto/shell/v1/icons.js). Tom fil når Konto ikke svarer: da brukes reserven.
let icons = null;
const TONE_TEXT = { ok: 'I orden', warn: 'Følg med', bad: 'Ikke i orden', calm: '' };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

async function getJson(url, ms = 1500, cache = 'default') {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { credentials: 'same-origin', redirect: 'manual', cache, signal: ctl.signal, headers: { Accept: 'application/json' } });
    if (r.type === 'opaqueredirect' || !r.ok) return { status: r.status || 0, body: null };
    return { status: r.status, body: await r.json() };
  } catch { return { status: 0, body: null }; } finally { clearTimeout(t); }
}

// Hvem man er, fra Konto gjennom skallet (api/konto/me, src/konto.js), samme svar som toppfeltet bruker:
// 'ok' med me når Konto kjenner personen, 'noaccess' når Access slipper oss gjennom, men ingen del gir tilgang (403),
// 'none' når Access sender til innloggingen eller man ikke er logget inn (401), og 'error' ved alt annet (for mange
// kall, feil, tidsavbrudd): da er innloggingen ukjent, og siden sier det i stedet for å be om innlogging.
async function whoAmI() {
  if (demo) return params.get('demo') === 'ingen' ? { state: 'noaccess' } : params.get('demo') === 'feil' ? { state: 'error' } : { state: 'ok', me: { sites: parts.map((p) => p.id) } };
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch('api/konto/me', { credentials: 'same-origin', redirect: 'manual', signal: ctl.signal, headers: { Accept: 'application/json' } });
    if (r.type === 'opaqueredirect' || r.status === 401) return { state: 'none' };
    if (r.status === 403) return { state: 'noaccess' };
    if (!r.ok) return { state: 'error' };
    const me = await r.json();
    return me?.ok ? { state: 'ok', me } : { state: 'error' };
  } catch (e) {
    // Fetch avviser uten svar: uten nett (eller nettet svarer ikke). Da sier forsiden det, med lenker til delene.
    return { state: navigator.onLine === false || e instanceof TypeError ? 'offline' : 'error' };
  } finally { clearTimeout(t); }
}

// Service workeren (sw.js) lar forsiden åpne uten nett. Registreres først etter innlogging. Trusted Types krever en
// policy for adressen: den eneste policyen på forsiden, og den slipper bare gjennom sw.js.
function registerWorker() {
  if (!navigator.serviceWorker || !window.isSecureContext || demo) return;
  try {
    const tt = window.trustedTypes?.createPolicy('sw', { createScriptURL: (u) => { if (u !== '/sw.js') throw new TypeError('ukjent'); return u; } });
    navigator.serviceWorker.register(tt ? tt.createScriptURL('/sw.js') : '/sw.js', { scope: '/' }).catch(() => { /* siden virker uten */ });
  } catch { /* siden virker uten */ }
}

// Hintet hn_innlogget på hele domenet, som sso.js i delene: satt når vi er innlogget, så delene logger inn av seg selv,
// og fjernet før utlogging. Ingenting om personen, og serveren ser aldri på det.
function hint(on) {
  const d = location.hostname.split('.');
  let c = `hn_innlogget=${on ? '1' : ''}; Path=/; Max-Age=${on ? 86400 : 0}; SameSite=Lax`;
  if (location.protocol === 'https:') c += '; Secure';
  if (d.length >= 3) c += `; Domain=${d.slice(1).join('.')}`;
  document.cookie = c;
}
// Lokale data om brukeren fra delene (Flylogg sine turer i nettleseren) ryddes også, med local.js fra fellespakken. Er
// pakken lastet, gjør mountShell det selv (document.__hnLogout). Svarer ikke Konto, logges man ut uten rydding.
document.addEventListener('click', (e) => {
  const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!a || !/logout/.test(a.getAttribute('href'))) return;
  hint(false);
  if (document.__hnLogout) return;
  e.preventDefault();
  import('./konto/shell/v1/local.js').then((m) => m.clearLocalData?.()).catch(() => {}).finally(() => { location.href = a.href; });
}, true);

// Kortet er en boks, ikke én stor lenke: tittelen, radene og knappen kan hver ha sin lenke (ingen lenker inni lenker).
function cardEl(c, big = false) {
  const card = el('article', `card hn-card${big ? ' hero-card' : ' hn-glow'}`);
  const head = el('div', 'card-head');
  const title = el(c.href ? 'a' : 'strong', c.href ? 'card-title' : null, c.title);
  if (c.href) title.href = c.href;
  head.append(tile(c.part), el('span', 'card-part', parts.find((p) => p.id === c.part)?.name || c.part), title);
  card.append(head);
  if (c.kind === 'status' && TONE_TEXT[c.tone]) card.append(el('span', `pill tone-${c.tone}`, TONE_TEXT[c.tone]));
  if (c.kind === 'stat') {
    const v = el('div', 'stat hn-glow-num', c.value);
    if (c.unit) v.append(el('span', 'unit', ` ${c.unit}`));
    card.append(v);
  }
  if (c.kind === 'list' && c.stations.length) card.append(stationsEl(c.stations, c.viewer));
  else if (c.kind === 'list' && c.rows.length) {
    const ul = el('ul', 'rows');
    for (const r of c.rows) {
      const li = el('li', r.tone ? `tone-${r.tone}` : null);
      const inner = el(r.href ? 'a' : 'span');
      if (r.href) inner.href = r.href;
      inner.append(el('span', 'rl', r.label), el('span', 'rv', r.value));
      li.append(inner);
      ul.append(li);
    }
    card.append(ul);
  }
  if (c.images.length) card.append(imagesEl(c.images, c.viewer));
  if (c.kind === 'map' && c.map) {
    const box = el('div', 'mapcard');
    box.dataset.module = c.map.module;
    box.dataset.ids = c.map.ids.join(',');
    box.append(el('p', 'map-wait', 'Henter kartet …'));
    card.append(box);
    card.classList.add('map');
  }
  if (c.note) card.append(el('p', 'note', c.note));
  if (c.action) { const a = el('a', 'btn hn-btn', c.action.label || 'Åpne'); a.href = c.action.href; card.append(a); }
  return card;
}

// Stasjonene som på stasjonskortet i Været: retningsringen med sektorene til venstre, navnet og en kort linje i midten,
// vind og kast til høyre. Fargen på tallene kommer fra tone, og ordene står alltid ved siden av.
const SVG = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}
const COMPASS = ['N', 'NNØ', 'NØ', 'ØNØ', 'Ø', 'ØSØ', 'SØ', 'SSØ', 'S', 'SSV', 'SV', 'VSV', 'V', 'VNV', 'NV', 'NNV'];
const compass = (deg) => COMPASS[Math.round((deg % 360) / 22.5) % 16];
// Én desimal, som på stasjonskortet i Været
const NUM = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const num = (v) => (v == null ? '–' : NUM.format(Math.round(v * 10) / 10 || 0));

function dial(st) {
  const svg = svgEl('svg', { viewBox: '0 0 100 100', class: `dial${st.tone ? ` tone-${st.tone}` : ''}`, 'aria-hidden': 'true' });
  svg.append(svgEl('circle', { cx: 50, cy: 50, r: 42, class: 'ring' }));
  const pt = (a, r) => [50 + r * Math.sin((a * Math.PI) / 180), 50 - r * Math.cos((a * Math.PI) / 180)];
  for (const x of st.sectors) {
    const span = ((x.to - x.from) % 360 + 360) % 360 || 360;
    const [x1, y1] = pt(x.from, 42), [x2, y2] = pt(x.from + Math.min(span, 359.9), 42);
    svg.append(svgEl('path', { d: `M ${x1} ${y1} A 42 42 0 ${span > 180 ? 1 : 0} 1 ${x2} ${y2}`, class: `sector ${x.q}` }));
  }
  const calm = st.wind === 0 && (st.gust == null || st.gust === 0);
  if (st.dir != null && !calm) {
    const g = svgEl('g', { transform: `rotate(${(st.dir + 180) % 360} 50 50)` });
    g.append(svgEl('path', { d: 'M 50 22 L 62 45 L 55 42.5 L 55 76 L 45 76 L 45 42.5 L 38 45 Z', class: 'arrow' }));
    svg.append(g);
  } else svg.append(svgEl('circle', { cx: 50, cy: 50, r: 5, class: 'calm-dot' }));
  return svg;
}

// Vinduet oppå siden: modulen fra delen (viewer i kortet, docs/produkt.md) åpner stasjonen eller bildene uten sidebytte,
// og viser oversikten over en stasjon ved peking med mus. Den lastes først når den trengs. Svarer den ikke, følges lenken.
const viewers = new Map();
const viewerMod = (path) => {
  if (!viewers.has(path)) viewers.set(path, import(`/${path}`).catch(() => { viewers.delete(path); return null; }));
  return viewers.get(path);
};
const plainClick = (e) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
function openIn(a, viewer, what) {
  a.addEventListener('click', async (e) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    const mod = await viewerMod(viewer);
    const ok = await mod?.open?.(what).catch(() => false);
    if (!ok && a.href) location.href = a.href;
  });
  a.addEventListener('pointerenter', () => { viewerMod(viewer); }, { once: true });
}
function peekOn(a, viewer, what) {
  let timer = 0, hide = null;
  a.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || !finePointer.matches) return;
    timer = setTimeout(async () => { const mod = await viewerMod(viewer); hide = mod?.peek?.(what, a) || null; }, 250);
  });
  const off = () => { clearTimeout(timer); hide?.(); hide = null; };
  a.addEventListener('pointerleave', off);
  a.addEventListener('click', off);
}

function stationsEl(list, viewer = '') {
  const ul = el('ul', 'stations');
  for (const st of list) {
    const li = el('li', `st${st.tone ? ` tone-${st.tone}` : ''}`);
    const a = el(st.href ? 'a' : 'div', 'st-main');
    if (st.href) a.href = st.href;
    if (viewer && st.id && st.href) {
      openIn(a, viewer, { kind: 'station', id: st.id, href: st.href });
      peekOn(a, viewer, { kind: 'station', id: st.id });
    }
    const calm = st.wind === 0 && (st.gust == null || st.gust === 0);
    const dir = st.dir == null ? '' : calm ? 'Stille' : `Fra ${compass(st.dir)}`;
    const line = [dir, st.fit, st.temp != null ? `${num(st.temp)} °C` : '', st.age].filter(Boolean).join(' · ');
    // Hver del av linja holdes samlet (ikke «−1,8» og «°C» på hver sin linje)
    const lineEl = el('span', 'st-line', line ? null : 'Ingen ferske målinger');
    line.split(' · ').forEach((t, i) => { if (i) lineEl.append(' · '); lineEl.append(el('span', null, t)); });
    const name = el('span', 'st-name', null);
    name.append(el('span', 'st-label', st.label), lineEl);
    if (st.flag) name.append(el('span', 'st-flag', `⚠ ${st.flag}`));
    // Uten ferske tall står bare navnet og alderen, så gamle tall ikke leses som nå
    const wind = el('span', 'st-wind');
    if (st.wind != null) wind.append(el('strong', 'st-v', num(st.wind)), el('span', 'st-g', `kast ${num(st.gust)} m/s`));
    a.append(dial(st), name, wind);
    li.append(a);
    ul.append(li);
  }
  return ul;
}

// Bildene (siste bilde fra webkameraene) kommer fra delens egen adresse. De lastes når kortet er i nærheten av skjermen.
function imagesEl(list, viewer = '') {
  const box = el('div', `images n${list.length}`);
  const cams = list.filter((im) => im.id);
  for (const im of list) {
    const fig = el(im.href ? 'a' : 'figure', 'image');
    if (im.href) fig.href = im.href;
    if (viewer && im.id && im.href) {
      fig.setAttribute('aria-label', `${im.label}, åpne stort`);
      openIn(fig, viewer, { kind: 'images', title: 'Webkamera', index: cams.indexOf(im), items: cams.map(({ id, label, timeline, station }) => ({ id, label, timeline, station })) });
    }
    const img = el('img');
    img.alt = im.label;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 640; img.height = 360;
    img.src = im.src;
    img.addEventListener('error', () => fig.classList.add('broken'), { once: true });
    fig.append(img, el('span', 'image-label', im.label));
    box.append(fig);
  }
  return box;
}

const DEMO = {
  vaeret: { v: 1, cards: [
    { id: 'fav', title: 'Favoritter nå', priority: 80, kind: 'list', rows: [{ label: 'Prøvestart', value: '4 (6) NV', tone: 'ok' }, { label: 'Prøvetopp', value: '9 (14) N', tone: 'warn' }],
      stations: [
        { label: 'Prøvestart', tone: 'ok', wind: 4, gust: 6, dir: 315, sectors: [{ from: 280, to: 340, q: 'good' }, { from: 250, to: 280, q: 'marginal' }], fit: 'Rett inn', temp: 3.4, age: '6 min' },
        { label: 'Prøvetopp', tone: 'warn', wind: 9, gust: 14, dir: 0, sectors: [{ from: 180, to: 240, q: 'good' }], fit: 'Utenfor', temp: -1.2, age: '12 min' },
      ], images: [{ id: 'cam1', src: 'icon.svg', label: 'Prøvestart · webkamera' }], note: 'Vind (kast) i m/s.' },
    { id: 'dag', title: 'Flyvær i dag', priority: 90, kind: 'status', tone: 'ok', note: 'Prøvedata: svak vind og termikk fra kl. 12.', hero: true, action: { label: 'Se varselet', href: './' } },
  ] },
  kunnskap: { v: 1, cards: [] },
  flylogg: { v: 1, cards: [{ id: 'turer', title: 'Turene dine i år', priority: 50, kind: 'stat', value: '12', unit: 'turer', note: 'Prøvedata' }] },
  // ?demo=ny: en helt ny pilot, med «Kom i gang»
  ny: {
    vaeret: { v: 1, cards: [{ id: 'favoritter', title: 'Favoritter nå', priority: 40, kind: 'status', tone: 'calm', href: '#/liste', note: 'Ingen favoritter ennå. Trykk på stjerna ved en stasjon i Været, så kommer vinden der hit.' }],
      steps: [
        { id: 'omrade', title: 'Velg området du flyr i', label: 'Velg område', href: 'flyvaer', done: false, note: 'Flyvær viser startstedene der, så du slipper hele landet.' },
        { id: 'favoritter', title: 'Legg til favorittstasjoner', label: 'Finn stasjoner', href: '#/liste', done: false, note: 'Trykk på stjerna ved stasjonene du bruker, så ser du vinden der på I dag.' },
      ] },
    flylogg: { v: 1, cards: [{ id: 'mine-turer', title: 'Mine siste turer', priority: 30, kind: 'status', tone: 'calm', note: 'Ingen turer ennå. Logg den første.', href: '#/logg' }],
      steps: [
        { id: 'synlighet', title: 'Velg hvem som ser turene dine', label: 'Velg synlighet', href: '#/innstillinger', done: false, note: 'Nye turer vises for alle som er logget inn i Flylogg til du velger noe annet. Notater vises aldri til andre.' },
        { id: 'forste-tur', title: 'Logg eller importer den første turen', label: 'Logg tur', href: '#/logg', done: false, note: 'Last opp spor fra appen eller instrumentet, eller før inn en tur uten spor.' },
        { id: 'klubb', title: 'Bli med i klubben', label: 'Be om å bli med', href: '#/klubb', done: false, note: 'Da ser du klubbens turer og topplister.' },
      ] },
    status: { v: 1, cards: [{ id: 'drift', title: 'Drift', priority: 20, kind: 'status', tone: 'ok', note: 'Prøvedata: alt virker.' }] },
    kunnskap: { v: 1, cards: [] },
  },
  status: { v: 1, cards: [{ id: 'drift', title: 'Drift', priority: 20, kind: 'status', tone: 'ok', note: 'Prøvedata: alt virker.' }] },
};

// Delene personen har (me.sites fra Konto). Kortene hentes bare fra dem.
let mine = parts;

const EMPTY = 'Ingen kort ennå. Delene får kort etter hvert. Til da finner du alt i menyen.';
const demoBody = (id) => (params.get('demo') === 'ny' ? DEMO.ny[id] : DEMO[id]);

// ---------- Kom i gang ----------
// Stegene kommer fra delene (steps i kort), og delen avgjør selv når et steg er gjort ut fra det den alt lagrer. Skallet
// husker bare hva personen har hoppet over, i Konto hos hver del (api/konto/prefs/komigang), så valget følger personen
// og aldri ligger i nettleseren. Alt gjort eller hoppet over: «Kom i gang» blir borte.
let startLists = [];
const skipped = new Map();
const demoSkip = new Map();

async function loadSkipped(parts) {
  await Promise.all(parts.map(async (id) => {
    if (demo) { skipped.set(id, new Set(demoSkip.get(id) || [])); return; }
    skipped.set(id, new Set(skipList((await prefsOf(id))?.[SKIP_KEY])));
  }));
}

async function saveSkipped(id) {
  const v = [...(skipped.get(id) || [])];
  if (demo) { demoSkip.set(id, v); return true; }
  try {
    const r = await fetch(`${id}/api/konto/prefs/${SKIP_KEY}`, { method: 'PUT', credentials: 'same-origin', redirect: 'manual', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ v }) });
    return r.ok;
  } catch { return false; }
}

async function skip(steps) {
  const parts = new Set(steps.map((s) => s.part));
  const before = new Map([...parts].map((id) => [id, new Set(skipped.get(id) || [])]));
  for (const s of steps) { if (!skipped.has(s.part)) skipped.set(s.part, new Set()); skipped.get(s.part).add(s.id); }
  renderStart();
  const ok = (await Promise.all([...parts].map((id) => saveSkipped(id)))).every(Boolean);
  if (!ok) {
    for (const [id, set] of before) skipped.set(id, set);
    renderStart('Fikk ikke lagret valget nå. Prøv igjen om litt.');
  }
}

function renderStartLine(box, p, error) {
  const next = p.steps.find((s) => !s.done);
  const head = el('div', 'start-line-head');
  const t = el('h2', null, `Kom i gang · ${p.done} av ${p.total}`);
  const all = el('button', 'linkbtn', 'Alle steg');
  all.type = 'button';
  all.setAttribute('aria-expanded', 'false');
  all.addEventListener('click', () => { startOpen = true; renderStart(); });
  head.append(t, all);
  const bar = el('progress', 'start-bar');
  bar.max = p.total; bar.value = p.done;
  bar.setAttribute('aria-label', `${p.done} av ${p.total} steg klart`);
  const row = el('div', 'start-next');
  const txt = el('span', 'start-next-t');
  txt.append(tile(next.part), el('span', null, next.title));
  const go = el('a', 'btn hn-btn sm primary', next.label);
  go.href = next.href;
  const later = el('button', 'linkbtn', 'Hopp over');
  later.type = 'button';
  later.setAttribute('aria-label', `Hopp over: ${next.title}`);
  later.addEventListener('click', () => skip([next]));
  const act = el('div', 'step-act');
  act.append(go, later);
  row.append(txt, act);
  box.replaceChildren(head, bar, row, ...(error ? [el('p', 'start-err', error)] : []));
  box.hidden = false;
}

// «Kom i gang» er en widget på forsiden: én linje med neste steg, og hele lista når man åpner den.
let startOpen = false;
let startBox = null;
function renderStart(error = '') {
  const box = startBox;
  if (!box) return;
  const p = pendingSteps(startLists, skipped);
  if (!p) { box.hidden = true; box.replaceChildren(); return; }
  if (!startOpen) { renderStartLine(box, p, error); return; }
  const head = el('div', 'start-head');
  const txt = el('div');
  txt.append(el('h2', null, 'Kom i gang'), el('p', 'start-sub', `${p.done} av ${p.total} klart. Hvert steg kan hoppes over.`));
  const hide = el('button', 'linkbtn', 'Skjul alt');
  hide.type = 'button';
  hide.addEventListener('click', () => skip(p.steps.filter((s) => !s.done)));
  const less = el('button', 'linkbtn', 'Vis mindre');
  less.type = 'button';
  less.addEventListener('click', () => { startOpen = false; renderStart(); });
  const links = el('div', 'start-links');
  links.append(less, hide);
  head.append(txt, links);
  const bar = el('progress', 'start-bar');
  bar.max = p.total; bar.value = p.done;
  bar.setAttribute('aria-label', `${p.done} av ${p.total} steg klart`);
  const ol = el('ol', 'steps');
  // Bare neste steg har den fremhevede knappen, så det er tydelig hva som kommer først
  const next = p.steps.find((s) => !s.done);
  p.steps.forEach((s, i) => {
    const li = el('li', `step${s.done ? ' done' : ''}`);
    const mark = el('span', 'step-mark', s.done ? '✓' : String(i + 1));
    mark.setAttribute('aria-hidden', 'true');
    const body = el('div', 'step-body');
    const t = el('strong', 'step-title', s.title);
    const meta = el('span', 'step-part');
    meta.append(tile(s.part), el('span', null, parts.find((x) => x.id === s.part)?.name || s.part));
    body.append(meta, t);
    if (s.done) body.append(el('span', 'sr', ' (klart)'));
    else if (s.note) body.append(el('p', 'step-note', s.note));
    li.append(mark, body);
    if (!s.done) {
      const act = el('div', 'step-act');
      const go = el('a', `btn hn-btn sm${s === next ? ' primary' : ''}`, s.label);
      go.href = s.href;
      const later = el('button', 'linkbtn', 'Hopp over');
      later.type = 'button';
      later.setAttribute('aria-label', `Hopp over: ${s.title}`);
      later.addEventListener('click', () => skip([s]));
      act.append(go, later);
      li.append(act);
    }
    ol.append(li);
  });
  box.replaceChildren(head, bar, ol, ...(error ? [el('p', 'start-err', error)] : []));
  box.hidden = false;
}

// ---------- Forsiden med widgeter ----------
// Kortene fra delene er widgeter personen kan flytte, fjerne og legge til igjen (Tilpass). Bildene i et kort (webkamera)
// blir en egen widget, så de kan stå for seg. Oppsettet lagres i Konto hos den første delen personen har
// (api/konto/prefs/forside), så det følger personen mellom enheter. Uten oppsett: været øverst (høyest prioritet).
let widgets = [];
let layout = null;
let editing = false;
let draft = null;
let failedParts = [];
const demoLayout = { v: null };
const prefsCache = new Map();
// null når lesingen feilet (delen svarte ikke, eller tilgangen er borte), så det ikke forveksles med «ingenting lagret».
const prefsOf = (id) => {
  if (!prefsCache.has(id)) {
    prefsCache.set(id, getJson(`${id}/api/konto/prefs`, PREFS_MS, 'no-store').then((r) => {
      const p = r?.body?.prefs;
      return p && typeof p === 'object' && !Array.isArray(p) ? p : null;
    }).catch(() => null));
  }
  return prefsCache.get(id);
};
// Oppsettet lagres hos skallet selv (Konto, site «app», over bindingen i src/konto.js). Eldre kopier hos delene
// (før bindingen) leses bare når skallet ikke har noe: det nyeste flyttes hit, og kopiene slettes.
const prefsUrl = (home) => (home ? `${home}/api/konto/prefs` : 'api/konto/prefs');
let layoutKnown = true;
const send = (home, method, v) => fetch(`${prefsUrl(home)}/${LAYOUT_KEY}`, {
  method, credentials: 'same-origin', redirect: 'manual',
  headers: method === 'PUT' ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
  body: method === 'PUT' ? JSON.stringify({ v }) : undefined,
}).then((r) => r.ok, () => false);

async function loadLayout() {
  if (demo) { layoutKnown = true; return layoutPref(demoLayout.v ? { v: demoLayout.v } : null); }
  const own = await prefsOf('');
  if (own?.[LAYOUT_KEY]) { layoutKnown = true; return layoutPref(own[LAYOUT_KEY]); }
  const old = await Promise.all(mine.map((p) => prefsOf(p.id)));
  const { layout: l } = newestLayout(old);
  // Uten svar fra skallet lagres ingenting: da kunne standard skrive over et oppsett som finnes.
  layoutKnown = own !== null;
  if (own !== null && l) {
    const best = old.map((p) => p?.[LAYOUT_KEY]).filter(Boolean).sort((x, y) => String(y.at || '').localeCompare(String(x.at || '')))[0];
    if (await send('', 'PUT', best.v)) mine.forEach((p, i) => { if (old[i]?.[LAYOUT_KEY]) send(p.id, 'DELETE'); });
  }
  return l;
}

async function saveLayout(v) {
  if (demo) { demoLayout.v = v.std ? null : v; return true; }
  const ok = await send('', 'PUT', v);
  if (ok) prefsCache.clear();
  return ok;
}

function buildWidgets(cards, hasStart) {
  const out = [];
  for (const c of cards) {
    const key = cardKey(c);
    // Webkamera for seg øverst, og stasjonskortet det kom fra rett under (været er det viktigste på forsiden). Uten
    // bilder står kortene etter delenes egen prioritet.
    const lift = c.images.length ? 100 : 0;
    if (c.images.length) {
      out.push({ key: `${key}-kamera`.slice(0, key.indexOf(':') + 41), part: c.part, title: 'Webkamera', priority: c.priority + lift + 1, hero: false, cam: true,
        card: { ...c, title: 'Webkamera', kind: 'status', tone: 'calm', note: '', rows: [], stations: [], action: null, value: '' } });
    }
    const only = c.images.length && c.kind === 'status' && !c.note ? null : { ...c, images: [] };
    if (only) out.push({ key, part: c.part, title: c.title, priority: c.priority + lift, hero: c.hero, places: c.stations.length > 0, map: c.kind === 'map', empty: emptyCard(c), card: only });
  }
  if (hasStart) out.push({ key: START, part: null, title: 'Kom i gang', priority: 0, hero: false });
  return out;
}

// Kortene fra delene: det som har kommet etter FIRST_MS, vises med en gang, og en del som svarer senere (opptil LATE_MS)
// legges til når svaret kommer. Da stopper ikke en treg del de andre, og den meldes ikke som feil før den har fått tid.
// Valgene i Konto (oppsettet og «hoppet over») hentes samtidig med kortene, ikke etter dem.
const FIRST_MS = 1500, LATE_MS = 8000, PREFS_MS = 4000;
let waitingParts = [];
async function loadToday() {
  const bodies = new Array(mine.length).fill(undefined);
  const reqs = mine.map(async (p, i) => {
    // Favorittene og valgene henter delen selv fra Konto for den som er logget inn, aldri fra nettleseren her: på en
    // delt PC kan det som ligger der, være en annen pilot sitt. Uten mellomlager, så et steg som nettopp er gjort, er
    // borte når man kommer tilbake.
    bodies[i] = demo ? demoBody(p.id) : (await getJson(`${p.id}/api/produkt/v1/kort`, LATE_MS, 'no-cache')).body;
  });
  if (!demo) { prefsOf(''); mine.forEach((p) => prefsOf(p.id)); }
  const lay = loadLayout();
  const all = Promise.all(reqs);
  await Promise.race([all, new Promise((r) => setTimeout(r, FIRST_MS))]);
  const first = bodies.map((b) => b !== undefined);
  await showCards(bodies, lay);
  if (first.every(Boolean)) return;
  await all;
  await showCards(bodies, lay);
}

async function showCards(bodies, lay) {
  const now = [...bodies];
  startLists = now.map((b, i) => (b === undefined ? [] : cleanSteps(mine[i].id, b)));
  failedParts = now.flatMap((b, i) => (b === null ? [mine[i].name || mine[i].id] : []));
  waitingParts = now.flatMap((b, i) => (b === undefined ? [mine[i].name || mine[i].id] : []));
  const open = [...new Set(startLists.flat().filter((s) => !s.done).map((s) => s.part))];
  const [l] = await Promise.all([lay, open.length ? loadSkipped(open) : null]);
  layout = l;
  widgets = buildWidgets(now.flatMap((b, i) => (b ? cleanCards(mine[i].id, b) : [])), Boolean(pendingSteps(startLists, skipped)));
  renderToday();
}

function renderToday() {
  const head = $('today-head');
  if (editing) return renderEdit();
  head.querySelector('h1').textContent = 'I dag';
  $('tilpass').textContent = 'Tilpass';
  $('tilpass').setAttribute('aria-pressed', 'false');
  // Kunne ikke oppsettet leses fra noe sted, lagres det ikke heller: ellers ville standard skrive over det personen har.
  $('tilpass').disabled = !layoutKnown;
  $('tilpass').title = layoutKnown ? '' : 'Fikk ikke hentet oppsettet ditt nå. Prøv igjen om litt.';
  $('tilpass-note').hidden = true;
  $('tilpass-add').hidden = true;
  const { shown, hero } = arrange(widgets, layout);
  const nodes = [];
  startBox = null;
  for (const w of shown) {
    if (w.key === START) {
      startBox = el('section', 'start hn-card');
      startBox.setAttribute('aria-label', 'Kom i gang');
      nodes.push(startBox);
    } else {
      const n = cardEl(w.card, w.key === hero);
      if (w.key === hero) n.classList.add('wide');
      if (w.card.images.length && !w.card.stations.length && !w.card.rows.length) n.classList.add('cam');
      nodes.push(n);
    }
  }
  $('cards').replaceChildren(...nodes);
  renderStart();
  masonry();
  mountMaps();
  // En del som ikke svarte, er ikke det samme som ingen kort: si hvilke som mangler
  const any = shown.length > 0;
  const notes = [];
  if (failedParts.length) notes.push(`Fikk ikke hentet kortene fra ${failedParts.join(' og ')} nå. Prøv igjen om litt${any ? '' : ', eller bruk menyen'}.`);
  if (waitingParts.length) notes.push(`Henter kortene fra ${waitingParts.join(' og ')} …`);
  $('empty').textContent = notes.length ? notes.join(' ')
    : widgets.length && !any ? 'Du har fjernet alle widgetene. Trykk Tilpass for å legge til igjen.' : EMPTY;
  $('empty').hidden = any && !notes.length;
}

// Tilpass: lista med det som vises (dra i håndtaket eller bruk pilene, fjern med krysset) og det som kan legges til.
// Kartet i et kort (kind map, docs/produkt.md): modulen fra delen lager det i boksen, med favorittene. Kartene fra
// forrige tegning stoppes først. Laster ikke modulen, står en lenke til kartet i delen.
let mapStops = [];
function mountMaps() {
  for (const stop of mapStops) { try { stop(); } catch { /* allerede borte */ } }
  mapStops = [];
  for (const box of document.querySelectorAll('#cards .mapcard')) {
    viewerMod(box.dataset.module).then(async (mod) => {
      if (!box.isConnected) return;
      if (typeof mod?.mount !== 'function') throw new Error('ingen modul');
      const stop = await mod.mount(box, { ids: box.dataset.ids ? box.dataset.ids.split(',') : [] });
      if (typeof stop === 'function') { if (box.isConnected) mapStops.push(stop); else stop(); }
    }).catch(() => {
      if (box.isConnected) box.replaceChildren(el('p', 'map-wait', 'Fikk ikke vist kartet nå.'));
    });
  }
}

// Murverk på brede skjermer: hvert kort tar så mange rader på 4 px som høyden trenger, så kortene pakkes uten hull
// under de korte. Følger med når bilder lastes eller teksten brytes på nytt (ResizeObserver). Én kolonne: vanlig flyt.
let masonObs = null;
function masonry() {
  const box = $('cards');
  masonObs?.disconnect();
  box.classList.remove('mason');
  if (editing || typeof ResizeObserver !== 'function') return;
  const fit = (n) => { n.style.gridRowEnd = `span ${Math.max(1, Math.ceil((n.getBoundingClientRect().height + 16) / 4))}`; };
  box.classList.add('mason');
  masonObs = new ResizeObserver((entries) => { for (const e of entries) fit(e.target); });
  for (const n of box.children) { fit(n); masonObs.observe(n); }
}

function renderEdit() {
  $('today-head').querySelector('h1').textContent = 'Tilpass forsiden';
  $('tilpass').textContent = 'Ferdig';
  $('tilpass').setAttribute('aria-pressed', 'true');
  $('tilpass-note').hidden = false;
  $('empty').hidden = true;
  const byKey = new Map(widgets.map((w) => [w.key, w]));
  const shown = draft.order.map((k) => byKey.get(k)).filter(Boolean);
  const list = el('ol', 'edit-list');
  list.setAttribute('aria-label', 'Widgetene på forsiden');
  shown.forEach((w, i) => list.append(editRow(w, i, shown.length)));
  masonObs?.disconnect();
  $('cards').classList.remove('mason');
  $('cards').replaceChildren(presetPicker(), list);
  const add = $('tilpass-add');
  const hidden = draft.hide.map((k) => byKey.get(k)).filter(Boolean);
  const ul = add.querySelector('ul');
  ul.replaceChildren(...hidden.map((w) => {
    const li = el('li', 'add-row');
    const t = el('span', 'edit-t');
    t.append(el('strong', null, w.title), el('span', null, partName(w)));
    const b = iconBtn('pluss', `Legg til: ${w.title}`, 'add');
    b.addEventListener('click', () => { draft.preset = null; draft.hide = draft.hide.filter((k) => k !== w.key); draft.order.push(w.key); renderEdit(); focusRow(w.key); });
    li.append(tile(w.part || 'hofstadnet'), t, b);
    return li;
  }));
  add.querySelector('.add-empty').hidden = hidden.length > 0;
  add.hidden = false;
}

// Ferdige oppsett (today.js PRESETS) øverst i Tilpass. «Eget oppsett» er det personen har satt sammen selv.
function presetPicker() {
  const box = el('div', 'presets');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Ferdige oppsett');
  const chip = (id, name, note) => {
    const b = el('button', 'preset');
    b.type = 'button';
    b.setAttribute('aria-pressed', String((draft.preset || null) === id));
    b.append(el('strong', null, name), el('span', null, note));
    return b;
  };
  for (const p of PRESETS) {
    const b = chip(p.id, p.name, p.note);
    b.addEventListener('click', () => {
      const l = presetLayout(p.id, widgets);
      draft = { order: [...l.order], hide: [...l.hide], preset: p.id };
      renderEdit();
      document.querySelector(`.preset[aria-pressed="true"]`)?.focus();
    });
    box.append(b);
  }
  const own = chip(null, 'Eget oppsett', 'Flytt, fjern og legg til selv');
  own.addEventListener('click', () => { draft.preset = null; renderEdit(); document.querySelector('.preset[aria-pressed="true"]')?.focus(); });
  box.append(own);
  return box;
}

const partName = (w) => (w.part ? parts.find((p) => p.id === w.part)?.name || w.part : 'Hofstad.NET');
const ICON_PATHS = {
  opp: 'M12 19V5M5 12l7-7 7 7', ned: 'M12 5v14M5 12l7 7 7-7', kryss: 'M6 6l12 12M18 6L6 18', pluss: 'M12 5v14M5 12h14',
  grep: 'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01',
};
function iconBtn(name, label, cls = '') {
  const b = el('button', `ibtn ${cls}`.trim());
  b.type = 'button';
  b.setAttribute('aria-label', label);
  const svg = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'ibtn-i' });
  svg.append(svgEl('path', { d: ICON_PATHS[name] }));
  b.append(svg);
  return b;
}
function focusRow(key) { document.querySelector(`.edit-row[data-key="${CSS.escape(key)}"] .ibtn`)?.focus(); }

function editRow(w, i, n) {
  const li = el('li', 'edit-row hn-card');
  li.dataset.key = w.key;
  const grip = el('span', 'grip');
  grip.setAttribute('aria-hidden', 'true');
  const g = svgEl('svg', { viewBox: '0 0 24 24', class: 'ibtn-i' }); g.append(svgEl('path', { d: ICON_PATHS.grep })); grip.append(g);
  const t = el('span', 'edit-t');
  t.append(el('strong', null, w.title), el('span', null, partName(w)));
  const up = iconBtn('opp', `Flytt opp: ${w.title}`);
  up.disabled = i === 0;
  up.addEventListener('click', () => { draft.preset = null; draft.order = moveKey(draft.order, w.key, { delta: -1 }); renderEdit(); focusRow(w.key); });
  const down = iconBtn('ned', `Flytt ned: ${w.title}`);
  down.disabled = i === n - 1;
  down.addEventListener('click', () => { draft.preset = null; draft.order = moveKey(draft.order, w.key, { delta: 1 }); renderEdit(); focusRow(w.key); });
  const rm = iconBtn('kryss', `Fjern: ${w.title}`, 'rm');
  rm.addEventListener('click', () => { draft.preset = null; draft.order = draft.order.filter((k) => k !== w.key); draft.hide.unshift(w.key); renderEdit(); });
  li.append(grip, tile(w.part || 'hofstadnet'), t, up, down, rm);
  dragOn(grip, li);
  return li;
}

// Dra i håndtaket: raden følger fingeren eller musa, og de andre flytter seg. Pilene gjør det samme med tastatur.
function dragOn(grip, li) {
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const list = li.parentElement;
    grip.setPointerCapture(e.pointerId);
    li.classList.add('dragging');
    const move = (ev) => {
      const rows = [...list.children].filter((r) => r !== li);
      const after = rows.find((r) => { const b = r.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
      if (after) list.insertBefore(li, after); else list.append(li);
    };
    const up = () => {
      grip.removeEventListener('pointermove', move);
      li.classList.remove('dragging');
      const now = [...list.children].map((r) => r.dataset.key);
      if (now.join() !== draft.order.join()) { draft.preset = null; draft.order = now; }
      renderEdit();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up, { once: true });
    grip.addEventListener('pointercancel', up, { once: true });
  });
}

async function toggleEdit() {
  if (!editing) {
    const { shown, hidden } = arrange(widgets, layout);
    draft = { order: shown.map((w) => w.key), hide: hidden.map((w) => w.key), preset: layout?.preset || null };
    editing = true;
    renderToday();
    return;
  }
  // Et ferdig oppsett regnes ut på nytt hver gang. Et eget beholder kortene som ikke kom med nå (F13).
  const kept = draft.preset ? draft : keepMissing(layout, draft.order, draft.hide);
  const v = layoutOf(kept.order, kept.hide, draft.preset);
  const btn = $('tilpass');
  btn.disabled = true;
  const ok = await saveLayout(v);
  btn.disabled = false;
  if (!ok) { $('tilpass-err').hidden = false; return; }
  $('tilpass-err').hidden = true;
  layout = layoutPref({ v });
  editing = false;
  renderToday();
}

async function resetLayout() {
  const ok = await saveLayout(STANDARD);
  if (!ok) { $('tilpass-err').hidden = false; return; }
  $('tilpass-err').hidden = true;
  layout = null;
  editing = false;
  renderToday();
}

/** Logoflisen til en del (fellespakken), eller en tom flis når den ikke er lastet. */
function tile(id) {
  if (icons) { try { return icons.logo(id); } catch { /* ukjent del */ } }
  return el('span', 'hn-logo pi-tile');
}

/**
 * Toppfeltet og menyen fra fellespakken. På forsiden har menyen «Felles» og delene, ikke delenes egne punkter, så
 * skallet henter ingen menyer her (docs/produkt.md). Søk i Felles åpner søket over siden. Svarer ikke Konto,
 * står reserven i index.html.
 */
async function mountTop(signed, who) {
  let mod;
  try { mod = await import('./konto/shell/v1/shell.js'); } catch { return; }
  if (typeof mod.mountShell !== 'function') return;
  const top = document.querySelector('[data-hn-top]');
  let nav = null;
  if (signed) {
    nav = document.createElement('nav');
    nav.setAttribute('data-hn-nav', '');
    top.after(nav);
  }
  if (!signed) document.body.classList.add('no-nav');
  const reserve = [...top.childNodes];
  top.classList.remove('top');
  // Menyen får samme svar om personen som forsiden (meShared), så de aldri er uenige om innloggingen, og Konto
  // spørres én gang. I prøvemodus (?demo) spør menyen selv.
  try { await mod.mountShell({ app: true, ...(who && !demo ? { me: who.then(meShared) } : {}) }); } catch { /* sjekkes under */ }
  if (!document.body.classList.contains('hn-shell')) {
    top.classList.add('top');
    top.replaceChildren(...reserve);
    nav?.remove();
  }
}

async function start() {
  // Med hintet om innlogging (hint.js) kommer toppfeltet og menyen med en gang, mens svaret fra Konto er på vei, så
  // et sidebytte ikke viser innloggingen først. Uten hintet som før: menyen først når svaret er kommet.
  const hinted = document.documentElement.classList.contains('hn-hint');
  // Ett oppslag av personen, delt mellom forsiden og menyen
  const who = whoAmI();
  const early = hinted ? mountTop(true, who) : null;
  try { const m = await import('./konto/shell/v1/icons.js'); if (typeof m.logo === 'function') icons = m; } catch { /* reserven */ }
  if (icons) for (const li of document.querySelectorAll('#parts [data-part]')) li.querySelector('.pi')?.replaceWith(tile(li.dataset.part));
  const { state, me } = await who;
  const signed = state === 'ok';
  // Ikke innlogget likevel: menyen tas bort igjen, og toppfeltet blir som for en utlogget
  const top = async () => {
    if (!early) return mountTop(false, who);
    await early;
    document.querySelector('[data-hn-nav]')?.remove();
    document.body.classList.remove('hn-has-side');
    document.body.classList.add('no-nav');
  };
  document.documentElement.classList.add('hn-known');
  if (state === 'error') {
    // Innloggingen er ukjent akkurat nå: si det, og la «Prøv igjen» laste siden på nytt. Ingen kort og ingen meny.
    $('landing').hidden = true;
    $('unknown').hidden = false;
    $('retry').addEventListener('click', () => location.reload());
    await top();
    return;
  }
  if (state === 'offline') {
    $('landing').hidden = true;
    $('offline').hidden = false;
    $('offline-retry').addEventListener('click', () => location.reload());
    window.addEventListener('online', () => location.reload(), { once: true });
    await top();
    return;
  }
  if (state === 'noaccess') {
    // Uten tilgang vises ingen deler: bytteren i toppfeltet (og reservens lenker) tas bort.
    $('landing').hidden = true;
    $('noaccess').hidden = false;
    await top();
    document.querySelectorAll('.hn-switch, [data-hn-top] .nav').forEach((n) => n.remove());
    return;
  }
  if (!signed) { await top(); return; }
  if (!early) mountTop(true, who);
  if (!demo) hint(true);
  registerWorker();
  const has = new Set(Array.isArray(me?.sites) ? me.sites : []);
  mine = parts.filter((p) => has.has(p.id));
  $('landing').hidden = true;
  $('today').hidden = false;
  $('tilpass').addEventListener('click', toggleEdit);
  $('tilpass-reset').addEventListener('click', resetLayout);
  await loadToday();
}

start();
