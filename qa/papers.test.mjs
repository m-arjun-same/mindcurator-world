import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../js/lm/papers.js', import.meta.url), 'utf8');
for (const k of ['portal plaza', 'PAPERS', 'curtain', 'falls.push', 'wet reflective', '0x2a7fff', '0xffb02a', '0xff3a30'])
  assert.ok(src.includes(k), 'papers portal plaza has ' + k);
assert.ok(src.includes('curtain.userData.ghost = true'), 'walk through waterfall curtains');
assert.ok(!src.includes('ПАРК') && !src.includes('СЛАВИ'), 'no foreign text copied');
console.log('papers portal plaza ok');
