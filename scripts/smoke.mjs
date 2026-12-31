#!/usr/bin/env node
// Kontrollen etter publisering av den samlede siden (deploy.yml): node scripts/smoke.mjs <vert>
// Lista lages fra delene i src/parts.js (smokeChecks), så en ny del alltid er med. Skriver bare stier og statuser.
// Første publisering lager domenet: forsiden får prøve i inntil fem minutter før resten sjekkes.
import { smokeChecks } from '../src/parts.js';

const host = process.argv[2];
if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host || '')) { console.error('Bruk: node scripts/smoke.mjs <vert>'); process.exit(1); }

async function hit(path) {
  try {
    const res = await fetch(`https://${host}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    const body = await res.arrayBuffer();
    return { status: res.status, bytes: body.byteLength };
  } catch { return { status: 0, bytes: 0 }; }
}

export function verdict(check, r) {
  if (check.expect === 'closed') return [302, 401, 403].includes(r.status) ? null : `forventet at Access stoppet ${check.path}, fikk ${r.status}`;
  if (r.status !== 200) return `forventet 200 fra ${check.path}, fikk ${r.status}`;
  if (check.min && r.bytes < check.min) return `${check.path} er for kort (${r.bytes} byte): svarer delen bak?`;
  return null;
}

const checks = smokeChecks();
let first = await hit('/');
for (let i = 0; i < 20 && [0, 404, 520, 521, 522, 523, 524, 525, 526].includes(first.status); i++) {
  await new Promise((r) => setTimeout(r, 15000));
  first = await hit('/');
}
let bad = 0;
for (const c of checks) {
  const r = c.path === '/' ? first : await hit(c.path);
  const why = verdict(c, r);
  console.log(`${c.path}: ${r.status}${why ? '' : ' ok'}`);
  if (why) { console.log(`::error::${why}`); bad++; }
}
process.exit(bad ? 1 : 0);
