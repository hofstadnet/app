// «I dag» og søket: ren logikk uten DOM, så den kan testes i Node (tests/unit/today.test.mjs). Kontrakten står i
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

/** Favorittene til en del fra localStorage-verdien (JSON-liste), høyst 20, bare enkle id-er. */
export function favParam(raw) {
  try {
    const list = JSON.parse(raw || '[]');
    if (!Array.isArray(list)) return '';
    return list.map((x) => String(x)).filter((x) => /^[\w.:-]{1,64}$/.test(x)).slice(0, 20).join(',');
  } catch { return ''; }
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

/** Slår sammen søketreffene, i delenes rekkefølge, høyst 8 per del og 20 i alt. */
export function mergeHits(lists) {
  const out = [];
  for (const { part, name, body } of lists) {
    if (!body || body.v !== 1 || !Array.isArray(body.hits)) continue;
    for (const h of body.hits.slice(0, 8)) {
      const href = safeHref(part, h?.href);
      const label = str(h?.label, 80);
      if (href && label) out.push({ part, name, kind: str(h.kind, 30), label, sub: str(h.sub, 100), href });
    }
  }
  return out.slice(0, 20);
}
