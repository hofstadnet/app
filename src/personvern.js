// Personvernsiden til appen: /personvern/, åpen uten innlogging (Access står bare foran
// /<del>/api og /api/konto). Teksten står i src/personvern-tekst.js, og siden lages fra malen public/personvern.html med
// samme CSP som resten av skallet: ingen innebygd kode eller stil, all tekst escapes (beslutning 0005).
import { NB } from './personvern-tekst.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const PRIVACY = {
  '/personvern/': { text: NB, blog: 'https://hofstad.net/personvern/' },
};

/**
 * Videresending til /personvern/ fra /personvern, /personvern.html (malen) og /privacy(/). Appen har ikke engelsk ennå,
 * så den engelske adressen fra 1.1.2027 sender til den norske, med samme anker. null ellers.
 */
export function privacyRedirect(pathname) {
  if (pathname === '/personvern' || pathname === '/personvern.html') return '/personvern/';
  if (pathname === '/privacy' || pathname === '/privacy/') return '/personvern/';
  return null;
}

/** Innholdet i <main>: innhold, ett avsnitt per del, og lenken til bloggens egen side. */
export function privacyHtml(page) {
  const t = page.text;
  const toc = t.sites.map((s) => `<li><a href="#${esc(s.id)}">${esc(s.heading)}</a></li>`).join('');
  const sites = t.sites.map((s) => `<section aria-labelledby="${esc(s.id)}"><h2 id="${esc(s.id)}">${esc(s.heading)}</h2>${
    s.sections.map((x) => `<h3>${esc(x.heading)}</h3><p>${esc(x.text)}</p>`).join('')}</section>`).join('\n');
  return `<article class="doc hn-card">
      <h1>${esc(t.title)}</h1>
      <p class="doc-lead">${esc(t.summary)}</p>
      <nav aria-label="${esc(t.contents)}"><ul>${toc}</ul></nav>
      ${sites}
      <p>${esc(t.blog)} <a href="${esc(page.blog)}">${esc(t.blogLink)}</a>.</p>
      <p><small>${esc(t.updated)}</small></p>
    </article>`;
}

export async function privacyPage(env, req, pathname) {
  const page = PRIVACY[pathname];
  const tpl = await env.ASSETS.fetch(new Request(new URL('/personvern.html', req.url), { method: 'GET' }));
  if (!tpl.ok) return tpl;
  const t = page.text;
  const html = (await tpl.text())
    .replace('<html lang="nb"', `<html lang="${t.lang}"`)
    .replace('{title}', esc(t.title)).replace('{description}', esc(t.description))
    .replace('<!-- personvern -->', privacyHtml(page));
  const headers = new Headers(tpl.headers);
  headers.delete('Content-Length');
  headers.set('Cache-Control', 'public, max-age=300');
  return new Response(req.method === 'HEAD' ? null : html, { status: 200, headers });
}
