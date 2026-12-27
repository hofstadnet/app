// Ruting for den samlede siden: /<id>/… går til delen over binding, uten stien. Ren logikk, testes uten Workers.

const ID = /^[a-z][a-z0-9-]{0,30}$/;

/** Finner delen og stien inne i den. null når adressen ikke hører til noen del. */
export function match(pathname, parts) {
  const m = /^\/([^/]+)(\/.*)?$/.exec(pathname);
  if (!m || !ID.test(m[1])) return null;
  const part = parts.find((p) => p.id === m[1]);
  if (!part) return null;
  return { part, rest: m[2] ?? null };
}

/** Stier som bare brukes på tjenestens egen adresse (token-API, MCP, mottak). «/x/» gir alt under, «/x» gir x og alt under. */
export function blocked(part, rest) {
  const path = new URL(rest, 'https://x.invalid').pathname;
  return (part.blocked || []).some((b) => {
    const base = b.replace(/\/$/, '');
    return path === base || path.startsWith(`${base}/`);
  });
}

/** Adressen tjenesten skal se: egen vert, stien uten /<id>, samme spørring. Lokalt (dev) beholdes verten. */
export function inner(url, part, rest, { keepHost = false } = {}) {
  const u = new URL(url);
  u.pathname = rest;
  if (!keepHost) { u.hostname = part.host; u.port = ''; u.protocol = 'https:'; }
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
