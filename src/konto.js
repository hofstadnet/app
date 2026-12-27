// Fellespakken (toppfelt og meny fra Konto, hofstadnet/account public/shell/v1/) og Konto-svaret på app.hofstad.net.
// Skallet har ingen egen binding til Konto: filene og /api/konto/me hentes gjennom Været, som har bindingen og sjekker
// innloggingen (src/konto.js i wx). Access står foran /api/konto på denne adressen (infra/main.tf), så JWT-en følger med.
// Konto-siden selv vises under delen (/vaeret/konto/). Konto-administrasjonen brukes på delenes egne adresser.

// Samme filer som delene slipper gjennom: konto/shell/*.js|css, v1/*.js|css og v1/fonts/fonts.css
export const SHELL = /^\/konto\/shell\/(?:v1\/(?:fonts\/)?)?[a-z0-9-]{1,40}\.(js|css)$/;
// Skriftfilene i fellespakken
export const FONT = /^\/konto\/shell\/v1\/fonts\/[a-z0-9-]{1,80}\.woff2$/;
export const ME = '/api/konto/me';
export const VIA = 'vaeret';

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
  if (pathname.startsWith('/api/konto/')) return { kind: 'blocked' };
  if (pathname === '/konto' || pathname.startsWith('/konto/')) return { kind: 'page', to: `/${VIA}${pathname === '/konto' ? '/konto/' : pathname}` };
  return null;
}
