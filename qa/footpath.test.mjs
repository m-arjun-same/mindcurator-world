import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { FOOTPATH as F, FOOTPATH_BAND, FOOTPATH_DESIGNS, FOOTPATH_ZONES, footpathGaps, footpathSegments, hexLum, inGap, walkWidth } from '../js/footpath-logic.js';
/* v210 footpath to Jai's reference: granite slabs, tactile strip, hedges both sides,
   tree pits + tripod stakes, blue signs; walk clear, doors/crossings unblocked. */
const root = new URL('../', import.meta.url);
const builder = readFileSync(new URL('js/footpath.js', root), 'utf8');
const main = readFileSync(new URL('js/main.js', root), 'utf8');
const kit = readFileSync(new URL('js/kit.js', root), 'utf8');

assert.ok(walkWidth() >= 2.2, 'clear walk width >= 2.2m, got ' + walkWidth());
assert.ok(F.kerbHedge.across + F.kerbHedge.w / 2 <= F.walk[0], 'kerb hedge clear of walk');
assert.ok(F.tallHedge.across - F.tallHedge.w / 2 >= F.walk[1], 'tall hedge clear of walk');
assert.ok(F.tallHedge.h > F.kerbHedge.h, 'building-side hedge taller than kerb hedge');
assert.ok(F.tactile.across > F.walk[0] && F.tactile.across < F.walk[1], 'tactile strip inside walk, offset from centre');
assert.ok(Math.abs(F.tactile.across - (F.walk[0] + F.walk[1]) / 2) > 0.4, 'tactile offset centre, not middle');
assert.equal(F.stakesPerTree, 3, 'tripod stakes');

for (const arm of ['W', 'E', 'S']) for (const sd of [-1, 1]) {
  const segs = footpathSegments(arm, sd), gaps = footpathGaps(arm, sd);
  assert.ok(segs.length > 40, arm + sd + ' continuous footpath segments: ' + segs.length);
  for (const [a0, a1] of segs) assert.ok(!inGap(gaps, a0, a1), arm + sd + ' segment ' + a0 + ' clear of gaps');
  for (const c of F.crossings[arm]) assert.ok(inGap(gaps, c - 0.5, c + 0.5), arm + ' tactile/hedge break at crossing ' + c);
  if (sd < 0) for (const d of F.doors[arm]) assert.ok(inGap(gaps, d - 1, d + 1), arm + ' hedge clear of door ' + d);
  const low = footpathSegments(arm, sd, true);
  assert.ok(low.length < segs.length, arm + sd + ' low tier fewer, longer segments');
}
assert.ok(builder.includes('InstancedMesh'), 'hedges/pits/stakes instanced');
assert.ok(builder.includes('alphaTest'), 'alpha-cut hedge foliage');
assert.ok(builder.includes('tactileTex'), 'ribbed tactile texture');
for (const k of ['studioAvenue','buildCafePark','junctions','lake','beach','residential'])
  assert.ok(FOOTPATH_DESIGNS[k], 'design assigned: ' + k);
assert.ok(builder.includes('Ref1: Studio Avenue') && builder.includes('Ref2: Build/cafe/park') && builder.includes('Ref3: junction corner'),
  'per-location designs, not combined everywhere');
assert.ok(builder.includes('brickMat') && builder.includes('bench(') && builder.includes('places.extra'),
  'brick band + sit-able benches');
assert.ok(F.benchAcross < F.walk[0], 'benches clear of walk line/tactile');
assert.equal(F.corners.length, 4, 'four corner plazas');
assert.ok(builder.includes('blueSignTex') && builder.includes('#1450a0'), 'blue direction signs');
assert.ok(builder.includes('nearPad') && builder.includes('inNatureZone'), 'helipad/nature clear');
assert.ok(main.includes('buildFootpath(env, street, city.mats)'), 'main builds footpath from street tree spots');
assert.ok(kit.includes('granite: fine subtle speckle'), 'granite slab speckle in kit');
console.log('footpath ok: walk', walkWidth().toFixed(1), 'm, segments/side', footpathSegments('S', -1).length);
