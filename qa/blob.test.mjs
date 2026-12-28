import assert from 'node:assert'; import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const car = read('js/car.js'), chr = read('js/character.js'), foot = read('js/foot.js'),
  street = read('js/street.js'), city = read('js/city.js'), rides = read('js/rides.js'), npc = read('js/npc/people.js'),
  shell = read('js/shell.js'), ceo = read('js/ceo2.js'), quality = read('js/quality.js');
// v285 tuned alphas: avatar/npc .55 to 45%, car .68, trees/lamps/props .5, heli softer kept
for (const [n, s] of [['avatar', chr], ['npc', npc]])
  assert(s.includes("addColorStop(0.45, 'rgba(0,0,0,0.55)')"), n + ' blob alpha .55 core to 45%');
assert(car.includes("addColorStop(0.5, 'rgba(0,0,0,0.68)')"), 'car blob alpha .68');
for (const [n, s] of [['trees/props', street], ['lamps', city]])
  assert(s.includes("addColorStop(0.45,'rgba(0,0,0,0.5)')"), n + ' blob moderate .5');
assert(!chr.includes('rgba(0,0,0,0.92)') && !car.includes('rgba(0,0,0,0.92)'), 'v284 near-black core gone');
assert(car.includes('PlaneGeometry(2.7, 5.6)'), 'car blob 2.7x5.6, wheels visible');
assert(car.includes('* 0.15, oz'), 'car blob offset 0.15 only');
assert(foot.includes('b.scale.set(0.85,'), 'avatar blob 0.85m');
assert(npc.includes('blob.scale.set(0.85, 1, 0.85)'), 'npc blob 0.85m');
assert(street.includes('d.scale.set(5,1,5)'), 'tree blob canopy-size 5m');
assert(city.includes('PlaneGeometry(2.2,2.2)'), 'lamp blob 2.2m');
assert(street.includes("'blob-props'") && street.includes('propSpots.push'), 'bench/bollard blobs collected');
assert(rides.includes('PlaneGeometry(4.6,7.2)'), 'heli blob body ellipse kept');
// occupant + bring-to-car clearance
assert(foot.includes('back: 0.0') && foot.includes('- SEAT.h + 0.08'), 'occupant forward + lower under roof');
assert(shell.includes('Math.cos(th) * 1.95'), 'brought car: avatar 1.95m lateral, outside door');
assert(foot.includes('Math.max(SEAT.side + who.side - 0.07, 1.55)'), 'atDoor outside swing');
// rear / pool / CEO
assert(car.includes('RB(0.92, 0.14') && car.includes('0xc9ced4'), 'rear panel smaller/lighter');
assert(!car.includes('i === 3 ? chrome'), 'taillight segments equal red');
assert(quality.includes('vec3(0.015,0.16,0.34)'), 'pool deeper blue');
assert(ceo.includes('envMapIntensity: 2.6') && ceo.includes('solid stringer'), 'CEO glass reflection + solid steps');
// instanced matrices actually set + uploaded, counts recorded
for (const [n, s] of [['trees', street], ['lamps', city]]) {
  assert(s.includes('setMatrixAt(i,d.matrix)'), n + ' instance matrices set');
  assert(s.includes('instanceMatrix.needsUpdate=true'), n + ' instanceMatrix uploaded');
  assert(s.includes('userData.count='), n + ' blob count recorded');
}
assert(street.includes('blobs.count=treeSpots.length'), 'tree blob count from spots');
assert(city.includes('blobs.userData.count=spots.length'), 'lamp blob count from spots');
console.log('blob ok');
