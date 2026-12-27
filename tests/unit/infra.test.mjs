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
