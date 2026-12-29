import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { PAD, PAD_CLEAR, nearPad } from '../js/shell-logic.js';
import { PLAN, planRoadSD } from '../js/plan-a-logic.js';
import { CITYLIFE_POINTS } from '../js/citylife-logic.js';
/* Plan A helipad SE by beach (145,165): nothing tall within 18 m */
assert.strictEqual(PAD_CLEAR, 18);
assert.deepEqual([PAD.x, PAD.z], [PLAN.pad.x, PLAN.pad.z]);
assert.ok(nearPad(PAD.x, PAD.z) && nearPad(PAD.x + 17.9, PAD.z) && !nearPad(PAD.x + 18, PAD.z));
for (const p of CITYLIFE_POINTS) assert.ok(!nearPad(p.x, p.z), 'citylife in clear zone ' + JSON.stringify(p));
const street = readFileSync(new URL('../js/street.js', import.meta.url), 'utf8');
assert.strictEqual((street.match(/\btree\(/g) || []).length, 1, 'only plant() calls tree()');
assert.ok((street.match(/\bplant\(/g) || []).length >= 3, 'tree sources plant through exclusion');
const out = readFileSync(new URL('../js/npc/out.js', import.meta.url), 'utf8');
assert.ok(out.includes("id: 'park', x: -140, z: 14"), 'park bench centre-west, off helipad');
console.log('helipad clear ok');
