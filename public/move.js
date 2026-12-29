// Flytting av lagrede valg fra de gamle adressene (wx.hofstad.net, flights.hofstad.net, status.hofstad.net) til
// app.hofstad.net. Nettleseren skiller lagringen per adresse, så den gamle siden sender valgene sine hit én gang i
// adressen etter # (sendes aldri til serveren og logges ikke): /flytt.html#v1.<del>.<base64url av JSON {nøkkel: tekst}>.
// Rene funksjoner her, så de kan testes. Selve lagringen står i flytt.js. Se docs/flytting.md.

// Nøklene hver del kan flytte: bare delens egne prefiks. Holdes lik «store» i src/parts.js (testen sjekker det).
export const PREFIXES = { vaeret: ['wx.'], flylogg: ['flylogg.', 'flights.'], status: ['status.'], kunnskap: ['kn.'] };
// Hvor siden går etter flyttingen: faste adresser, aldri tekst fra adressefeltet.
export const DEST = { vaeret: '/vaeret/', flylogg: '/flylogg/', status: '/status/', kunnskap: '/kunnskap/' };
export const MAX_BYTES = 64 * 1024;
export const MAX_KEYS = 100;

function b64urlDecode(s) {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) return null;
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch { return null; }
}

export function b64urlEncode(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Leser «#v1.<del>.<data>». Gir { part, entries: [[nøkkel, tekst]] } eller null. Ukjente nøkler hoppes over. */
export function parseMove(hash) {
  const m = /^#v1\.([a-z][a-z0-9-]{0,30})\.([A-Za-z0-9_-]+)$/.exec(String(hash || ''));
  if (!m || !PREFIXES[m[1]] || m[2].length > MAX_BYTES * 1.4) return null;
  const text = b64urlDecode(m[2]);
  if (text == null || text.length > MAX_BYTES) return null;
  let obj;
  try { obj = JSON.parse(text); } catch { return null; }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const allow = PREFIXES[m[1]];
  const entries = Object.entries(obj)
    .filter(([k, v]) => typeof v === 'string' && k.length <= 64 && /^[\w.:-]+$/.test(k) && allow.some((p) => k.startsWith(p)))
    .slice(0, MAX_KEYS);
  return { part: m[1], entries };
}

/** Skriver bare nøkler som ikke finnes her fra før, så valg gjort på den nye adressen aldri overskrives. */
export function applyMove(storage, entries) {
  let n = 0;
  for (const [k, v] of entries) {
    try { if (storage.getItem(k) == null) { storage.setItem(k, v); n++; } } catch { /* full eller av */ }
  }
  return n;
}
