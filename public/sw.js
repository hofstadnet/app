// Service worker for forsiden på app.hofstad.net: lar forsiden åpne uten nett og si det, med lenker til delene som
// virker uten nett (Flylogg og Været har egne service workere under /flylogg/ og /vaeret/). Nettet spørres alltid først,
// så en ny versjon brukes straks. Bare forsiden og skallets egne filer lagres: aldri delene, aldri API-et og aldri
// noe om personen (forsiden har ingen personlige data i HTML-en, de kommer fra API-et).
const PREFIX = 'app-skall-';
const CACHE = `${PREFIX}v1`;
const TIMEOUT_MS = 4000;
// Skallets egne filer i public/ og fellespakken fra Konto (src/konto.js SHELL og FONT). Alt annet går rett til nettet.
const OWN = /^\/(?:(?:index\.html|app\.js|today\.js|theme\.js|hint\.js|move\.js|nf\.js|style\.css|icon\.svg)|vendor\/fonts\/[\w.-]+|konto\/shell\/(?:v1\/(?:fonts\/)?)?[a-z0-9-]{1,80}\.(?:js|css|woff2))$/;
// Delene og API-et går utenom denne fila der nettleseren støtter det, så de ikke venter på den (src/parts.js)
const PASS = ['/flylogg/*', '/vaeret/*', '/status/*', '/kunnskap/*', '/api/*', '/cdn-cgi/*'];

const storable = (r) => r && r.ok && r.type === 'basic' && !r.redirected;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  if (e.addRoutes) e.waitUntil(e.addRoutes(PASS.map((p) => ({ condition: { urlPattern: p }, source: 'network' }))).catch(() => {}));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

async function networkFirst(req, key) {
  const c = await caches.open(CACHE);
  try {
    const r = await fetch(req, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (storable(r)) await c.put(key, r.clone());
    return r;
  } catch (err) {
    const hit = await c.match(key);
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.search) return;
  if (url.pathname === '/' && req.mode === 'navigate') { e.respondWith(networkFirst(req, '/')); return; }
  if (OWN.test(url.pathname) && url.pathname !== '/index.html') e.respondWith(networkFirst(req, url.pathname));
});
