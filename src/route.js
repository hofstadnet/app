// Ruting for den samlede siden: /<id>/… går til delen over binding, uten stien. Ren logikk, testes uten Workers.

const ID = /^[a-z][a-z0-9-]{0,30}$/;

// Gjelder alle delene: administrasjon og tokener i Konto brukes bare på delenes egne adresser (beslutning 0002).
export const COMMON_BLOCKED = ['/api/konto/admin', '/api/konto/tokens'];

/** Finner delen og stien inne i den. null når adressen ikke hører til noen del. */
export function match(pathname, parts) {
  const m = /^\/([^/]+)(\/.*)?$/.exec(pathname);
  if (!m || !ID.test(m[1])) return null;
  const part = parts.find((p) => p.id === m[1]);
  if (!part) return null;
  return { part, rest: m[2] ?? null };
}

/**
 * Bare vanlige stier slippes gjennom: ingen tomme ledd (//), ingen . eller .. og ingen kodet punktum, skråstrek eller
 * omvendt skråstrek. Da kan ikke en annen skrivemåte av samme sti komme forbi blocked().
 */
export function canonical(rest) {
  if (rest == null) return true;
  if (!rest.startsWith('/') || rest.includes('//') || rest.includes('\\')) return false;
  if (/%(2e|2f|5c)/i.test(rest)) return false;
  return !rest.split('/').some((seg) => seg === '.' || seg === '..');
}

/** Stier som bare brukes på tjenestens egen adresse (token-API, MCP, mottak). «/x/» gir alt under, «/x» gir x og alt under. */
export function blocked(part, rest) {
  if (!canonical(rest)) return true;
  const path = rest.toLowerCase();
  return [...(part.blocked || []), ...COMMON_BLOCKED].some((b) => {
    const base = b.replace(/\/$/, '').toLowerCase();
    return path === base || path.startsWith(`${base}/`);
  });
}

/** Er dette en lokal vert (wrangler dev)? localhost og app.localhost, som fellespakken trenger for å oppføre seg som under app. */
export const isLocal = (hostname) => hostname === 'localhost' || hostname.endsWith('.localhost');

/**
 * Adressen tjenesten skal se: egen vert, stien uten /<id>, samme spørring. Lokalt (dev) beholdes porten, og verten blir
 * localhost, så delene kjenner igjen testbrukeren også når skallet kjøres på app.localhost.
 */
export function inner(url, part, rest, { keepHost = false } = {}) {
  const u = new URL(url);
  u.pathname = rest;
  if (!keepHost) { u.hostname = part.host; u.port = ''; u.protocol = 'https:'; } else if (isLocal(u.hostname)) u.hostname = 'localhost';
  return u;
}

/**
 * Location fra tjenesten tilbake til nettleseren. Relative adresser virker som de er. En adresse fra roten
 * (Cloudflare sender for eksempel /side.html videre til /side) får stien foran. En full adresse til tjenestens egen vert
 * gjøres om til den samlede siden. /cdn-cgi/ hører til verten (innloggingen) og står urørt.
 */
export function outerLocation(loc, part, { innerOrigin, outerOrigin }) {
  if (!loc) return loc;
  if (loc.startsWith('/') && !loc.startsWith('//')) return loc.startsWith('/cdn-cgi/') ? loc : `/${part.id}${loc}`;
  try {
    const u = new URL(loc);
    if (u.origin === innerOrigin) return `${outerOrigin}/${part.id}${u.pathname}${u.search}${u.hash}`;
  } catch { /* relativ uten skråstrek: som den er */ }
  return loc;
}
