// Forsiden: delene laget fra PARTS, så det bare finnes én liste. Ingen innebygd kode eller stil (CSP i public/_headers
// gjelder også her, fordi siden lages fra malen i public/index.html). public/app.js gjør resten i nettleseren.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Midlertidige ikoner til fellespakken (hofstadnet/account) har sine. Bare streker, farge fra CSS.
const ICONS = {
  vaeret: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',
  flylogg: '<path d="M2 9c5-5 15-5 20 0M5 9l7 9 7-9M12 18v3"/>',
  status: '<path d="M2 12h4l3-7 4 14 3-7h6"/>',
  kunnskap: '<path d="M3 6c3-1 6-.8 9 1 3-1.8 6-2 9-1v13c-3-1-6-.8-9 1-3-1.8-6-2-9-1z"/><path d="M12 7v13"/>',
};
const icon = (name) => `<svg class="pi" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || '<circle cx="12" cy="12" r="8"/>'}</svg>`;

export function partsHtml(parts) {
  return parts.map((p) => `<li data-part="${esc(p.id)}" data-store="${esc(p.store || p.id)}" data-name="${esc(p.name)}"><a class="part hn-card" href="${esc(p.id)}/">${icon(p.icon)}<strong>${esc(p.name)}</strong><span>${esc(p.about)}</span></a></li>`).join('\n        ');
}

export async function homePage(env, req, parts) {
  const tpl = await env.ASSETS.fetch(new Request(new URL('/index.html', req.url), { method: 'GET' }));
  if (!tpl.ok) return tpl;
  const html = (await tpl.text()).replace('<!-- delene -->', partsHtml(parts)).replace('{login}', `${esc(parts[0].id)}/api/login?forsiden=1`);
  const headers = new Headers(tpl.headers);
  headers.delete('Content-Length');
  return new Response(req.method === 'HEAD' ? null : html, { status: 200, headers });
}
