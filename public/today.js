// «I dag»: ren logikk uten DOM, så den kan testes i Node (tests/unit/today.test.mjs). Kontrakten står i
// docs/produkt.md.

export const TONES = ['ok', 'warn', 'bad', 'calm'];
const str = (v, n = 120) => (typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
// Bare relative adresser inne i delen. Ingen protokoll, ingen // og ingen vei ut av prefikset.
export function safeHref(part, href) {
  const h = str(href, 300);
  if (!h) return '';
  if (h.startsWith('#')) return `${part}/${h}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(h) || h.startsWith('/') || h.startsWith('\\') || h.split(/[/?#]/).includes('..')) return '';
  return `${part}/${h}`;
}

const idOf = (v) => (typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(v) ? v : '');
/** Modulen i delen som åpner stasjoner og bilder i et vindu oppå siden: bare en .js-fil rett under delens prefiks. */
export const viewerOf = (part, v) => (typeof v === 'string' && /^[a-z0-9-]{1,40}\.js$/.test(v) ? `${part}/${v}` : '');
const numIn = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);

/** Én stasjon i et kort: navn, vind og kast, retning, sektorene til ringen og en kort linje. */
export function cleanStation(part, st) {
  const label = str(st?.label, 60);
  if (!label) return null;
  const sectors = Array.isArray(st.sectors) ? st.sectors.slice(0, 8).map((x) => {
    const from = numIn(x?.from, 0, 360), to = numIn(x?.to, 0, 360);
    return from == null || to == null ? null : { from, to, q: x.q === 'marginal' ? 'marginal' : 'good' };
  }).filter(Boolean) : [];
  return {
    id: idOf(st.id), label, href: safeHref(part, st.href), tone: TONES.includes(st.tone) ? st.tone : '',
    wind: numIn(st.wind, 0, 99), gust: numIn(st.gust, 0, 99), dir: numIn(st.dir, 0, 360), sectors,
    fit: str(st.fit, 40), temp: numIn(st.temp, -80, 60), age: str(st.age, 40), flag: str(st.flag, 80),
  };
}

/** Et bilde fra delen: bare fra delens egen adresse, aldri fra en annen vert. */
export function cleanImage(part, im) {
  const src = safeHref(part, im?.src), label = str(im?.label, 80);
  return src && !src.includes('#') && label ? { id: idOf(im.id), src, label, href: safeHref(part, im.href), timeline: im.timeline === true, ...(idOf(im.station) ? { station: idOf(im.station) } : {}) } : null;
}

/** Vasker kortene fra én del: høyst 3, kjente typer, tekst og tall. */
export function cleanCards(part, body) {
  if (!body || body.v !== 1 || !Array.isArray(body.cards)) return [];
  return body.cards.slice(0, 10).map((c) => {
    const kind = ['list', 'stat', 'status'].includes(c?.kind) ? c.kind : null;
    if (!kind) return null;
    const card = {
      part, id: str(c.id, 40), title: str(c.title, 80), kind, href: safeHref(part, c.href),
      priority: Math.max(0, Math.min(100, Number(c.priority) || 0)), hero: c.hero === true,
      tone: TONES.includes(c.tone) ? c.tone : 'calm', value: str(c.value, 40), unit: str(c.unit, 20), note: str(c.note, 160),
      rows: [], stations: [], images: [], viewer: viewerOf(part, c.viewer), action: null,
    };
    if (kind === 'list' && Array.isArray(c.rows)) {
      card.rows = c.rows.slice(0, 5).map((r) => ({ label: str(r?.label, 60), value: str(r?.value, 40), tone: TONES.includes(r?.tone) ? r.tone : '', href: safeHref(part, r?.href) }));
    }
    // Stasjonene som på stasjonskortet i delen, og bildene (webkamera). rows står der likevel, for eldre skall.
    if (kind === 'list' && Array.isArray(c.stations)) card.stations = c.stations.slice(0, 5).map((st) => cleanStation(part, st)).filter(Boolean);
    if (Array.isArray(c.images)) card.images = c.images.slice(0, 3).map((im) => cleanImage(part, im)).filter(Boolean);
    if (c.action && typeof c.action === 'object') {
      const href = safeHref(part, c.action.href);
      if (href) card.action = { label: str(c.action.label, 40), href };
    }
    return card.title ? card : null;
  }).filter(Boolean).slice(0, 3);
}

/** Slår sammen kortene fra alle delene: høyest prioritet først, og høyst ett hero-kort (det viktigste). */
export function mergeCards(lists) {
  const all = lists.flat().sort((a, b) => b.priority - a.priority);
  const hero = all.find((c) => c.hero) || null;
  return { hero, cards: all.filter((c) => c !== hero) };
}

// «Kom i gang»: stegene delene gir i kort (steps), for en ny bruker. Skallet viser dem i rekkefølgen delene står i, og
// lagrer bare hva personen har hoppet over, i Konto hos delen (api/konto/prefs/komigang), aldri i nettleseren.
export const SKIP_KEY = 'komigang';
export const MAX_STEPS = 5;

/** Vasker stegene fra én del: høyst 5, med tittel og relativ adresse. */
export function cleanSteps(part, body) {
  if (!body || body.v !== 1 || !Array.isArray(body.steps)) return [];
  return body.steps.slice(0, MAX_STEPS).map((s) => {
    const step = { part, id: str(s?.id, 40), title: str(s?.title, 80), label: str(s?.label, 40) || 'Åpne', note: str(s?.note, 160), href: safeHref(part, s?.href), done: s?.done === true };
    return step.id && /^[a-z0-9][a-z0-9-]{0,39}$/.test(step.id) && step.title && step.href ? step : null;
  }).filter(Boolean);
}

/** Lista over hoppet over fra Konto ({ v: [...] }): gyldige id-er, høyst 20. */
export function skipList(pref) {
  const v = pref?.v;
  return Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(x)))].slice(0, 20) : [];
}

/**
 * Stegene som skal vises: alt fra delene i rekkefølge, uten dem personen har hoppet over. null når alt er gjort eller
 * hoppet over, så «Kom i gang» blir borte. skipped: Map del → Set med id-er.
 */
export function pendingSteps(lists, skipped = new Map()) {
  const all = lists.flat().filter((s) => !skipped.get(s.part)?.has(s.id));
  if (!all.some((s) => !s.done)) return null;
  return { steps: all, done: all.filter((s) => s.done).length, total: all.length };
}

/** Svaret fra whoAmI i formen menyen tar imot (mountShell opts.me): known er false når innloggingen er ukjent. */
export function meShared(r) {
  return r?.state === 'ok' ? { me: r.me, known: true } : { me: null, known: r?.state === 'none' || r?.state === 'noaccess' };
}
