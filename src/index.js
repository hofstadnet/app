// Den samlede siden: et tynt skall foran Flylogg, Været og Status (og senere andre deler). Ingen kopi av koden og ingen
// egen database. Forsiden er en liste over delene; alt under /<id>/ går til tjenesten over service binding.
import { PARTS, ORDERED } from './parts.js';
import { match, inner, outerLocation, blocked } from './route.js';
import { homePage } from './home.js';
import { kontoRoute, emptyShell, viaOrder, meStatus, pagePath, VIA } from './konto.js';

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
    // «Logg inn» i toppfeltet på forsiden (fellespakken lenker til api/login): samme vei som knappen på forsiden
    if (url.pathname === '/api/login') {
      return new Response(null, { status: 302, headers: { Location: `/${ORDERED[0].id}/api/login?forsiden=1`, 'Cache-Control': 'no-store' } });
    }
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

// Fellespakken og Konto-svaret gjennom delene (src/konto.js): første del som svarer ja
async function konto(req, env, url, k, local) {
  if (k.kind === 'page') return new Response(null, { status: 302, headers: { Location: k.to, 'Cache-Control': 'no-store' } });
  if (k.kind === 'blocked' || req.method !== 'GET') return text(404, 'Brukes på delenes egne adresser');
  const sti = pagePath(url.searchParams.get('sti'));
  const statuses = [];
  for (const part of viaOrder(PARTS)) {
    const svc = env[part.binding];
    if (!svc) continue;
    const path = k.kind === 'side' ? '/api/konto/me' : url.pathname;
    let r;
    try { r = await svc.fetch(toPart(inner(url, part, path, { keepHost: local }), req)); } catch { statuses.push(0); continue; }
    if (r.ok) {
      if (k.kind === 'side') return new Response(null, { status: 302, headers: { Location: `/${part.id}${sti}`, 'Cache-Control': 'no-store' } });
      return r;
    }
    statuses.push(r.status);
  }
  if (k.kind === 'shell') return emptyShell(url.pathname);
  // Konto-siden kan alltid vises: den sier selv om man må logge inn eller mangler tilgang
  if (k.kind === 'side') return new Response(null, { status: 302, headers: { Location: `/${VIA}${sti}`, 'Cache-Control': 'no-store' } });
  const status = meStatus(statuses);
  const error = status === 403 ? 'Ingen tilgang' : status === 401 ? 'Ikke innlogget' : 'Konto svarer ikke';
  return new Response(JSON.stringify({ ok: false, error }), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
