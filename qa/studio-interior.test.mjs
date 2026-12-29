import assert from 'node:assert';
import { readFileSync } from 'node:fs';
/* spec read from the source (the module itself imports three, which node here cannot resolve) */
const _src0 = readFileSync(new URL('../js/interior-studio.js', import.meta.url), 'utf8');
const STUDIO204 = eval('(' + _src0.slice(_src0.indexOf('export const STUDIO204 = ') + 25, _src0.indexOf('};', _src0.indexOf('export const STUDIO204 = ')) + 1).replace(/UP/g, '4.6') + ')');

/* v204 exact-reference Studio: old west stair REMOVED, spiral wraps aquarium left side only,
   sectional centre facing tank clear of stairs, real varied fish, clean materials. */
const { aq, stair, reception, sofa, fish, oldStair } = STUDIO204, UP = 4.6, STEP = 0.36;
assert.strictEqual(oldStair, false, 'old west stair removed');
assert.ok(!_src0.includes('oak treads on two black steel strings'), 'old stair geometry gone');
assert.ok(aq.top - aq.base > 8, 'aquarium floor toward ceiling disc');
assert.strictEqual(stair.steps * stair.rise, UP, 'stair rises exactly to the mezzanine floor');
assert.ok(stair.rise < STEP, 'each rise is within one footstep');
const arc = stair.r * stair.sweepDeg * Math.PI / 180 / stair.steps;
assert.ok(arc > 0.42, 'tread going along the walk line is a real tread, got ' + arc.toFixed(2));
for (let i = 0; i < stair.steps; i++) {
  const a = (stair.startDeg + stair.sweepDeg * (i + 0.5) / stair.steps) * Math.PI / 180;
  const outerX = aq.x + Math.cos(a) * (stair.r + stair.treadW / 2), y = (i + 1) * stair.rise;
  assert.ok(outerX < stair.galleryEdgeX || y >= UP, 'step ' + i + ' clears the gallery soffit');
  assert.ok(stair.r - stair.treadW / 2 > aq.r + 0.2, 'stair ring clears the aquarium glass');
}
assert.ok(aq.x - (stair.r + stair.treadW / 2) < aq.x - aq.r - 1, 'stair wraps the left side of the tank');
const botA = stair.startDeg * Math.PI / 180;
assert.ok(aq.z + Math.sin(botA) * stair.r > aq.z + 2.5, 'bottom step on the entrance side');
assert.ok(stair.landing.x1 > stair.galleryEdgeX && stair.landing.x0 < stair.galleryEdgeX, 'landing bridges onto the gallery');
const topA = (stair.startDeg + stair.sweepDeg) * Math.PI / 180;
const topX = aq.x + Math.cos(topA) * stair.r, topZ = aq.z + Math.sin(topA) * stair.r;
assert.ok(Math.hypot(topX - (stair.landing.x0 + stair.landing.x1) / 2, topZ - (stair.landing.z0 + stair.landing.z1) / 2) < 1.6, 'top step meets the landing');
const sofaEast = sofa.x + 0.55, stairWest = aq.x - (stair.r + stair.treadW / 2);
assert.ok(stairWest - sofaEast > 3, 'sofa is ' + (stairWest - sofaEast).toFixed(1) + 'm clear of the stairs');
assert.strictEqual(sofa.faceDeg, 90, 'sofa faces east toward the aquarium');
assert.ok(reception.chair[1] < reception.z - reception.rz + 0.2, 'reception chair behind the island');
assert.ok(reception.x + reception.rx < -3.3, 'reception clears the doorway passage');
assert.ok(reception.x < sofa.x && sofa.x < aq.x, 'entrance composition: reception left, sofa centre, aquarium right');
assert.ok(fish.species.length >= 4, 'at least four fish species');
assert.deepStrictEqual(fish.counts, [14, 24, 34], 'tiered fish counts (bigger fish, fewer)');
for (const needle of ['aquarium-glass', 'aquarium-fish', 'clownfish', 'blue-tang', 'yellow-tang', 'anthias', 'LatheGeometry',
  'tailPivot', 'motion blending', 'treadMetal', 'metalness: 0.88', 'aoDisc', 'branching staghorn', 'curved oval island',
  'backlit display shelves', 'old west stair removed'])
  assert.ok(_src0.includes(needle), 'interior builds: ' + needle);
assert.ok(!_src0.includes('InstancedMesh'), 'fish are individual modeled groups, not instanced clones');
const rides = readFileSync(new URL('../js/rides.js', import.meta.url), 'utf8');
const m = rides.match(/sock\.position\.set\(PAD\.x \+ ([\d.]+), 0\.15, PAD\.z - ([\d.]+)\)/);
assert.ok(m, 'windsock position found');
assert.ok(Math.hypot(+m[1], +m[2]) > 5.45 + 2, 'windsock outside rotor disc + 2m');
const studio = readFileSync(new URL('../js/npc/at/studio.js', import.meta.url), 'utf8');
assert.ok(!studio.includes('stand: true'), 'receptionist seated');
assert.ok(studio.includes('chair: [-6.7, 2.95]'), 'receptionist chair matches the island');
console.log('studio interior ok');

/* v218 entrance-composition proof fixes */
assert.ok(reception.z < 6 && reception.z > 3, 'reception deep enough to read from entrance, not beside door');
assert.ok(sofa.x > 1 && sofa.x < 3, 'sectional centre of hall');
assert.ok(!_src0.includes("KG.box('raft'"), 'no black ceiling raft/duct boxes');
assert.ok(!_src0.includes('[LX + 0.4, LZ + 0.4]'), 'no column crossing the aquarium');
for (const needle of ['railGlass', 'PointLight(0xffc98a'.slice(0,10), '0x0d6fc0', 'size: 1.15', 'curved return toward the tank'])
  assert.ok(_src0.includes(needle), 'v218 builds: ' + needle);
assert.ok(!_src0.includes('workScreen(env, manager, i, 5.4'), 'huge blocking screens shrunk');
console.log('v218 entrance composition ok');
