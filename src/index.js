// Den samlede siden: et tynt skall foran Flylogg, Været og Status (og senere andre deler). Ingen kopi av koden og ingen
// egen database. Forsiden er en liste over delene; alt under /<id>/ går til tjenesten over service binding, og Konto-svaret
// og fellespakken kommer rett fra Konto (src/konto.js).
import { PARTS, ORDERED } from './parts.js';
import { match, inner, outerLocation, blocked, isLocal } from './route.js';
import { homePage } from './home.js';
import { kontoRoute, emptyShell, pagePath, sidePart, LOGIN, ME, SITE } from './konto.js';

const text = (status, body) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const local = isLocal(url.hostname);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      if (req.method !== 'GET' && req.method !== 'HEAD') return text(405, 'Bare GET');
      return homePage(env, req, ORDERED);
    }
    // Søkefeltet i fellespakken sender til /sok?q=. Forsiden gjør søket.
    // «Logg inn» i toppfeltet på forsiden (fellespakken lenker til api/login): samme vei som knappen på forsiden
    if (url.pathname === '/api/login') {
      return new Response(null, { status: 302, headers: { Location: LOGIN, 'Cache-Control': 'no-store' } });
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
    out.headers.set('Location', outerLocation(loc, hit.part, { innerOrigin: to.origin, outerOrigin: url.origin }));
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

// Fellespakken, hvem man er og forsidens innstillinger, rett fra Konto (src/konto.js)
const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const noStore = (to) => new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store' } });

async function konto(req, env, url, k, local) {
  if (k.kind === 'page') return noStore(k.to);
  if (k.kind === 'blocked') return text(404, 'Brukes på delenes egne adresser');
  if (k.kind === 'prefs' ? !['GET', 'PUT', 'DELETE'].includes(req.method) : req.method !== 'GET') return text(405, 'Ikke støttet');
  if (k.kind === 'login') return noStore('/');
  const acc = env.ACCOUNT;
  if (k.kind === 'shell') {
    if (!acc) return emptyShell(url.pathname);
    try { const r = await acc.handle(req, { site: SITE }); return r.ok ? r : emptyShell(url.pathname); } catch { return emptyShell(url.pathname); }
  }
  // Bare lokalt (wrangler dev): testbrukeren, som Konto selv bare godtar på localhost
  const who = { site: SITE, ...(local && env.DEV_USER ? { email: String(env.DEV_USER) } : {}) };
  const sti = pagePath(url.searchParams.get('sti'));
  if (!acc) return k.kind === 'side' ? noStore(`/${sidePart(ORDERED, [])}${sti}`) : json({ ok: false, error: 'Konto er ikke koblet til' }, 503);
  if (k.kind === 'side') {
    let sites = [];
    try {
      const r = await acc.handle(new Request(new URL(ME, url), { headers: req.headers }), who);
      if (r.ok) sites = (await r.json()).sites;
    } catch { /* Konto-siden sier selv hva som mangler */ }
    return noStore(`/${sidePart(ORDERED, sites)}${sti}`);
  }
  try { return await acc.handle(req, who); } catch { return json({ ok: false, error: 'Konto svarer ikke' }, 503); }
}
