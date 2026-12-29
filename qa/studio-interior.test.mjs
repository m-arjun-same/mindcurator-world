import assert from 'node:assert';
import { readFileSync } from 'node:fs';
/* spec read from the source (the module itself imports three, which node here cannot resolve) */
const _src0 = readFileSync(new URL('../js/interior-studio.js', import.meta.url), 'utf8');
const STUDIO203 = eval('(' + _src0.slice(_src0.indexOf('export const STUDIO203 = ') + 25, _src0.indexOf('};', _src0.indexOf('export const STUDIO203 = ')) + 1).replace(/UP/g, '4.6') + ')');

/* v203 Studio luxury lounge: aquarium + spiral stair to mezzanine + curved sectional + oval reception.
   Geometry is voxelised from the meshes (js/vox.js), so the climb assert is on the tread spec the meshes are built from. */
const { aq, stair, reception, sofaArc } = STUDIO203, UP = 4.6, STEP = 0.36;   /* places.js STEP */
assert.ok(aq.top - aq.base > 6.5, 'aquarium is tall, floor toward ceiling');
assert.strictEqual(stair.steps * stair.rise, UP, 'stair rises exactly to the mezzanine floor');
assert.ok(stair.rise < STEP, 'each rise is within one footstep');
const arc = stair.r * stair.sweepDeg * Math.PI / 180 / stair.steps;
assert.ok(arc > 0.42, 'tread going along the walk line is a real tread, got ' + arc.toFixed(2));
/* head clearance: no tread passes under the gallery slab (x > galleryEdgeX) below mezzanine height */
for (let i = 0; i < stair.steps; i++) {
  const a = (stair.startDeg + stair.sweepDeg * (i + 0.5) / stair.steps) * Math.PI / 180;
  const outerX = aq.x + Math.cos(a) * (stair.r + stair.treadW / 2), y = (i + 1) * stair.rise;
  assert.ok(outerX < stair.galleryEdgeX || y >= UP, 'step ' + i + ' clears the gallery soffit');
  /* tread ring stays clear of the tank glass */
  assert.ok(stair.r - stair.treadW / 2 > aq.r + 0.2, 'stair ring clears the aquarium glass');
}
/* landing connects the top step to the gallery floor through the rail gap */
assert.ok(stair.landing.x1 > stair.galleryEdgeX && stair.landing.x0 < stair.galleryEdgeX, 'landing bridges onto the gallery');
assert.strictEqual(stair.landing.y, UP, 'landing is at mezzanine height');
const topA = (stair.startDeg + stair.sweepDeg) * Math.PI / 180;
const topX = aq.x + Math.cos(topA) * stair.r, topZ = aq.z + Math.sin(topA) * stair.r;
assert.ok(Math.hypot(topX - (stair.landing.x0 + stair.landing.x1) / 2, topZ - (stair.landing.z0 + stair.landing.z1) / 2) < 1.6, 'top step meets the landing');
/* sectional wraps the tank without entering the stair ring; reception chair behind the island, door path clear */
assert.ok(sofaArc.r - 0.6 > stair.r + stair.treadW / 2, 'sofa arc clears the stair ring');
assert.ok(reception.chair[1] < reception.z - reception.rz + 0.2, 'reception chair is behind the island');
assert.ok(reception.x + reception.rx < -3.3, 'reception island clears the doorway passage (x -3.3..9.3)');
/* presence in the built code: aquarium glass/fish, stair, sectional, reception, shelves, marble */
const src = readFileSync(new URL('../js/interior-studio.js', import.meta.url), 'utf8');
for (const needle of ['aquarium-glass', 'aquarium-fish', 'InstancedMesh', 'curved cream sectional', 'curved oval island', 'backlit display shelves', 'polished grey-white marble', 'spiral stair'])
  assert.ok(src.includes(needle), 'interior builds: ' + needle);
assert.ok(!src.includes('meeting table in the hall'), 'old meeting table replaced by the lounge');
/* windsock clear of the rotor disc (blade tip r 5.45) + 2 m, from PAD (30,-40.5) */
const rides = readFileSync(new URL('../js/rides.js', import.meta.url), 'utf8');
const m = rides.match(/sock\.position\.set\(PAD\.x \+ ([\d.]+), 0\.15, PAD\.z - ([\d.]+)\)/);
assert.ok(m, 'windsock position found');
const sockD = Math.hypot(+m[1], +m[2]);
assert.ok(sockD > 5.45 + 2, 'windsock ' + sockD.toFixed(1) + 'm from pad centre, outside rotor disc + 2m');
/* Kiran seated at reception */
const studio = readFileSync(new URL('../js/npc/at/studio.js', import.meta.url), 'utf8');
assert.ok(!studio.includes('stand: true'), 'receptionist no longer stands');
assert.ok(studio.includes('chair: [-6.3, 6.95]'), 'receptionist chair matches the island');
console.log('studio interior ok');
