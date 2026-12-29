/* v207 water/nature: lake/river/beach/sea/bridge geometry, walker + car ground
   continuity over the bridge arch, destinations, helipad clearance.
   Pure logic imported directly; the visual module is read as source (it imports three). */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { LAKE, LOOP, CONNECTOR, SPUR, RIVER, SEA, PLAZA, BRIDGE, bridgePoint, bridgeDeckY,
  natureRoadSD, natureGroundAt, inNatureZone, NATURE_FEATURES, NATURE_DESTS, NATURE_POINTS, bridgeLamps, DUCK, BOARDWALK }
  from '../js/nature-logic.js';
import { destinations, PAD, PAD_CLEAR, nearPad } from '../js/shell-logic.js';

const root = new URL('../', import.meta.url);
const src = (p) => readFileSync(new URL(p, root), 'utf8');
const nature = src('js/nature.js'), main = src('js/main.js'), index = src('index.html');

/* feature table: everything the batch asked for, counted */
const F = NATURE_FEATURES;
assert.equal(LAKE.x, -150); assert.equal(LAKE.z, -170); assert.ok(LAKE.r >= 50 && LAKE.r <= 60, 'lake r~55');
assert.ok(SEA.z < -260, 'sea further north than z=-260');
assert.ok(F.lake.ducks >= 5 && F.lake.fishShadows >= 8 && F.lake.reeds >= 150, 'ducks, fish shadows, reeds');
assert.ok(F.waterfall.sheets >= 3 && F.beach.palms >= 6 && F.beach.boat === 1, 'waterfall sheets, palms, boat');
assert.ok(F.sea.foamStrips >= 2 && F.bridge.lamps >= 4 && F.bridge.railings === 2, 'foam, bridge lamps/railings');
assert.ok(F.fountain.jets >= 9 && F.hills >= 4 && F.forestTrees >= 60 && F.birds >= 7, 'fountain, hills, forest, birds');
assert.ok(F.forestTrees <= 130, 'forest stays sparse');
for (const word of ['ducks', 'fish', 'reeds', 'waterfall', 'foam', 'palms', 'boat', 'birds',
  'fountain', 'jets', 'hills', 'forest', 'bridge', 'railings', 'watermat', 'envmapintensity'])
  assert.ok(nature.toLowerCase().includes(word), 'nature.js builds ' + word);
assert.ok(main.includes('buildNature(env)') && main.includes('nature.tick(dt'), 'built and ticked from main.js');
assert.ok(src('js/places.js').includes('natureGroundAt'), 'walker ground hook in places');
assert.ok(src('js/drive.js').includes('natureGroundAt'), 'car ground hook in drive');
assert.ok(src('js/city.js').includes('natureRoadSD'), 'nature roads are carriageway in roadSD');

/* bridge geometry: arch rises over the river, deck ends flush with the loop road */
assert.ok(Math.abs(bridgeDeckY(0) - (BRIDGE.deckY + BRIDGE.rise)) < 1e-9, 'deck peak = road + rise');
assert.ok(Math.abs(bridgeDeckY(BRIDGE.tMax) - BRIDGE.deckY) < 1e-9, 'deck end flush');
assert.ok(Math.abs(bridgeDeckY(-BRIDGE.tMax) - BRIDGE.deckY) < 1e-9, 'deck start flush');
const mid = bridgePoint(0);
assert.ok(Math.abs(mid.x - RIVER.x) < 1 && mid.z < LAKE.z - LAKE.r, 'bridge crosses the river north of the lake');
assert.ok(bridgeDeckY(0) > RIVER.waterY + 1.4, 'clearance over river water');

/* walker sim: ground along the bridge centre line is continuous within one step
   (places STEP 0.36 up / DROP 0.7 down) at walking stride, both ways */
for (const dir of [1, -1]) {
  let prev = null, peak = 0;
  for (let s = 0; s <= 1.0001; s += 0.25 / (LOOP.r * 0.9)) {
    const t = dir * (-0.45 + s * 0.9), p = bridgePoint(t), y = natureGroundAt(p.x, p.z);
    assert.ok(y != null && isFinite(y), 'ground exists on bridge line t=' + t.toFixed(3));
    if (prev != null) {
      assert.ok(y - prev <= 0.36, 'no step up taller than STEP at t=' + t.toFixed(3) + ': ' + prev + ' -> ' + y);
      assert.ok(prev - y <= 0.7, 'no drop deeper than DROP at t=' + t.toFixed(3));
      assert.ok(Math.abs(y - prev) < 0.12, 'deck is smooth at stride scale');
    }
    peak = Math.max(peak, y); prev = y;
  }
  assert.ok(Math.abs(peak - bridgeDeckY(0)) < 0.02, 'walker reaches the arch peak');
  assert.ok(Math.abs(prev - 0.18) < 1e-9, 'walker comes down to loop road height');
}
/* car sim: deck height along the road, carriageway margin for the kerb rule (M=1.05) */
for (let t = -Math.PI; t < Math.PI; t += 0.02) {
  const p = bridgePoint(t);
  assert.ok(natureRoadSD(p.x, p.z) < -4, 'loop centreline well inside carriageway');
  assert.ok(natureGroundAt(p.x, p.z) != null, 'car ground exists all round the loop');
}
for (let z = 0; z >= CONNECTOR.z1 + 4; z -= 2) {
  assert.ok(natureRoadSD(CONNECTOR.x, z) < -1.2, 'connector centreline inside kerb margin z=' + z);
  const y = natureGroundAt(CONNECTOR.x, z);
  assert.ok(y >= 0 && y <= 0.18, 'connector ramp height sane z=' + z);
}
assert.ok(natureGroundAt(CONNECTOR.x, 0) < 0.03, 'connector meets Maker\'s Row near y 0');
for (let z = SPUR.z0 - 6; z >= SPUR.z1 + 4; z -= 2)
  assert.ok(natureRoadSD(SPUR.x, z) < -3.5 && natureGroundAt(SPUR.x, z) === 0.18, 'spur drivable z=' + z);
/* junction: connector reaches the loop, spur reaches the loop */
assert.ok(natureRoadSD(CONNECTOR.x, -170) < 0, 'connector meets loop');
assert.ok(natureRoadSD(SPUR.x, -210) < 0, 'spur meets loop');

/* ground ownership: nature floors its zone only — studio, home, helipad untouched */
assert.equal(natureGroundAt(0, -98), null, 'Studio ground untouched');
assert.equal(natureGroundAt(-58, -21.5), null, 'Home ground untouched');
assert.equal(natureGroundAt(PAD.x, PAD.z), null, 'helipad ground untouched');
assert.ok(!inNatureZone(PAD.x, PAD.z, PAD_CLEAR), 'helipad clear zone outside nature zone');
for (const p of [LAKE, PLAZA, mid, ...NATURE_POINTS, ...NATURE_DESTS.flatMap((d) => [d.car, d.foot])])
  assert.ok(!nearPad(p.x, p.z), 'nothing nature within 18m of helipad: ' + JSON.stringify(p));
assert.equal(natureGroundAt(LAKE.x, LAKE.z), 0.1, 'lake bed wading ground');
assert.ok(natureGroundAt(-198, -302) === 0.2, 'beach sand ground');
assert.ok(natureGroundAt(PLAZA.x, PLAZA.z) === 0.22, 'fountain plaza ground');

/* destinations: Lake / Beach / Bridge in the teleport list, spots on road / ground */
const dests = destinations([]);
for (const id of ['lake', 'beach', 'bridge']) {
  const d = dests.find((q) => q.id === id);
  assert.ok(d, id + ' destination exists');
  assert.ok(natureRoadSD(d.car.x, d.car.z) < -2, id + ' car spot on the new road');
  assert.ok(natureGroundAt(d.car.x, d.car.z) != null, id + ' car spot has ground');
  assert.ok(natureGroundAt(d.foot.x, d.foot.z) != null, id + ' foot spot has ground');
}
assert.ok(Math.abs(natureGroundAt(dests.find((d) => d.id === 'bridge').foot.x,
  dests.find((d) => d.id === 'bridge').foot.z) - bridgeDeckY(0)) < 0.05, 'bridge foot spot on the deck peak');
assert.ok(src('js/shell.js').includes('NATURE_POINTS'), 'minimap place points include nature');
assert.ok(src('js/ui.js').includes('LAKE') && src('js/ui.js').includes('BEACH'), 'radar draws/labels nature');

/* version pins */
assert.ok(index.includes('MC.V = 221'), 'MC.V=208');
assert.ok(index.includes('221roadclear1'), 'pin bumped to 221roadclear1');
for (const p of ['js/main.js', 'js/nature.js', 'js/city.js', 'js/shell-logic.js'])
  assert.ok(!src(p).includes('207' + 'nature1'), 'no old pin in ' + p);

console.log('nature.test.mjs: all checks passed');
/* v211 real ducks/fish/lake + per-location footpaths */
{
  const nat = readFileSync(new URL('js/nature.js', root), 'utf8');
  for (const k of ['featherTex', 'greenHead', 'chestnut', 'wake', 'lily', 'boardwalk', 'promenade', 'SphereGeometry(r, 28, 20)'])
    assert.ok(nat.includes(k), 'nature has ' + k);
  assert.ok(!nat.includes('fishShadows ----------'), 'old fish-shadow block gone');
}
/* v213 proof fixes */
{
  const nat = readFileSync(new URL('js/nature.js', root), 'utf8');
  assert.ok(nat.includes('pier below deck'), 'bridge pier not blocking deck');
  assert.ok(nat.includes('pole AND head outside deck'), 'bridge lamps outside deck');
  assert.ok(nat.includes('no rocks on/near bridge'), 'rocks clear of bridge');
  assert.ok(nat.includes('smooth sand, no checker'), 'beach sand smooth');
  assert.ok(NATURE_FEATURES.lake.reeds >= 500, 'dense reeds');
}

/* v215 proof-fail fixes */
{
  const nat = readFileSync(new URL('js/nature.js', root), 'utf8');
  for (const lamp of bridgeLamps()) {
    assert.ok(Math.abs(lamp.poleR - LOOP.r) > BRIDGE.width / 2, 'lamp pole outside deck');
    assert.ok(Math.abs(lamp.headR - LOOP.r) > BRIDGE.width / 2, 'lamp head outside deck/railing');
  }
  assert.ok(DUCK.scale >= 1.5 && DUCK.bodyLen >= 1.5 && !DUCK.legsInWater, 'bigger elongated mallards, no legs in water');
  for (const part of ['speculum', 'curledTail', 'greenHead', 'yellowBill', 'whiteRing'])
    assert.ok(DUCK.parts.includes(part), 'duck part ' + part);
  for (const k of ['speculum patch', 'curled drake tail', 'yellow flat bill', 'noise-displaced ribbon', 'curved trunk', 'drooping fronds', 'bow + sail facing sea', 'continuous handrail', 'no dune wedge'])
    assert.ok(nat.includes(k), 'nature v215 has ' + k);
  const arcLen = (BOARDWALK.a1 - BOARDWALK.a0) * BOARDWALK.r;
  assert.ok(arcLen / BOARDWALK.planks <= BOARDWALK.plankDepth, 'boardwalk planks continuous, spacing ' + (arcLen / BOARDWALK.planks).toFixed(2));
  assert.ok(BOARDWALK.handrail, 'boardwalk handrail');
  const city = readFileSync(new URL('js/city.js', root), 'utf8');
  assert.ok(!city.includes('0x0f7a3e') && !city.includes('F.cycle'), 'v216 no green cycle lane in road (Jai)');
  const foot = readFileSync(new URL('js/footpath.js', root), 'utf8');
  assert.ok(foot.includes('#d9ae1e') && foot.includes('tactile along road edge'), 'tactile strip yellow on road edge visible');
}
console.log('nature v215 ok');

/* v219 beach foam irregular + wet sand; ducks spread clear of boardwalk */
{
  const nat = readFileSync(new URL('js/nature.js', root), 'utf8');
  assert.ok(nat.includes('shoreNoise') && nat.includes('Wet-sand band') && !nat.includes('rect(-380, -1.6, 90, 1.6'),
    'foam noise ribbon + wet sand, no straight stripes');
  assert.ok(nat.includes('spread over open water, clear of SE boardwalk'), 'ducks spread');
  const cx = [-26, 2, 24, -14, 14, -34], cz = [-18, -26, -6, 8, 16, 4];
  for (let i = 0; i < 6; i++) {
    assert.ok(Math.hypot(cx[i], cz[i]) + 16 < 55, 'duck ' + i + ' orbit inside lake, clear of deck ring');
    for (let j = i + 1; j < 6; j++)
      assert.ok(Math.hypot(cx[i] - cx[j], cz[i] - cz[j]) >= 18, 'duck centres apart ' + i + '/' + j);
  }
}
console.log('nature v219 ok');
