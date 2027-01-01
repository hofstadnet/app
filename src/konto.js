// Fellespakken (toppfelt og meny fra Konto, hofstadnet/account public/shell/v1/) og Konto-svaret på app.hofstad.net.
// Skallet har egen binding til Konto (ACCOUNT) og spør med site «app» (account beslutning 0007): filene, hvem man er
// (/api/konto/me, innlogget = minst én del), innstillingene til forsiden (/api/konto/prefs, eget rom i Konto) og «Meld fra»
// fra forsiden (/api/konto/meld, account beslutning 0009).
// Access står foran /api/konto på denne adressen (infra/main.tf), så JWT-en følger med, og Konto sjekker den selv og
// tar e-posten bare derfra. Skallet sender ingen e-post. Konto-siden vises under første del personen har, og
// Konto-administrasjonen og tokenene brukes på delenes egne adresser.

// Samme filer som delene slipper gjennom: konto/shell/*.js|css, v1/*.js|css og v1/fonts/fonts.css
export const SHELL = /^\/konto\/shell\/(?:v1\/(?:fonts\/)?)?[a-z0-9-]{1,40}\.(js|css)$/;
// Skriftfilene i fellespakken
export const FONT = /^\/konto\/shell\/v1\/fonts\/[a-z0-9-]{1,80}\.woff2$/;
export const ME = '/api/konto/me';
// «Meld fra» i menyen, sendt fra sidene som hører til skallet selv (I dag, søk, 404). I delene går den til delen.
export const MELD = '/api/konto/meld';
// /konto/ på app sender hit, bak Access, så skallet kan spørre delene hvem man er og sende til en del man har
export const SIDE = '/api/konto/side';
const PAGE = /^\/konto\/(?:[a-z0-9-]{1,40}\/?)?$/;
/** Stien til Konto-siden fra ?sti=, eller /konto/ når den mangler eller ikke er en kjent form. */
export const pagePath = (s) => (PAGE.test(String(s || '')) ? String(s) : '/konto/');
export const VIA = 'vaeret';
// Rommet den samlede siden har i Konto (account beslutning 0007)
export const SITE = 'app';
// «Logg inn»: Access står foran stien, så skallet ser den bare når personen er logget inn, og sender til forsiden
export const LOGIN = '/api/konto/login';
// Innstillingene til den samlede siden: lese alle, eller skrive og slette én nøkkel
const PREFS = /^\/api\/konto\/prefs(?:\/[A-Za-z0-9]{1,40})?$/;

/** Delen Konto-siden vises under: første del i rekkefølgen som personen har, ellers VIA (siden sier selv hva som mangler). */
export const sidePart = (ordered, sites) => (ordered.find((p) => Array.isArray(sites) && sites.includes(p.id)) || { id: VIA }).id;

const EMPTY_MOUNT = 'export async function mountShell() { return { me: null }; }\n';

/** Tom fil når Konto ikke svarer, så siden står med sitt eget toppfelt og nettleseren ikke melder feil. */
export function emptyShell(path) {
  const js = path.endsWith('.js');
  const body = js ? (path.startsWith('/konto/shell/v1/') ? EMPTY_MOUNT : 'export {};\n') : '';
  return new Response(body, { headers: { 'Content-Type': js ? 'text/javascript; charset=utf-8' : 'text/css; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

/** Hva skallet gjør med en sti under /konto eller /api/konto. null når stien ikke hører til Konto. */
export function kontoRoute(pathname) {
  if (SHELL.test(pathname) || FONT.test(pathname)) return { kind: 'shell' };
  if (pathname === ME) return { kind: 'me' };
  if (pathname === SIDE) return { kind: 'side' };
  if (pathname === LOGIN) return { kind: 'login' };
  if (pathname === MELD) return { kind: 'meld' };
  if (PREFS.test(pathname)) return { kind: 'prefs' };
  if (pathname.startsWith('/api/konto/')) return { kind: 'blocked' };
  if (pathname === '/konto' || pathname.startsWith('/konto/')) {
    const path = pathname === '/konto' ? '/konto/' : pathname;
    return { kind: 'page', to: `${SIDE}?sti=${encodeURIComponent(path)}` };
  }
  return null;
}
