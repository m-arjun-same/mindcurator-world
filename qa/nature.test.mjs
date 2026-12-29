/* v225 Plan A nature: mountain/lake west, river north, bridge NW, park pond,
   beach/sea east, marina SE. Old loop/connector/spur gone. Pure logic + source. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { LAKE, POND, RIVER, BEACH, SEA, MARINA, BRIDGE, bridgeDeckY, bridgeLamps,
  lakeSD, riverSD, marinaSD, shoreX, terrainHeight, MOUNTAINS, natureRoadSD,
  natureGroundAt, inNatureZone, waterAt, NATURE_FEATURES, NATURE_DESTS, NATURE_POINTS,
  DUCK, BOARDWALK } from '../js/nature-logic.js';
import { destinations, PAD, PAD_CLEAR, nearPad } from '../js/shell-logic.js';
import { planRoadSD } from '../js/plan-a-logic.js';
const root = new URL('../', import.meta.url);
const src = (p) => readFileSync(new URL(p, root), 'utf8');
const nature = src('js/nature.js'), animals = src('js/animals.js'), index = src('index.html');
const F = NATURE_FEATURES;

/* composition exactly as sample */
assert.equal(LAKE.x, -205); assert.equal(LAKE.z, -135);
assert.ok(MOUNTAINS.every((m) => m.x < -180 && m.z < -90), 'mountain peaks NW/west');
assert.ok(terrainHeight(-300, -190) > 18, 'real mountain height, displaced terrain');
assert.equal(terrainHeight(-80, -125), 0, 'no mountain on Studio');
assert.equal(terrainHeight(LAKE.x, LAKE.z), 0, 'lake basin not mountain');
assert.ok(RIVER.z === -205 && riverSD(0, -205) < -8 && riverSD(150, -203) < 0, 'river north to sea');
assert.ok(BEACH.x0 === 150 && BEACH.promenadeX === 138, 'beach east, promenade x138');
assert.ok(shoreX(-80) > 170 && waterAt(230, -40).kind === 'sea', 'sea east');
assert.ok(MARINA.x > 150 && MARINA.z > 50 && marinaSD(MARINA.x, MARINA.z) < -30, 'marina SE');
assert.ok(POND.x > -175 && POND.x < -105 && POND.z > -42 && POND.z < 38, 'pond in park');
assert.ok(F.lake.ducks >= 6 && F.lake.ducklings >= 5 && F.lake.koi >= 12 && F.lake.reeds >= 500, 'ducks/ducklings/koi/reeds');
assert.ok(F.beach.palms >= 18 && F.marina.boats >= 16 && F.marina.docks >= 4 && F.marina.breakwater, 'palms/marina');
assert.ok(F.bridge.lamps >= 4 && F.bridge.railings === 2 && F.treelineCards >= 300, 'bridge/tree line');
assert.deepEqual(F.roads, ['bridge', 'beach-access', 'marina-access'], 'only Plan A nature roads');
/* old nature layout/roads removed */
assert.ok(natureRoadSD(-150, -238) > 20, 'old loop north gone');
assert.ok(natureRoadSD(-76, -100) > 20, 'old connector gone');
assert.ok(natureRoadSD(-205, -260) > 20, 'old beach spur gone');
assert.ok(!/LOOP|CONNECTOR|SPUR|WATERFALL|FOUNTAIN/.test(src('js/nature-logic.js')), 'old constants removed');
assert.ok(!nature.includes('fountain') && !nature.includes('waterfall'), 'old fountain/waterfall removed');

/* bridge: arch over river at x=-110, ends flush, lamps outside deck */
assert.equal(BRIDGE.x, -110);
assert.ok(Math.abs(bridgeDeckY(BRIDGE.z) - (BRIDGE.deckY + BRIDGE.rise)) < 1e-9, 'deck peak');
assert.ok(Math.abs(bridgeDeckY(BRIDGE.z + BRIDGE.halfSpan) - BRIDGE.deckY) < 1e-9, 'deck end flush');
assert.ok(bridgeDeckY(BRIDGE.z) > RIVER.waterY + 1.4, 'clearance over river');
for (const lamp of bridgeLamps())
  assert.ok(Math.abs(lamp.x - BRIDGE.x) > BRIDGE.width / 2 && Math.abs(lamp.headX - BRIDGE.x) > BRIDGE.width / 2,
    'pole AND head outside deck');
let prev = null;
for (let z = -232; z <= -186; z += 0.5) { /* walker/car ground over bridge arch */
  const x = -110;
  const y = natureGroundAt(x, z);
  assert.ok(y != null && isFinite(y), 'ground bridge line z=' + z);
  if (prev != null) assert.ok(Math.abs(y - prev) < 0.16, 'deck smooth z=' + z + ' ' + prev + '->' + y);
  prev = y;
}

/* ground ownership: city/home/helipad/buildings untouched */
assert.equal(natureGroundAt(-80, -125), null, 'Studio untouched');
assert.equal(natureGroundAt(-205, 35), null, 'Home untouched');
assert.equal(natureGroundAt(PAD.x, PAD.z), null, 'helipad untouched');
assert.equal(natureGroundAt(86, -168), null, 'Contact untouched');
assert.equal(natureGroundAt(92, 146), null, 'Approval untouched');
assert.ok(!inNatureZone(PAD.x, PAD.z, 2), 'helipad not in nature zone');
for (const p of NATURE_POINTS) if (p.name !== 'Marina' && p.name !== 'Sea')
  assert.ok(!nearPad(p.x, p.z), 'nature point clear of helipad ' + p.name);
assert.equal(natureGroundAt(LAKE.x, LAKE.z), 0.1, 'lake bed');
assert.equal(natureGroundAt(160, -80), 0.2, 'beach sand');
assert.equal(natureGroundAt(POND.x, POND.z), 0.14, 'pond bed');

/* water */
assert.equal(waterAt(LAKE.x, LAKE.z).kind, 'lake');
assert.equal(waterAt(0, -205).kind, 'river');
assert.equal(waterAt(230, 0).kind, 'sea');
assert.equal(waterAt(MARINA.x, MARINA.z).kind, 'marina');
assert.equal(waterAt(POND.x, POND.z).kind, 'pond');
assert.equal(waterAt(BRIDGE.x, BRIDGE.z), null, 'bridge deck not water');
assert.equal(waterAt(0, 60), null, 'city dry');

/* destinations on nature roads / ground, road-clear of Plan A carriageway props */
const dests = destinations([]);
assert.deepEqual(dests.map((d) => d.id), ['home', 'helipad', 'park', 'lake', 'beach', 'bridge', 'marina']);
for (const id of ['lake', 'beach', 'bridge', 'marina']) {
  const d = dests.find((q) => q.id === id);
  assert.ok(natureRoadSD(d.car.x, d.car.z) < -2, id + ' car on nature road');
  assert.ok(natureGroundAt(d.foot.x, d.foot.z) != null, id + ' foot ground');
  assert.ok(!nearPad(d.car.x, d.car.z) && !nearPad(d.foot.x, d.foot.z), id + ' clear of helipad');
}
assert.ok(Math.abs(natureGroundAt(-113.4, -205) - bridgeDeckY(-205)) < 0.01, 'bridge foot on deck');
/* nature roads never cross buildings: sample centrelines clear of plots (x bands) */
for (const [x, z] of [[-110, -205], [100, -188], [168, 150]])
  assert.ok(planRoadSD(x, z) > -7, 'nature road sample sane ' + x + ',' + z);

/* animals + GLSL source wiring */
for (const k of ['ducklings', 'speculum patch', 'curled drake tail', 'yellow flat bill',
  'koi', 'school', 'alpha-cut', 'drooping fronds', 'breakwater', 'promenade',
  'smooth sand, no checker, no dune wedge', 'pole AND head outside deck',
  '05_basalt_headland', '12_deep_water_swell', '08_shoreline_swash', '15_river_riffle',
  '02_breaking_sea_foam', '01_feather', '15_feather_barbule', '12_dry_stone_wall',
  '14_cobblestones', '07_tactile_paving', '08_cast_iron_manhole', 'onBeforeCompile',
  'watermat'.toLowerCase(), 'envMapIntensity'])
  assert.ok(nature.toLowerCase().includes(k.toLowerCase()), 'nature.js has ' + k);
for (const k of ['fox', 'red_fox_brush', 'squirrel', 'rabbit', 'furify', 'tail.rotation.z'])
  assert.ok(animals.includes(k), 'animals.js has ' + k);
assert.ok(DUCK.scale >= 1.5 && DUCK.parts.includes('speculum') && !DUCK.legsInWater, 'mallard spec');
assert.ok(BOARDWALK.handrail && BOARDWALK.planks >= 100, 'boardwalk continuous + handrail');
assert.ok(src('js/shell.js').includes('NATURE_POINTS'), 'minimap points');
assert.ok(src('js/ui.js').includes('MARINA') && src('js/ui.js').includes('MOUNTAIN'), 'radar labels Plan A');
assert.ok(index.includes('MC.V = 226') && index.includes("MC.PIN = '226enter1'"), 'v225 pins');
console.log('nature v225 ok: mountain/lake west, river/bridge north, beach/marina east');
