// «I dag»: ren logikk uten DOM, så den kan testes i Node (tests/unit/today.test.mjs). Kontrakten står i
// docs/produkt.md.

export const TONES = ['ok', 'warn', 'bad', 'calm'];
const str = (v, n = 120) => (typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
// Bare relative adresser inne i delen. Ingen protokoll, ingen // og ingen vei ut av prefikset.
export function safeHref(part, href) {
  const h = str(href, 300);
  if (!h) return '';
  if (h.startsWith('#')) return `${part}/${h}`;
  // Nettleseren leser \ som / og %2e som punktum, og fjerner tabulator og linjeskift, så de stoppes også.
  if (/^[a-z][a-z0-9+.-]*:/i.test(h) || h.startsWith('/') || /[\\\u0000-\u001f\u007f]|%2e/i.test(h) || h.split(/[/?#]/).includes('..')) return '';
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

/** Høyst så mange kort per del. */
export const MAX_CARDS = 4;

/** Vasker kortene fra én del: høyst 4, kjente typer, tekst og tall. */
export function cleanCards(part, body) {
  if (!body || body.v !== 1 || !Array.isArray(body.cards)) return [];
  return body.cards.slice(0, 10).map((c) => {
    const kind = ['list', 'stat', 'status', 'map'].includes(c?.kind) ? c.kind : null;
    if (!kind) return null;
    const card = {
      part, id: str(c.id, 40), title: str(c.title, 80), kind, href: safeHref(part, c.href),
      priority: Math.max(0, Math.min(100, Number(c.priority) || 0)), hero: c.hero === true,
      tone: TONES.includes(c.tone) ? c.tone : 'calm', value: str(c.value, 40), unit: str(c.unit, 20), note: str(c.note, 160),
      rows: [], stations: [], images: [], viewer: viewerOf(part, c.viewer), action: null, map: null,
    };
    // Kartet: modulen i delen lager det (mount(boks, { ids })), med favorittene. Uten gyldig modul: ikke noe kort.
    if (kind === 'map') {
      const module = viewerOf(part, c.map?.module);
      if (!module) return null;
      const ids = Array.isArray(c.map.ids) ? [...new Set(c.map.ids.map(idOf).filter(Boolean))].slice(0, 20) : [];
      card.map = { module, ids };
    }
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
  }).filter(Boolean).slice(0, MAX_CARDS);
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

// ---------- Forsiden med widgeter ----------
// Hver widget er et kort fra en del (nøkkel «<del>:<id>») eller «Kom i gang» (START). Personen kan flytte, fjerne og
// legge til igjen. Oppsettet lagres i Konto (api/konto/prefs/forside) som { order: [nøkler], hide: [nøkler] }, så det
// følger personen mellom enheter. Kort som ikke står i order (nye fra delene), kommer etter i vanlig rekkefølge.
export const LAYOUT_KEY = 'forside';
export const START = 'hn:start';
const KEY_RE = /^[a-z0-9-]{1,20}:[a-z0-9][a-z0-9-]{0,39}$/;
const MAX_KEYS = 40;
const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
/** Nøkkelen til et kort: delen og kortets id (eller tittelen når kortet ikke har id). */
export const cardKey = (c) => `${c.part}:${(/^[a-z0-9][a-z0-9-]{0,39}$/.test(c.id) ? c.id : slug(c.id || c.title)) || 'kort'}`;

/** Oppsettet fra Konto ({ v: { order, hide } }), vasket. null når personen ikke har lagret noe, eller har valgt
 *  «Tilbake til standard» (lagret som { std: true }, så det nyeste valget vinner også over eldre kopier). */
export function layoutPref(pref) {
  const v = pref?.v;
  if (!v || typeof v !== 'object' || Array.isArray(v) || v.std === true) return null;
  const list = (a) => (Array.isArray(a) ? [...new Set(a.filter((k) => typeof k === 'string' && KEY_RE.test(k)))].slice(0, MAX_KEYS) : []);
  const out = { order: list(v.order), hide: list(v.hide) };
  if (PRESETS.some((x) => x.id === v.preset)) out.preset = v.preset;
  return out;
}

/**
 * Rekkefølgen på forsiden. widgets: [{ key, priority, hero, empty }] (kortene og eventuelt «Kom i gang»). Uten
 * oppsett: etter prioritet (skallet gir webkamera og stasjonskortet det kom fra, høyest, så været står øverst), og for
 * en ny pilot «Kom i gang» som nummer to, uten tomme kort. Med oppsett: order først, så nye kort etter vanlig rekkefølge, uten dem som er skjult. Gir
 * { shown, hidden, hero }, der hero er nøkkelen som vises stort: et hero-kort, bare når det står øverst.
 */
export function arrange(widgets, layout = null) {
  const start = widgets.find((w) => w.key === START) || null;
  const byPri = widgets.filter((w) => w !== start).sort((a, b) => (b.priority || 0) - (a.priority || 0));
  const heroOf = (list) => (list[0]?.hero ? list[0].key : null);
  if (!layout) {
    // En ny pilot: været øverst som for alle (eierens valg 31.12.), så «Kom i gang», og uten de tomme kortene som bare
    // gjentar stegene («Ingen favoritter ennå»). De kan legges til i Tilpass.
    if (start) {
      const full = byPri.filter((w) => !w.empty);
      const lead = full[0]?.part === 'vaeret' ? 1 : 0;
      const shown = [...full.slice(0, lead), start, ...full.slice(lead)];
      return { shown, hidden: byPri.filter((w) => w.empty), hero: heroOf(shown) };
    }
    return { shown: byPri, hidden: [], hero: heroOf(byPri) };
  }
  if (layout.preset) {
    const p = presetLayout(layout.preset, widgets);
    if (p) layout = p;
  }
  const base = start ? [start, ...byPri] : byPri;
  const hide = new Set(layout.hide);
  const at = new Map(layout.order.map((k, i) => [k, i]));
  const known = base.filter((w) => at.has(w.key)).sort((a, b) => at.get(a.key) - at.get(b.key));
  const all = [...known, ...base.filter((w) => !at.has(w.key))];
  const shown = all.filter((w) => !hide.has(w.key));
  return { shown, hidden: all.filter((w) => hide.has(w.key)), hero: heroOf(shown) };
}

/** Flytter en nøkkel i lista (delta -1 opp, +1 ned, eller til indeks to). Gir en ny liste. */
export function moveKey(keys, key, { delta = 0, to = null } = {}) {
  const i = keys.indexOf(key);
  if (i < 0) return [...keys];
  const j = Math.max(0, Math.min(keys.length - 1, to ?? i + delta));
  const out = keys.filter((k) => k !== key);
  out.splice(j, 0, key);
  return out;
}

/** Oppsettet som lagres: rekkefølgen som vises og det som er skjult. */
export function layoutOf(shownKeys, hiddenKeys, preset = null) {
  const out = { order: shownKeys.filter((k) => KEY_RE.test(k)).slice(0, MAX_KEYS), hide: [...new Set(hiddenKeys.filter((k) => KEY_RE.test(k)))].slice(0, MAX_KEYS) };
  if (preset && PRESETS.some((x) => x.id === preset)) out.preset = preset;
  return out;
}

/** Det som lagres for «Tilbake til standard». */
export const STANDARD = { std: true };

/**
 * Oppsettet fra alle delene personen har (oppsettet lagres hos hver av dem, så det overlever at tilgangen endres eller
 * en del er nede). all: [prefs | null], null der lesingen feilet. Gir { layout, known }: det nyeste lagrede oppsettet
 * (etter «at» fra Konto), og known false når ingen kunne leses, så forsiden ikke tror at ingenting er lagret.
 */
export function newestLayout(all, key = LAYOUT_KEY) {
  const read = all.filter((p) => p && typeof p === 'object');
  let best = null;
  for (const p of read) {
    const e = p[key];
    if (e && typeof e === 'object' && 'v' in e && (!best || String(e.at || '') > String(best.at || ''))) best = e;
  }
  return { layout: best ? layoutPref(best) : null, known: read.length > 0 };
}

/**
 * Det nye oppsettet etter Tilpass, uten å miste kort som ikke kom med nå (delen svarte ikke, eller tilgangen er borte
 * for en stund): de står igjen etter kortet de sto bak før, og det som var skjult, forblir skjult.
 */
export function keepMissing(old, order, hide) {
  if (!old) return { order: [...order], hide: [...hide] };
  const seen = new Set([...order, ...hide]);
  const out = [...order];
  old.order.forEach((k, i) => {
    if (seen.has(k)) return;
    const before = old.order.slice(0, i).reverse().find((x) => out.includes(x));
    out.splice(before ? out.indexOf(before) + 1 : 0, 0, k);
    seen.add(k);
  });
  return { order: out, hide: [...hide, ...old.hide.filter((k) => !seen.has(k))] };
}

/**
 * Et kort som bare sier at noe mangler (rolig status uten tall, rader, stasjoner, bilder eller knapp), som «Ingen
 * favoritter ennå». Mens «Kom i gang» står, viser standardoppsettet dem ikke, for stegene sier det samme.
 */
export function emptyCard(c) {
  return Boolean(c) && c.kind === 'status' && c.tone === 'calm' && !c.value && !c.rows?.length && !c.stations?.length && !c.images?.length && !c.action;
}

/**
 * Ferdige oppsett under Tilpass (Codex-gjennomgangen 31.12., kap. 8–9). Et valgt oppsett lagres som { preset } og regnes
 * ut fra kortene hver gang, så nye kort havner riktig. Flytter personen noe selv, blir det et eget oppsett.
 * Widgetene: { key, part, priority, cam (bare webkamera), places (stasjoner), map (kartet), empty }.
 */
export const PRESETS = [
  { id: 'vaer', name: 'Vær først', note: 'Webkamera og favorittene øverst, så resten' },
  { id: 'kart', name: 'Kart først', note: 'Kartet med vinden nå øverst, så været' },
  { id: 'steder', name: 'Sammenlign steder', note: 'Bare favorittene, kameraene og kartet, til å sammenligne' },
  { id: 'enkel', name: 'Enkel', note: 'Ett kort fra Været og ett fra Flylogg' },
  { id: 'flylogg', name: 'Flylogg først', note: 'Turene dine øverst, så været' },
];

export function presetLayout(id, widgets) {
  if (!PRESETS.some((x) => x.id === id)) return null;
  const pri = (a, b) => (b.priority || 0) - (a.priority || 0);
  const cards = widgets.filter((w) => w.key !== START).sort(pri);
  const start = widgets.some((w) => w.key === START) ? [START] : [];
  const keys = (list) => list.map((w) => w.key);
  const wx = cards.filter((w) => w.part === 'vaeret');
  const rank = (w) => (w.cam ? 0 : w.places ? 1 : w.map ? 2 : 3);
  const wxFirst = [...wx].sort((a, b) => rank(a) - rank(b) || pri(a, b));
  const rest = (used) => cards.filter((w) => !used.includes(w));
  let shown;
  if (id === 'vaer') shown = [...wxFirst, ...rest(wx)];
  else if (id === 'kart') {
    const maps = cards.filter((w) => w.map);
    shown = [...maps, ...wxFirst.filter((w) => !w.map), ...rest([...maps, ...wx])];
  }
  else if (id === 'flylogg') {
    const fl = cards.filter((w) => w.part === 'flylogg');
    shown = [...fl, ...wxFirst, ...rest([...fl, ...wx])];
  } else if (id === 'steder') shown = wxFirst.filter((w) => w.cam || w.places || w.map);
  else {
    const one = (list) => list.find((w) => !w.empty) || list[0];
    shown = [one(wxFirst), one(cards.filter((w) => w.part === 'flylogg'))].filter(Boolean);
  }
  const order = [...keys(shown.slice(0, 1)), ...start, ...keys(shown.slice(1))];
  return { order, hide: keys(cards.filter((w) => !shown.includes(w))), preset: id };
}
