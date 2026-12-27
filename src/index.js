// Den samlede siden: et tynt skall foran Flylogg, Været og Status (og senere andre deler). Ingen kopi av koden og ingen
// egen database. Forsiden er en liste over delene; alt under /<id>/ går til tjenesten over service binding.
import { PARTS, ORDERED } from './parts.js';
import { match, inner, outerLocation, blocked } from './route.js';
import { homePage } from './home.js';

const text = (status, body) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const local = url.hostname === 'localhost';
    if (url.pathname === '/' || url.pathname === '/index.html') {
      if (req.method !== 'GET' && req.method !== 'HEAD') return text(405, 'Bare GET');
      return homePage(env, req, ORDERED);
    }
    const hit = match(url.pathname, PARTS);
    if (!hit) return env.ASSETS.fetch(req);
    // /flylogg gir /flylogg/, så relative adresser i delen peker riktig
    if (hit.rest === null) return new Response(null, { status: 301, headers: { Location: `/${hit.part.id}/${url.search}` } });
    if (blocked(hit.part, hit.rest)) return text(404, `Brukes på ${hit.part.host}`);
    const svc = env[hit.part.binding];
    if (!svc) return text(503, 'Delen er ikke koblet til');
    const to = inner(url, hit.part, hit.rest, { keepHost: local });
    const res = await svc.fetch(new Request(to, req));
    const loc = res.headers.get('Location');
    if (!loc) return res;
    const out = new Response(res.body, res);
    // «Logg inn» på forsiden går via innloggingen til første del og tilbake hit, ikke til delen
    const home = hit.rest === '/api/login' && url.searchParams.has('forsiden') && res.status >= 300 && res.status < 400 && !loc.includes('/cdn-cgi/');
    out.headers.set('Location', home ? '/' : outerLocation(loc, hit.part, { innerOrigin: to.origin, outerOrigin: url.origin }));
    return out;
  },
};
