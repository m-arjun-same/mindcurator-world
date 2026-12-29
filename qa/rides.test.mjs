import assert from 'node:assert';
import { rideInput, stepSpeed } from '../js/rides-logic.js';

/* walk controls map to ride throttle/steer (the v185 bug: input was zeroed while pinned) */
assert.deepStrictEqual(rideInput({ mx: 0, my: 1 }), { gas: 1, brake: 0, steer: -0 });
assert.deepStrictEqual(rideInput({ mx: 1, my: -1 }), { gas: 0, brake: 1, steer: -1 });
assert.deepStrictEqual(rideInput({}), { gas: 0, brake: 0, steer: -0 });

const bike = { speed: 9.2, reverseSpeed: 1.6, acceleration: 2.6, powerSpeed: 6, rolling: 0.1, drag: 0.004, coast: 0.45, brake: 6 };
const moto = { speed: 34, reverseSpeed: 3, acceleration: 6.5, powerSpeed: 16, rolling: 0.18, drag: 0.0012, coast: 0.6, brake: 9 };
const run = (drive, throttle, sec) => { let v = 0; for (let t = 0; t < sec; t += 1 / 60) v = stepSpeed(drive, v, throttle, 1 / 60); return v; };

assert.ok(run(bike, 1, 5) > 6, 'bicycle pedals up to speed');
assert.ok(run(bike, 1, 30) <= 9.2, 'bicycle top speed capped');
assert.ok(run(moto, 1, 5) > 18, 'motorcycle accelerates hard');
assert.ok(run(moto, 1, 30) <= 34, 'motorcycle top speed capped');
let v = run(moto, 1, 4);
for (let t = 0; t < 4; t += 1 / 60) v = stepSpeed(moto, v, -1, 1 / 60);
assert.ok(v < 0 && v >= -3, 'brake brings it to a stop then reverses slowly');
v = run(bike, 1, 4);
for (let t = 0; t < 20; t += 1 / 60) v = stepSpeed(bike, v, 0, 1 / 60);
assert.ok(v >= 0 && v < 0.5, 'coasting decays towards zero, never crosses it');
console.log('rides logic ok');
