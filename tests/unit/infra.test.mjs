// Access må stå foran /<del>/api for hver del i src/parts.js, ellers kommer innloggingen aldri fram til delen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARTS } from '../../src/parts.js';

test('delene i infra/terraform.tfvars er de samme som i src/parts.js', () => {
  const tf = readFileSync(new URL('../../infra/terraform.tfvars', import.meta.url), 'utf8');
  const list = JSON.parse(/^parts\s*=\s*(\[.*\])$/m.exec(tf)[1]);
  assert.deepEqual(list, PARTS.map((p) => p.id));
});

test('kontrollen etter publisering har med hver del, og hver del har åpne og lukkede stier (F22)', async () => {
  const { smokeChecks } = await import('../../src/parts.js');
  const checks = smokeChecks();
  for (const p of PARTS) {
    assert.ok(p.smoke?.open?.length && p.smoke?.closed?.length, `${p.id} mangler smoke`);
    assert.ok(checks.some((c) => c.path.startsWith(`/${p.id}/`) && c.expect === 'ok'), `${p.id} sjekkes åpen`);
    assert.ok(checks.some((c) => c.path.startsWith(`/${p.id}/`) && c.expect === 'closed'), `${p.id} sjekkes lukket`);
  }
  const extra = smokeChecks([...PARTS, { id: 'ny', smoke: { open: [''], closed: ['api/x'] } }]);
  assert.ok(extra.some((c) => c.path === '/ny/') && extra.some((c) => c.path === '/ny/api/x'), 'en ny del kommer med av seg selv');
  assert.ok(checks.some((c) => c.path.startsWith('/konto/shell/') && c.min > 100), 'fellespakken fra Konto, ikke den tomme reserven');
});
