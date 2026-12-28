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
      rows: [], action: null,
    };
    if (kind === 'list' && Array.isArray(c.rows)) {
      card.rows = c.rows.slice(0, 5).map((r) => ({ label: str(r?.label, 60), value: str(r?.value, 40), tone: TONES.includes(r?.tone) ? r.tone : '', href: safeHref(part, r?.href) }));
    }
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
