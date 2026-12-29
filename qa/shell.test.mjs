/* Pure tests for the shell logic (mode bar, toolbar, minimap): node qa/shell.test.mjs */
import assert from 'node:assert';
import { MODES, modeFor, keyMode, canSwitch, TIMES, nearestTime, roadAt, nearestPlace,
  zoomSpan, labelVisible, destinations, safeRoadPoint, readMuted, writeMuted, toggleClean, MUTE_KEY }
  from '../js/shell-logic.js';

/* mode state follows the real vehicle; the client's board is Walk (foot active, no ride) */
assert.equal(modeFor(null, true), 'walk');
assert.equal(modeFor(null, false), 'drive');
assert.equal(modeFor('bike', true), 'cycle');
assert.equal(modeFor('moto', true), 'cycle');
assert.equal(modeFor('heli', true), 'fly');
assert.deepEqual(MODES.map((m) => m.id), ['walk', 'drive', 'cycle', 'fly']);

/* keys 1-4 */
assert.equal(keyMode('Digit1'), 'walk'); assert.equal(keyMode('Digit2'), 'drive');
assert.equal(keyMode('Digit3'), 'cycle'); assert.equal(keyMode('Digit4'), 'fly');
assert.equal(keyMode('Numpad3'), 'cycle'); assert.equal(keyMode('KeyW'), null); assert.equal(keyMode('Digit5'), null);

/* indoors / lift / air gating */
assert.equal(canSwitch('drive', { inside: true }).ok, false);
assert.equal(canSwitch('cycle', { inside: true }).reason, 'Go outside first');
assert.equal(canSwitch('fly', { lift: true }).ok, false);
assert.equal(canSwitch('walk', { inside: true, lift: true }).ok, true);
assert.equal(canSwitch('walk', { air: true }).reason, 'Land first');
assert.equal(canSwitch('fly', { air: true }).ok, true);
assert.equal(canSwitch('drive', {}).ok, true);

/* time presets */
assert.deepEqual(TIMES.map((t) => t.label), ['Golden Hour', 'Midday', 'Blue Hour', 'Night']);
assert.equal(nearestTime(13).id, 'midday');
assert.equal(nearestTime(17.9).id, 'golden');
assert.equal(nearestTime(19.2).id, 'blue');
assert.equal(nearestTime(23).id, 'night');
assert.equal(nearestTime(3).id, 'night');        /* wraps past midnight */
assert.equal(nearestTime(10).id, 'midday');

/* road names from the layout */
assert.equal(roadAt(0, 17.5).current.name, 'Ring Road');
assert.equal(roadAt(80, 0).current.name, 'Showroom Street');
assert.equal(roadAt(-80, 0).current.name, "Maker's Row");
assert.equal(roadAt(0, 110).current.name, 'Launch Road');
assert.equal(roadAt(0, -45).current.name, 'Studio Avenue');
assert.equal(roadAt(80, 0).cross.name, 'Ring Road');
assert.ok(roadAt(0, 17.5).cross, 'a cross street at the ring');
assert.equal(roadAt(0, 310).cross, null);        /* far down Launch Road: no cross street to sign */
const east = roadAt(80, 0).current.road.heading(80, 0, Math.PI / 2);
assert.ok(Math.abs(Math.cos(east - Math.PI / 2)) > 0.99, 'heading along the arm, facing way');

/* nearest place */
const places = [{ name: 'Build', x: 80, z: 16 }, { name: 'Studio', x: 0, z: -98 }];
assert.equal(nearestPlace(places, 84, 10, 60).place.name, 'Build');
assert.equal(nearestPlace(places, 0, 300, 60), null);

/* minimap zoom by mode and speed, label declutter */
assert.equal(zoomSpan('walk', 0), 150);
assert.ok(zoomSpan('cycle', 20) > zoomSpan('walk', 0));
assert.ok(zoomSpan('drive', 60) > zoomSpan('cycle', 20));
assert.ok(zoomSpan('fly', 80) > zoomSpan('drive', 60));
assert.ok(zoomSpan('drive', 200) <= 520 && zoomSpan('fly', 300) <= 900);
assert.equal(labelVisible(150, 'place'), true);
assert.equal(labelVisible(600, 'place'), false);
assert.equal(labelVisible(600, 'road'), false);
assert.equal(labelVisible(200, 'road'), true);

/* teleport destinations: 13 stops + Home + Helipad + Roundabout + v207 Lake/Beach/Bridge */
const stops = [
  { id: 'studio', name: 'Studio', x: 0, z: -52, th: Math.PI },
  { id: 'build', name: 'Build', x: 80, z: 4.9, th: Math.PI / 2, lm: { x: 80, z: 24.5 } }
];
const dests = destinations(stops);
assert.equal(dests.length, 8);
assert.deepEqual(dests.map((d) => d.name), ['Studio', 'Build', 'Home', 'Helipad', 'Roundabout', 'Lake', 'Beach', 'Bridge']);
assert.equal(dests[1].car.x, 80);
assert.ok(dests[1].foot.z > dests[1].car.z && dests[1].foot.z < 24.5, 'on foot: pavement before the landmark');
assert.ok(Math.abs(Math.cos(dests[1].foot.th)) > 0.99, 'facing the landmark');

/* safe road point: already on the road stays; off-road snaps onto it */
const roadSD = (x, z) => Math.abs(z) - 6.5;      /* a straight east-west road for the test */
assert.deepEqual(safeRoadPoint(10, 0, roadSD), { x: 10, z: 0 });
const snapped = safeRoadPoint(10, 30, roadSD);
assert.ok(roadSD(snapped.x, snapped.z) < -2.2, 'snapped onto the carriageway');

/* mute persists; clean view toggles */
const store = { v: {}, getItem(k) { return this.v[k] ?? null; }, setItem(k, val) { this.v[k] = val; } };
assert.equal(readMuted(store), false);
writeMuted(store, true);
assert.equal(store.v[MUTE_KEY], '1');
assert.equal(readMuted(store), true);
writeMuted(store, false);
assert.equal(readMuted(store), false);
assert.equal(readMuted(null), false);
assert.deepEqual(toggleClean({ clean: false }), { clean: true });
assert.deepEqual(toggleClean({ clean: true }), { clean: false });

console.log('shell.test.mjs: all checks passed');

/* quality tier follows the GPU (v193 laptop lag): integrated/unknown desktop = mid, discrete = high */
import { gpuTier } from '../js/shell-logic.js';
assert.equal(gpuTier('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11)', { cores: 12 }), 1);
assert.equal(gpuTier('ANGLE (Intel, Intel(R) UHD Graphics 620)', { cores: 8 }), 1);
assert.equal(gpuTier('AMD Radeon(TM) Graphics', { cores: 16 }), 1);
assert.equal(gpuTier('', { cores: 16 }), 1);
assert.equal(gpuTier('ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU)', { cores: 8 }), 2);
assert.equal(gpuTier('AMD Radeon RX 7800 XT', {}), 2);
assert.equal(gpuTier('Apple M2', {}), 2);
assert.equal(gpuTier('Google SwiftShader', { cores: 16 }), 0);
assert.equal(gpuTier('Adreno (TM) 740', { mobile: true, mem: 8, cores: 8 }), 1);
assert.equal(gpuTier('Mali-G57', { mobile: true, mem: 4, cores: 8 }), 0);
