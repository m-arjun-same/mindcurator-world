import assert from 'node:assert'; import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const car = read('js/car.js'), chr = read('js/character.js'), foot = read('js/foot.js'),
  street = read('js/street.js'), city = read('js/city.js'), rides = read('js/rides.js'), npc = read('js/npc/people.js');
// v284 solid core: alpha .92 held to 70% radius (centre pixel dark), not faint radial
for (const [n, s] of [['car', car], ['avatar', chr], ['npc', npc], ['trees/props', street], ['lamps', city]])
  assert(s.includes("addColorStop(0.7") && s.includes('0.92'), n + ' blob solid core alpha .92 to 70%');
assert(car.includes('PlaneGeometry(3.2, 6.4)'), 'car blob 3.2x6.4 ellipse');
assert(foot.includes('b.scale.set(1.4,'), 'avatar blob 1.4m');
assert(npc.includes('blob.scale.set(1.4, 1, 1.4)'), 'npc blob 1.4m');
assert(street.includes('d.scale.set(5,1,5)'), 'tree blob canopy-size 5m');
assert(city.includes('PlaneGeometry(2.2,2.2)'), 'lamp blob 2.2m');
assert(street.includes("'blob-props'") && street.includes('propSpots.push'), 'bench/bollard blobs collected');
assert(rides.includes('PlaneGeometry(4.6,7.2)'), 'heli blob body ellipse, not huge circle');
// instanced matrices actually set + uploaded, counts recorded
for (const [n, s] of [['trees', street], ['lamps', city]]) {
  assert(s.includes('setMatrixAt(i,d.matrix)'), n + ' instance matrices set');
  assert(s.includes('instanceMatrix.needsUpdate=true'), n + ' instanceMatrix uploaded');
  assert(s.includes('userData.count='), n + ' blob count recorded');
}
assert(street.includes('blobs.count=treeSpots.length'), 'tree blob count from spots');
assert(city.includes('blobs.userData.count=spots.length'), 'lamp blob count from spots');
console.log('blob ok');
