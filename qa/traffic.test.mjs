import assert from 'node:assert';
import { ARMS, signalState, idm, buildLoop, samplePath, distToStop } from '../js/traffic-logic.js';
/* exactly one green at a time, amber follows green */
for (let t = 0; t < 80; t += 0.37) {
  const phases = ARMS.map((a) => signalState(t, a).phase);
  assert(phases.filter((p) => p === 'green').length <= 1, 'two greens at ' + t);
  assert(phases.filter((p) => p === 'amber').length <= 1, 'two ambers at ' + t);
}
assert.equal(signalState(1, 'S').phase, 'green');
assert.equal(signalState(10, 'S').phase, 'amber');
assert.equal(signalState(14, 'E').phase, 'green');
assert.equal(signalState(1, 'E').ped, true);
/* IDM: free road accelerates, close leader brakes hard */
assert(idm(0, 11, null, 0) > 1.5);
assert(idm(11, 11, 6, 11) < -3);
assert(idm(5, 11, 40, 0) > 0);
/* loops close, are long, stay off the island, and have two signal stops */
for (const [a, b] of [['S', 'E'], ['E', 'W'], ['W', 'S'], ['S', 'S']]) {
  const path = buildLoop(a, b);
  assert(path.total > 900, a + b + ' loop too short: ' + path.total);
  assert.equal(path.stops.length, 2);
  for (let s = 0; s < path.total; s += 7) { const p = samplePath(path, s);
    assert(Math.hypot(p.x, p.z) > 11.5 || Math.abs(p.x) < 7 || Math.abs(p.z) < 7, 'on the island');
    assert(p.lim >= 4 && p.lim <= 11); }
  const st = distToStop(path, path.stops[0].s - 20);
  assert(st && Math.abs(st.d - 20) < 2 && st.arm === a, 'stop distance');
}
console.log('traffic logic ok');
