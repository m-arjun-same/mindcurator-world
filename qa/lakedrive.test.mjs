/* v223 drive the lake: connector -> junction -> full loop incl bridge -> spur -> beach.
   Car is kerb-pinned where roadSD > -1.05 (js/drive.js), so every sampled centreline
   point must be deeper than that, and ground height must never jump. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { LAKE, LOOP, CONNECTOR, SPUR, natureRoadSD, natureGroundAt, bridgePoint } from '../js/nature-logic.js';
const root = new URL('../', import.meta.url);
const src = (p) => readFileSync(new URL(p, root), 'utf8');
const pts = [];
for (let z = 0; z >= -170; z -= 2) pts.push([CONNECTOR.x, z]);            /* connector south->loop */
for (let x = CONNECTOR.x; x >= LOOP.x + LOOP.r; x -= 1) pts.push([x, -170]); /* apron onto loop east */
for (let t = Math.PI / 2; t <= Math.PI / 2 + Math.PI * 2 + 0.01; t += 0.02) { const p = bridgePoint(t); pts.push([p.x, p.z]); } /* full loop + bridge */
for (let z = -205; z >= -288; z -= 2) pts.push([SPUR.x, z]);              /* spur to beach */
let prevY = null;
for (const [x, z] of pts) {
  assert.ok(natureRoadSD(x, z) < -1.05, `car pinned at ${x.toFixed(1)},${z.toFixed(1)} sd=${natureRoadSD(x, z).toFixed(2)}`);
  const y = natureGroundAt(x, z);
  assert.ok(y != null && y > -0.1 && y < 3, `ground at ${x},${z}`);
  if (prevY != null) assert.ok(Math.abs(y - prevY) < 0.35, `height jump ${prevY}->${y} at ${x},${z}`);
  prevY = y;
}
assert.ok(src('js/nature.js').includes('junction aprons'), 'apron asphalt laid');
const car = src('js/car.js');
assert.ok(!car.includes('wrapLine(-1.98'), 'no full-width rear strip');
assert.ok(car.includes('two small tail lights'), 'two small tail lights');
const index = src('index.html');
assert.ok(index.includes('MC.V = 224') && index.includes("MC.PIN = '224plana1'"), 'v223 pins');
console.log('lakedrive ok', pts.length, 'points');
