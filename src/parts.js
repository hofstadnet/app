// Delene på den samlede siden. En ny del, også noe som ikke handler om fly, legges til her og som service binding i
// wrangler.jsonc. Tjenesten selv endres ikke: den får forespørselen uten stien og med sin egen vert, som om den sto på
// egen adresse. Den må bruke relative adresser (docs/grunnsti.md i wx og flights) og godta skallets Access-app (aud).
//
// id: stien (/<id>/). binding: navnet på bindingen. host: tjenestens egen adresse. name og about: kortet på forsiden.
// icon: navnet på ikonet i fellespakken. order: rekkefølgen i menyen og på forsiden. store: prefikset delen bruker i
// localStorage, så «I dag» kan sende favorittene (<store>.favorites) til delen (docs/produkt.md).
// blocked: stier i tjenesten som ikke slippes gjennom her. Token-API, MCP, mottak fra andre tjenester, administrasjon og
// utstedelse av tokener brukes bare på tjenestens egen adresse (beslutning 0002), så skallet er bare for nettleseren.
// smoke: kontrollen etter hver publisering av skallet (scripts/smoke.mjs). open er stier under /<id>/ som skal svare 200
// uten innlogging, closed er stier Access skal stoppe. Hver del må ha begge, så en ny del alltid kommer med i kontrollen.
export const PARTS = [
  {
    id: 'flylogg', binding: 'FLIGHTS', host: 'flights.hofstad.net', name: 'Flylogg', about: 'Turene dine og klubbens',
    icon: 'flylogg', order: 20, store: 'flylogg',
    blocked: ['/api/v1/', '/api/mcp', '/api/admin/', '/api/tokens'],
    smoke: { open: [''], closed: ['api/me'] },
  },
  {
    id: 'vaeret', binding: 'WX', host: 'wx.hofstad.net', name: 'Været', about: 'Målinger, varsel og termikk',
    icon: 'vaeret', order: 10, store: 'wx',
    blocked: ['/api/token/', '/api/mcp', '/ingest/', '/api/admin/', '/api/me/tokens'],
    smoke: { open: [''], closed: ['api/me'] },
  },
  {
    id: 'status', binding: 'STATUS', host: 'status.hofstad.net', name: 'Status', about: 'Driften av sidene',
    icon: 'status', order: 90, store: 'status',
    blocked: ['/token/', '/mcp', '/ingest/', '/api/v1/tokens'],
    smoke: { open: ['', 'status.json'], closed: ['api/v1/services'] },
  },
  {
    // Kunnskap har ingen egen adresse og finnes bare her. host er bare navnet delen ser i forespørselen, og brukes ikke
    // på nettet (.invalid). Delen har ingen token-API eller administrasjon utenfor nettleseren.
    id: 'kunnskap', binding: 'KNOWLEDGE', host: 'kunnskap.invalid', name: 'Kunnskap', about: 'Kurs og guider for piloter',
    icon: 'kunnskap', order: 60, store: 'kn',
    blocked: [],
    smoke: { open: [''], closed: ['api/tree'] },
  },
];

/** Delene i rekkefølgen de vises i. */
export const ORDERED = [...PARTS].sort((a, b) => (a.order ?? 50) - (b.order ?? 50));

/**
 * Kontrollen etter publisering: forsiden, åpne og lukkede stier per del, og fellespakken rett fra Konto (ikke
 * den tomme reserven skallet gir når Konto ikke svarer, emptyShell i src/konto.js). Lages fra PARTS, så en ny del er med.
 * Hver kontroll: { path, expect: 'ok' | 'closed', min } der min er minste lengde på svaret.
 */
export function smokeChecks(parts = PARTS) {
  const out = [{ path: '/', expect: 'ok' }, { path: '/personvern/', expect: 'ok', min: 20000 }, { path: '/privacy/', expect: 'ok', min: 20000 }];
  for (const p of parts) {
    for (const s of p.smoke?.open || []) out.push({ path: `/${p.id}/${s}`, expect: 'ok' });
    for (const s of p.smoke?.closed || []) out.push({ path: `/${p.id}/${s}`, expect: 'closed' });
  }
  out.push({ path: '/konto/shell/v1/shell.js', expect: 'ok', min: 1000 });
  out.push({ path: '/konto/shell/v1/shell.css', expect: 'ok', min: 1000 });
  out.push({ path: '/api/konto/me', expect: 'closed' });
  out.push({ path: '/api/konto/login', expect: 'closed' });
  return out;
}
