// Den samlede siden: et tynt skall foran Flylogg, Været og Status (og senere andre deler). Ingen kopi av koden og ingen
// egen database. Forsiden er en liste over delene; alt under /<id>/ går til tjenesten over service binding.
import { PARTS, ORDERED } from './parts.js';
import { match, inner, outerLocation, blocked } from './route.js';
import { homePage } from './home.js';
import { kontoRoute, emptyShell, VIA } from './konto.js';

const text = (status, body) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const local = url.hostname === 'localhost';
    if (url.pathname === '/' || url.pathname === '/index.html') {
      if (req.method !== 'GET' && req.method !== 'HEAD') return text(405, 'Bare GET');
      return homePage(env, req, ORDERED);
    }
    // Søkefeltet i fellespakken sender til /sok?q=. Forsiden gjør søket.
    if (url.pathname === '/sok') {
      const q = (url.searchParams.get('q') || '').slice(0, 100);
      return new Response(null, { status: 302, headers: { Location: q ? `/?q=${encodeURIComponent(q)}` : '/' } });
    }
    const k = kontoRoute(url.pathname);
    if (k) return konto(req, env, url, k, local);
    const hit = match(url.pathname, PARTS);
    if (!hit) return env.ASSETS.fetch(req);
    // /flylogg gir /flylogg/, så relative adresser i delen peker riktig
    if (hit.rest === null) return new Response(null, { status: 301, headers: { Location: `/${hit.part.id}/${url.search}` } });
    if (blocked(hit.part, hit.rest)) return text(404, `Brukes på ${hit.part.host}`);
    const svc = env[hit.part.binding];
    if (!svc) return text(503, 'Delen er ikke koblet til');
    const to = inner(url, hit.part, hit.rest, { keepHost: local });
    const res = await svc.fetch(toPart(to, req));
    // En side i delen som ikke finnes, og som delen svarer tom eller som tekst på: vis skallets 404-side
    if (res.status === 404 && req.method === 'GET' && (req.headers.get('Accept') || '').includes('text/html')
      && !(res.headers.get('Content-Type') || '').includes('text/html') && !hit.rest.startsWith('/api/')) {
      return notFound(env, url);
    }
    const loc = res.headers.get('Location');
    if (!loc) return res;
    const out = new Response(res.body, res);
    // «Logg inn» på forsiden går via innloggingen til første del og tilbake hit, ikke til delen
    const home = hit.rest === '/api/login' && url.searchParams.has('forsiden') && res.status >= 300 && res.status < 400 && !loc.includes('/cdn-cgi/');
    out.headers.set('Location', home ? '/' : outerLocation(loc, hit.part, { innerOrigin: to.origin, outerOrigin: url.origin }));
    return out;
  },
};

async function notFound(env, url) {
  const page = await env.ASSETS.fetch(new Request(new URL('/404.html', url)));
  return new Response(page.body, { status: 404, headers: page.headers });
}

// Forespørselen til delen over bindingen. X-HN-App sier at den kommer fra den samlede siden, så delen ikke sender den
// videre hit igjen under overgangen fra de gamle adressene (src/redirect.js i wx og flights). Den gir ingen tilgang.
function toPart(to, req) {
  const r = new Request(to, req);
  r.headers.set('X-HN-App', '1');
  return r;
}

// Fellespakken og Konto-svaret gjennom Været (src/konto.js)
async function konto(req, env, url, k, local) {
  if (k.kind === 'page') return new Response(null, { status: 302, headers: { Location: k.to } });
  if (k.kind === 'blocked' || req.method !== 'GET') return text(404, 'Brukes på delenes egne adresser');
  const via = PARTS.find((p) => p.id === VIA);
  const svc = via && env[via.binding];
  const to = inner(url, via, url.pathname, { keepHost: local });
  if (k.kind === 'shell') {
    if (!svc) return emptyShell(url.pathname);
    try { const r = await svc.fetch(toPart(to, req)); return r.ok ? r : emptyShell(url.pathname); } catch { return emptyShell(url.pathname); }
  }
  if (!svc) return text(503, 'Konto er ikke koblet til');
  return svc.fetch(toPart(to, req));
}
