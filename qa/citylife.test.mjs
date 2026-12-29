/* v208 city/park: bus shelters at the painted boxes, park play area +
   jogging ring on the west Studio lawn, cafe seating, signs, bins, ATM,
   vending, post box, petrol pump, ped signals synced to the signal cycle,
   lamp glow, helipad + carriageway clearance, destinations unchanged.
   Pure logic imported directly; visual modules read as source (three/DOM). */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { BUS_BOXES, BUS_SHELTERS, PARK, CAFE, DIRECTION_SIGNS, STREET_PLATES,
  DUSTBINS, PED_SIGNALS, ATM, VENDING, POST_BOX, PETROL, LAMP_HEADS,
  CITYLIFE_FEATURES, CITYLIFE_POINTS } from '../js/citylife-logic.js';
import { ARMS, signalState, signalPhase, pedWalk } from '../js/traffic-logic.js';
import { destinations, PAD, PAD_CLEAR, nearPad } from '../js/shell-logic.js';

const root = new URL('../', import.meta.url);
const src = (p) => readFileSync(new URL(p, root), 'utf8');
const citylife = src('js/citylife.js'), main = src('js/main.js'),
  city = src('js/city.js'), index = src('index.html'), street = src('js/street.js');

/* feature table: everything the batch asked for, counted */
const F = CITYLIFE_FEATURES;
assert.equal(F.busShelters, 2, 'two bus shelters');
assert.equal(F.park.playAreas, 1); assert.equal(F.park.slides, 1);
assert.equal(F.park.swings, 2); assert.equal(F.park.seesaws, 1);
assert.equal(F.park.climbingFrames, 1); assert.equal(F.park.joggingTracks, 1);
assert.equal(F.park.trackLanes, 2); assert.ok(F.park.benches >= 2, 'park benches');
assert.ok(F.cafe.tables >= 4 && F.cafe.chairs >= 12 && F.cafe.umbrellas === 0 && F.cafe.planters >= 4,
  'cafe tables/chairs/planters, no umbrella cones');
assert.equal(F.directionSigns, 3, 'direction signs at boulevard junctions');
assert.ok(F.streetPlates >= 5, 'street name plates');
assert.ok(F.dustbins >= 12, 'dustbins along footpaths');
assert.equal(F.atm, 1); assert.equal(F.vendingMachines, 2); assert.equal(F.postBoxes, 1);
assert.equal(F.petrol, null, 'petrol removed in Plan A');
assert.equal(F.pedSignals, 8, 'ped heads at boulevard zebras');
assert.ok(F.lampGlows >= 50, 'glow on lamp heads');
assert.ok(F.seatsRegistered >= 20, 'bench/cafe seats registered');
for (const word of ['bus stop', 'swings', 'slide', 'seesaw', 'climbing', 'jogging',
  'planter', 'dustbin', 'atm', 'vending', 'post',
  'pedwalk', 'lamp_heads', 'places.extra', 'solids.'])
  assert.ok(citylife.toLowerCase().includes(word), 'citylife.js builds ' + word);
assert.ok(main.includes('buildCityLife(env, city.mats)') && main.includes('citylife.tick(dt, day.night'),
  'built and ticked from main.js with day.night');
assert.ok(main.includes('traffic.clock'), 'ped signals tick on the traffic clock');
assert.ok(street.includes('park centre-west'), 'street.js lays park centre-west');

/* bus shelters sit centred on the painted BUS STOP boxes from city.js,
   behind the landmark-side kerb, open front to the carriageway */
assert.deepEqual(BUS_BOXES, { west: [-96, -84], east: [64, 76] }, 'bus boxes on boulevards');
for (const s of BUS_SHELTERS) {
  const [b0, b1] = BUS_BOXES[s.arm];
  assert.ok(s.along > b0 && s.along < b1, s.arm + ' shelter centred inside its painted box');
  assert.ok(Math.abs(s.across) > 6.5 + s.depth / 2, s.arm + ' shelter clear of the carriageway');
}

/* park: inside the west lawn, play kit inside the jogging ring, clear of
   the stone path and the existing park bench at (-29,-38.05) */
assert.ok(PARK.x1 < -100 && PARK.x0 > -180, 'park centre-west');
const inRing = (p, k = 1) => ((p.x - PARK.track.x) / (PARK.track.rx * k)) ** 2 +
  ((p.z - PARK.track.z) / (PARK.track.rz * k)) ** 2 < 1;
for (const p of [PARK.swings, PARK.slide, PARK.seesaw, PARK.climbing])
  assert.ok(inRing(p, 0.92), 'play kit inside the jogging ring: ' + JSON.stringify(p));
assert.ok(PARK.track.x - PARK.track.rx - PARK.track.width / 2 > PARK.x0 &&
  PARK.track.x + PARK.track.rx + PARK.track.width / 2 < PARK.x1 &&
  PARK.track.z - PARK.track.rz - PARK.track.width / 2 > PARK.z0 &&
  PARK.track.z + PARK.track.rz + PARK.track.width / 2 < PARK.z1, 'track inside the lawn');
for (const p of [PARK.swings, PARK.slide, PARK.seesaw, PARK.climbing, ...PARK.benches])
  assert.ok(Math.abs(p.z - PARK.pathZ) > 1.6, 'play/benches clear of the stone path');
assert.ok(Math.hypot(PARK.climbing.x + 140, PARK.climbing.z - 14) > PARK.climbing.r + 1, 'climbing clear of park bench');

/* cafe on the Build forecourt, door path at x 80 kept clear */
for (const t of CAFE.tables) {
  assert.ok(Math.abs(t.x + 128) > 4, 'cafe table clear of the Build door path');
  assert.ok(t.z > 164 && t.z < 172, 'cafe table on Build forecourt, off the road');
}

/* signs name the places; plates name the streets */
const dirText = DIRECTION_SIGNS.flatMap((s) => s.lines).join(' ');
for (const name of ['Studio', 'Build', 'Beach']) assert.ok(dirText.includes(name), 'direction signs name ' + name);
const plateText = STREET_PLATES.map((s) => s.name).join(' ');
for (const name of ['West Boulevard', 'East Boulevard', 'Build Street', 'Understand Street', 'Sample Street'])
  assert.ok(plateText.includes(name), 'street plate ' + name);

/* bins on footpaths (across 6.5..9), never in a bus box or on a zebra */
for (const b of DUSTBINS) {
  assert.ok(Math.abs(b.across) > 6.5 && Math.abs(b.across) < 9, 'bin on the footpath');
  assert.ok(![-165, -40, 70, 180].some((c) => Math.abs(b.along - c) < 9), 'bin clear of junctions');
}

assert.equal(PETROL, null, 'no petrol pump in Plan A');

/* signal cycle: signalPhase agrees with signalState, one green at a time,
   amber follows green, all-red gap exists, ped walks only on red */
for (let t = 0; t < 120; t += 0.31) {
  const phases = ARMS.map((a) => signalPhase(t, a));
  assert.ok(phases.filter((p) => p === 'green').length <= 1, 'two greens at ' + t);
  assert.ok(phases.filter((p) => p === 'amber').length <= 1, 'two ambers at ' + t);
  for (const a of ARMS) {
    assert.equal(signalPhase(t, a), signalState(t, a).phase, 'signalPhase = signalState');
    assert.equal(pedWalk(t, a), signalPhase(t, a) === 'red', 'ped walks only while traffic is red');
  }
}
assert.equal(signalPhase(1, 'W'), 'green'); assert.equal(signalPhase(10, 'W'), 'amber');
assert.equal(signalPhase(12.5, 'W'), 'red'); assert.equal(signalPhase(14, 'E'), 'green');
assert.ok(pedWalk(1, 'E') && !pedWalk(1, 'W'), 'ped phase per approach');
for (const p of PED_SIGNALS) assert.ok(Math.abs(p.across) > 6.5, 'ped head on pavement');

/* lamp glow heads sit over the carriageway edge at head height */
assert.ok(LAMP_HEADS.length >= 50, 'one glow per lamp column: ' + LAMP_HEADS.length);
for (const h of LAMP_HEADS) assert.ok(h.y > 8.5 && h.y < 9.5, 'lamp head height');

/* helipad: nothing citylife within 18 m of the pad centre */
for (const p of CITYLIFE_POINTS)
  assert.ok(!nearPad(p.x, p.z), 'nothing within ' + PAD_CLEAR + 'm of helipad: ' + JSON.stringify(p));
assert.ok(Math.hypot(PARK.x1 - PAD.x, PARK.z - PAD.z) > PAD_CLEAR, 'park clear of the pad');

import { planRoadSD } from '../js/plan-a-logic.js';
for (const p of CITYLIFE_POINTS) assert.ok(planRoadSD(p.x, p.z) > 0.3, 'nothing on carriageway: ' + JSON.stringify(p));

/* destinations unchanged: same extras, in the same order */
assert.deepEqual(destinations([]).map((d) => d.id),
  ['home', 'helipad', 'park', 'lake', 'beach', 'bridge', 'marina'], 'teleport destinations Plan A');

/* version pins */
assert.ok(index.includes('MC.V = 226'), 'MC.V=225');
assert.ok(index.includes("MC.PIN = '226enter1'"), 'pin 226enter1 in index');
for (const p of ['js/main.js', 'js/citylife.js', 'js/city.js', 'index.html'])
  assert.ok(!src(p).includes('207' + 'nature1'), 'no old pin in ' + p);

console.log('citylife.test.mjs: all checks passed');
