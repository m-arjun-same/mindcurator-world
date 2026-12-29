import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { dronePlaces, wholeWorld, createDroneState, droneEnter, droneExit,
  droneFlyTo, droneNext, dronePrev, droneStep, droneCameraPos, DRONE_LIMITS } from '../js/drone-logic.js';

/* v225 drone: Whole World + 13 buildings + Lake/Mountain/Beach/Marina/Bridge/Park/Helipad/Home */
const stops = ['studio','understand','free-sample','quote','papers','build','approval','showroom',
  'packages','go-live','handover','after-care','contact'].map((id, i) => ({ id, name: id, lm: { x: i * 10, z: -50 } }));
const places = dronePlaces(stops, { aspect: 1.6 });
assert.equal(places.length, 1 + 13 + 8, 'whole world + 13 + 8 places');
for (const n of ['Whole World','Lake','Mountain','Beach','Marina','Bridge','Park','Helipad','Home','papers'])
  assert.ok(places.some((p) => p.name === n), 'dropdown has ' + n);
assert.ok(wholeWorld(0.5).dist > wholeWorld(1.6).dist, 'portrait pulls back to frame whole map');
assert.ok(wholeWorld(1.6).dist >= 700, 'whole world overview distance');

/* state transitions: enter -> fly next/prev (wraps) -> exit */
const st = createDroneState(places);
assert.equal(st.active, false);
droneEnter(st, 0);
assert.ok(st.active && st.index === 0 && st.cam.dist === places[0].dist, 'enter at Whole World');
droneNext(st); assert.equal(st.index, 1, 'next');
for (let i = 0; i < 40; i++) droneStep(st, 0.1, {});
assert.ok(!st.fly && Math.abs(st.cam.x - places[1].x) < 0.01, 'fly-to lands on place');
dronePrev(st); assert.equal(st.index, 0, 'prev');
dronePrev(st); assert.equal(st.index, places.length - 1, 'prev wraps');
droneFlyTo(st, 4); assert.equal(st.index, 4, 'dropdown fly-to (Papers)');
droneExit(st); assert.ok(!st.active && !st.fly, 'exit clean');
droneStep(st, 1, { mx: 1 }); assert.ok(!st.active, 'step inert when off');

/* controls: pan/zoom/orbit/height clamp */
droneEnter(st, 0); const x0 = st.cam.x;
droneStep(st, 0.5, { mx: 1 }); assert.ok(st.cam.x !== x0, 'WASD pan moves');
const d0 = st.cam.dist; droneStep(st, 0, { zoom: 0.5 }); assert.ok(st.cam.dist < d0, 'zoom in');
droneStep(st, 0, { zoom: 1e9 }); assert.equal(st.cam.dist, DRONE_LIMITS.distMax, 'zoom clamp');
droneStep(st, 0, { dpitch: 99 }); assert.equal(st.cam.pitch, DRONE_LIMITS.pitchMax, 'pitch clamp');
droneStep(st, 1, { up: 1, fast: true }); assert.ok(st.cam.y > 0, 'E up / Shift fast');
const pos = droneCameraPos(st);
assert.ok(pos.y >= DRONE_LIMITS.yMin && isFinite(pos.x + pos.z), 'camera pos sane');

/* wiring: button+G, dropdown hotkey isolation, player frozen, exit exact */
const root = new URL('../', import.meta.url);
const drone = readFileSync(new URL('js/drone.js', root), 'utf8');
const main = readFileSync(new URL('js/main.js', root), 'utf8');
const shell = readFileSync(new URL('js/shell.js', root), 'utf8');
const index = readFileSync(new URL('index.html', root), 'utf8');
for (const k of ['KeyG', 'Escape', 'stopImmediatePropagation', 'sel.addEventListener', 'pinch', 'djoy', 'Exit drone'])
  assert.ok(drone.includes(k), 'drone.js has ' + k);
assert.ok(shell.includes('Drone view (G)'), 'Drone button in toolbar');
assert.ok(main.includes('drone.active') && main.includes('drone.tick(dt)'), 'main freezes player + drone camera');
assert.ok(index.includes('MC.V = 226') && index.includes("MC.PIN = '226enter1'"), 'v217 pins');
console.log('drone ok: ' + places.length + ' places, whole-world dist ' + places[0].dist);
