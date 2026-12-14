import assert from 'node:assert';
import { rideInput, stepSpeed } from '../js/rides-logic.js';

/* walk controls map to ride throttle/steer (the v185 bug: input was zeroed while pinned) */
assert.deepStrictEqual(rideInput({ mx: 0, my: 1 }), { gas: 1, brake: 0, steer: -0 });
assert.deepStrictEqual(rideInput({ mx: 1, my: -1 }), { gas: 0, brake: 1, steer: -1 });
assert.deepStrictEqual(rideInput({}), { gas: 0, brake: 0, steer: -0 });

const bike = { speed: 7.5, reverseSpeed: 1.2, acceleration: 2.4, powerSpeed: 5, rolling: 0.25, drag: 0.004, coast: 1.5, brake: 7 };
const moto = { speed: 22, reverseSpeed: 2, acceleration: 4.2, powerSpeed: 10, rolling: 0.3, drag: 0.0016, coast: 2.4, brake: 11 };
const run = (drive, throttle, sec) => { let v = 0; for (let t = 0; t < sec; t += 1 / 60) v = stepSpeed(drive, v, throttle, 1 / 60); return v; };

assert.ok(run(bike, 1, 5) > 6, 'bicycle pedals up to speed');
assert.ok(run(bike, 1, 30) <= 7.5, 'bicycle top speed capped 27 km/h');
assert.ok(run(moto, 1, 5) > 13, 'motorcycle accelerates');
assert.ok(run(moto, 1, 30) <= 22, 'motorcycle top speed capped 79 km/h');
let v = run(moto, 1, 4);
for (let t = 0; t < 4; t += 1 / 60) v = stepSpeed(moto, v, -1, 1 / 60);
assert.ok(v < 0 && v >= -2, 'brake brings it to a stop then reverses slowly');
v = run(bike, 1, 4);
for (let t = 0; t < 20; t += 1 / 60) v = stepSpeed(bike, v, 0, 1 / 60);
assert.ok(v >= 0 && v < 0.5, 'coasting decays towards zero, never crosses it');
console.log('rides logic ok');

/* stopping properly (Jai: full speed, not stopping): brake from top speed and
   letting go (engine braking) both reach a standstill quickly */
const stopTime = (drive, v0, throttle) => { let v = v0, t = 0; while (Math.abs(v) > 0.05 && t < 30) { v = stepSpeed(drive, v, throttle, 1 / 60); t += 1 / 60; } return t; };
assert.ok(stopTime(moto, 22, -1) < 2.5, 'moto brakes from top speed to stop < 2.5 s');
assert.ok(stopTime(moto, 22, 0) < 9, 'moto letting go slows to stop < 9 s (was ~43 s)');
assert.ok(stopTime(bike, 7.5, -1) < 1.5, 'cycle brakes to stop < 1.5 s');
assert.ok(stopTime(bike, 7.5, 0) < 5, 'cycle coasts to stop < 5 s');
assert.deepStrictEqual(rideInput({ mx: 0, my: 0, brake: true }), { gas: 0, brake: 1, steer: -0 });
console.log('stop times: moto brake', stopTime(moto, 22, -1).toFixed(2), 's, moto coast', stopTime(moto, 22, 0).toFixed(2), 's, bike brake', stopTime(bike, 7.5, -1).toFixed(2), 's');

/* helicopter: spool reaches lift quickly, Up or Forward lifts, neither = stays */
import { heliLift } from '../js/rides-logic.js';
let spool = 0, t = 0, lift = false;
while (!lift && t < 5) { const h = heliLift(spool, 1, 0, 1 / 60); spool = h.spool; lift = h.lift; t += 1 / 60; }
assert.ok(lift && t < 1.5, 'heli lifts within 1.5 s of holding Up');
assert.equal(heliLift(0.9, 0, 1, 0.016).lift, true, 'Forward also lifts');
assert.equal(heliLift(0.9, 0, 0, 0.016).lift, false, 'no input, no lift');
assert.equal(heliLift(0.2, 1, 0, 0.016).lift, false, 'rotors must spool first');
console.log('heli lift in', t.toFixed(2), 's');
