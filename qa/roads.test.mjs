import assert from 'node:assert';
import { readFileSync } from 'node:fs';
/* v206 roads/footpaths: light grey stone slab footpaths (no brown photo pavers), zebra + stop lines
   at arm middles and landmark crossings, kerb ramps, speed breakers, drains, white cycle lane,
   roadside parking bays, bus stops, deeper lawn. Specs are read from the source (the modules
   themselves import three, which node here cannot resolve). */
const root = new URL('../', import.meta.url);
const city = readFileSync(new URL('js/city.js', root), 'utf8');
const kit = readFileSync(new URL('js/kit.js', root), 'utf8');
const street = readFileSync(new URL('js/street.js', root), 'utf8');
const index = readFileSync(new URL('index.html', root), 'utf8');
const lit = (src, name) => {
  const i = src.indexOf('export const ' + name + ' = ');
  assert.ok(i >= 0, name + ' exported');
  return eval('(' + src.slice(i + name.length + 16, src.indexOf('};', i) + 1) + ')');
};
const F = lit(city, 'ROAD_FEATURES');
const SLAB = lit(kit, 'FOOTPATH_SLAB');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/* footpath slabs: light, neutral grey (no brown cast), large slabs, subtle joints, no speckle */
for (const key of ['base', 'plazaBase']) {
  const [r, g, b] = rgb(SLAB[key]);
  assert.ok(r > 175 && r < 205 && g > 175 && b > 175, key + ' is light grey, got ' + SLAB[key]);
  assert.ok(Math.max(r, g, b) - Math.min(r, g, b) <= 4, key + ' has no brown/colour cast, got ' + SLAB[key]);
}
assert.ok(SLAB.slabM[0] >= 1.6 && SLAB.slabM[1] >= 0.8, 'large slabs, got ' + SLAB.slabM);
assert.ok(SLAB.tileM >= 3.6, 'tile covers metres, not a small grid');
assert.ok(SLAB.jointPx <= 4, 'subtle joints');
assert.ok(SLAB.speckle > 0 && SLAB.speckle <= 1200, 'v210 subtle granite speckle only, no noise grid');
assert.ok(!kit.includes('concrete_pavers_02'), 'brown photo pavers no longer used for footpaths');
assert.ok(!kit.includes('rectangular_paving'), 'brown rectangular paving no longer used for plazas');
assert.ok(kit.includes("pavers: slabMat(env, FOOTPATH_SLAB.base"), 'pavers material is the code-drawn slab');
assert.ok(kit.includes("paving: slabMat(env, FOOTPATH_SLAB.plazaBase"), 'plaza paving is the lighter slab');
assert.ok(!kit.includes('userData.bays'), 'old darker bay grid removed');

/* crossings: arm middle (170) on every arm + one past each landmark bay (stop along + 14) */
const stops = city.split('\n').filter((l) => /^\s+stop\(/.test(l)).map((l) => {
  const m = /stop\('[\w-]+', '[^']+', (?:\d+|'[\w-]+'), '([WES])', (\d+)/.exec(l);
  return { arm: m[1], along: +m[2] };
});
assert.equal(stops.length, 12, '12 landmark stops');
for (const arm of ['W', 'E', 'S']) {
  assert.ok(F.crossings[arm].includes(170), arm + ' has a mid-arm zebra');
  for (const s of stops.filter((t) => t.arm === arm))
    assert.ok(F.crossings[arm].includes(s.along + 14), arm + ' zebra past landmark at ' + s.along);
}
const zebraNew = ['W', 'E', 'S'].reduce((n, a) => n + F.crossings[a].length, 0);
assert.equal(zebraNew, F.counts.zebraNew, 'zebra count matches the table');
assert.equal(zebraNew + F.existingCrossings, F.counts.zebraTotal, 'total zebra incl. roundabout entries');
assert.equal(F.counts.stopLinesNew, zebraNew * 2, 'a stop line per direction at every new zebra');
assert.equal(F.counts.kerbRamps, zebraNew * 2, 'a kerb ramp at both ends of every new zebra');

/* speed breakers, drains, parking, bus stops, extra manholes */
assert.equal(F.breakers.length * 3, F.counts.speedBreakers, 'breakers on all three arms');
assert.equal(F.drains.length * 3 * 2, F.counts.drains, 'drains both kerbs, all arms');
for (const arm of ['W', 'E', 'S']) for (const d of F.drains)
  assert.ok(F.crossings[arm].every((c) => Math.abs(d - c) > 2), arm + ' drain at ' + d + ' clear of crossings');
let bays = 0;
for (const arm of ['W', 'E', 'S']) for (const [p0, p1] of F.parking[arm]) {
  assert.ok(Math.abs((p1 - p0) / F.parkingBayM - Math.round((p1 - p0) / F.parkingBayM)) < 1e-9, arm + ' parking stretch is whole bays');
  bays += Math.round((p1 - p0) / F.parkingBayM);
  assert.ok(F.crossings[arm].every((c) => c < p0 - 2 || c > p1 + 2), arm + ' parking clear of crossings');
}
assert.equal(bays, F.counts.parkingBays, 'parking bay count matches the table');
assert.equal(Object.keys(F.busStops).length, F.counts.busStops, 'one bus stop per arm');
assert.equal(F.manholesExtra.length, F.counts.manholesExtra, 'extra manholes in the table');
assert.ok(F.counts.manholesExtra >= 3, 'a few more manholes than before');

/* bike symbols: recount with the same pause rules the builder uses */
let bikes = 0;
for (const arm of ['W', 'E', 'S']) for (const sd of [-1, 1]) for (const a of F.cycle.symbolAlong) {
  if (F.crossings[arm].some((c) => Math.abs(a - c) < 4) || F.breakers.some((b) => Math.abs(a - b) < 4)) continue;
  if (sd > 0 && F.parking[arm].some(([p0, p1]) => a >= p0 - 2 && a <= p1 + 2)) continue;
  if (sd < 0 && a >= F.busStops[arm][0] - 2 && a <= F.busStops[arm][1] + 2) continue;
  bikes++;
}
assert.equal(bikes, F.counts.bikeSymbols, 'bike symbol count matches the builder rules');
assert.ok(F.cycle.lineAcross > 4 && F.cycle.lineAcross < 6.05, 'cycle lane inside the edge line');

/* the builder actually lays everything from the table, white markings only */
for (const use of ['F.crossings[key]', 'F.breakers', 'F.drains', 'F.parking[key]', 'F.busStops[key]',
  'F.cycle.symbolAlong', 'ROAD_FEATURES.manholesExtra', 'roadFeatures(env, g, LIB)'])
  assert.ok(city.includes(use), 'city.js builds from ' + use);
assert.ok(city.includes("'BUS STOP'"), 'bus stop words painted');
assert.ok(city.includes('#e0a81c') && city.includes('#e8e4da'), 'speed breakers yellow/white chevrons');
assert.ok(!/cycle[^]*?0x[0-9a-f]*00[0-9a-f]{2}\b/i.test(city.slice(city.indexOf('cycle lane boundary'), city.indexOf('cycle lane boundary') + 400)),
  'no green cycle lane paint (white only)');

/* lawn: deeper and less mint than the old 0xb2cb94, soil edges kept */
const lawnHex = /leafy_grass_diff\.jpg'[^}]*?color: 0x([0-9a-f]{6})/.exec(street)[1];
const [lr, lg, lb] = [0, 2, 4].map((i) => parseInt(lawnHex.slice(i, i + 2), 16));
assert.ok(lg > lr && lr > lb, 'lawn is a real green, not mint: 0x' + lawnHex);
assert.ok(lr + lg + lb < 0xb2 + 0xcb + 0x94, 'lawn deepened from 0xb2cb94');
assert.ok(street.includes("edging: new THREE.MeshStandardMaterial({ color: 0x3b3229"), 'soil edges kept');

/* version pins */
assert.ok(index.includes('MC.V = 213'), 'MC.V bumped to 208 (v208 city/park)');
assert.ok(index.includes("MC.PIN = '213fix1'"), 'pin bumped');
console.log('roads ok: zebra ' + F.counts.zebraTotal + ', ramps ' + F.counts.kerbRamps + ', breakers ' +
  F.counts.speedBreakers + ', drains ' + F.counts.drains + ', parking ' + F.counts.parkingBays +
  ', bus ' + F.counts.busStops + ', bikes ' + F.counts.bikeSymbols);
