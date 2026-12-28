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

// 'ok' når minst én del svarer som innlogget, 'noaccess' når Access slipper oss gjennom, men ingen del gir tilgang
// (403), og 'none' når Access sender til innloggingen.
async function signedIn() {
  if (demo) return params.get('demo') === 'ingen' ? 'noaccess' : 'ok';
  let denied = false;
  for (const p of parts) {
    try {
      const r = await fetch(`${p.id}/api/me`, { credentials: 'same-origin', redirect: 'manual' });
      if (r.type === 'opaqueredirect') return 'none';
      if (r.status === 403) { denied = true; continue; }
      if (r.status !== 0 && r.status < 500) return 'ok';
    } catch { /* prøv neste */ }
  }
  return denied ? 'noaccess' : 'none';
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

async function loadToday() {
  const lists = await Promise.all(parts.map(async (p) => {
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
  const lists = await Promise.all(parts.map(async (p) => ({ part: p.id, name: p.name, body: (await getJson(`${p.id}/api/produkt/v1/sok?q=${encodeURIComponent(q)}`)).body })));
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

const DEMO_MENU = {
  vaeret: { v: 1, items: [{ id: 'stasjoner', label: 'Stasjoner', href: '#/' }, { id: 'kart', label: 'Kart', href: '#/kart' }, { id: 'flyvaer', label: 'Flyvær', href: 'flyvaer.html' }] },
  flylogg: { v: 1, items: [{ id: 'oversikt', label: 'Oversikt', href: '#/oversikt' }, { id: 'logg', label: 'Logg tur', href: '#/logg', primary: true }, { id: 'turer', label: 'Turer', href: '#/turer' }] },
  status: { v: 1, items: [{ id: 'oversikt', label: 'Oversikt', href: '#/' }] },
};

/**
 * Toppfeltet og menyen fra fellespakken. Innlogget: menyen til hver del (api/produkt/v1/meny) i sidemenyen og
 * bunnmenyen, og søkefeltet i toppfeltet. Ellers bare toppfeltet. Svarer ikke Konto, står reserven i index.html.
 */
async function mountTop(signed) {
  let mod;
  try { mod = await import('./konto/shell/v1/shell.js'); } catch { return; }
  if (typeof mod.mountShell !== 'function') return;
  const top = document.querySelector('[data-hn-top]');
  let nav = null;
  let menus = [];
  if (signed) {
    menus = await Promise.all(parts.map(async (p) => ({ id: p.id, name: p.name, items: (demo ? DEMO_MENU[p.id] : (await getJson(`${p.id}/api/produkt/v1/meny`)).body)?.items || [] })));
    nav = document.createElement('nav');
    nav.setAttribute('data-hn-nav', '');
    top.after(nav);
  }
  if (!signed) document.body.classList.add('no-nav');
  const reserve = [...top.childNodes];
  top.classList.remove('top');
  try { await mod.mountShell({ app: true, parts: menus, search: signed }); } catch { /* sjekkes under */ }
  if (!document.body.classList.contains('hn-shell')) {
    top.classList.add('top');
    top.replaceChildren(...reserve);
    nav?.remove();
  }
}

async function start() {
  try { const m = await import('./konto/shell/v1/icons.js'); if (typeof m.logo === 'function') icons = m; } catch { /* reserven */ }
  if (icons) for (const li of document.querySelectorAll('#parts [data-part]')) li.querySelector('.pi')?.replaceWith(tile(li.dataset.part));
  const state = await signedIn();
  const signed = state === 'ok';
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
