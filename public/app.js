// Forsiden i nettleseren: viser landingssiden før innlogging og «I dag» etter. Alt bygges med textContent
// (Trusted Types i public/_headers). Kortene og søket hentes fra delene under /<id>/api/produkt/v1/ (docs/produkt.md).
import { cleanCards, mergeCards, mergeHits, favParam } from './today.js';

const $ = (id) => document.getElementById(id);
const parts = [...document.querySelectorAll('#parts [data-part]')].map((li) => ({ id: li.dataset.part, store: li.dataset.store, name: li.dataset.name }));
const demo = new URLSearchParams(location.search).has('demo');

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

// Innlogget når Access slipper oss gjennom til en del (også 403: innlogget, men uten tilgang til akkurat den delen)
async function signedIn() {
  if (demo) return true;
  for (const p of parts) {
    try {
      const r = await fetch(`${p.id}/api/me`, { credentials: 'same-origin', redirect: 'manual' });
      if (r.type !== 'opaqueredirect' && r.status !== 0 && r.status < 500) return true;
      if (r.type === 'opaqueredirect') return false;
    } catch { /* prøv neste */ }
  }
  return false;
}

// Kortet er en boks, ikke én stor lenke: tittelen, radene og knappen kan hver ha sin lenke (ingen lenker inni lenker).
function cardEl(c, big = false) {
  const card = el('article', `card tone-${c.tone}${big ? ' hero-card' : ''}`);
  const head = el('div', 'card-head');
  const title = el(c.href ? 'a' : 'strong', c.href ? 'card-title' : null, c.title);
  if (c.href) title.href = c.href;
  head.append(el('span', 'card-part', parts.find((p) => p.id === c.part)?.name || c.part), title);
  card.append(head);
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
  if (c.action) { const a = el('a', 'btn', c.action.label || 'Åpne'); a.href = c.action.href; card.append(a); }
  return card;
}

const DEMO = {
  vaeret: { v: 1, cards: [
    { id: 'fav', title: 'Favoritter nå', priority: 80, kind: 'list', rows: [{ label: 'Prøvestart', value: '4 (6) NV', tone: 'ok' }, { label: 'Prøvetopp', value: '9 (14) N', tone: 'warn' }] },
    { id: 'dag', title: 'Flyvær i dag', priority: 90, kind: 'status', tone: 'ok', note: 'Prøvedata: svak vind og termikk fra kl. 12.', hero: true, action: { label: 'Se varselet', href: '#varsel' } },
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

async function start() {
  if (!(await signedIn())) return;
  $('landing').hidden = true;
  $('today').hidden = false;
  let t;
  $('q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => search(e.target.value.trim()), 250); });
  $('search').addEventListener('submit', (e) => { e.preventDefault(); search($('q').value.trim()); });
  await loadToday();
}

start();
