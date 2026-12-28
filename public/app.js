// Forsiden i nettleseren: viser landingssiden før innlogging og «I dag» etter. Alt bygges med textContent
// (Trusted Types i public/_headers). Kortene og søket hentes fra delene under /<id>/api/produkt/v1/ (docs/produkt.md).
import { cleanCards, mergeCards, mergeHits, favParam } from './today.js';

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

async function getJson(url, ms = 1500) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { credentials: 'same-origin', redirect: 'manual', signal: ctl.signal, headers: { Accept: 'application/json' } });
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
  const card = el('article', `card hn-card${big ? ' hero-card' : ''}`);
  const head = el('div', 'card-head');
  const title = el(c.href ? 'a' : 'strong', c.href ? 'card-title' : null, c.title);
  if (c.href) title.href = c.href;
  head.append(tile(c.part), el('span', 'card-part', parts.find((p) => p.id === c.part)?.name || c.part), title);
  card.append(head);
  if (c.kind === 'status' && TONE_TEXT[c.tone]) card.append(el('span', `pill tone-${c.tone}`, TONE_TEXT[c.tone]));
  if (c.kind === 'stat') {
    const v = el('div', 'stat', c.value);
    if (c.unit) v.append(el('span', 'unit', ` ${c.unit}`));
    card.append(v);
  }
  if (c.kind === 'list' && c.rows.length) {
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
  if (c.note) card.append(el('p', 'note', c.note));
  if (c.action) { const a = el('a', 'btn hn-btn', c.action.label || 'Åpne'); a.href = c.action.href; card.append(a); }
  return card;
}

const DEMO = {
  vaeret: { v: 1, cards: [
    { id: 'fav', title: 'Favoritter nå', priority: 80, kind: 'list', rows: [{ label: 'Prøvestart', value: '4 (6) NV', tone: 'ok' }, { label: 'Prøvetopp', value: '9 (14) N', tone: 'warn' }] },
    { id: 'dag', title: 'Flyvær i dag', priority: 90, kind: 'status', tone: 'ok', note: 'Prøvedata: svak vind og termikk fra kl. 12.', hero: true, action: { label: 'Se varselet', href: './' } },
  ] },
  flylogg: { v: 1, cards: [{ id: 'turer', title: 'Turene dine i år', priority: 50, kind: 'stat', value: '12', unit: 'turer', note: 'Prøvedata' }] },
  status: { v: 1, cards: [{ id: 'drift', title: 'Drift', priority: 20, kind: 'status', tone: 'ok', note: 'Prøvedata: alt virker.' }] },
};

// Delene personen har (me.sites fra Konto). Kort og søk hentes bare fra dem.
let mine = parts;

async function loadToday() {
  const lists = await Promise.all(mine.map(async (p) => {
    if (demo) return cleanCards(p.id, DEMO[p.id]);
    let fav = '';
    try { fav = favParam(localStorage.getItem(`${p.store}.favorites`)); } catch { /* ingen lagring */ }
    const { body } = await getJson(`${p.id}/api/produkt/v1/kort${fav ? `?fav=${encodeURIComponent(fav)}` : ''}`);
    return cleanCards(p.id, body);
  }));
  const { hero, cards } = mergeCards(lists);
  $('hero').replaceChildren(...(hero ? [cardEl(hero, true)] : []));
  $('cards').replaceChildren(...cards.map((c) => cardEl(c)));
  $('empty').hidden = Boolean(hero || cards.length);
}

let seq = 0;
async function search(q) {
  const n = ++seq;
  const hits = $('hits');
  if (q.length < 2) { hits.hidden = true; hits.replaceChildren(); return; }
  const lists = await Promise.all(mine.map(async (p) => ({ part: p.id, name: p.name, body: (await getJson(`${p.id}/api/produkt/v1/sok?q=${encodeURIComponent(q)}`)).body })));
  if (n !== seq) return;
  const merged = mergeHits(lists);
  hits.replaceChildren(...(merged.length ? merged.map((h) => {
    const li = el('li');
    const a = el('a');
    a.href = h.href;
    a.append(el('strong', null, h.label), el('span', null, [h.sub, h.name].filter(Boolean).join(' · ')));
    li.append(a);
    return li;
  }) : [el('li', 'quiet', 'Ingen treff')]));
  hits.hidden = false;
}

/** Logoflisen til en del (fellespakken), eller en tom flis når den ikke er lastet. */
function tile(id) {
  if (icons) { try { return icons.logo(id); } catch { /* ukjent del */ } }
  return el('span', 'hn-logo pi-tile');
}

/**
 * Toppfeltet og menyen fra fellespakken. På forsiden har menyen «Felles» og delene, ikke delenes egne punkter, så
 * skallet henter ingen menyer her (docs/produkt.md). Innlogget får også søkefeltet i toppfeltet. Svarer ikke Konto,
 * står reserven i index.html.
 */
async function mountTop(signed) {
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
  try { await mod.mountShell({ app: true, search: signed }); } catch { /* sjekkes under */ }
  if (!document.body.classList.contains('hn-shell')) {
    top.classList.add('top');
    top.replaceChildren(...reserve);
    nav?.remove();
  }
}

async function start() {
  try { const m = await import('./konto/shell/v1/icons.js'); if (typeof m.logo === 'function') icons = m; } catch { /* reserven */ }
  if (icons) for (const li of document.querySelectorAll('#parts [data-part]')) li.querySelector('.pi')?.replaceWith(tile(li.dataset.part));
  const { state, me } = await whoAmI();
  const signed = state === 'ok';
  if (state === 'error') {
    // Innloggingen er ukjent akkurat nå: si det, og la «Prøv igjen» laste siden på nytt. Ingen kort og ingen meny.
    $('landing').hidden = true;
    $('unknown').hidden = false;
    $('retry').addEventListener('click', () => location.reload());
    await mountTop(false);
    return;
  }
  if (state === 'noaccess') {
    // Uten tilgang vises ingen deler: bytteren i toppfeltet (og reservens lenker) tas bort.
    $('landing').hidden = true;
    $('noaccess').hidden = false;
    await mountTop(false);
    document.querySelectorAll('.hn-switch, [data-hn-top] .nav').forEach((n) => n.remove());
    return;
  }
  mountTop(signed);
  if (!signed) return;
  if (!demo) hint(true);
  const has = new Set(Array.isArray(me?.sites) ? me.sites : []);
  mine = parts.filter((p) => has.has(p.id));
  $('landing').hidden = true;
  $('today').hidden = false;
  let t;
  $('q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => search(e.target.value.trim()), 250); });
  $('search').addEventListener('submit', (e) => { e.preventDefault(); search($('q').value.trim()); });
  // Søkefeltet i toppfeltet sender hit med ?q= (via /sok)
  const q = (params.get('q') || '').trim();
  if (q) { $('q').value = q; search(q); }
  await loadToday();
}

start();
