import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { PAD, PAD_CLEAR, nearPad } from '../js/shell-logic.js';

/* v202: nothing tall within 18 m of the helipad centre (30, -40.5) — rotor/takeoff/landing clear */
assert.strictEqual(PAD_CLEAR, 18);
assert.ok(nearPad(PAD.x, PAD.z), 'pad centre is inside its own clear zone');
assert.ok(nearPad(PAD.x + 17.9, PAD.z), '17.9 m out is still clear zone');
assert.ok(!nearPad(PAD.x + 18, PAD.z), '18 m out may stand');
assert.ok(!nearPad(-29, -38.05), 'park bench (moved to the west lawn) is clear of the pad');

/* the Studio approach lawns (js/street.js, seed 8181) are the trees that stood round the helicopter:
   replay their placement for both tiers and assert the exclusion leaves none inside 18 m */
const rnd = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
for (const lowTier of [false, true]) {
  const Q = rnd(8181), spots = [];
  for (const sx of [-1, 1]) {
    const x0 = 12, x1 = 46, z0 = -50, z1 = -31, cz = (z0 + z1) / 2;
    for (let i = 0; i < (lowTier ? 3 : 6); i++) {
      const tx = sx * (x0 + 3 + Q() * (x1 - x0 - 6)); let tz = z0 + 3 + Q() * (z1 - z0 - 6);
      if (Math.abs(tz - cz - 4) < 2.6) tz -= 5;
      Q(); Q();   /* height and seed draws, as in street.js */
      spots.push([tx, tz]);
    }
  }
  const kept = spots.filter(([x, z]) => !nearPad(x, z));
  assert.ok(kept.every(([x, z]) => Math.hypot(x - PAD.x, z - PAD.z) >= PAD_CLEAR), 'no kept tree spot within 18 m of PAD');
  assert.strictEqual(spots.length - kept.length, lowTier ? 3 : 6, 'all east-lawn trees were inside the clear zone');
  assert.strictEqual(kept.length, lowTier ? 3 : 6, 'west-lawn trees stay');
}

/* every tree source in street.js goes through the plant() exclusion, and the bench stays moved */
const street = readFileSync(new URL('../js/street.js', import.meta.url), 'utf8');
assert.strictEqual((street.match(/\btree\(/g) || []).length, 1, 'only plant() itself calls tree() in street.js');
assert.ok((street.match(/\bplant\(/g) || []).length >= 7, 'all street tree sources plant through the exclusion');
const out = readFileSync(new URL('../js/npc/out.js', import.meta.url), 'utf8');
assert.ok(out.includes("id: 'park', x: -29, z: -38.05"), 'park bench on the west lawn, off the helipad');
console.log('helipad clear ok');
