// Forsiden: lista over delene, laget fra PARTS, så det bare finnes én liste. Ingen innebygd kode eller stil (CSP i
// public/_headers gjelder også her, fordi siden lages fra malen i public/index.html).
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function partsHtml(parts) {
  return parts.map((p) => `<li><a class="part" href="${esc(p.id)}/"><strong>${esc(p.name)}</strong><span>${esc(p.about)}</span></a></li>`).join('\n      ');
}

export async function homePage(env, req, parts) {
  const tpl = await env.ASSETS.fetch(new Request(new URL('/index.html', req.url), { method: 'GET' }));
  if (!tpl.ok) return tpl;
  const html = (await tpl.text()).replace('<!-- delene -->', partsHtml(parts));
  const headers = new Headers(tpl.headers);
  headers.delete('Content-Length');
  return new Response(req.method === 'HEAD' ? null : html, { status: 200, headers });
}
