// Forsiden i nettleseren: viser landingssiden før innlogging og «I dag» etter. Alt bygges med textContent
// (Trusted Types i public/_headers). Kortene hentes fra delene under /<id>/api/produkt/v1/ (docs/produkt.md). Søket står i
// Felles i menyen og åpnes over siden av fellespakken (konto/shell/v1/search.js), også med ?q= fra /sok.
import { cleanCards, mergeCards, cleanSteps, skipList, pendingSteps, SKIP_KEY, meShared } from './today.js';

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
  } catch { return { state: 'error' }; } finally { clearTimeout(t); }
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
      ], note: 'Vind (kast) i m/s.' },
    { id: 'dag', title: 'Flyvær i dag', priority: 90, kind: 'status', tone: 'ok', note: 'Prøvedata: svak vind og termikk fra kl. 12.', hero: true, action: { label: 'Se varselet', href: './' } },
  ] },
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
    const { body } = await getJson(`${id}/api/konto/prefs`, 1500, 'no-store');
    skipped.set(id, new Set(skipList(body?.prefs?.[SKIP_KEY])));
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

function renderStart(error = '') {
  const box = $('start');
  const p = pendingSteps(startLists, skipped);
  if (!p) { box.hidden = true; box.replaceChildren(); return; }
  const head = el('div', 'start-head');
  const txt = el('div');
  txt.append(el('h2', null, 'Kom i gang'), el('p', 'start-sub', `${p.done} av ${p.total} klart. Hvert steg kan hoppes over.`));
  const hide = el('button', 'linkbtn', 'Skjul alt');
  hide.type = 'button';
  hide.addEventListener('click', () => skip(p.steps.filter((s) => !s.done)));
  head.append(txt, hide);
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

async function loadToday() {
  const failed = [];
  const steps = [];
  const lists = await Promise.all(mine.map(async (p, i) => {
    // Favorittene og valgene henter delen selv fra Konto for den som er logget inn, aldri fra nettleseren her: på en
    // delt PC kan det som ligger der, være en annen pilot sitt. Uten mellomlager, så et steg som nettopp er gjort, er
    // borte når man kommer tilbake.
    const body = demo ? demoBody(p.id) : (await getJson(`${p.id}/api/produkt/v1/kort`, 1500, 'no-cache')).body;
    if (!body) failed.push(p.name || p.id);
    steps[i] = cleanSteps(p.id, body);
    return cleanCards(p.id, body);
  }));
  startLists = steps;
  const open = [...new Set(steps.flat().filter((s) => !s.done).map((s) => s.part))];
  if (open.length) { await loadSkipped(open); renderStart(); } else renderStart();
  const { hero, cards } = mergeCards(lists);
  $('hero').replaceChildren(...(hero ? [cardEl(hero, true)] : []));
  $('cards').replaceChildren(...cards.map((c) => cardEl(c)));
  // En del som ikke svarte, er ikke det samme som ingen kort: si hvilke som mangler
  const any = Boolean(hero || cards.length);
  $('empty').textContent = failed.length
    ? `Fikk ikke hentet kortene fra ${failed.join(' og ')} nå. Prøv igjen om litt${any ? '' : ', eller bruk menyen'}.`
    : EMPTY;
  $('empty').hidden = any && !failed.length;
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
  const has = new Set(Array.isArray(me?.sites) ? me.sites : []);
  mine = parts.filter((p) => has.has(p.id));
  $('landing').hidden = true;
  $('today').hidden = false;
  await loadToday();
}

start();
