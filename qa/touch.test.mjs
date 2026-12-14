/* Pure tests for mobile driving controls: node qa/touch.test.mjs */
import assert from 'node:assert';
import { steerFromDrag, mergeDriveInput, PEDAL_LABELS, joystickVector } from '../js/touch-logic.js';

/* proportional steering: centre 0, drag right = steer right (negative), clamped */
assert.equal(steerFromDrag(100, 100, 50), 0);
assert.equal(steerFromDrag(150, 100, 50), -1);
assert.equal(steerFromDrag(50, 100, 50), 1);
assert.equal(steerFromDrag(125, 100, 50), -0.5);
assert.equal(steerFromDrag(999, 100, 50), -1);
assert.equal(steerFromDrag(0, 100, 0), 0);

/* keyboard and touch merge into the one drive input; multi-touch steer+gas together */
assert.deepEqual(mergeDriveInput({}, { steer: -0.6, gas: 1, brake: 0 }), { steer: -0.6, gas: 1, brake: 0 });
assert.deepEqual(mergeDriveInput({ KeyW: 1 }, {}), { steer: 0, gas: 1, brake: 0 });
assert.deepEqual(mergeDriveInput({ KeyS: 1 }, {}), { steer: 0, gas: 0, brake: 1 });
assert.deepEqual(mergeDriveInput({}, { brake: 1 }), { steer: 0, gas: 0, brake: 1 });
assert.equal(mergeDriveInput({ KeyA: 1 }, { steer: -1 }).steer, 1);
assert.deepEqual(Object.keys(PEDAL_LABELS), ['car', 'bike', 'moto', 'heli']);
/* floating joystick: deadzone, direction, clamp, run past three quarters */
assert.deepEqual(joystickVector(0, 0, 50), { mx: 0, my: 0, mag: 0, run: false });
assert.deepEqual(joystickVector(3, -3, 50), { mx: 0, my: 0, mag: 0, run: false });
assert.equal(joystickVector(0, -50, 50).my, 1);
assert.equal(joystickVector(0, -50, 50).run, true);
assert.equal(joystickVector(500, 0, 50).mx, 1);
assert.ok(Math.abs(joystickVector(30, 40, 50).mag - 1) < 1e-9);
assert.equal(joystickVector(0, -20, 50).run, false);
assert.deepEqual(joystickVector(10, 10, 0), { mx: 0, my: 0, mag: 0, run: false });
console.log('touch tests pass');
