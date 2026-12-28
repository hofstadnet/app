// Fellespakken (toppfelt og meny fra Konto, hofstadnet/account public/shell/v1/) og Konto-svaret på app.hofstad.net.
// Skallet har ingen egen binding til Konto: filene og /api/konto/me hentes gjennom delene, som har bindingen og sjekker
// innloggingen (src/konto.js i hver del). Access står foran /api/konto på denne adressen (infra/main.tf), så JWT-en
// følger med, og Konto sjekker den selv. Konto svarer 403 når personen ikke har delen som spør, så skallet spør delene
// etter tur (VIA, så resten i rekkefølgen) og bruker første ja. Da ser en som bare har Flylogg, seg selv som innlogget,
// og Været nede gjør ikke at forsiden mister innloggingen. Konto-siden selv vises under første del som svarer ja.
// Konto-administrasjonen brukes på delenes egne adresser.

// Samme filer som delene slipper gjennom: konto/shell/*.js|css, v1/*.js|css og v1/fonts/fonts.css
export const SHELL = /^\/konto\/shell\/(?:v1\/(?:fonts\/)?)?[a-z0-9-]{1,40}\.(js|css)$/;
// Skriftfilene i fellespakken
export const FONT = /^\/konto\/shell\/v1\/fonts\/[a-z0-9-]{1,80}\.woff2$/;
export const ME = '/api/konto/me';
// /konto/ på app sender hit, bak Access, så skallet kan spørre delene hvem man er og sende til en del man har
export const SIDE = '/api/konto/side';
const PAGE = /^\/konto\/(?:[a-z0-9-]{1,40}\/?)?$/;
/** Stien til Konto-siden fra ?sti=, eller /konto/ når den mangler eller ikke er en kjent form. */
export const pagePath = (s) => (PAGE.test(String(s || '')) ? String(s) : '/konto/');
export const VIA = 'vaeret';

/** Rekkefølgen delene spørres i: VIA først, så resten. */
export const viaOrder = (parts) => [...parts].sort((a, b) => (a.id === VIA ? -1 : b.id === VIA ? 1 : 0));

/**
 * Svaret skallet gir når ingen del sa ja. 403 bare når alle delene svarte, og minst én sa at personen ikke har den
 * (innlogget uten tilgang): feilet en del, kan det være den personen har, og da er svaret ukjent (503). 401 når en
 * del sa at man ikke er innlogget (samme innlogging for alle delene), ellers 503.
 */
export function meStatus(statuses) {
  if (statuses.includes(403) && statuses.every((s) => s === 403 || s === 401)) return 403;
  if (statuses.includes(401)) return 401;
  return 503;
}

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
  if (pathname.startsWith('/api/konto/')) return { kind: 'blocked' };
  if (pathname === '/konto' || pathname.startsWith('/konto/')) {
    const path = pathname === '/konto' ? '/konto/' : pathname;
    return { kind: 'page', to: `${SIDE}?sti=${encodeURIComponent(path)}` };
  }
  return null;
}
