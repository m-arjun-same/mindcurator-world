import assert from 'node:assert';
import { ARMS, signalState } from '../js/traffic-logic.js';
/* exactly one green at a time, amber follows green, all-red gap exists */
let sawAllRed = false;
for (let t = 0; t < 80; t += 0.37) {
  const phases = ARMS.map((a) => signalState(t, a).phase);
  assert(phases.filter((p) => p === 'green').length <= 1, 'two greens at ' + t);
  assert(phases.filter((p) => p === 'amber').length <= 1, 'two ambers at ' + t);
  if (phases.every((p) => p === 'red')) sawAllRed = true;
}
assert(sawAllRed, 'no all-red gap');
assert.equal(signalState(1, 'W').phase, 'green');
assert.equal(signalState(10, 'W').phase, 'amber');
assert.equal(signalState(12.5, 'W').phase, 'red');
assert.equal(signalState(14, 'E').phase, 'green');
assert.equal(signalState(1, 'E').ped, true);
assert.equal(signalState(1, 'W').ped, false);
console.log('traffic logic ok');
